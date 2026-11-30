import { Router } from "express";

import {
    accuracyChart,
    accuracyPoint,
    evaluationResults,
    evaluationSimulation,
    evaluationSummary,
    executionTimeSummary,
    memorySummary,
    sendEvaluationResponse,
} from "./evaluation.controller.js";
import {
    createRateLimitError,
    initializeEvaluationState,
    isEvaluationError,
} from "./evaluation.service.js";

function createRateLimiter({ max, windowMs }) {
    const now = Date.now;
    let resetAt = 0;
    let used = 0;

    return function limitSimulation(req, res, next) {
        const timestamp = now();
        if (timestamp >= resetAt) {
            resetAt = timestamp + windowMs;
            used = 0;
        }
        if (used >= max) {
            const retryAfterSeconds = Math.ceil((resetAt - timestamp) / 1000);
            res.set("Retry-After", String(retryAfterSeconds));
            return next(createRateLimitError(retryAfterSeconds));
        }
        used += 1;
        return next();
    };
}

function handleEvaluationError(error, req, res, next) {
    if (!isEvaluationError(error) || res.headersSent) return next(error);
    return sendEvaluationResponse(res, { status: error.status, error });
}

export function createEvaluationRouter(env = process.env) {
    const router = Router();
    const state = initializeEvaluationState({ env });
    const simulateRateLimit = createRateLimiter({ max: state.config.rateLimit, windowMs: 60_000 });

    router.use(function attachEvaluationState(req, res, next) {
        res.locals.evaluationState = state;
        next();
    });

    router.get("/evaluation", evaluationSummary);
    router.get("/evaluation/results", evaluationResults);
    router.post("/evaluation/simulate", simulateRateLimit, evaluationSimulation);
    router.get("/accuracy", accuracyChart);
    router.get("/accuracy/:datasetSize", accuracyPoint);
    router.get("/memory", memorySummary);
    router.get("/execution-time", executionTimeSummary);
    router.use(handleEvaluationError);

    return router;
}

export default createEvaluationRouter();
