import { AsyncLocalStorage } from "node:async_hooks";
import { tool } from "langchain";
import { z } from "zod";
import {
  addExpenseRecord,
  calculateBudgetStatus,
  calculateCategoryExpenses,
  calculateExpenseBreakdown,
  calculateTotalExpenses,
} from "../services/expenseCalculator.js";

export const requestAuthStorage = new AsyncLocalStorage();

export function createExpenseTools(store) {
  const getTotalExpensesTool = tool(
    async () => {
      console.log("[Tool: get_total_expenses] input={}");
      return JSON.stringify(calculateTotalExpenses(store));
    },
    {
      name: "get_total_expenses",
      description: "Calculate the total expenditure in INR across all recorded expenses for the month.",
      schema: z.object({}),
    }
  );

  const getCategoryExpensesTool = tool(
    async ({ category }) => {
      console.log(`[Tool: get_category_expenses] input=${JSON.stringify({ category })}`);
      return JSON.stringify(calculateCategoryExpenses(store, category));
    },
    {
      name: "get_category_expenses",
      description:
        "Get total INR expenditure for a specific spending category (e.g. food, travel, shopping, entertainment, utilities) or report if unrecorded.",
      schema: z.object({
        category: z
          .string()
          .trim()
          .min(1)
          .describe("The expense category name to look up, such as food, travel, or rent."),
      }),
    }
  );

  const getExpenseBreakdownTool = tool(
    async () => {
      console.log("[Tool: get_expense_breakdown] input={}");
      return JSON.stringify(calculateExpenseBreakdown(store));
    },
    {
      name: "get_expense_breakdown",
      description:
        "Group all recorded expenses by category in INR, sorted from highest to lowest, including the highest spending category.",
      schema: z.object({}),
    }
  );

  const getBudgetStatusTool = tool(
    async ({ proposedAmount }) => {
      console.log(`[Tool: get_budget_status] input=${JSON.stringify({ proposedAmount })}`);
      return JSON.stringify(calculateBudgetStatus(store, proposedAmount));
    },
    {
      name: "get_budget_status",
      description:
        "Get the monthly budget, total spent, and remaining INR balance. Optionally pass proposedAmount to check whether an additional purchase fits in the remaining budget.",
      schema: z.object({
        proposedAmount: z
          .number()
          .positive()
          .finite()
          .optional()
          .describe("Optional additional spending amount in INR to evaluate against the remaining budget."),
      }),
    }
  );

  const addExpenseTool = tool(
    async ({ category, amount }) => {
      const authContext = requestAuthStorage.getStore();
      const authorized = authContext?.allowExpenseMutation === true;
      console.log(
        `[Tool: add_expense] input=${JSON.stringify({ category, amount })} authorized=${authorized}`
      );
      return JSON.stringify(addExpenseRecord(store, { category, amount, authorized }));
    },
    {
      name: "add_expense",
      description:
        "Optional tool to record a new in-memory expense in INR when explicitly authorized by the user. Changes reset on server restart.",
      schema: z.object({
        category: z.string().trim().min(1).describe("Expense category name."),
        amount: z.number().positive().finite().describe("Positive finite amount in INR."),
      }),
    }
  );

  return [
    getTotalExpensesTool,
    getCategoryExpensesTool,
    getExpenseBreakdownTool,
    getBudgetStatusTool,
    addExpenseTool,
  ];
}
