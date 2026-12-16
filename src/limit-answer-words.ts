const MAX_ANSWER_WORDS = 200;

export function limitAnswerWords(answer: string): string {
  const trimmedAnswer = answer.trim();
  const words = trimmedAnswer.split(/\s+/);

  if (!trimmedAnswer || words.length <= MAX_ANSWER_WORDS) {
    return trimmedAnswer;
  }

  const truncatedAnswer = words
    .slice(0, MAX_ANSWER_WORDS)
    .join(" ")
    .replace(/[.,;:!?]+$/, "");

  return `${truncatedAnswer}…`;
}
