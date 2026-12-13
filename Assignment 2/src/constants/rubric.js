export const EVALUATION_RUBRIC = `Evaluation Rubric (Score 0 to 10):
- 9–10 (Correct): Accurate, complete explanation covering core concepts and edge cases appropriate to the difficulty level.
- 6–8 (Mostly correct): Sound core understanding with minor omissions or imprecise terminology.
- 3–5 (Partially correct): Captures a partial idea but misses essential mechanisms or concepts.
- 0–2 (Incorrect / Irrelevant): Factually wrong, off-topic, or contains major misconceptions.

Scoring Criteria:
1. Conceptual accuracy
2. Completeness relative to the stated difficulty
3. Direct relevance to the asked question`;

export const REQUIRED_OUTPUT_FORMAT = `Format your feedback clearly using these exact labelled lines:
Score: <integer 0-10>/10
Verdict: <Correct | Mostly correct | Partially correct | Incorrect | Irrelevant>
Strengths: <what the candidate got right, or "None" if irrelevant/wrong>
Missing concepts: <key concepts or nuances omitted, or "None">
Improved answer: <a concise, accurate model answer tailored to the difficulty>
Follow-up: <one relevant technical follow-up question>`;
