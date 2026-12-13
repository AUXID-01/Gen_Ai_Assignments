const REQUIRED_FIELDS = ["topic", "difficulty", "question", "candidateAnswer"];

/**
 * Validates the interview evaluation payload before calling LangChain.
 */
export function validateInterviewPayload(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { valid: false, error: "Request body must be a JSON object." };
  }

  const cleaned = {};

  for (const field of REQUIRED_FIELDS) {
    const value = body[field];
    if (typeof value !== "string" || value.trim().length === 0) {
      return {
        valid: false,
        error: `Field '${field}' is required and must be a non-empty string.`,
      };
    }
    cleaned[field] = value.trim();
  }

  // Optional bonus field: referenceAnswer
  if (body.referenceAnswer !== undefined) {
    if (typeof body.referenceAnswer !== "string" || body.referenceAnswer.trim().length === 0) {
      return {
        valid: false,
        error: "Optional field 'referenceAnswer' must be a non-empty string when provided.",
      };
    }
    cleaned.referenceAnswer = body.referenceAnswer.trim();
  }

  return { valid: true, data: cleaned };
}
