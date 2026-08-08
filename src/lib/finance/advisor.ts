import { summarize, goalMonthlyRequirement, healthScore } from "./analytics";
import { formatINR } from "./format";
import type { FinanceState } from "./types";

export type Simulation = {
  amount: number;
  before: { balance: number; savings: number; score: number; goalMonths: number };
  after: { balance: number; savings: number; score: number; goalMonths: number };
  verdict: "affordable" | "tight" | "risky";
  recommendation: string;
};

/** Pure what-if calculation: how a one-off purchase changes this month. */
export function simulatePurchase(state: FinanceState, amount: number): Simulation {
  const s = summarize(state);
  const goal = state.goals[0];
  const monthsFor = (savings: number) => {
    if (!goal) return 0;
    const remaining = Math.max(0, goal.target - goal.saved);
    return savings > 0 ? Math.ceil(remaining / savings) : Infinity;
  };

  const afterSavings = s.savings - amount;
  const afterRate = s.income > 0 ? (afterSavings / s.income) * 100 : 0;
  const overBudget = s.byCategory.filter((c) => c.limit > 0 && c.amount > c.limit).length;
  const goalProgress = state.goals.length
    ? state.goals.reduce((sum, g) => sum + Math.min(1, g.saved / g.target), 0) / state.goals.length
    : 0;

  const afterScore = healthScore({
    savingsRate: Math.max(0, afterRate),
    overBudgetCount: overBudget + (afterSavings < 0 ? 2 : 0),
    goalProgress,
  });

  const ratio = s.savings > 0 ? amount / s.savings : 1;
  const verdict = afterSavings < 0 ? "risky" : ratio > 0.5 ? "tight" : "affordable";

  const recommendation =
    verdict === "affordable"
      ? `This purchase fits comfortably. You still keep ${formatINR(afterSavings)} in savings this month.`
      : verdict === "tight"
        ? `You can afford it, but it uses ${Math.round(ratio * 100)}% of this month's savings. Consider splitting it across two months or trimming Shopping first.`
        : `This would push you past your income for the month. Delay it, or save ${formatINR(amount / 3)} for the next 3 months instead.`;

  return {
    amount,
    before: {
      balance: s.balance,
      savings: s.savings,
      score: s.healthScore,
      goalMonths: monthsFor(s.savings),
    },
    after: {
      balance: s.balance - amount,
      savings: afterSavings,
      score: afterScore,
      goalMonths: monthsFor(afterSavings),
    },
    verdict,
    recommendation,
  };
}

export type AdvisorAnswer = {
  title: string;
  recommendation: string;
  reason: string;
  impact: string;
  action: string;
};

const SAFE_NOTE =
  "SmartSpend only helps with budgeting and savings planning — it does not give investment or high-risk financial advice.";

export const SAMPLE_QUESTIONS = [
  "Can I afford a ₹20,000 phone this month?",
  "How can I save ₹50,000 in 5 months?",
  "Where am I spending too much?",
  "Am I on track for my Laptop goal?",
];

function parseAmount(text: string) {
  const cleaned = text.replace(/[,₹]/g, "").toLowerCase();
  const k = cleaned.match(/(\d+(?:\.\d+)?)\s*k\b/);
  if (k) return Number(k[1]) * 1000;
  const n = cleaned.match(/(\d{3,7})/);
  return n ? Number(n[1]) : null;
}

function parseMonths(text: string) {
  const m = text.toLowerCase().match(/(\d{1,2})\s*month/);
  return m ? Number(m[1]) : null;
}

/**
 * Deterministic local "advisor". It reads the user's real demo data and
 * answers a handful of intents. No external model calls in phase 1.
 */
