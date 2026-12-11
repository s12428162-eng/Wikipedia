import {
    createValidationError,
    getAccuracyChart,
    getAccuracyPoint,
    getEvaluationResults,
    getEvaluationSummary,
    getExecutionTimeSummary,
    getMemorySummary,
    simulateEvaluation,
} from "./evaluation.service.js";

// ==============================
// API Response
// ==============================

export function sendEvaluationResponse(
    response,
    { status = 200, data, meta, error }
) {
    const body = error
        ? {
            success: false,
            error: {
                code: error.code,
                message: error.message,
                details: error.details
            }
        }
        : {
            success: true,
            data,
            meta
        };

    return response.status(status).json(body);
}

// ==============================
// Helpers
// ==============================

function round(value, digits = 2) {

    if (value == null || !Number.isFinite(value)) {
        return null;
    }

    return Number(value.toFixed(digits));
}

function requireSize(datasetSize, allowedSizes) {

    if (!allowedSizes.includes(datasetSize)) {
        throw createValidationError(
            "datasetSize must be an allowed size.",
            {
                field: "datasetSize",
                allowedSizes
            }
        );
    }

    return datasetSize;
}

function querySize(value, { defaultSize, allowedSizes }) {

    if (value === undefined) {
        return defaultSize;
    }

    const size =
        typeof value === "string" && /^\d+$/.test(value)
            ? Number(value)
            : NaN;

    return requireSize(size, allowedSizes);
}

// ==============================
// Evaluation Summary
// ==============================

function mapEvaluationSummary({
    result,
    memoryReduction,
    stateReduction
}) {

    return {
        kpis: {
            exactCount: result.exactCount,
            approxCount: result.approxCount,
            relativeError: round(result.relativeError),
            memoryReduction: round(memoryReduction),
            stateReduction: round(stateReduction)
        },

        rsd: result.rsd,

        result: {
            id: result.id,
            datasetSize: result.datasetSize,
            exactCount: result.exactCount,
            approxCount: result.approxCount,
            relativeError: round(result.relativeError),

            // Execution time
            exactRuntimeSec: round(result.exactRuntimeSec, 4),
            hllRuntimeSec: round(result.hllRuntimeSec, 4),

            // Measured Spark execution memory
            exactMemoryMB: round(result.exactMemoryMB, 6),
            hllMemoryMB: round(result.hllMemoryMB, 6),

            memoryMetric: result.memoryMetric,
            memoryUnit: result.memoryUnit,

            // Estimated algorithm state payload
            exactStateBytes: round(result.exactStateBytes, 0),
            hllStateBytes: round(result.hllStateBytes, 0),

            stateMemoryUnit: result.stateMemoryUnit ?? null,
            stateMemoryMetric: result.stateMemoryMetric ?? null,
            exactStateMetric: result.exactStateMetric ?? null,
            hllStateMetric: result.hllStateMetric ?? null,

            // Benchmark configuration
            runtimeMetric: result.runtimeMetric,
            repetitions: result.repetitions,

            rsd: result.rsd,
            createdAt: result.createdAt
        }
    };
}

// ==============================
// Results Table
// ==============================

function mapEvaluationResults(results, selectedSize) {

    return results.map((result) => ({
        events: result.datasetSize,

        exactCount: result.exactCount,

        approxCount: result.approxCount,

        relativeError: round(result.relativeError),

        exactRuntime: round(result.exactRuntimeSec, 4),

        hllRuntime: round(result.hllRuntimeSec, 4),

        exactStateBytes: round(result.exactStateBytes, 0),

        hllStateBytes: round(result.hllStateBytes, 0),

        selected: selectedSize === result.datasetSize
    }));
}

// ==============================
// Accuracy Chart
// ==============================

function mapAccuracyPoint(result) {

    return {
        datasetSize: result.datasetSize,

        label: `${result.datasetSize / 1000}K`,

        relativeError: round(result.relativeError)
    };
}

function mapAccuracyChart(points) {

    return points.map((result, index) => ({
        ...mapAccuracyPoint(result),

        highlighted: index === points.length - 1
    }));
}

// ==============================
// Memory Summary
// ==============================

