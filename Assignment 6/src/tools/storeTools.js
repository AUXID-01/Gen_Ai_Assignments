import { tool } from "langchain";
import { z } from "zod";
import {
  calculateBundleCost,
  checkStock,
  filterProducts,
  searchProduct,
} from "../services/catalogService.js";

export function createStoreTools() {
  const searchProductTool = tool(
    async ({ productName }) => {
      console.log(`[Tool: search_product] input=${JSON.stringify({ productName })}`);
      return JSON.stringify(searchProduct(productName));
    },
    {
      name: "search_product",
      description:
        "Retrieve internal store details (price in INR, category, RAM, stock) for a specific product by name.",
      schema: z.object({
        productName: z.string().trim().min(1).describe("Product name to search in store catalog."),
      }),
    }
  );

  const filterProductsTool = tool(
    async ({ category, maxPrice, minRamGB }) => {
      console.log(
        `[Tool: filter_products] input=${JSON.stringify({ category, maxPrice, minRamGB })}`
      );
      return JSON.stringify(filterProducts({ category, maxPrice, minRamGB }));
    },
    {
      name: "filter_products",
      description:
        "Filter store products by category (e.g. laptop, accessories), optional inclusive maxPrice in INR, and optional minRamGB. Returns matching products with stock counts.",
      schema: z.object({
        category: z.string().trim().min(1).describe("Store category, e.g. 'laptop' or 'accessories'."),
        maxPrice: z
          .number()
          .nonnegative()
          .finite()
          .optional()
          .describe("Optional inclusive maximum price in INR."),
        minRamGB: z
          .number()
          .positive()
          .finite()
          .optional()
          .describe("Optional minimum RAM capacity in GB (for example 8 or 16)."),
      }),
    }
  );

  const checkStockTool = tool(
    async ({ productName }) => {
      console.log(`[Tool: check_stock] input=${JSON.stringify({ productName })}`);
      return JSON.stringify(checkStock(productName));
    },
    {
      name: "check_stock",
      description: "Check internal store stock count and availability status for a product by name.",
      schema: z.object({
        productName: z.string().trim().min(1).describe("Product name to check stock for."),
      }),
    }
  );

  const calculateBundleCostTool = tool(
    async ({ items, maxBudget }) => {
      console.log(
        `[Tool: calculate_bundle_cost] input=${JSON.stringify({ items, maxBudget })}`
      );
      return JSON.stringify(calculateBundleCost({ items, maxBudget }));
    },
    {
      name: "calculate_bundle_cost",
      description:
        "Calculate the combined INR price of multiple store products, verify stock sufficiency, and optionally check against a maximum budget.",
      schema: z.object({
        items: z
          .array(
            z.object({
              productName: z.string().trim().min(1).describe("Product name in the store catalog."),
              quantity: z.number().int().positive().describe("Positive integer quantity."),
            })
          )
          .min(1)
          .describe("List of store items and quantities to total."),
        maxBudget: z
          .number()
          .nonnegative()
          .finite()
          .optional()
          .describe("Optional inclusive budget cap in INR."),
      }),
    }
  );

  return [
    searchProductTool,
    filterProductsTool,
    checkStockTool,
    calculateBundleCostTool,
  ];
}
