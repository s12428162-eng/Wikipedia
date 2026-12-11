import { articles, defaultWindow, windows } from "../../data/mockArticles.js";

const MAX_LIMIT = 100;

function requestError(message, statusCode = 400) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

function readText(value, name) {
  if (typeof value !== "string") {
    throw requestError(`Invalid ${name}`);
  }

  return value.trim().toLowerCase();
}

function readInteger(value, name, min, max) {
  const number = typeof value === "string" && /^\d+$/.test(value.trim())
    ? Number(value)
    : NaN;

  if (!Number.isInteger(number) || number < min || number > max) {
    throw requestError(`Invalid ${name}: expected an integer from ${min} to ${max}`);
  }

  return number;
}

function readWiki(value = "") {
  const wiki = readText(value, "wiki");
  return wiki === "all" ? "" : wiki;
}

function getRankedArticles(query, search, defaultLimit) {
  const wiki = readWiki(query.wiki);
  const windowIndex = readInteger(query.window ?? String(defaultWindow), "window", 0, windows.length - 1);
  const limit = readInteger(query.limit ?? String(defaultLimit), "limit", 1, MAX_LIMIT);
  const matches = articles.filter((article) =>
    (!wiki || article.wiki === wiki) && article.title.toLowerCase().includes(search)
  );

  const ranked = matches
    .map(({ title, wiki, chartTitle, edits }) => ({ title, wiki, chartTitle, total: edits[windowIndex] }))
    .sort((a, b) => b.total - a.total || a.title.localeCompare(b.title));

  const totalEditsFor = (index) => {
    if (wiki || search) {
      return matches.reduce((sum, article) => sum + article.edits[index], 0);
    }

    return windows[index].total;
  };

  const { start, end } = windows[windowIndex];

  return {
    articles: ranked.slice(0, limit).map((article, index) => ({ ...article, rank: index + 1 })),
    total: matches.length,
    window: { index: windowIndex, start, end },
    totalEdits: totalEditsFor(windowIndex),
    previousTotalEdits: windowIndex > 0 ? totalEditsFor(windowIndex - 1) : null,
  };
}

export async function getTopArticles(query = {}) {
  return getRankedArticles(query, "", 10);
}

export async function searchArticles(query = {}) {
  const search = readText(query.search ?? "", "search");
  return getRankedArticles(query, search, MAX_LIMIT);
}

export async function getArticleTrends(query = {}) {
  const title = readText(query.title ?? "", "title");
  const wiki = readWiki(query.wiki);

  if (!title) {
    throw requestError("Article title is required");
  }

  const matches = articles.filter((article) =>
    article.title.toLowerCase() === title && (!wiki || article.wiki === wiki)
  );

  if (matches.length === 0) {
    throw requestError("Article not found", 404);
  }

  if (matches.length > 1) {
    throw requestError("Wiki is required for this article title");
  }

  const [article] = matches;

  return {
    title: article.title,
    wiki: article.wiki,
    points: windows.map(({ start, end }, index) => ({ start, end, edits: article.edits[index] })),
  };
}
