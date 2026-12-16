
import { Router, Request, Response } from "express";
import { ai } from "../config/gemini.js";
import {
  IncompleteModelResponseError,
  requireCompleteAnswer,
} from "../complete-answer.js";
import {
  FALLBACK_MODEL,
  isRateLimitError,
  requestWithModelFallback,
} from "../model-fallback.js";
import { limitAnswerWords } from "../limit-answer-words.js";

const router = Router();

router.post("/", async (req: Request, res: Response) => {
  try {
    const { question } = req.body as { question?: unknown };

    if (typeof question !== "string" || !question.trim()) {
      return res.status(400).json({
        success: false,
        message: "Please provide a question.",
      });
    }

    const { model, result: interaction } = await requestWithModelFallback(
      (model) =>
        ai.interactions.create({
          model,
          store: false,
          system_instruction:
            "You are a warm, friendly technical teacher. Explain concepts to a curious beginner using plain, conversational language. Answer the question directly, then add a short explanation and one useful analogy or practical example when it helps. Define unavoidable jargon. Use short paragraphs or a few bullets. Aim for 80–150 words and never exceed 200 words. Skip filler and long introductions. Use complete sentences and finish with a conclusive final sentence.",
          generation_config: {
            thinking_level: "minimal",
            max_output_tokens: 768,
          },
          input: question.trim(),
        }),
    );

    if (model === FALLBACK_MODEL) {
      console.warn(`Primary model rate-limited; used fallback model ${model}.`);
    }

    const answer = requireCompleteAnswer(
      interaction.status,
      interaction.output_text,
      model,
    );

    return res.status(200).json({
      success: true,
      answer: limitAnswerWords(answer),
      model,
      fallback: model === FALLBACK_MODEL,
    });

  } catch (error) {
    console.error("Gemini API error:", error);

    if (error instanceof IncompleteModelResponseError) {
      return res.status(502).json({
        success: false,
        message: "Gemini returned an incomplete answer. Please try again.",
      });
    }

    if (isRateLimitError(error)) {
      return res.status(429).json({
        success: false,
        message:
          "Gemini rate limits are exhausted for both text models. Wait for quota to reset, then try again.",
      });
    }

    return res.status(500).json({
      success: false,
      message: "Something went wrong while generating the explanation.",
    });
  }
});

export default router;
