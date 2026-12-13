import { STORE_CURRENCY, STORE_PRODUCTS } from "../data/products.js";

const CATEGORY_ALIASES = new Map([
  ["laptops", "laptop"],
  ["notebook", "laptop"],
  ["notebooks", "laptop"],
  ["accessory", "accessories"],
  ["peripherals", "accessories"],
]);

export function parseRamGB(ramValue) {
  if (typeof ramValue !== "string") return null;
  const match = ramValue.trim().match(/^(\d+(?:\.\d+)?)\s*gb$/i);
  return match ? Number(match[1]) : null;
}

function normalizeCategory(rawCategory) {
  const cleaned = rawCategory.trim().toLowerCase();
  return CATEGORY_ALIASES.get(cleaned) ?? cleaned;
}

function findMatchingProducts(rawName) {
  const query = rawName.trim().toLowerCase();
  if (!query) return [];

  const exact = STORE_PRODUCTS.filter((p) => p.name.toLowerCase() === query);
  if (exact.length > 0) return exact;

  return STORE_PRODUCTS.filter((p) => p.name.toLowerCase().includes(query));
}

function serializeProduct(product) {
  return {
    ...product,
    currency: STORE_CURRENCY,
    inStock: product.stock > 0,
  };
}

export function searchProduct(productName) {
  if (typeof productName !== "string" || !productName.trim()) {
    return { found: false, message: "Product name must be a non-empty string." };
  }

  const matches = findMatchingProducts(productName);
  if (matches.length === 0) {
    return {
      found: false,
      query: productName.trim(),
      message: `No product matching '${productName.trim()}' was found in the store catalog.`,
    };
  }

  return {
    found: true,
    currency: STORE_CURRENCY,
    product: serializeProduct(matches[0]),
    ...(matches.length > 1 ? { additionalMatches: matches.slice(1).map(serializeProduct) } : {}),
  };
}

export function filterProducts({ category, maxPrice, minRamGB }) {
  if (typeof category !== "string" || !category.trim()) {
    return { count: 0, products: [], message: "Category must be a non-empty string." };
  }

  const targetCategory = normalizeCategory(category);

  const filtered = STORE_PRODUCTS.filter((product) => {
    if (product.category.toLowerCase() !== targetCategory) {
      return false;
    }

    if (maxPrice !== undefined && product.price > maxPrice) {
      return false;
    }

    if (minRamGB !== undefined) {
      const ramGB = parseRamGB(product.ram);
      if (ramGB === null || ramGB < minRamGB) {
        return false;
      }
    }

    return true;
  });

  return {
    currency: STORE_CURRENCY,
    appliedFilters: {
      category: targetCategory,
      ...(maxPrice !== undefined ? { maxPrice } : {}),
      ...(minRamGB !== undefined ? { minRamGB } : {}),
    },
    count: filtered.length,
    products: filtered.map(serializeProduct),
  };
}

export function checkStock(productName) {
  if (typeof productName !== "string" || !productName.trim()) {
    return { found: false, message: "Product name must be a non-empty string." };
  }

  const matches = findMatchingProducts(productName);
  if (matches.length === 0) {
    return {
      found: false,
      query: productName.trim(),
      message: `No product matching '${productName.trim()}' exists in the store catalog.`,
    };
  }

  const product = matches[0];
  const inStock = product.stock > 0;

  return {
    found: true,
    name: product.name,
    category: product.category,
    price: product.price,
    currency: STORE_CURRENCY,
    stock: product.stock,
    inStock,
    status: inStock ? "In stock" : "Out of stock",
  };
}

export function calculateBundleCost({ items, maxBudget }) {
  if (!Array.isArray(items) || items.length === 0) {
    return { valid: false, message: "At least one item is required for bundle calculation." };
  }

  let totalCost = 0;
  const lineItems = [];
  const stockIssues = [];

  for (const item of items) {
    const matches = findMatchingProducts(item.productName);
    if (matches.length === 0) {
      return {
        valid: false,
        message: `Product '${item.productName}' was not found in the store catalog.`,
      };
    }

    const product = matches[0];
    const subtotal = product.price * item.quantity;
    totalCost += subtotal;

    const enoughStock = product.stock >= item.quantity;
    if (!enoughStock) {
      stockIssues.push(`${product.name} requested ${item.quantity}, available ${product.stock}`);
    }

    lineItems.push({
      name: product.name,
      unitPrice: product.price,
      quantity: item.quantity,
      subtotal,
      availableStock: product.stock,
      enoughStock,
    });
  }

  const result = {
    valid: true,
    currency: STORE_CURRENCY,
    totalCost,
    allItemsInStock: stockIssues.length === 0,
    stockIssues,
    items: lineItems,
  };

  if (maxBudget !== undefined) {
    const remainingBudget = maxBudget - totalCost;
    result.maxBudget = maxBudget;
    result.withinBudget = remainingBudget >= 0;
    result.remainingBudget = remainingBudget;
    result.overBudgetBy = remainingBudget < 0 ? Math.abs(remainingBudget) : 0;
  }

  return result;
}