export function askAdvisor(state: FinanceState, question: string): AdvisorAnswer {
  const s = summarize(state);
  const q = question.toLowerCase();
  const amount = parseAmount(question);
  const top = [...s.byCategory].sort((a, b) => b.amount - a.amount)[0] ?? {
    category: "Other" as const,
    amount: 0,
    limit: 0,
  };

  if (/invest|stock|crypto|trading|mutual fund|loan shark|gambl/.test(q)) {
    return {
      title: "Out of scope",
      recommendation: "I can't advise on investments or high-risk products.",
      reason: SAFE_NOTE,
      impact: "No change to your plan.",
      action: "Ask me about budgets, savings goals, or whether a purchase fits this month.",
    };
  }

  if (/afford|should i buy|buy a|purchase/.test(q) && amount) {
    const sim = simulatePurchase(state, amount);
    return {
      title: `Affording ${formatINR(amount)} this month`,
      recommendation:
        sim.verdict === "affordable"
          ? `Yes — you can afford ${formatINR(amount)} this month.`
          : sim.verdict === "tight"
            ? `Possible, but tight. Plan it carefully.`
            : `Not this month. Delay or split the purchase.`,
      reason: `Your income is ${formatINR(s.income)} and expenses are ${formatINR(s.expenses)}, leaving ${formatINR(s.savings)} in savings. This purchase takes ${Math.round((amount / Math.max(1, s.savings)) * 100)}% of that.`,
      impact: `Savings would drop to ${formatINR(sim.after.savings)} and your health score would move from ${sim.before.score} to ${sim.after.score}.`,
      action: sim.recommendation,
    };
  }

  if (/save|saving/.test(q) && amount) {
    const months = parseMonths(question) ?? 5;
    const perMonth = amount / months;
    const gap = perMonth - s.savings;
    return {
      title: `Saving ${formatINR(amount)} in ${months} months`,
      recommendation:
        gap <= 0
          ? `Achievable — set aside ${formatINR(perMonth)} every month.`
          : `Stretch goal — you need ${formatINR(perMonth)} per month, which is ${formatINR(gap)} more than you currently save.`,
      reason: `You currently save ${formatINR(s.savings)} per month (${Math.round(s.savingsRate)}% of income).`,
      impact:
        gap <= 0
          ? `You'd still have ${formatINR(s.savings - perMonth)} of monthly buffer left.`
          : `Cutting ${formatINR(gap)} from ${top.category} and Entertainment would close the gap.`,
      action: `Automate a ${formatINR(perMonth)} transfer on salary day and review it in the Goals page.`,
    };
  }

  if (/too much|overspend|where.*spend|cut|reduce/.test(q)) {
    const over = s.byCategory.filter((c) => c.limit > 0 && c.amount > c.limit);
    return {
      title: "Spending review",
      recommendation: over.length
        ? `Trim ${over.map((c) => c.category).join(", ")} — ${over.length > 1 ? "they are" : "it is"} over budget.`
        : `Your biggest category is ${top.category} at ${formatINR(top.amount)}.`,
      reason: over.length
        ? over
            .map((c) => `${c.category}: ${formatINR(c.amount)} vs budget ${formatINR(c.limit)}`)
            .join(" · ")
        : `No category is over budget, but ${top.category} is ${Math.round((top.amount / s.expenses) * 100)}% of total spending.`,
      impact: `Cutting 20% from ${top.category} frees roughly ${formatINR(top.amount * 0.2)} every month.`,
      action: `Set a weekly cap for ${top.category} and log expenses as they happen.`,
    };
  }

  if (/goal|laptop|emergency|track/.test(q)) {
    const goal =
      state.goals.find((g) => q.includes(g.name.toLowerCase())) ?? state.goals[0] ?? null;
    if (goal) {
      const need = goalMonthlyRequirement(goal.target, goal.saved, goal.deadlineMonths);
      const onTrack = need <= s.savings;
      return {
        title: `${goal.name} goal`,
        recommendation: onTrack
          ? `You're on track for ${goal.name}.`
          : `You're behind on ${goal.name}.`,
        reason: `Saved ${formatINR(goal.saved)} of ${formatINR(goal.target)} with ${goal.deadlineMonths} months left, so you need ${formatINR(need)} per month against current savings of ${formatINR(s.savings)}.`,
        impact: onTrack
          ? `At this pace you finish on time with ${formatINR(s.savings - need)} to spare each month.`
          : `At current savings you'd finish about ${Math.ceil((goal.target - goal.saved) / Math.max(1, s.savings)) - goal.deadlineMonths} months late.`,
        action: onTrack
          ? `Keep the ${formatINR(need)} monthly transfer going and avoid unplanned Shopping.`
          : `Increase the monthly transfer to ${formatINR(need)} or extend the deadline by a couple of months.`,
      };
    }
  }

  return {
    title: "Your money this month",
    recommendation: `You're saving ${formatINR(s.savings)} (${Math.round(s.savingsRate)}% of income) — health score ${s.healthScore}/100.`,
    reason: `Income ${formatINR(s.income)} minus expenses ${formatINR(s.expenses)}. Largest category: ${top.category} at ${formatINR(top.amount)}.`,
    impact: `Holding this rate adds ${formatINR(s.savings * 6)} over the next 6 months.`,
    action: `Try asking: "${SAMPLE_QUESTIONS[0]}" or open the What-If Simulator. ${SAFE_NOTE}`,
  };
}
