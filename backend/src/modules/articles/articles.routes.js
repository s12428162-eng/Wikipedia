import express from "express";

import {
  fetchTopArticles,
  fetchArticleSearch,
  fetchArticleTrends,
} from "./articles.controller.js";

const router = express.Router();

router.get("/top", fetchTopArticles);
router.get("/search", fetchArticleSearch);
router.get("/trends", fetchArticleTrends);

export default router;
