import { SOURCES, isUsable, toDraw, buildPrompt, aiModeUrl } from "./ideas.js";

const API = "https://en.wikipedia.org/w/api.php";
const SLOTS = ["who", "where", "what"];
const pools = new Map();
const seen = new Set();
const draws = { who: null, where: null, what: null };
const turn = { who: 0, where: 0, what: 0 };
let kind = "movie";

const $ = (id) => document.getElementById(id);

async function loadCategory(category) {
  const pages = new Map();
  let next = {};
  while (next) {
    const query = new URLSearchParams({
      action: "query", format: "json", formatversion: "2", origin: "*",
      generator: "categorymembers", gcmtitle: `Category:${category}`,
      gcmnamespace: "0", gcmlimit: "500", prop: "description|info", ...next
    });
    const response = await fetch(`${API}?${query}`);
    if (!response.ok) throw new Error(`Wikipedia ${response.status}`);
    const data = await response.json();
    // Details for one page can arrive across several replies.
    for (const page of data.query?.pages || []) {
      pages.set(page.title, { ...pages.get(page.title), ...page });
    }
    next = data.continue || null;
  }
  return [...pages.values()];
}

function pool(category) {
  if (!pools.has(category)) {
    const loading = loadCategory(category);
    loading.catch(() => pools.delete(category));
    pools.set(category, loading);
  }
  return pools.get(category);
}

const pick = (list) => list[Math.floor(Math.random() * list.length)];

async function drawOne(slot) {
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const pages = await pool(pick(SOURCES[slot]));
    const fresh = pages.filter((page) => isUsable(page, slot) && !seen.has(page.title));
    if (fresh.length) {
      const page = pick(fresh);
      seen.add(page.title);
      return toDraw(page);
    }
  }
  throw new Error("Nothing new left to draw");
}

function showPrompt() {
  const ready = SLOTS.every((slot) => draws[slot]);
  const prompt = ready ? buildPrompt(kind, draws) : "";
  $("prompt").textContent = prompt;
  $("copy").disabled = !ready;
  if (ready) $("send").href = aiModeUrl(prompt);
  else $("send").removeAttribute("href");
  $("send").setAttribute("aria-disabled", String(!ready));
}

async function redraw(slots) {
  $("status").textContent = "";
  await Promise.all(slots.map(async (slot) => {
    const mine = ++turn[slot];
    const row = $(slot);
    const before = draws[slot];
    draws[slot] = null;
    row.classList.add("drawing");
    showPrompt();
    try {
      const draw = await drawOne(slot);
      if (mine !== turn[slot]) return;
      draws[slot] = draw;
    } catch (error) {
      if (mine !== turn[slot]) return;
      console.error(error);
      draws[slot] = before;
      $("status").textContent = "Couldn't reach Wikipedia. Check your connection and draw again.";
    }
    row.querySelector(".name").textContent = draws[slot]?.name || "nothing yet";
    row.querySelector(".note").textContent = draws[slot]?.note || "";
    row.classList.remove("drawing");
    showPrompt();
  }));
}

for (const slot of SLOTS) $(slot).addEventListener("click", () => redraw([slot]));
$("draw").addEventListener("click", () => redraw(SLOTS));
$("kinds").addEventListener("change", (event) => {
  kind = event.target.value;
  showPrompt();
});
$("copy").addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText($("prompt").textContent);
    $("status").textContent = "Copied.";
  } catch {
    $("details").open = true;
    $("status").textContent = "Couldn't copy. Select the prompt below instead.";
  }
});

// Browsers can restore an old choice when you come back to the page.
kind = document.querySelector("#kinds input:checked").value;
redraw(SLOTS);
