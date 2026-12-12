import { getData } from "./api";

const HLL_BASE = "/v1/hll";

// ==============================
// Shared Request
// ==============================

async function request(path, { signal, params = {} } = {}) {

    const payload = await getData(
        `${HLL_BASE}${path}`,
        {
            signal,
            params
        }
    );

    if (payload?.success !== true) {

        throw new Error(
            payload?.error?.message ||
            "Failed to retrieve evaluation data."
        );
    }

    if (!Object.hasOwn(payload, "data")) {

        throw new Error(
            "Invalid evaluation API response."
        );
    }

    return payload;
}

// ==============================
// Evaluation Summary
// ==============================

export function getEvaluation(datasetSize, signal) {

    return request("/evaluation", {
        signal,
        params: { datasetSize }
    });
}

// ==============================
// All Evaluation Results
// ==============================

export function getEvaluationResults(datasetSize, signal) {

    return request("/evaluation/results", {
        signal,
        params: { datasetSize }
    });
}

// ==============================
// Accuracy Chart
// ==============================

export function getAccuracy(signal) {

    return request("/accuracy", {
        signal
    });
}

// ==============================
// Accuracy by Dataset Size
// ==============================

export function getAccuracyPoint(datasetSize, signal) {

    return request(
        `/accuracy/${encodeURIComponent(datasetSize)}`,
        { signal }
    );
}

// ==============================
// Memory Comparison
// ==============================

export function getMemory(datasetSize, signal) {

    return request("/memory", {
        signal,
        params: { datasetSize }
    });
}

// ==============================
// Execution Time Comparison
// ==============================

export function getExecutionTime(datasetSize, signal) {

    return request("/execution-time", {
        signal,
        params: { datasetSize }
    });
}