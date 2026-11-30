import { randomUUID } from "node:crypto";
import defaultSeedData from "../../data/mockEvaluation.js";

const evaluationErrorMarker = Symbol("EvaluationError");

export function createEvaluationError({ code, status, message, details, name = "EvaluationError" }) {
    return Object.assign(Error(message), { name, status, code, details, [evaluationErrorMarker]: true });
}

export function createValidationError(message, details) {
    return createEvaluationError({
        status: 400,
        code: "EVALUATION_VALIDATION_ERROR",
        message,
        details,
        name: "EvaluationValidationError",
    });
}

export function createNotFoundError(datasetSize) {
    return createEvaluationError({
        status: 404,
        code: "EVALUATION_NOT_FOUND",
        message: "No evaluation data for this dataset size.",
        details: { datasetSize },
        name: "EvaluationNotFoundError",
    });
}

export function createRateLimitError(retryAfterSeconds) {
    return createEvaluationError({
        status: 429,
        code: "EVALUATION_RATE_LIMITED",
        message: "Simulation rate limit exceeded.",
        details: { retryAfterSeconds },
        name: "EvaluationRateLimitError",
    });
}

export function isEvaluationError(error) {
    return error?.[evaluationErrorMarker] === true;
}

export function loadEvaluationConfig(env) {
    const supportedSizes = [10000, 25000, 40000, 50000, 60000, 80000, 100000];
    const configuredSizes = env.EVAL_ALLOWED_SIZES?.split(",").map(Number);
    const allowedSizes = configuredSizes?.every((size) => supportedSizes.includes(size))
        ? supportedSizes.filter((size) => configuredSizes.includes(size))
        : supportedSizes;
    const rsd = Number(env.EVAL_RSD);
    const rateLimit = Number(env.EVAL_SIMULATE_RATE_LIMIT);

    return {
        allowedSizes,
        defaultSize: allowedSizes.at(-1),
        chartSizes: [10000, 25000, 40000, 60000, 80000, 100000],
        rsd: rsd > 0 && rsd <= 1 ? rsd : 0.05,
        rateLimit: Number.isSafeInteger(rateLimit) && rateLimit > 0 ? rateLimit : 10,
    };
}

export function initializeEvaluationState({ env = process.env, seedData = defaultSeedData, random } = {}) {
    const config = loadEvaluationConfig(env);
    const records = seedData
        .filter(({ datasetSize }) => config.allowedSizes.includes(datasetSize))
        .map((record) => ({
            ...record,
            rsd: config.rsd,
            relativeError: relativeError(record.exactCount, record.approxCount),
        }));
    const recordsBySize = Reflect.construct(Map, [records.map((record) => [record.datasetSize, record])]);
    return { config, recordsBySize, random };
}

async function findBySize(recordsBySize, datasetSize) {
    const record = recordsBySize.get(datasetSize);
    return record && { ...record };
}

async function listResults(recordsBySize) {
    return Array.from(recordsBySize.values(), (record) => ({ ...record }));
}

async function saveResult(recordsBySize, record) {
    recordsBySize.set(record.datasetSize, { ...record });
}

function relativeError(exact, approximate) {
    return Math.abs(approximate - exact) / exact * 100;
}

function memoryReduction(exactMemory, hllMemory) {
    return (1 - hllMemory / exactMemory) * 100;
}

function speedup(exactTime, hllTime) {
    return (1 - hllTime / exactTime) * 100;
}

export function createEvaluationRandom(seed) {
    if (seed === undefined) return Math.random;

    let state = 2166136261;
    for (const character of String(seed)) {
        state = Math.imul(state ^ character.charCodeAt(0), 16777619);
    }

    return function nextRandom() {
        state = (state + 0x6d2b79f5) | 0;
        let mixed = Math.imul(state ^ (state >>> 15), state | 1);
        mixed ^= mixed + Math.imul(mixed ^ (mixed >>> 7), mixed | 61);
        return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
    };
}

async function runSimulation({ datasetSize, seed, rsd }, random) {
    const nextRandom = seed === undefined && random !== undefined ? random : createEvaluationRandom(seed);
    function vary(value) {
        return value * (0.97 + nextRandom() * 0.06);
    }
    const scale = datasetSize / 100000;
    const exactCount = Math.round(vary(datasetSize * 0.248));
    const adjustment = Math.round(exactCount * (0.01 + nextRandom() * 0.015));
    const approxCount = exactCount + (nextRandom() < 0.5 ? -adjustment : adjustment);
    const exactRuntimeSec = vary(2.8 * scale);

    return {
        id: randomUUID(),
        datasetSize,
        exactCount,
        approxCount,
        relativeError: relativeError(exactCount, approxCount),
        exactRuntimeSec,
        hllRuntimeSec: vary(exactRuntimeSec * 0.32),
        exactMemoryMB: vary(18.4 * scale),
        hllMemoryMB: vary(0.12),
        rsd,
        createdAt: Reflect.construct(Date, []).toISOString(),
    };
}

async function requireResult(recordsBySize, datasetSize) {
    const result = await findBySize(recordsBySize, datasetSize);
    if (!result) throw createNotFoundError(datasetSize);
    return result;
}

function withKpis(result) {
    return {
        result,
        memoryReduction: memoryReduction(result.exactMemoryMB, result.hllMemoryMB),
    };
}

export async function getEvaluationSummary({ recordsBySize }, datasetSize) {
    return withKpis(await requireResult(recordsBySize, datasetSize));
}

export async function getEvaluationResults({ recordsBySize }) {
    const results = await listResults(recordsBySize);
    return results.toSorted((left, right) => left.datasetSize - right.datasetSize);
}

export async function simulateEvaluation({ recordsBySize, config, random }, input) {
    const result = await runSimulation({ ...input, rsd: config.rsd }, random);
    const summary = withKpis(result);
    await saveResult(recordsBySize, result);
    return summary;
}

export async function getAccuracyChart({ recordsBySize, config: { chartSizes, rsd } }) {
    const results = await listResults(recordsBySize);
    const bySize = Reflect.construct(Map, [results.map((result) => [result.datasetSize, result])]);
    const points = chartSizes.flatMap((size) => bySize.has(size) ? [bySize.get(size)] : []);
    return { points, rsd };
}

export async function getAccuracyPoint({ recordsBySize, config: { chartSizes } }, datasetSize) {
    if (!chartSizes.includes(datasetSize)) throw createNotFoundError(datasetSize);
    return requireResult(recordsBySize, datasetSize);
}

export async function getMemorySummary({ recordsBySize }, datasetSize) {
    const { exactMemoryMB, hllMemoryMB } = await requireResult(recordsBySize, datasetSize);
    return {
        datasetSize,
        exactMB: exactMemoryMB,
        hllMB: hllMemoryMB,
        reductionPercent: memoryReduction(exactMemoryMB, hllMemoryMB),
        hllBarPercent: hllMemoryMB / exactMemoryMB * 100,
    };
}

export async function getExecutionTimeSummary({ recordsBySize }, datasetSize) {
    const { exactRuntimeSec, hllRuntimeSec } = await requireResult(recordsBySize, datasetSize);
    return {
        datasetSize,
        exactSeconds: exactRuntimeSec,
        hllSeconds: hllRuntimeSec,
        fasterPercent: speedup(exactRuntimeSec, hllRuntimeSec),
        hllBarPercent: hllRuntimeSec / exactRuntimeSec * 100,
    };
}
