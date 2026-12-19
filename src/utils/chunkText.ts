
export function chunkText(
  text: string,
  chunkSize: number = 500,
  overlap: number = 100
): string[] {

  if (
    chunkSize <= 0 ||
    overlap < 0 ||
    overlap >= chunkSize
  ) {
    throw new Error("Invalid chunk size or overlap");
  }

  const chunks: string[] = [];

  let start = 0;

  while (start < text.length) {

    const end = Math.min(
      start + chunkSize,
      text.length
    );

    const chunk = text.slice(start, end).trim();

    if (chunk.length > 0) {
      chunks.push(chunk);
    }

    start += chunkSize - overlap;
  }

  return chunks;
}
