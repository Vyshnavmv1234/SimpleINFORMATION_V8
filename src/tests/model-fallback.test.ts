import assert from "node:assert/strict";
import { test } from "node:test";
import { requireCompleteAnswer } from "../complete-answer.js";
import {
  FALLBACK_MODEL,
  PRIMARY_MODEL,
  isRateLimitError,
  requestWithModelFallback,
} from "../model-fallback.js";
import { limitAnswerWords } from "../limit-answer-words.js";

test("retries with the fallback model after a primary 429", async () => {
  const attemptedModels: string[] = [];

  const response = await requestWithModelFallback(async (model) => {
    attemptedModels.push(model);
    if (model === PRIMARY_MODEL) {
      throw Object.assign(new Error("Too many requests"), { status: 429 });
    }
    return "fallback answer";
  });

  assert.deepEqual(attemptedModels, [PRIMARY_MODEL, FALLBACK_MODEL]);
  assert.deepEqual(response, {
    model: FALLBACK_MODEL,
    result: "fallback answer",
  });
});

test("does not retry non-quota failures", async () => {
  const attemptedModels: string[] = [];

  await assert.rejects(
    requestWithModelFallback(async (model) => {
      attemptedModels.push(model);
      throw new Error("Invalid API key");
    }),
    /Invalid API key/,
  );

  assert.deepEqual(attemptedModels, [PRIMARY_MODEL]);
});

test("recognizes quota errors reported by API message", () => {
  assert.equal(
    isRateLimitError(new Error("RESOURCE_EXHAUSTED: quota exceeded")),
    true,
  );
  assert.equal(isRateLimitError(new Error("Invalid API key")), false);
});

test("caps generated answers at 200 words", () => {
  const longAnswer = Array.from({ length: 205 }, (_, index) => `word${index}`).join(
    " ",
  );
  const limitedAnswer = limitAnswerWords(longAnswer);
  const words = limitedAnswer.split(/\s+/);

  assert.equal(words.length, 200);
  assert.equal(words[199], "word199…");
});

test("preserves answers within the word limit", () => {
  const answer = "A concise answer.";
  assert.equal(limitAnswerWords(answer), answer);
});

test("rejects incomplete model output instead of returning a partial answer", () => {
  assert.throws(
    () =>
      requireCompleteAnswer(
        "incomplete",
        "A prime number is a whole number greater",
        PRIMARY_MODEL,
      ),
    /incomplete interaction/,
  );
});
