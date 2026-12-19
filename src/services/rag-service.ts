import { ai } from "../config/gemini.js";
import { retrieveChunks } from "./retrieval.service.js";

const GENERATION_MODEL = "gemini-3.5-flash";

export async function generateRagAnswer(question: string) {
  // 1. Retrieve relevant document chunks
  const chunks = await retrieveChunks(question, 3);

  if (chunks.length === 0) {
    return {
      answer: "I couldn't find relevant information in the uploaded documents.",
      sources: [],
    };
  }

  // 2. Combine retrieved chunks into context
  const context = chunks
    .map((chunk, index) => {
      return `Source ${index + 1}: ${chunk.source}\n${chunk.content}`;
    })
    .join("\n\n");

  // 3. Create the prompt
  const prompt = `
You are a technical tutor who explains concepts simply.

Answer the user's question using the provided context.

Rules:
- Use the context as your primary source.
- If the answer is not available in the context, clearly say so.
- Explain technical concepts using simple language and analogies.
- Do not invent information or pretend the context contains something it doesn't.

CONTEXT:
${context}

USER QUESTION:
${question}
`;

  // 4. Ask Gemini to generate an answer
  const response = await ai.models.generateContent({
    model: GENERATION_MODEL,
    contents: prompt,
  });

  // 5. Return answer and source information
  return {
    answer: response.text ?? "No answer generated.",
    sources: chunks.map((chunk) => ({
      id: chunk.id,
      source: chunk.source,
      content: chunk.content,
      similarity: chunk.similarity,
    })),
  };
}