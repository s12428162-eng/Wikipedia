import {
  mockSummary,
  mockLanguages,
  mockBotHuman,
  mockActivity,
  mockEditors,
  TIME_RANGES,
} from "../../data/mockDashboard.js";

// Validate selected time range
function validateRange(range = "Last Hour") {
  if (!TIME_RANGES.includes(range)) {
    const error = new Error("Invalid time range");
    error.status = 400;
    error.statusCode = 400;
    throw error;
  }

  return range;
}

// Get dashboard summary
export async function getDashboardSummary(query = {}) {
  const range = validateRange(query.range);

  return mockSummary(range);
}

// Get language statistics
export async function getDashboardLanguages(query = {}) {
  const range = validateRange(query.range);

  return mockLanguages(range);
}

// Get bot vs human statistics
export async function getDashboardBotHuman(query = {}) {
  const range = validateRange(query.range);

  return mockBotHuman(range);
}

// Get editing activity
export async function getDashboardActivity(query = {}) {
  const range = validateRange(query.range);

  return mockActivity(range);
}

// Get estimated unique editors
export async function getDashboardEditors(query = {}) {
  const range = validateRange(query.range);

  return mockEditors(range);
}