import { ALLOWED_TONES } from "../constants/policies.js";

/**
 * Validates the incoming request payload before any LLM call is made.
 */
export function validateSupportPayload(payload) {
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    return {
      valid: false,
      error: "Request body must be a JSON object.",
    };
  }

  const { customerName, complaint, tone } = payload;

  if (typeof customerName !== "string" || customerName.trim().length === 0) {
    return {
      valid: false,
      error: "Field 'customerName' is required and must be a non-empty string.",
    };
  }

  if (typeof complaint !== "string" || complaint.trim().length === 0) {
    return {
      valid: false,
      error: "Field 'complaint' is required and must be a non-empty string.",
    };
  }

  if (typeof tone !== "string" || tone.trim().length === 0) {
    return {
      valid: false,
      error: `Field 'tone' is required and must be one of: ${ALLOWED_TONES.join(", ")}.`,
    };
  }

  const normalizedTone = tone.trim().toLowerCase();
  if (!ALLOWED_TONES.includes(normalizedTone)) {
    return {
      valid: false,
      error: `Unsupported tone '${tone}'. Allowed tones: ${ALLOWED_TONES.join(", ")}.`,
    };
  }

  return {
    valid: true,
    data: {
      customerName: customerName.trim(),
      complaint: complaint.trim(),
      tone: normalizedTone,
    },
  };
}
