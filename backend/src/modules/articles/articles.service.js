import { getArticleStats } from "../../config/database.js";

const MAX_LIMIT = 100;
const WINDOW_FORMAT = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/;

function requestError(message, statusCode = 400) {
  return Object.assign(new Error(message), { statusCode });
}

function readText(value, name) {
  if (typeof value !== "string") throw requestError(`Invalid ${name}`);
  return value.trim();
}

function readWiki(value = "") {
  const wiki = readText(value, "wiki").toLowerCase();
  return wiki === "all" ? "" : wiki;
}

function readLimit(value, defaultLimit) {
  const limit = typeof value === "string" && /^\d+$/.test(value.trim()) ? Number(value) : NaN;
  if (value === undefined) return defaultLimit;
  if (!Number.isInteger(limit) || limit < 1 || limit > MAX_LIMIT) {
    throw requestError(`Invalid limit: expected an integer from 1 to ${MAX_LIMIT}`);
  }
  return limit;
}

function titlePattern(value, exact = false) {
  const escaped = value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(exact ? `^${escaped}$` : escaped, "i");
}

async function getWindows(collection) {
  const windows = await collection.aggregate([
    { $group: { _id: "$windowStart", end: { $max: "$windowEnd" } } },
    { $sort: { _id: 1 } },
  ]).toArray();
  return windows.map(({ _id, end }, index) => ({ index, start: _id.toISOString(), end: end.toISOString() }));
}

function selectWindow(windows, value) {
  if (value === undefined) return windows.at(-1) ?? null;
  const key = readText(value, "window");
  if (/^\d+$/.test(key) && windows[Number(key)]) return windows[Number(key)];
  if (WINDOW_FORMAT.test(key)) {
    const window = windows.find(({ start }) => start === key);
    if (window) return window;
  }
  throw requestError("Invalid window: select an available time window");
}

async function getRankedArticles(query, search, defaultLimit) {
  const wiki = readWiki(query.wiki);
  const limit = readLimit(query.limit, defaultLimit);
  const collection = getArticleStats();
  const [windows, wikis] = await Promise.all([getWindows(collection), collection.distinct("wiki")]);
  wikis.sort();

  const window = selectWindow(windows, query.window);
  if (!window) {
    return { articles: [], total: 0, window, totalEdits: 0, previousTotalEdits: null, windows, wikis };
  }

  const previous = windows[window.index - 1];
  const start = new Date(window.start);
  const starts = previous ? [start, new Date(previous.start)] : [start];
  const match = { windowStart: { $in: starts } };
  if (wiki) match.wiki = wiki;
  if (search) match.title = titlePattern(search);

  const [{ rows, totals }] = await collection.aggregate([
    { $match: match },
    { $facet: {
      rows: [
        { $match: { windowStart: start } },
        { $sort: { edits: -1, title: 1, wiki: 1 } },
        { $limit: limit },
        { $project: { _id: 0, title: 1, wiki: 1, total: "$edits" } },
      ],
      totals: [
        { $group: { _id: "$windowStart", articles: { $sum: 1 }, edits: { $sum: "$edits" } } },
      ],
    } },
  ]).toArray();
  const byStart = new Map(totals.map(({ _id, ...counts }) => [_id.toISOString(), counts]));
  const counts = byStart.get(window.start);

  return {
    articles: rows.map((row, index) => ({ ...row, chartTitle: row.title, rank: index + 1 })),
    total: counts?.articles ?? 0,
    window,
    totalEdits: counts?.edits ?? 0,
    previousTotalEdits: previous ? (byStart.get(previous.start)?.edits ?? 0) : null,
    windows,
    wikis,
  };
}

export function getTopArticles(query = {}) {
  return getRankedArticles(query, "", 10);
}

export function searchArticles(query = {}) {
  const search = readText(query.search ?? "", "search");
  return getRankedArticles(query, search, MAX_LIMIT);
}

export async function getArticleTrends(query = {}) {
  const title = readText(query.title ?? "", "title");
  const wiki = readWiki(query.wiki);
  if (!title) throw requestError("Article title is required");

  const collection = getArticleStats();
  const match = { title: titlePattern(title, true) };
  if (wiki) match.wiki = wiki;
  const [windows, matches] = await Promise.all([
    getWindows(collection),
    collection.aggregate([
      { $match: match },
      { $group: {
        _id: { wiki: "$wiki", title: "$title" },
        points: { $push: { start: "$windowStart", edits: "$edits" } },
      } },
      { $limit: 2 },
    ]).toArray(),
  ]);

  if (matches.length === 0) throw requestError("Article not found", 404);
  if (matches.length > 1) {
    throw requestError("Multiple matches. Provide the wiki and exact article title.");
  }
  const [article] = matches;
  const editsByStart = new Map(article.points.map(({ start, edits }) => [start.toISOString(), edits]));
  return {
    ...article._id,
    points: windows.map(({ start, end }) => ({ start, end, edits: editsByStart.get(start) ?? 0 })),
  };
}
