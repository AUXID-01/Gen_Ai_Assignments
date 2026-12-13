export const universityInformation = [
  { topic: "attendance", information: "Students must maintain a minimum attendance of 75%." },
  { topic: "examination", information: "End-term examinations begin on December 15." },
  { topic: "fees", information: "The semester fee payment deadline is December 5." },
  { topic: "library", information: "The library is open from 8 AM to 10 PM." },
  { topic: "assignments", information: "Late submissions carry a penalty of 10% per day." },
  { topic: "scholarship", information: "Students with a CGPA above 9 are eligible to apply for a merit scholarship." },
];

const TOPIC_ALIASES = new Map([
  ["exam", "examination"],
  ["exams", "examination"],
  ["examinations", "examination"],
  ["fee", "fees"],
  ["tuition", "fees"],
  ["assignment", "assignments"],
  ["homework", "assignments"],
  ["scholarships", "scholarship"],
]);

/**
 * Deterministic lookup of internal university policy by topic.
 */
export function lookupUniversityPolicy(rawTopic) {
  if (typeof rawTopic !== "string" || rawTopic.trim().length === 0) {
    return {
      found: false,
      topic: "",
      message: "Topic must be a non-empty string.",
    };
  }

  const normalized = rawTopic.trim().toLowerCase();
  const resolvedTopic = TOPIC_ALIASES.get(normalized) ?? normalized;

  const exactMatch = universityInformation.find((entry) => entry.topic === resolvedTopic);
  if (exactMatch) {
    return {
      found: true,
      topic: exactMatch.topic,
      information: exactMatch.information,
    };
  }

  // Fallback substring check for phrases like "library hours" or "attendance policy"
  const phraseMatch = universityInformation.find(
    (entry) => normalized.includes(entry.topic) || entry.topic.includes(resolvedTopic)
  );
  if (phraseMatch && resolvedTopic.length >= 3) {
    return {
      found: true,
      topic: phraseMatch.topic,
      information: phraseMatch.information,
    };
  }

  return {
    found: false,
    topic: normalized,
    message: `No university information is available for topic '${normalized}'.`,
  };
}
