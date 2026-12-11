import { MongoClient } from "mongodb";

const evaluationErrorMarker = Symbol("EvaluationError");

const supportedSizes = [
    1000,
    5000,
    10000,
    25000,
    50000
];

// ==============================
// Error Handling
// ==============================

export function createEvaluationError({
    code,
    status,
    message,
    details,
    name = "EvaluationError"
}) {
    return Object.assign(Error(message), {
        name,
        status,
        code,
        details,
        [evaluationErrorMarker]: true
    });
}

export function createValidationError(message, details) {
    return createEvaluationError({
        status: 400,
        code: "EVALUATION_VALIDATION_ERROR",
        message,
        details
    });
}

export function createNotFoundError(datasetSize) {
    return createEvaluationError({
        status: 404,
        code: "EVALUATION_NOT_FOUND",
        message: "No evaluation data for this dataset size.",
        details: { datasetSize }
    });
}

export function createRateLimitError(retryAfterSeconds) {
    return createEvaluationError({
        status: 429,
        code: "EVALUATION_RATE_LIMITED",
        message: "Rate limit exceeded.",
        details: { retryAfterSeconds }
    });
}

export function isEvaluationError(error) {
    return error?.[evaluationErrorMarker] === true;
}

// ==============================
// Configuration
// ==============================

export function loadEvaluationConfig(env = process.env) {
    return {
        allowedSizes: supportedSizes,
        defaultSize: 1000,
        chartSizes: supportedSizes,
        rsd: 0.05,
        rateLimit: 10
    };
}

// ==============================
// MongoDB Connection
// ==============================

export function initializeEvaluationState({
    env = process.env
} = {}) {

    const config = loadEvaluationConfig(env);

    const client = new MongoClient(
        env.MONGODB_URI || "mongodb://localhost:27017",
        {
            serverSelectionTimeoutMS: 5000
        }
    );

    const database = client.db(
        env.MONGODB_DATABASE || "wikipulse"
    );

    const collection = database.collection(
        "hll_evaluation"
    );

    return {
        config,
        client,
        collection
    };
}

// ==============================
// Normalize MongoDB Records
// ==============================

function optionalNumber(value) {

    if (value === null || value === undefined) {
        return null;
    }

    const number = Number(value);

    return Number.isFinite(number)
        ? number
        : null;
}

function normalizeRecord(record) {

    if (!record) return null;

    return {
        id: String(record._id),

        datasetSize: Number(record.datasetSize),

        exactCount: Number(record.exactCount),

        approxCount: Number(record.approxCount),

        relativeError: Number(record.relativeError),

        exactRuntimeSec: Number(record.exactRuntimeSec),

        hllRuntimeSec: Number(record.hllRuntimeSec),

        // Measured Spark execution memory
        exactMemoryMB: Number(record.exactMemoryMB),

        hllMemoryMB: Number(record.hllMemoryMB),

        memoryMetric: record.memoryMetric,

        memoryUnit: record.memoryUnit,

        // Estimated algorithm state payload
        exactStateBytes: optionalNumber(
            record.exactStateBytes
        ),

        hllStateBytes: optionalNumber(
            record.hllStateBytes
        ),

        stateMemoryUnit: record.stateMemoryUnit ?? null,

        stateMemoryMetric: record.stateMemoryMetric ?? null,

        exactStateMetric: record.exactStateMetric ?? null,

        hllStateMetric: record.hllStateMetric ?? null,

        // Benchmark configuration
        runtimeMetric: record.runtimeMetric,

        repetitions: record.repetitions,

        rsd: Number(record.rsd),

        createdAt: record.createdAt
    };
}

// ==============================
// Database Queries
// ==============================

async function findBySize(collection, datasetSize) {

    const record = await collection.findOne({
        _id: `hll-${datasetSize}`,
        datasetSize
    });

    return normalizeRecord(record);
}

async function listResults(collection) {

    const records = await collection
        .find({
            datasetSize: {
                $in: supportedSizes
            }
        })
        .sort({ datasetSize: 1 })
        .toArray();

    return records.map(normalizeRecord);
}

async function requireResult(collection, datasetSize) {

    const result = await findBySize(
        collection,
        datasetSize
    );

    if (!result) {
        throw createNotFoundError(datasetSize);
    }

    return result;
}

