import { pool } from "../config/database.js";
import { generateEmbedding } from "./embedding.service.js";

interface RetrievedChunk {
  id: number;
  content: string;
  source: string;
  similarity: number;
}

export async function retrieveChunks(
  question: string,
  limit: number = 3
): Promise<RetrievedChunk[]> {

  // 1. Generate embedding for the user's question
  const embedding = await generateEmbedding(
    question,
    "RETRIEVAL_QUERY"
  );

  // 2. Convert embedding to PostgreSQL vector format
  const vectorString = `[${embedding.join(",")}]`;

  // 3. Find the most similar stored chunks
  const result = await pool.query(
    `
      SELECT
        id,
        content,
        source,
        1 - (embedding <=> $1::vector) AS similarity
      FROM document_chunks
      WHERE embedding IS NOT NULL
      ORDER BY embedding <=> $1::vector
      LIMIT $2
    `,
    [vectorString, limit]
  );

  return result.rows;
}