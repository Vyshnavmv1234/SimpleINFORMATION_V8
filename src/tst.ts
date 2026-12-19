import "dotenv/config";
import { generateRagAnswer } from "./services/rag-service.js";
import { pool } from "./config/database.js";

async function testRag() {
  try {
    const question =
      "How can a function remember variables after its outer function finishes?";

    const result = await generateRagAnswer(question);

    console.log("\nQUESTION:");
    console.log(question);

    console.log("\nGENERATED ANSWER:");
    console.log(result.answer);

    console.log("\nSOURCES:");
    console.log(result.sources);
  } catch (error) {
    console.error("RAG failed:", error);
  } finally {
    await pool.end();
  }
}

testRag();