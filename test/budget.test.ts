import { describe, it, expect } from "vitest";
import { BudgetTracker } from "../src/tracker.js";

describe("BudgetTracker", () => {
  it("tracks spending within budget", () => {
    const bt = new BudgetTracker();
    bt.setBudget({ agentId: "agent-a", monthlyBudget: 100 });
    bt.record("agent-a", 10, "gpt-4o");
    const s = bt.status("agent-a");
    expect(s.spentThisMonth).toBe(10);
    expect(s.blocked).toBe(false);
    expect(s.percentUsed).toBe(0.1);
  });

  it("blocks when over budget", () => {
    const bt = new BudgetTracker();
    bt.setBudget({ agentId: "a", monthlyBudget: 5 });
    bt.record("a", 6, "gpt-4o");
    expect(bt.status("a").blocked).toBe(true);
  });

  it("alerts at 80% threshold", () => {
    const bt = new BudgetTracker();
    bt.setBudget({ agentId: "a", monthlyBudget: 100, alertThreshold: 0.8 });
    bt.record("a", 85, "gpt-4o");
    expect(bt.status("a").percentUsed).toBeGreaterThanOrEqual(0.8);
  });

  it("detects cost anomaly", () => {
    const bt = new BudgetTracker();
    bt.setBudget({ agentId: "a", monthlyBudget: 1000 });
    bt.record("a", 1, "gpt-4o");
    bt.record("a", 1, "gpt-4o");
    bt.record("a", 1, "gpt-4o");
    bt.record("a", 20, "gpt-4o"); // spike: 1.25x baseline avg
    expect(bt.status("a").anomaly).toBe(true);
  });

  it("no anomaly with consistent costs", () => {
    const bt = new BudgetTracker();
    bt.record("x", 5, "gpt-4o");
    bt.record("x", 5, "gpt-4o");
    bt.record("x", 5, "gpt-4o");
    expect(bt.status("x").anomaly).toBe(false);
  });

  it("allStatuses reports all agents", () => {
    const bt = new BudgetTracker();
    bt.setBudget({ agentId: "a", monthlyBudget: 100 });
    bt.setBudget({ agentId: "b", monthlyBudget: 200 });
    expect(bt.allStatuses()).toHaveLength(2);
  });

  it("recordCount", () => {
    const bt = new BudgetTracker();
    bt.record("a", 1, "x"); bt.record("a", 2, "y");
    expect(bt.recordCount()).toBe(2);
  });

  it("projects month-end spend from burn rate", () => {
    const bt = new BudgetTracker();
    // 300 records at $1 each within the 30-day window => projected spend exceeds a $100 budget
    for (let i = 0; i < 300; i++) bt.record("a", 1, "gpt-4o");
    bt.setBudget({ agentId: "a", monthlyBudget: 100 });
    const p = bt.projectMonthEnd("a");
    expect(p).not.toBeNull();
    expect(p!.projected).toBeGreaterThan(100);
    expect(p!.overBudget).toBe(true);
    expect(p!.daysIntoMonth).toBeGreaterThan(0);
  });

  it("projectMonthEnd null when no records", () => {
    const bt = new BudgetTracker();
    expect(bt.projectMonthEnd("ghost")).toBeNull();
  });

  it("atRiskAgents lists only over-budget projections", () => {
    const bt = new BudgetTracker();
    for (let i = 0; i < 300; i++) bt.record("hot", 1, "gpt-4o");
    bt.record("calm", 1, "gpt-4o");
    bt.setBudget({ agentId: "hot", monthlyBudget: 100 });
    bt.setBudget({ agentId: "calm", monthlyBudget: 100000 });
    const risk = bt.atRiskAgents();
    expect(risk.some(r => r.agentId === "hot")).toBe(true);
    expect(risk.some(r => r.agentId === "calm")).toBe(false);
  });

  it("atRiskAgents empty when all within budget", () => {
    const bt = new BudgetTracker();
    bt.record("a", 1, "gpt-4o");
    bt.setBudget({ agentId: "a", monthlyBudget: 100000 });
    expect(bt.atRiskAgents()).toHaveLength(0);
  });
});
