export const STARTER_EXPENSES = Object.freeze([
  { id: 1, category: "food", amount: 450 },
  { id: 2, category: "travel", amount: 1200 },
  { id: 3, category: "shopping", amount: 2500 },
  { id: 4, category: "food", amount: 800 },
  { id: 5, category: "entertainment", amount: 1500 },
  { id: 6, category: "travel", amount: 600 },
  { id: 7, category: "food", amount: 950 },
  { id: 8, category: "shopping", amount: 3000 },
  { id: 9, category: "utilities", amount: 1800 },
  { id: 10, category: "entertainment", amount: 700 },
]);

export const STARTER_MONTHLY_BUDGET = 20000;

export function createExpenseStore(
  initialExpenses = STARTER_EXPENSES,
  monthlyBudget = STARTER_MONTHLY_BUDGET
) {
  const items = initialExpenses.map((item) => ({ ...item }));
  let nextId = items.reduce((maxId, item) => Math.max(maxId, item.id), 0) + 1;

  return {
    getAll() {
      return items.map((item) => ({ ...item }));
    },
    getMonthlyBudget() {
      return monthlyBudget;
    },
    append(category, amount) {
      const record = { id: nextId, category, amount };
      nextId += 1;
      items.push(record);
      return { ...record };
    },
  };
}
