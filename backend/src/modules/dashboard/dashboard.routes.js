import express from "express";

import {
  fetchDashboardSummary,
  fetchDashboardLanguages,
  fetchDashboardBotHuman,
  fetchDashboardActivity,
  fetchDashboardEditors,
} from "./dashboard.controller.js";

const router = express.Router();

// Get dashboard summary
router.get("/summary", fetchDashboardSummary);

// Get language statistics
router.get("/languages", fetchDashboardLanguages);

// Get bot vs human statistics
router.get("/bot-human", fetchDashboardBotHuman);

// Get editing activity
router.get("/activity", fetchDashboardActivity);

// Get estimated unique editors
router.get("/editors", fetchDashboardEditors);

export default router;