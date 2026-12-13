import { tool } from "langchain";
import { z } from "zod";
import { lookupUniversityPolicy } from "../data/universityData.js";

export const universityInfoSchema = z.object({
  topic: z
    .string()
    .trim()
    .min(1, "Topic cannot be empty.")
    .describe(
      "University policy topic to retrieve (for example: attendance, examination, fees, library, assignments, or scholarship)."
    ),
});

export const getUniversityInformationTool = tool(
  async ({ topic }) => {
    console.log(`[Tool: get_university_information] Requested topic="${topic}"`);
    const result = lookupUniversityPolicy(topic);
    return JSON.stringify(result);
  },
  {
    name: "get_university_information",
    description:
      "Retrieve official internal university policy information for a specific topic such as attendance, examination, fees, library, assignments, or scholarship.",
    schema: universityInfoSchema,
  }
);
