import {
  getDashboardSummary,
  getDashboardLanguages,
  getDashboardBotHuman,
  getDashboardActivity,
  getDashboardEditors,
} from "./dashboard.service.js";

// GET /api/dashboard/summary
export async function fetchDashboardSummary(req, res, next) {
  try {
    const result = await getDashboardSummary(req.query);

    return res.status(200).json(result);
  } catch (error) {
    next(error);
  }
}

// GET /api/dashboard/languages
export async function fetchDashboardLanguages(req, res, next) {
  try {
    const result = await getDashboardLanguages(req.query);

    return res.status(200).json(result);
  } catch (error) {
    next(error);
  }
}

// GET /api/dashboard/bot-human
export async function fetchDashboardBotHuman(req, res, next) {
  try {
    const result = await getDashboardBotHuman(req.query);

    return res.status(200).json(result);
  } catch (error) {
    next(error);
  }
}

// GET /api/dashboard/activity
export async function fetchDashboardActivity(req, res, next) {
  try {
    const result = await getDashboardActivity(req.query);

    return res.status(200).json(result);
  } catch (error) {
    next(error);
  }
}

// GET /api/dashboard/editors
export async function fetchDashboardEditors(req, res, next) {
  try {
    const result = await getDashboardEditors(req.query);

    return res.status(200).json(result);
  } catch (error) {
    next(error);
  }
}