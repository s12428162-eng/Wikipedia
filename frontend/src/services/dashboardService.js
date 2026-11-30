import { getData } from "./api.js";

// Get dashboard summary
export async function getSummary(range, signal) {
  return await getData("/dashboard/summary", {
    params: { range },
    signal,
  });
}

// Get language statistics
export async function getLanguages(range, signal) {
  return await getData("/dashboard/languages", {
    params: { range },
    signal,
  });
}

// Get bot vs human statistics
export async function getBotHuman(range, signal) {
  return await getData("/dashboard/bot-human", {
    params: { range },
    signal,
  });
}

// Get editing activity
export async function getActivity(range, signal) {
  return await getData("/dashboard/activity", {
    params: { range },
    signal,
  });
}

// Get estimated unique editors
export async function getEditors(range, signal) {
  return await getData("/dashboard/editors", {
    params: { range },
    signal,
  });
}

export const dashboardService = {
  getSummary,
  getLanguages,
  getBotHuman,
  getActivity,
  getEditors,
};

export default dashboardService;