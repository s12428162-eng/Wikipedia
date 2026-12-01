import axios from 'axios';

const articlesApi = axios.create({ baseURL: '/api/articles' });

async function getArticlesData(path, params, signal) {
  const { data } = await articlesApi.get(path, { params, signal });
  return data;
}

export function getTopArticles(params, signal) {
  return getArticlesData('/top', params, signal);
}

export function searchArticles(params, signal) {
  return getArticlesData('/search', params, signal);
}

export function getArticleTrends(params, signal) {
  return getArticlesData('/trends', params, signal);
}
