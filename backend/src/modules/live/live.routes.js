
import express from "express";

import {
  fetchLiveEvents,
  fetchLiveStatus,
} from "./live.controller.js";

const router = express.Router();

// Get live events with search and filters
router.get("/events", fetchLiveEvents);

// Get stream status and statistics
router.get("/status", fetchLiveStatus);

export default router;