// ==============================
// Calculations
// ==============================

function reductionPercent(exact, approximate) {

    if (
        !Number.isFinite(exact) ||
        !Number.isFinite(approximate) ||
        exact <= 0 ||
        approximate < 0
    ) {
        return null;
    }

    return (1 - approximate / exact) * 100;
}

function calculateBars(exact, approximate) {

    if (
        !Number.isFinite(exact) ||
        !Number.isFinite(approximate) ||
        exact < 0 ||
        approximate < 0
    ) {
        return {
            exact: null,
            hll: null
        };
    }

    const maximum = Math.max(exact, approximate);

    if (maximum === 0) {
        return {
            exact: 0,
            hll: 0
        };
    }

    return {
        exact: exact / maximum * 100,
        hll: approximate / maximum * 100
    };
}

function withKpis(result) {

    return {
        result,

        memoryReduction: reductionPercent(
            result.exactMemoryMB,
            result.hllMemoryMB
        ),

        stateReduction: reductionPercent(
            result.exactStateBytes,
            result.hllStateBytes
        )
    };
}

// ==============================
// Evaluation Summary
// ==============================

export async function getEvaluationSummary(
    { collection },
    datasetSize
) {

    const result = await requireResult(
        collection,
        datasetSize
    );

    return withKpis(result);
}

// ==============================
// Evaluation Results
// ==============================

export async function getEvaluationResults(
    { collection }
) {

    return listResults(collection);
}

// ==============================
// Accuracy Chart
// ==============================

export async function getAccuracyChart(
    { collection, config }
) {

    const points = await listResults(collection);

    return {
        points,
        rsd: config.rsd
    };
}

export async function getAccuracyPoint(
    { collection },
    datasetSize
) {

    return requireResult(
        collection,
        datasetSize
    );
}

// ==============================
// Memory Summary
// ==============================

export async function getMemorySummary(
    { collection },
    datasetSize
) {

    const result = await requireResult(
        collection,
        datasetSize
    );

    // Measured Spark execution memory
    const exactMB = result.exactMemoryMB;
    const hllMB = result.hllMemoryMB;

    const bars = calculateBars(
        exactMB,
        hllMB
    );

    // Estimated algorithm state payload
    const exactStateBytes = result.exactStateBytes;
    const hllStateBytes = result.hllStateBytes;

    const stateBars = calculateBars(
        exactStateBytes,
        hllStateBytes
    );

    return {
        datasetSize,

        // Existing execution memory fields
        exactMB,

        hllMB,

        reductionPercent: reductionPercent(
            exactMB,
            hllMB
        ),

        exactBarPercent: bars.exact,

        hllBarPercent: bars.hll,

        memoryMetric: result.memoryMetric,

        memoryUnit: result.memoryUnit,

        // New state payload fields
        exactStateBytes,

        hllStateBytes,

        stateReductionPercent: reductionPercent(
            exactStateBytes,
            hllStateBytes
        ),

        exactStateBarPercent: stateBars.exact,

        hllStateBarPercent: stateBars.hll,

        stateMemoryUnit: result.stateMemoryUnit,

        stateMemoryMetric: result.stateMemoryMetric,

        exactStateMetric: result.exactStateMetric,

        hllStateMetric: result.hllStateMetric
    };
}

// ==============================
// Execution Time Summary
// ==============================

export async function getExecutionTimeSummary(
    { collection },
    datasetSize
) {

    const result = await requireResult(
        collection,
        datasetSize
    );

    const exactSeconds = result.exactRuntimeSec;
    const hllSeconds = result.hllRuntimeSec;

    const bars = calculateBars(
        exactSeconds,
        hllSeconds
    );

    return {
        datasetSize,

        exactSeconds,

        hllSeconds,

        fasterPercent: reductionPercent(
            exactSeconds,
            hllSeconds
        ),

        exactBarPercent: bars.exact,

        hllBarPercent: bars.hll
    };
}

// ==============================
// Disable Mock Simulation
// ==============================

export async function simulateEvaluation() {

    throw createEvaluationError({
        status: 501,

        code: "SIMULATION_DISABLED",

        message:
            "Evaluation results are generated by Apache Spark and stored in MongoDB."
    });
}