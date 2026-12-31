import assert from "node:assert/strict";
import test from "node:test";
import { aiModeUrl, buildPrompt, isUsable, plainName, toDraw } from "../movie-ideas/ideas.js";

const page = (title, description, length = 5000) => ({ title, description, length });

test("keeps ordinary jobs, places and trouble", () => {
  assert.ok(isUsable(page("Restroom attendant", "Cleaner for a public toilet"), "who"));
  assert.ok(isUsable(page("Storm cellar", "Type of underground bunker"), "where"));
  assert.ok(isUsable(page("Divorce party", "Ceremony that celebrates the end of a marriage"), "what"));
});

test("drops places, names, works, stubs and disambiguation pages", () => {
  assert.ok(!isUsable(page("Aburi Botanical Gardens", "Garden in Aburi, Ghana"), "where"));
  assert.ok(!isUsable(page("Meda", "Comune in Lombardy, Italy"), "where"));
  assert.ok(!isUsable(page("Bride", "Topics referred to by the same term"), "what"));
  assert.ok(!isUsable(page("Humbug", "1998 film"), "what"));
  assert.ok(!isUsable(page("Short", "Type of room", 400), "where"));
  assert.ok(!isUsable(page("No description", ""), "what"));
});

test("a who has to be a person, not an activity", () => {
  assert.ok(!isUsable(page("House sitting", "Looking after a home"), "who"));
  assert.ok(isUsable(page("House sitting", "Looking after a home"), "what"));
});

test("cleans up names", () => {
  assert.equal(plainName("Computer (occupation)"), "computer");
  assert.equal(plainName("RSVP"), "RSVP");
});

test("the prompt carries all three draws and survives the trip into the link", () => {
  const draws = {
    who: toDraw(page("Ball boy", "Person who retrieves balls & such")),
    where: toDraw(page("Cry room", "Soundproof room")),
    what: toDraw(page("Lemon pig", "Good luck charm"))
  };
  const prompt = buildPrompt("book", draws);
  for (const text of ["book ideas", "ball boy", "cry room", "lemon pig"]) assert.ok(prompt.includes(text));
  const url = new URL(aiModeUrl(prompt));
  assert.equal(url.searchParams.get("udm"), "50");
  assert.equal(url.searchParams.get("q"), prompt);
});
