import test from "node:test";
import assert from "node:assert/strict";
import handler from "../api/groq.js";

async function run(body, env = {}) {
  const saved = { fetch: globalThis.fetch, key: process.env.GROQ_API_KEY, model: process.env.GROQ_MODEL };
  let sent;
  process.env.GROQ_API_KEY = "test";
  delete process.env.GROQ_MODEL;
  Object.assign(process.env, env);
  globalThis.fetch = async (url, options) => {
    sent = JSON.parse(options.body);
    return { status: 200, json: async () => ({ choices: [] }) };
  };
  const res = { status(code) { this.code = code; return this; }, json(data) { this.data = data; } };
  try {
    await handler({ method: "POST", body }, res);
  } finally {
    globalThis.fetch = saved.fetch;
    for (const [name, value] of [["GROQ_API_KEY", saved.key], ["GROQ_MODEL", saved.model]]) {
      if (value === undefined) delete process.env[name];
      else process.env[name] = value;
    }
  }
  return { res, sent };
}

test("AWD uses the server's model even when an old page asks for a retired one", async () => {
  const { sent } = await run({ task: "hi", model: "llama-3.3-70b-versatile" });
  assert.equal(sent.model, "openai/gpt-oss-120b");
  assert.equal(sent.reasoning_effort, "low");
});

test("AWD never asks for more than 300 tokens but keeps smaller limits", async () => {
  assert.equal((await run({ task: "hi", max_tokens: 9000 })).sent.max_tokens, 300);
  assert.equal((await run({ task: "hi", max_tokens: 220 })).sent.max_tokens, 220);
  assert.equal((await run({ task: "hi" })).sent.max_tokens, 300);
});

test("GROQ_MODEL switches the model and drops the gpt-oss setting", async () => {
  const { sent } = await run({ task: "hi" }, { GROQ_MODEL: "qwen/qwen3.8-27b" });
  assert.equal(sent.model, "qwen/qwen3.8-27b");
  assert.equal("reasoning_effort" in sent, false);
});
