export const PRIMARY_MODEL = "gemini-3.5-flash-lite";
export const FALLBACK_MODEL = "gemini-3.8-flash";

type TextModel = typeof PRIMARY_MODEL | typeof FALLBACK_MODEL;

export function isRateLimitError(error: unknown): boolean {
  if (typeof error !== "object" || error === null) return false;

  if (
    ("status" in error && error.status === 429) ||
    ("statusCode" in error && error.statusCode === 429)
  ) {
    return true;
  }

  const message =
    error instanceof Error
      ? error.message
      : "message" in error && typeof error.message === "string"
        ? error.message
        : "";

  return /RESOURCE_EXHAUSTED|rate[-\s]?limit|quota.{0,30}(?:limit|exceed|exhaust)/i.test(
    message,
  );
}

export async function requestWithModelFallback<T>(
  request: (model: TextModel) => Promise<T>,
): Promise<{ model: TextModel; result: T }> {
  try {
    return {
      model: PRIMARY_MODEL,
      result: await request(PRIMARY_MODEL),
    };
  } catch (error) {
    if (!isRateLimitError(error)) throw error;

    return {
      model: FALLBACK_MODEL,
      result: await request(FALLBACK_MODEL),
    };
  }
}
