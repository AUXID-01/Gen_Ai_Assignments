export const COMPANY_POLICIES = [
  "Returns are accepted within seven days of delivery.",
  "Refunds take five to seven business days after approval.",
  "Damaged products are eligible for replacement after verification.",
  "Orders may be cancelled only before shipment.",
];

export const TONE_GUIDELINES = Object.freeze({
  professional: "Use a courteous, clear, formal business tone.",
  friendly: "Use a warm, approachable, and supportive tone while staying clear.",
  apologetic: "Express sincere regret for the inconvenience with an empathetic and reassuring tone.",
});

export const ALLOWED_TONES = Object.freeze(Object.keys(TONE_GUIDELINES));
