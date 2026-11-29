const RANGES = {
  "Last 15 Minutes": { seconds: 15 * 60, windows: 3 },
  "Last Hour": { seconds: 60 * 60, windows: 12 },
  "Last 24 Hours": { seconds: 24 * 60 * 60, windows: 288 },
};

const LANGUAGES = [
  { name: "English", code: "enwiki" },
  { name: "German", code: "dewiki" },
  { name: "French", code: "frwiki" },
  { name: "Spanish", code: "eswiki" },
  { name: "Arabic", code: "arwiki" },
  { name: "Japanese", code: "jawiki" },
];

export function rangeConfig(range) {
  return RANGES[range] || RANGES["Last Hour"];
}

function seeded(n) {
  const x = Math.sin(n) * 10000;
  return x - Math.floor(x);
}

// Distribute integer values without negative counts.
function distribute(total, weights) {
  const weightSum = weights.reduce((sum, w) => sum + w, 0);

  const exact = weights.map((w) => (total * w) / weightSum);
  const values = exact.map(Math.floor);

  const remaining =
    total - values.reduce((sum, value) => sum + value, 0);

  const order = exact
    .map((value, index) => ({
      index,
      fraction: value - values[index],
    }))
    .sort((a, b) => b.fraction - a.fraction);

  for (let i = 0; i < remaining; i++) {
    values[order[i].index]++;
  }

  return values;
}

// Generate consistent mock statistics.
export function mockSummary(range) {
  const cfg = rangeConfig(range);

  const total = Math.round(1200 + cfg.seconds * 0.9);
  const bot = Math.round(total * 0.22);
  const human = total - bot;

  const weights = LANGUAGES.map(
    (_, i) => seeded(i + cfg.seconds) * 0.3 + 0.05
  );

  const languageEdits = distribute(total, weights);

  const langs = LANGUAGES.map((language, i) => ({
    ...language,
    edits: languageEdits[i],
  })).sort((a, b) => b.edits - a.edits);

  const activeLanguages = langs.filter(
    (language) => language.edits > 0
  ).length;

  const editsPerSecond = Number(
    (total / cfg.seconds).toFixed(2)
  );

  // Simulated estimate, not an actual HLL++ result.
  const uniqueEditors = Math.round(total * 0.18);

  return {
    totalEdits: total,
    botEdits: bot,
    humanEdits: human,
    activeLanguages,
    editsPerSecond,
    uniqueEditors,
    languages: langs,
  };
}

// Language statistics.
export function mockLanguages(range) {
  return mockSummary(range).languages;
}

// Bot vs human statistics.
export function mockBotHuman(range) {
  const summary = mockSummary(range);

  return {
    total: summary.totalEdits,
    bot: summary.botEdits,
    human: summary.humanEdits,
  };
}

// Editing activity using 5-minute windows.
export function mockActivity(range) {
  const cfg = rangeConfig(range);
  const summary = mockSummary(range);

  const winSize = 5 * 60;
  const count = cfg.windows;

  const now =
    Math.floor(Date.now() / 1000 / winSize) * winSize;

  const weights = Array.from(
    { length: count },
    (_, i) => 0.5 + seeded(i + cfg.seconds)
  );

  const windowEdits = distribute(
    summary.totalEdits,
    weights
  );

  const windows = windowEdits.map((edits, i) => ({
    timestamp: now - (count - i) * winSize,
    edits,
    editors: Math.min(
      summary.uniqueEditors,
      Math.round(edits * 0.3)
    ),
  }));

  return {
    windows,
    estimatedUniqueEditors: summary.uniqueEditors,
  };
}

// Consistent simulated unique editor estimate.
export function mockEditors(range) {
  return {
    estimatedUniqueEditors:
      mockSummary(range).uniqueEditors,
  };
}

// Available time filters.
export const TIME_RANGES = Object.keys(RANGES);

// Future backend API endpoints.
export const ENDPOINTS = {
  summary: "/api/dashboard/summary",
  languages: "/api/dashboard/languages",
  botHuman: "/api/dashboard/bot-human",
  activity: "/api/dashboard/activity",
  editors: "/api/dashboard/editors",
};