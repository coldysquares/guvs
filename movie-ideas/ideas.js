// Pure helpers: where the draws come from, what gets thrown out, and the prompt.

// Each draw picks one of these Wikipedia categories, then one page inside it.
export const SOURCES = {
  who: [
    "Service occupations",
    "Personal care and service occupations",
    "Entertainment occupations",
    "Transport occupations",
    "Sales occupations",
    "Cleaning and maintenance occupations",
    "Protective service occupations",
    "Animal care occupations",
    "Sports occupations and roles",
    "Office and administrative support occupations",
    "Industrial occupations",
    "Obsolete occupations"
  ],
  where: [
    "Rooms",
    "Rooms",
    "Retail formats",
    "Tourist accommodations",
    "Buildings and structures by type",
    "Building types"
  ],
  // Trouble, dumb objects, food and strange ideas, so a plot can start from any of them.
  what: [
    "Parties",
    "Confidence tricks",
    "Practical jokes",
    "Superstitions",
    "Theft",
    "Novelty items",
    "Vending machines",
    "Hobbies",
    "Interpersonal conflict",
    "Etiquette",
    "Circus skills",
    "Sandwiches",
    "Cuts of pork",
    "Condiments",
    "Nostalgia",
    "Parapsychology",
    "Silence",
    "Luck",
    "Memory biases",
    "Taboo",
    "Habits",
    "Popular psychology",
    "Persuasion techniques",
    "Error",
    "Social phenomena"
  ]
};

export const KINDS = {
  movie: "movie ideas",
  show: "TV show ideas",
  book: "book ideas",
  plot: "plots"
};

const NOT_A_THING = /\b(born|died|company|companies|corporation|manufacturer|brand|organi[sz]ation|association|agency|website|platform|magazine|newspaper|journal|film|movie|album|song|single|novel|book|story|episode|series|television|tv|radio|video game|documentary|character|fictional|law|legislation|convention|scandal|village|town|city|county|district|province|municipality|comune|commune|surname|given name|disambiguation|topics referred|wikimedia|museum|festival|award|charity|foundation|theory|scale|study)\b/i;
const FROM_SOMEWHERE = /\b(american|british|english|scottish|welsh|irish|canadian|australian|indian|pakistani|chinese|japanese|korean|vietnamese|thai|indonesian|filipino|philippine|malaysian|french|german|italian|spanish|portuguese|dutch|belgian|swiss|austrian|swedish|norwegian|danish|finnish|polish|czech|hungarian|romanian|bulgarian|greek|turkish|russian|ukrainian|serbian|croatian|iranian|persian|israeli|egyptian|nigerian|kenyan|ghanaian|south african|ethiopian|brazilian|mexican|roman|byzantine|ottoman|medieval|ancient|bengali|tamil|hindu|islamic|jewish|slavic|soviet|tibetan|inca|biblical)\b/i;
const LEAVE_OUT = /\b(slaves?|slavery|harem|abuse|rape|sex|sexual|porn\w*|suicide|groping|torture|execution|scientology|castrato|shootings?|terror\w*|nazi\w*|genocide|fascism|deaths|heat stroke)\b/i;
const DRY = /\b(management|engineering|administration|outsourcing|materiel|bureau|format|life cycle|e-commerce|self-service|service|occupation|obsolescence|structure|building|concept)$/i;
// Wikipedia files some activities and businesses under jobs.
const NOT_A_PERSON = /(ing|sales|store|salon|centre|center|camp|staff|crew|dance|fancy|retinue|infantry|delivery|cosmetology|prevention|therapy|quarters|mercery|ironmongery|brokerage)$/i;

export function plainName(title) {
  const name = title.replace(/\s*\([^)]*\)/g, "").trim();
  return name
    .split(/\s+/)
    .map((word) => (/^[A-Z][a-z]/.test(word) ? word[0].toLowerCase() + word.slice(1) : word))
    .join(" ");
}

export function isUsable(page, slot) {
  const title = page.title || "";
  const description = (page.description || "").trim();
  if (!description || (page.length || 0) < 2500) return false;
  if (/^(list|lists|index|history|outline|glossary) /i.test(title)) return false;
  if (/[\d,:;!?&/]/.test(title)) return false;
  const name = title.replace(/\s*\([^)]*\)/g, "").trim();
  const words = name.split(/\s+/);
  if (words.length > 4) return false;
  // A capital after the first word means a proper name.
  if (words.slice(1).some((word) => /^[A-Z]/.test(word))) return false;
  if (/\d/.test(description) || /\b(in|of|from) (?!the\b)[A-Z]/.test(description)) return false;
  if (NOT_A_THING.test(description)) return false;
  // Foreign jobs and buildings are mostly names nobody can picture. A foreign What is often funny.
  if (slot !== "what" && FROM_SOMEWHERE.test(description)) return false;
  if (LEAVE_OUT.test(`${name} ${description}`) || DRY.test(name)) return false;
  if (slot === "who" && NOT_A_PERSON.test(name)) return false;
  return true;
}

export function toDraw(page) {
  return { name: plainName(page.title), note: page.description.trim() };
}

export function buildPrompt(kind, draws) {
  const line = (label, draw) => `${label}: ${draw.name} (${draw.note})`;
  return [
    `Give me 3 very different ${KINDS[kind] || KINDS.movie}. Each one has to use all three of these:`,
    [line("Who", draws.who), line("Where", draws.where), line("What", draws.what)].join("\n"),
    "For each one: a title, what happens in a few sentences, and how it ends.",
    "Let the What drive the plot, and go as strange as you like. The people should want something, actually meet, and get in each other's way. Don't fall back on a hidden history, a lost science or a conspiracy to join everything up."
  ].join("\n\n");
}

export function aiModeUrl(prompt) {
  return `https://www.google.com/search?udm=50&q=${encodeURIComponent(prompt)}`;
}
