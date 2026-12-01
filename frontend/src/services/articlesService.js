import { getData } from './api.js';

export function getTopArticles(params, signal) {
  return getData('/articles/top', { params, signal });
}

export function searchArticles(params, signal) {
  return getData('/articles/search', { params, signal });
}

export function getArticleTrends(params, signal) {
  return getData('/articles/trends', { params, signal });
}
