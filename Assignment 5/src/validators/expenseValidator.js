export function validateExpenseRequest(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { valid: false, error: "Request body must be a JSON object." };
  }

  const { prompt, allowExpenseMutation } = body;

  if (typeof prompt !== "string" || prompt.trim().length === 0) {
    return { valid: false, error: "Field 'prompt' is required and must be a non-empty string." };
  }

  if (allowExpenseMutation !== undefined && typeof allowExpenseMutation !== "boolean") {
    return {
      valid: false,
      error: "Optional field 'allowExpenseMutation' must be a boolean when provided.",
    };
  }

  return {
    valid: true,
    data: {
      prompt: prompt.trim(),
      allowExpenseMutation: allowExpenseMutation === true,
    },
  };
}
