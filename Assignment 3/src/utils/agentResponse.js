function extractTextFromMessage(message) {
  if (!message) return "";
  if (typeof message.text === "string" && message.text.trim()) {
    return message.text.trim();
  }
  if (typeof message.content === "string") {
    return message.content.trim();
  }
  if (Array.isArray(message.content)) {
    return message.content
      .map((part) => (typeof part === "string" ? part : part?.text || ""))
      .join("\n")
      .trim();
  }
  return "";
}

function isAiMessage(message) {
  if (!message) return false;
  if (typeof message._getType === "function") return message._getType() === "ai";
  if (message.type === "ai" || message.role === "assistant") return true;
  return message.constructor?.name === "AIMessage" || message.constructor?.name === "AIMessageChunk";
}

/**
 * Extracts only the final AI textual message from an agent invocation result.
 */
export function extractFinalAgentText(agentResult) {
  const messages = agentResult?.messages;
  if (!Array.isArray(messages) || messages.length === 0) {
    return "";
  }

  for (let i = messages.length - 1; i >= 0; i -= 1) {
    const msg = messages[i];
    if (!isAiMessage(msg)) continue;
    const text = extractTextFromMessage(msg);
    if (text) return text;
  }

  return "";
}

/**
 * Creates a LangChain callback handler that logs real tool executions to the terminal.
 */
export function createToolExecutionLogger(prefix = "[CareerAgent]") {
  return {
    handleToolStart(tool, input) {
      const toolName = tool?.name || tool?.id?.at?.(-1) || "unknown_tool";
      console.log(`${prefix} Tool started: ${toolName} | input: ${input}`);
    },
    handleToolEnd(output) {
      const preview = typeof output === "string" ? output.slice(0, 180) : JSON.stringify(output)?.slice(0, 180);
      console.log(`${prefix} Tool finished | preview: ${preview}`);
    },
    handleToolError(err) {
      console.error(`${prefix} Tool error: ${err?.message || "Unknown tool error"}`);
    },
  };
}
