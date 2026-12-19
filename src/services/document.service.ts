import { pool } from "../config/database.js";
import { generateEmbedding } from "./embedding.service.js";

export async function storeChunks(
  chunks: string[],
  source: string
): Promise<void> {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    for (const chunk of chunks) {
      // 1. Generate embedding for this chunk
      const embedding = await generateEmbedding(
        chunk,
        "RETRIEVAL_DOCUMENT"
      );

      // 2. Convert the vector into PostgreSQL-compatible text
      const vectorString = `[${embedding.join(",")}]`;

      // 3. Store chunk and its embedding
      await client.query(
        `INSERT INTO document_chunks (content, embedding, source)
         VALUES ($1, $2::vector, $3)`,
        [chunk, vectorString, source]
      );
    }

    await client.query("COMMIT");

    console.log(`${chunks.length} chunks stored successfully!`);
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}