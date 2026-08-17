# agent-cost-budget

Per-agent cost budgets with anomaly detection and burn-rate projection.

```typescript
import { BudgetTracker } from "agent-cost-budget";

const bt = new BudgetTracker();
bt.setBudget({ agentId: "agent-a", monthlyBudget: 100 });
bt.record("agent-a", 12.5, "gpt-4o");
bt.record("agent-a", 15.0, "gpt-4o");

const s = bt.status("agent-a");     // { spentThisMonth, percentUsed, blocked, anomaly }
const proj = bt.projectMonthEnd("agent-a"); // linear burn-rate projection
const atRisk = bt.atRiskAgents();   // agents projected to exceed budget
```

## Features

- **Per-agent monthly budgets** — `setBudget` with `alertThreshold` (default 0.8) and `blockThreshold` (default 1.0)
- **Anomaly detection** — flags a spike when the recent 3-record average exceeds 1.25x the per-record baseline
- **Burn-rate projection** — `projectMonthEnd()` extrapolates current spend to a 30-day month end
- **At-risk reporting** — `atRiskAgents()` lists agents whose projection exceeds their budget, highest overrun first
- **Blocking** — `status().blocked` is true once `percentUsed >= blockThreshold`

## Install

```bash
npm install agent-cost-budget
```

## API

### BudgetTracker

```typescript
bt.setBudget({ agentId, monthlyBudget, alertThreshold?, blockThreshold? });
bt.record(agentId: string, cost: number, model: string): void;
bt.status(agentId: string): BudgetStatus;
bt.allStatuses(): BudgetStatus[];
bt.recordCount(): number;
```

`BudgetStatus`: `{ agentId, spentThisMonth, monthlyBudget, remaining, percentUsed, anomaly, anomalyReason?, blocked }`.

### projectMonthEnd

```typescript
bt.projectMonthEnd(agentId): ProjectionResult | null   // null when no spend this month
// { projected, overBudget, daysIntoMonth }
```

Assumes linear spend from the current 30-day window — a cheap early-warning signal for over-budget agents.

### atRiskAgents

```typescript
bt.atRiskAgents(): { agentId, projected, monthlyBudget }[]  // sorted by projected spend, highest first
```

## License

MIT
