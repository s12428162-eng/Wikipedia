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
    initializeEvaluationState,
    isEvaluationError,
} from "./evaluation.service.js";

// ==============================
// Error Handling
// ==============================

function handleEvaluationError(error, req, res, next) {

    if (res.headersSent) {
        return next(error);
    }

    if (isEvaluationError(error)) {

        return sendEvaluationResponse(res, {
            status: error.status,
            error
        });
    }

    console.error("HLL Evaluation Error:", error);

    return sendEvaluationResponse(res, {
        status: 500,
        error: {
            code: "EVALUATION_INTERNAL_ERROR",
            message: "Unable to retrieve evaluation results."
        }
    });
}

// ==============================
// Evaluation Router
// ==============================

export function createEvaluationRouter(env = process.env) {

    const router = Router();

    const state = initializeEvaluationState({ env });

    router.use((req, res, next) => {

        res.locals.evaluationState = state;

        next();
    });

    // Evaluation Summary
    router.get("/evaluation", evaluationSummary);

    // All Evaluation Results
    router.get("/evaluation/results", evaluationResults);

    // Disabled Mock Simulation
    router.post("/evaluation/simulate", evaluationSimulation);

    // Accuracy Chart
    router.get("/accuracy", accuracyChart);

    // Accuracy by Dataset Size
    router.get("/accuracy/:datasetSize", accuracyPoint);

    // Memory Comparison
    router.get("/memory", memorySummary);

    // Execution Time Comparison
    router.get("/execution-time", executionTimeSummary);

    // Error Handler
    router.use(handleEvaluationError);

    return router;
}

export default createEvaluationRouter();