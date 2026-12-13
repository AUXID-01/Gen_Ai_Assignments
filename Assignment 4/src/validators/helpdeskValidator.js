export function validateHelpdeskPayload(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { valid: false, error: "Request body must be a JSON object." };
  }

  const { prompt } = body;
  if (typeof prompt !== "string" || prompt.trim().length === 0) {
    return { valid: false, error: "Field 'prompt' is required and must be a non-empty string." };
  }

  return { valid: true, prompt: prompt.trim() };
}
