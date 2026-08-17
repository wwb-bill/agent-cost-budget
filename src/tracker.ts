import type { BudgetConfig, CostRecord, BudgetStatus } from "./types.js";

export class BudgetTracker {
  private configs = new Map<string, BudgetConfig>();
  private records: CostRecord[] = [];

  setBudget(config: BudgetConfig): void { this.configs.set(config.agentId, config); }
  record(agentId: string, cost: number, model: string): void {
    this.records.push({ agentId, cost, timestamp: Date.now(), model });
  }

  status(agentId: string): BudgetStatus {
    const cfg = this.configs.get(agentId);
    const mb = cfg?.monthlyBudget ?? Infinity;
    const alertAt = cfg?.alertThreshold ?? 0.8;
    const blockAt = cfg?.blockThreshold ?? 1.0;
    const now = Date.now();
    const monthStart = now - 30 * 86400_000;
    const monthRecords = this.records.filter(r => r.agentId === agentId && r.timestamp >= monthStart);
    const spent = monthRecords.reduce((s, r) => s + r.cost, 0);
    const percentUsed = mb > 0 ? spent / mb : 0;
    const blocked = percentUsed >= blockAt;

    // Anomaly: recent run > 1.5x per-record average
    let anomaly = false;
    let anomalyReason = "";
    if (monthRecords.length >= 3) {
      const avg = spent / monthRecords.length;
      const recent = monthRecords.slice(-3).reduce((s, r) => s + r.cost, 0) / Math.min(3, monthRecords.slice(-3).length);
      if (recent > avg * 1.25 && recent > 0.01) {
        anomaly = true;
        anomalyReason = `Recent avg $${recent.toFixed(4)} > 1.5x baseline $${avg.toFixed(4)}`;
      }
    }

    return {
      agentId, spentThisMonth: Math.round(spent * 1e6) / 1e6, monthlyBudget: mb,
      remaining: Math.round((mb - spent) * 1e6) / 1e6,
      percentUsed: Math.round(percentUsed * 1e4) / 1e4, anomaly, anomalyReason, blocked,
    };
  }

  allStatuses(): BudgetStatus[] {
    const agents = new Set([...this.configs.keys(), ...this.records.map(r => r.agentId)]);
    return [...agents].map(a => this.status(a));
  }

  recordCount(): number { return this.records.length; }

  /**
   * Project month-end spend from burn rate so far this month.
   * Assumes linear spend; useful for early over-budget warnings.
   */
  projectMonthEnd(agentId: string): { projected: number; overBudget: boolean; daysIntoMonth: number } | null {
    const now = Date.now();
    const monthStart = now - 30 * 86400_000;
    const monthRecords = this.records.filter(r => r.agentId === agentId && r.timestamp >= monthStart);
    if (monthRecords.length === 0) return null;
    const spent = monthRecords.reduce((s, r) => s + r.cost, 0);
    const elapsed = (now - monthStart) / 86400_000; // days into 30-day window
    if (elapsed <= 0) return null;
    const dailyBurn = spent / elapsed;
    const projected = dailyBurn * 30;
    const cfg = this.configs.get(agentId);
    return {
      projected: Math.round(projected * 1e4) / 1e4,
      overBudget: cfg ? projected > (cfg.monthlyBudget ?? Infinity) : false,
      daysIntoMonth: Math.round(elapsed * 10) / 10,
    };
  }

  /** Agents whose linear projection exceeds their monthly budget. */
  atRiskAgents(): { agentId: string; projected: number; monthlyBudget: number }[] {
    const agents = new Set([...this.configs.keys(), ...this.records.map(r => r.agentId)]);
    const risk: { agentId: string; projected: number; monthlyBudget: number }[] = [];
    for (const a of agents) {
      const proj = this.projectMonthEnd(a);
      const cfg = this.configs.get(a);
      if (proj && proj.overBudget && cfg) {
        risk.push({ agentId: a, projected: proj.projected, monthlyBudget: cfg.monthlyBudget });
      }
    }
    return risk.sort((x, y) => y.projected - x.projected);
  }
}
