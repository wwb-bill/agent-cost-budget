export interface BudgetConfig { agentId: string; monthlyBudget: number; alertThreshold?: number; blockThreshold?: number; }
export interface CostRecord { agentId: string; cost: number; timestamp: number; model: string; }
export interface BudgetStatus { agentId: string; spentThisMonth: number; monthlyBudget: number; remaining: number; percentUsed: number; anomaly: boolean; anomalyReason?: string; blocked: boolean; }

export interface ProjectionResult {
  projected: number;
  overBudget: boolean;
  daysIntoMonth: number;
}
