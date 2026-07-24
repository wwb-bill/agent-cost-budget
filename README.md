# agent-cost-budget

Per-agent cost budgets with anomaly detection. 1.25x baseline spike flagging.

```typescript
import { BudgetTracker } from "agent-cost-budget";
const bt = new BudgetTracker();
bt.setBudget({ agentId: "agent-a", monthlyBudget: 100 });
bt.record("agent-a", 12.50, "gpt-4o");
bt.status("agent-a"); // { spentThisMonth, percentUsed, blocked, anomaly }
```

MIT
