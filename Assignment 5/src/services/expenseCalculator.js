const CURRENCY = "INR";

export function calculateTotalExpenses(store) {
  const items = store.getAll();
  const total = items.reduce((sum, item) => sum + item.amount, 0);
  return {
    currency: CURRENCY,
    totalSpent: total,
    transactionCount: items.length,
  };
}

export function calculateCategoryExpenses(store, rawCategory) {
  if (typeof rawCategory !== "string" || rawCategory.trim().length === 0) {
    return {
      found: false,
      currency: CURRENCY,
      category: "",
      total: 0,
      message: "Category must be a non-empty string.",
    };
  }

  const normalized = rawCategory.trim().toLowerCase();
  const matching = store
    .getAll()
    .filter((item) => item.category.toLowerCase() === normalized);

  if (matching.length === 0) {
    return {
      found: false,
      currency: CURRENCY,
      category: normalized,
      total: 0,
      message: `No recorded expenses found for category '${normalized}'.`,
    };
  }

  const total = matching.reduce((sum, item) => sum + item.amount, 0);
  return {
    found: true,
    currency: CURRENCY,
    category: normalized,
    total,
    transactionCount: matching.length,
  };
}

export function calculateExpenseBreakdown(store) {
  const items = store.getAll();
  const totalsByCategory = items.reduce((acc, item) => {
    const key = item.category.toLowerCase();
    acc[key] = (acc[key] || 0) + item.amount;
    return acc;
  }, {});

  const categories = Object.entries(totalsByCategory)
    .map(([category, amount]) => ({ category, amount }))
    .sort((a, b) => b.amount - a.amount);

  const totalSpent = categories.reduce((sum, entry) => sum + entry.amount, 0);
  const highestCategory = categories.length > 0 ? categories[0] : null;

  return {
    currency: CURRENCY,
    totalSpent,
    highestCategory,
    breakdown: categories,
  };
}

export function calculateBudgetStatus(store, proposedAmount = undefined) {
  const monthlyBudget = store.getMonthlyBudget();
  const totalSpent = store.getAll().reduce((sum, item) => sum + item.amount, 0);
  const remainingBudget = monthlyBudget - totalSpent;

  const baseResult = {
    currency: CURRENCY,
    monthlyBudget,
    totalSpent,
    remainingBudget,
    isOverBudget: remainingBudget < 0,
    overBudgetBy: remainingBudget < 0 ? Math.abs(remainingBudget) : 0,
  };

  if (proposedAmount !== undefined) {
    const projectedTotal = totalSpent + proposedAmount;
    const projectedRemaining = monthlyBudget - projectedTotal;
    return {
      ...baseResult,
      proposedAmount,
      canAffordProposed: projectedRemaining >= 0,
      projectedTotal,
      projectedRemaining,
      exceedsBudgetBy: projectedRemaining < 0 ? Math.abs(projectedRemaining) : 0,
    };
  }

  return baseResult;
}

export function addExpenseRecord(store, { category, amount, authorized }) {
  if (authorized !== true) {
    return {
      added: false,
      authorized: false,
      message:
        "Mutation denied: adding an expense requires explicit user authorization (allowExpenseMutation: true).",
    };
  }

  if (typeof category !== "string" || category.trim().length === 0) {
    return {
      added: false,
      authorized: true,
      message: "Category must be a non-empty string.",
    };
  }

  if (typeof amount !== "number" || !Number.isFinite(amount) || amount <= 0) {
    return {
      added: false,
      authorized: true,
      message: "Amount must be a positive finite number.",
    };
  }

  const record = store.append(category.trim().toLowerCase(), amount);
  const budgetStatus = calculateBudgetStatus(store);

  return {
    added: true,
    authorized: true,
    currency: CURRENCY,
    record,
    updatedTotalSpent: budgetStatus.totalSpent,
    updatedRemainingBudget: budgetStatus.remainingBudget,
    note: "Stored in memory only; changes reset when the server restarts.",
  };
}
