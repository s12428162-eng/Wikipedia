
import {
  getLiveEvents,
  getLiveStatus,
} from "./live.service.js";

// GET /api/live/events
export async function fetchLiveEvents(req, res, next) {
  try {
    const result = await getLiveEvents(req.query);

    return res.status(200).json(result);
  } catch (error) {
    next(error);
  }
}

// GET /api/live/status
export async function fetchLiveStatus(req, res, next) {
  try {
    const result = await getLiveStatus();

    return res.status(200).json(result);
  } catch (error) {
    next(error);
  }
}
