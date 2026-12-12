import { getDashboardWindows } from "../../config/database.js";

const RANGES = {
  "Last 15 Minutes": 900,
  "Last Hour": 3600,
  "Last 24 Hours": 86400,
};

function validateRange(range = "Last Hour") {
  if (!Object.hasOwn(RANGES, range)) {
    const error = new Error("Invalid time range");
    error.statusCode = 400;
    throw error;
  }

  return RANGES[range];
}

function languageName(language, code) {
  try {
    return new Intl.DisplayNames(["en"], {
      type: "language",
    }).of(language) || code;
  } catch {
    return code;
  }
}

async function readDashboard(query = {}) {
  const seconds = validateRange(query.range);
  const collection = getDashboardWindows();

  const latest = await collection.findOne(
    { code: null },
    { sort: { windowEnd: -1 } }
  );

  const end = latest ? new Date(latest.windowEnd) : null;
  const start = end
    ? new Date(end.getTime() - seconds * 1000)
    : null;

  const rows = end
    ? await collection.find({
        windowStart: { $gte: start, $lt: end },
      }).toArray()
    : [];

  const overall = rows.filter((row) => row.code == null);
  const languageRows = rows.filter((row) => row.code != null);

  const totalEdits = overall.reduce(
    (sum, row) => sum + Number(row.totalEdits), 0
  );

  const botEdits = overall.reduce(
    (sum, row) => sum + Number(row.botEdits), 0
  );

  const humanEdits = overall.reduce(
    (sum, row) => sum + Number(row.humanEdits), 0
  );

  const languageMap = new Map();

  for (const row of languageRows) {
    const current = languageMap.get(row.code) || {
      name: languageName(row.language, row.code),
      code: row.code,
      edits: 0,
    };

    current.edits += Number(row.edits);
    languageMap.set(row.code, current);
  }

  const languages = [...languageMap.values()]
    .sort((a, b) => b.edits - a.edits);

    const uniqueEditors =
  latest?.estimatedUniqueEditors == null
    ? null
    : Number(latest.estimatedUniqueEditors);

  const summary = {
    totalEdits,
    botEdits,
    humanEdits,
    unknownEditorEdits: totalEdits - botEdits - humanEdits,
    activeLanguages: languages.filter(l => l.edits > 0).length,
    editsPerSecond: Number((totalEdits / seconds).toFixed(2)),
    uniqueEditors,
uniqueEditorsWindowStart: latest?.windowStart ?? null,
uniqueEditorsWindowEnd: latest?.windowEnd ?? null,
    languages,
    source: "mongodb",
    rangeStart: start,
    rangeEnd: end,
  };

  const windows = overall.map((row) => ({
    timestamp: Number(row.timestamp),
    edits: Number(row.edits),
    editors: row.estimatedUniqueEditors == null
  ? null
  : Number(row.estimatedUniqueEditors),
  })).sort((a, b) => a.timestamp - b.timestamp);

  return { summary, languages, windows };
}

export async function getDashboardSummary(query = {}) {
  return (await readDashboard(query)).summary;
}

export async function getDashboardLanguages(query = {}) {
  return (await readDashboard(query)).languages;
}

export async function getDashboardBotHuman(query = {}) {
  const { summary } = await readDashboard(query);

  return {
    total: summary.totalEdits,
    bot: summary.botEdits,
    human: summary.humanEdits,
    unknown: summary.unknownEditorEdits,
  };
}

export async function getDashboardActivity(query = {}) {
  const { windows, summary } = await readDashboard(query);

  return {
    windows,
    estimatedUniqueEditors: summary.uniqueEditors,
  };
}

export async function getDashboardEditors(query = {}) {
  const { summary } = await readDashboard(query);

  return {
    estimatedUniqueEditors: summary.uniqueEditors,
    windowStart: summary.uniqueEditorsWindowStart,
    windowEnd: summary.uniqueEditorsWindowEnd,
  };
}