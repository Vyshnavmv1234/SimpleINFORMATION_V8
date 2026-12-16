export class IncompleteModelResponseError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "IncompleteModelResponseError";
  }
}

export function requireCompleteAnswer(
  status: string,
  answer: string | undefined,
  model: string,
): string {
  if (status !== "completed") {
    throw new IncompleteModelResponseError(
      `Gemini model ${model} returned an incomplete interaction (${status}).`,
    );
  }

  if (!answer?.trim()) {
    throw new IncompleteModelResponseError(
      `Gemini model ${model} returned no text output.`,
    );
  }

  return answer;
}
