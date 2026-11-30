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

export function sendEvaluationResponse(response, { status = 200, data, meta, error }) {
    const body = error
        ? { success: false, error: { code: error.code, message: error.message, details: error.details } }
        : { success: true, data, meta };
    return response.status(status).json(body);
}

function round(value) {
    return Number(value.toFixed(2));
}

function mapAccuracyPoint({ datasetSize, relativeError, baselineChartError }) {
    return {
        datasetSize,
        label: `${datasetSize / 1000}K`,
        relativeError: round(baselineChartError ?? relativeError),
    };
}

function mapEvaluationSummary({ result, memoryReduction }) {
    const { id, datasetSize, exactCount, approxCount, relativeError, rsd, createdAt } = result;
    return {
        kpis: { exactCount, approxCount, relativeError: round(relativeError), memoryReduction: round(memoryReduction) },
        rsd,
        result: {
            id, datasetSize, exactCount, approxCount, relativeError: round(relativeError), rsd, createdAt,
            exactRuntimeSec: round(result.exactRuntimeSec),
            hllRuntimeSec: round(result.hllRuntimeSec),
            exactMemoryMB: round(result.exactMemoryMB),
            hllMemoryMB: round(result.hllMemoryMB),
        },
    };
}

function mapEvaluationResults(results, selectedSize) {
    return results.map((result) => ({
        events: result.datasetSize,
        exactCount: result.exactCount,
        approxCount: result.approxCount,
        relativeError: round(result.relativeError),
        exactRuntime: round(result.exactRuntimeSec),
        hllRuntime: round(result.hllRuntimeSec),
        ...(selectedSize === result.datasetSize && { selected: true }),
    }));
}

function mapAccuracyChart(points) {
    return points.map((result, index) => ({
        ...mapAccuracyPoint(result),
        ...(index === points.length - 1 && { highlighted: true }),
    }));
}

function mapMemorySummary({ datasetSize, exactMB, hllMB, reductionPercent, hllBarPercent }) {
    return {
        datasetSize,
        exactMB: round(exactMB),
        hllMB: round(hllMB),
        reductionPercent: round(reductionPercent),
        barPercent: { exact: 100, hll: round(hllBarPercent) },
        summary: `~${reductionPercent.toFixed(1)}% less memory using HLL++`,
    };
}

function mapExecutionTimeSummary({ datasetSize, exactSeconds, hllSeconds, fasterPercent, hllBarPercent }) {
    return {
        datasetSize,
        exactSeconds: round(exactSeconds),
        hllSeconds: round(hllSeconds),
        fasterPercent: round(fasterPercent),
        barPercent: { exact: 100, hll: round(hllBarPercent) },
        summary: `~${fasterPercent.toFixed(1)}% faster with HLL++`,
    };
}

function requireSize(datasetSize, allowedSizes) {
    if (!allowedSizes.includes(datasetSize)) {
        throw createValidationError("datasetSize must be an allowed size.", {
            field: "datasetSize",
            allowedSizes,
        });
    }
    return datasetSize;
}

function querySize(value, { defaultSize, allowedSizes }) {
    if (value === undefined) return defaultSize;
    return requireSize(typeof value === "string" && /^\d+$/.test(value) ? Number(value) : NaN, allowedSizes);
}

function validateSimulation(body, { defaultSize, allowedSizes }) {
    if (!body || typeof body !== "object" || Array.isArray(body)) {
        throw createValidationError("Expected a JSON object.");
    }

    const datasetSize = body.datasetSize === undefined
        ? defaultSize
        : requireSize(body.datasetSize, allowedSizes);
    if (body.seed !== undefined && !Number.isFinite(body.seed)) {
        throw createValidationError("seed must be a finite number.", { field: "seed" });
    }
    return { datasetSize, seed: body.seed };
}

export async function evaluationSummary(req, res) {
    const state = res.locals.evaluationState;
    const size = querySize(req.query.datasetSize, state.config);
    const result = await getEvaluationSummary(state, size);
    return sendEvaluationResponse(res, { data: mapEvaluationSummary(result) });
}

export async function evaluationResults(req, res) {
    const state = res.locals.evaluationState;
    const { datasetSize } = req.query;
    const selectedSize = datasetSize === undefined ? undefined : querySize(datasetSize, state.config);
    const results = await getEvaluationResults(state);
    return sendEvaluationResponse(res, { data: mapEvaluationResults(results, selectedSize) });
}

export async function evaluationSimulation(req, res) {
    const state = res.locals.evaluationState;
    const result = await simulateEvaluation(state, validateSimulation(req.body, state.config));
    return sendEvaluationResponse(res, { status: 201, data: mapEvaluationSummary(result) });
}

export async function accuracyChart(req, res) {
    const { points, rsd } = await getAccuracyChart(res.locals.evaluationState);
    return sendEvaluationResponse(res, {
        data: mapAccuracyChart(points),
        meta: { rsd, unit: "%", yAxisMax: 3.0 },
    });
}

export async function accuracyPoint(req, res) {
    const state = res.locals.evaluationState;
    const size = querySize(req.params.datasetSize, state.config);
    const result = await getAccuracyPoint(state, size);
    return sendEvaluationResponse(res, { data: mapAccuracyPoint(result) });
}

export async function memorySummary(req, res) {
    const state = res.locals.evaluationState;
    const size = querySize(req.query.datasetSize, state.config);
    const result = await getMemorySummary(state, size);
    return sendEvaluationResponse(res, { data: mapMemorySummary(result) });
}

export async function executionTimeSummary(req, res) {
    const state = res.locals.evaluationState;
    const size = querySize(req.query.datasetSize, state.config);
    const result = await getExecutionTimeSummary(state, size);
    return sendEvaluationResponse(res, { data: mapExecutionTimeSummary(result) });
}
