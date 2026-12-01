import {
  getTopArticles,
  searchArticles,
  getArticleTrends,
} from "./articles.service.js";

// GET /api/articles/top
export async function fetchTopArticles(req, res, next) {
  try {
    const result = await getTopArticles(req.query);

    return res.status(200).json(result);
  } catch (error) {
    next(error);
  }
}

// GET /api/articles/search
export async function fetchArticleSearch(req, res, next) {
  try {
    const result = await searchArticles(req.query);

    return res.status(200).json(result);
  } catch (error) {
    next(error);
  }
}

// GET /api/articles/trends
export async function fetchArticleTrends(req, res, next) {
  try {
    const result = await getArticleTrends(req.query);

    return res.status(200).json(result);
  } catch (error) {
    next(error);
  }
}