function mapMemorySummary({
    datasetSize,
    exactMB,
    hllMB,
    reductionPercent,
    exactBarPercent,
    hllBarPercent,
    memoryMetric,
    memoryUnit,

    exactStateBytes,
    hllStateBytes,
    stateReductionPercent,
    exactStateBarPercent,
    hllStateBarPercent,
    stateMemoryUnit,
    stateMemoryMetric,
    exactStateMetric,
    hllStateMetric
}) {

    // Measured Spark execution memory summary

    let summary;

    if (reductionPercent == null) {

        summary = "Memory reduction is not available.";

    } else if (reductionPercent > 0) {

        summary =
            `${reductionPercent.toFixed(1)}% less peak task memory using HLL++`;

    } else if (reductionPercent < 0) {

        summary =
            `${Math.abs(reductionPercent).toFixed(1)}% more peak task memory using HLL++`;

    } else {

        summary = "Both algorithms used equal peak task memory.";
    }

    // Estimated algorithm state payload summary

    let stateSummary;

    if (stateReductionPercent == null) {

        stateSummary =
            "Estimated state payload comparison is not available.";

    } else if (stateReductionPercent > 0) {

        stateSummary =
            `${stateReductionPercent.toFixed(2)}% smaller estimated payload using HLL++`;

    } else if (stateReductionPercent < 0) {

        stateSummary =
            `${Math.abs(stateReductionPercent).toFixed(2)}% larger estimated payload using HLL++`;

    } else {

        stateSummary =
            "Both estimated state payloads have equal size.";
    }

    return {
        datasetSize,

        // Existing execution memory fields

        exactMB: round(exactMB, 6),

        hllMB: round(hllMB, 6),

        reductionPercent: round(reductionPercent),

        barPercent: {
            exact: round(exactBarPercent),
            hll: round(hllBarPercent)
        },

        memoryMetric,

        memoryUnit,

        summary,

        // New algorithm state payload fields

        exactStateBytes: round(exactStateBytes, 0),

        hllStateBytes: round(hllStateBytes, 0),

        stateReductionPercent: round(stateReductionPercent),

        stateBarPercent: {
            exact: round(exactStateBarPercent),
            hll: round(hllStateBarPercent)
        },

        stateMemoryUnit: stateMemoryUnit ?? null,

        stateMemoryMetric: stateMemoryMetric ?? null,

        exactStateMetric: exactStateMetric ?? null,

        hllStateMetric: hllStateMetric ?? null,

        stateSummary,

        stateNote:
            "Exact payload is the UTF-8 size of distinct editor names. HLL++ payload is the raw size of one sketch buffer. These estimates exclude runtime and data structure overhead."
    };
}

// ==============================
// Execution Time Summary
// ==============================

function mapExecutionTimeSummary({
    datasetSize,
    exactSeconds,
    hllSeconds,
    fasterPercent,
    exactBarPercent,
    hllBarPercent
}) {

    let summary;

    if (fasterPercent == null) {

        summary = "Runtime comparison is not available.";

    } else if (fasterPercent > 0) {

        summary =
            `${fasterPercent.toFixed(1)}% less execution time using HLL++`;

    } else if (fasterPercent < 0) {

        summary =
            `${Math.abs(fasterPercent).toFixed(1)}% more execution time using HLL++`;

    } else {

        summary = "Both algorithms have equal execution time.";
    }

    return {
        datasetSize,

        exactSeconds: round(exactSeconds, 4),

        hllSeconds: round(hllSeconds, 4),

        fasterPercent: round(fasterPercent),

        barPercent: {
            exact: round(exactBarPercent),
            hll: round(hllBarPercent)
        },

        summary
    };
}

// ==============================
// GET /evaluation
// ==============================

export async function evaluationSummary(req, res) {

    const state = res.locals.evaluationState;

    const size = querySize(
        req.query.datasetSize,
        state.config
    );

    const result = await getEvaluationSummary(
        state,
        size
    );

    return sendEvaluationResponse(res, {
        data: mapEvaluationSummary(result)
    });
}

// ==============================
// GET /evaluation/results
// ==============================

export async function evaluationResults(req, res) {

    const state = res.locals.evaluationState;

    const selectedSize =
        req.query.datasetSize === undefined
            ? undefined
            : querySize(req.query.datasetSize, state.config);

    const results = await getEvaluationResults(state);

    return sendEvaluationResponse(res, {
        data: mapEvaluationResults(results, selectedSize),

        meta: {
            availableSizes: results.map(
                (result) => result.datasetSize
            ),

            allowedSizes: state.config.allowedSizes
        }
    });
}

// ==============================
// POST /evaluation/simulate
// ==============================

export async function evaluationSimulation(req, res) {

    await simulateEvaluation();
}

// ==============================
// GET /accuracy
// ==============================

export async function accuracyChart(req, res) {

    const { points, rsd } = await getAccuracyChart(
        res.locals.evaluationState
    );

    const maxError = Math.max(
        0,
        ...points.map((point) => point.relativeError)
    );

    const yAxisMax = Math.max(
        5,
        Math.ceil(maxError * 1.2)
    );

    return sendEvaluationResponse(res, {
        data: mapAccuracyChart(points),

        meta: {
            rsd,
            unit: "%",
            yAxisMax
        }
    });
}

// ==============================
// GET /accuracy/:datasetSize
// ==============================

export async function accuracyPoint(req, res) {

    const state = res.locals.evaluationState;

    const size = querySize(
        req.params.datasetSize,
        state.config
    );

    const result = await getAccuracyPoint(
        state,
        size
    );

    return sendEvaluationResponse(res, {
        data: mapAccuracyPoint(result)
    });
}

// ==============================
// GET /memory
// ==============================

export async function memorySummary(req, res) {

    const state = res.locals.evaluationState;

    const size = querySize(
        req.query.datasetSize,
        state.config
    );

    const result = await getMemorySummary(
        state,
        size
    );

    return sendEvaluationResponse(res, {
        data: mapMemorySummary(result)
    });
}

// ==============================
// GET /execution-time
// ==============================

export async function executionTimeSummary(req, res) {

    const state = res.locals.evaluationState;

    const size = querySize(
        req.query.datasetSize,
        state.config
    );

    const result = await getExecutionTimeSummary(
        state,
        size
    );

    return sendEvaluationResponse(res, {
        data: mapExecutionTimeSummary(result)
    });
}