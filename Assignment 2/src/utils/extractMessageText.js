/**
 * Extracts plain text from a LangChain AIMessage or response chunk.
 */
export function extractAiMessageText(aiMessage) {
  if (!aiMessage) {
    return "";
  }

  if (typeof aiMessage.text === "string" && aiMessage.text.trim().length > 0) {
    return aiMessage.text.trim();
  }

  if (typeof aiMessage.content === "string") {
    return aiMessage.content.trim();
  }

  if (Array.isArray(aiMessage.content)) {
    const combined = aiMessage.content
      .map((block) => {
        if (typeof block === "string") return block;
        if (block && typeof block === "object" && typeof block.text === "string") {
          return block.text;
        }
        return "";
      })
      .join("\n")
      .trim();

    return combined;
  }

  return "";
}
