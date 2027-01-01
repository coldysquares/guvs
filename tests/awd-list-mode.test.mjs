import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const awd = await readFile(new URL("../awd/index.html", import.meta.url), "utf8");
const membrane = await readFile(new URL("../shared/membrane-runtime.js", import.meta.url), "utf8");

test("AWD's rules text does not ban the List option it offers", () => {
  assert.match(awd, /data-shape="list"/);
  const rules = awd.match(/<div class="rules-body">([\s\S]*?)<\/div>/)[1];
  assert.doesNotMatch(rules, /no (bullet )?lists/i);
  assert.match(rules, /Pick List/);
});

test("List mode asks for a numbered list, and the shared rules don't forbid one", () => {
  const list = awd.match(/^\s+list:\s+"(.*)"$/m)[1];
  const base = awd.match(/const BASE_PROMPT =([\s\S]*?);\n/)[1];
  assert.match(list, /numbered list/);
  assert.doesNotMatch(list + base, /no (bullet )?lists/i);
  assert.match(membrane, /list: \{[\s\S]*?numbered list/);
});
