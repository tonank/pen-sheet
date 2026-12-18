// Exercise the live adapter with an in-process provider double. No HTTP or paid calls.
import assert from "node:assert/strict";

process.env.OPENAI_API_KEY = "fixture-only";
process.argv = [process.execPath, "run.mjs", "--live", "--provider", "openai", "--profile", "adult",
  "--model", "fixture-author", "--reviewer", "fixture-reviewer"];
const replies = [
  { question: "What is 12 plus 6?", key: 8765 }, // deliberately bad private key
  { answer: 18, unclear: "" },
  { answer: 18, control: "Type", unclear: "" },
  { questions: [{ id: "q1", verdict: "correct", comment: "OK" }] },
  { ease: 4, friction: "", gradingConcern: "" },
];
let calls = 0;
globalThis.fetch = async (url, opts) => {
  const request = JSON.parse(opts.body);
  const blocks = request.messages[0].content;
  const prompt = blocks.filter(b => b.type === "text").map(b => b.text).join(" ");
  assert.equal(request.model, calls === 1 ? "fixture-reviewer" : "fixture-author");
  assert.equal(blocks.filter(b => b.type === "image_url").length, [0, 1, 1, 1, 2][calls]);
  assert(!prompt.includes("8765"));
  if (calls === 3) assert.match(prompt, /Typed on the paper.*18/);
  return Response.json({ choices: [{ message: { content: JSON.stringify(replies[calls++]) } }] });
};
const { results } = await import("../learners/run.mjs");
assert.equal(calls, replies.length);
assert.deepEqual(results[0].issues, ["key-disputed"]);
calls = 0;
replies[0].key = replies[1].answer = 19;
replies[3].questions[0].verdict = "banana";
const invalid = await import("../learners/run.mjs?invalid");
assert.match(invalid.results[0].error, /Invalid grader verdict/);
assert.equal(process.exitCode, 1);
process.exitCode = 0;
calls = 0;
replies[3] = { grades: { q1: { readUnsure: true } } };
const uncertain = await import("../learners/run.mjs?uncertain");
assert.deepEqual(uncertain.results[0].issues, ["unscored"]);
console.log("LEARNER_ADAPTER_OK");
