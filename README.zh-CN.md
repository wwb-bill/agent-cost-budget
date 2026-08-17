# agent-cost-budget

按智能体的成本预算——异常检测与烧钱速率预测。

```typescript
import { BudgetTracker } from "agent-cost-budget";

const bt = new BudgetTracker();
bt.setBudget({ agentId: "agent-a", monthlyBudget: 100 });
bt.record("agent-a", 12.5, "gpt-4o");
bt.record("agent-a", 15.0, "gpt-4o");

const s = bt.status("agent-a");     // { spentThisMonth, percentUsed, blocked, anomaly }
const proj = bt.projectMonthEnd("agent-a"); // 按线性烧钱速率预测月末
const atRisk = bt.atRiskAgents();   // 预测将超预算的智能体
```

## 特性

- **按智能体月度预算** — `setBudget` 支持 `alertThreshold`（默认 0.8）与 `blockThreshold`（默认 1.0）
- **异常检测** — 最近 3 条记录均值超过逐条基线 1.25x 时标记异常
- **烧钱速率预测** — `projectMonthEnd()` 将当前消费外推到 30 天月末
- **风险报告** — `atRiskAgents()` 列出预测超预算的智能体，超额最高者在前
- **阻塞** — 当 `percentUsed >= blockThreshold` 时 `status().blocked` 为 true

## 安装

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

`BudgetStatus`: `{ agentId, spentThisMonth, monthlyBudget, remaining, percentUsed, anomaly, anomalyReason?, blocked }`。

### projectMonthEnd

```typescript
bt.projectMonthEnd(agentId): ProjectionResult | null   // 本月无消费时返回 null
// { projected, overBudget, daysIntoMonth }
```

假定当前 30 天窗口内线性消费——对超预算智能体的低成本提前预警。

### atRiskAgents

```typescript
bt.atRiskAgents(): { agentId, projected, monthlyBudget }[]  // 按预测消费降序
```

## 许可证

MIT
