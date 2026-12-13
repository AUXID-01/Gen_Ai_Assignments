const REQUIRED_STRING_FIELDS = ["targetRole", "experienceLevel", "location"];

/**
 * Validates the career analysis request payload before running the agent.
 * Note: currentSkills may be an empty array (representing a beginner).
 */
export function validateCareerPayload(payload) {
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    return { valid: false, error: "Request body must be a JSON object." };
  }

  const normalized = {};

  for (const field of REQUIRED_STRING_FIELDS) {
    const value = payload[field];
    if (typeof value !== "string" || value.trim().length === 0) {
      return {
        valid: false,
        error: `Field '${field}' is required and must be a non-empty string.`,
      };
    }
    normalized[field] = value.trim();
  }

  if (!Array.isArray(payload.currentSkills)) {
    return {
      valid: false,
      error: "Field 'currentSkills' is required and must be an array of strings.",
    };
  }

  const cleanedSkills = [];
  for (let i = 0; i < payload.currentSkills.length; i += 1) {
    const skill = payload.currentSkills[i];
    if (typeof skill !== "string" || skill.trim().length === 0) {
      return {
        valid: false,
        error: `Invalid skill at currentSkills[${i}]: every entry must be a non-empty string.`,
      };
    }
    cleanedSkills.push(skill.trim());
  }
  normalized.currentSkills = cleanedSkills;

  // Optional bonus field: weeksAvailable (defaults to 4 weeks)
  if (payload.weeksAvailable !== undefined) {
    const weeks = payload.weeksAvailable;
    if (!Number.isInteger(weeks) || weeks < 1 || weeks > 52) {
      return {
        valid: false,
        error: "Optional field 'weeksAvailable' must be an integer between 1 and 52.",
      };
    }
    normalized.weeksAvailable = weeks;
  } else {
    normalized.weeksAvailable = 4;
  }

  return { valid: true, data: normalized };
}
