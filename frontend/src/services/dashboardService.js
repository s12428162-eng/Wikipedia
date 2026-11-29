import {
  mockSummary,
  mockLanguages,
  mockBotHuman,
  mockActivity,
  mockEditors,
} from "../data/dashboardMock";

// Service layer prepared for future API integration.

export async function getSummary(range, signal) {
  signal?.throwIfAborted();
  return mockSummary(range);
}

export async function getLanguages(range, signal) {
  signal?.throwIfAborted();
  return mockLanguages(range);
}

export async function getBotHuman(range, signal) {
  signal?.throwIfAborted();
  return mockBotHuman(range);
}

export async function getActivity(range, signal) {
  signal?.throwIfAborted();
  return mockActivity(range);
}

export async function getEditors(range, signal) {
  signal?.throwIfAborted();
  return mockEditors(range);
}

export const dashboardService = {
  getSummary,
  getLanguages,
  getBotHuman,
  getActivity,
  getEditors,
};

export default dashboardService;