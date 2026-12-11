import { useEffect, useState } from "react";

import {
    getAccuracy,
    getEvaluation,
    getEvaluationResults,
    getExecutionTime,
    getMemory
} from "../services/hllApi";

export default function useHllEvaluation(datasetSize) {

    const [data, setData] = useState(null);

    const [loading, setLoading] = useState(true);

    const [error, setError] = useState(null);

    const [revision, setRevision] = useState(0);

    const [availableSizes, setAvailableSizes] = useState([]);

    const [allowedSizes, setAllowedSizes] = useState([
        1000,
        5000,
        10000,
        25000,
        50000
    ]);

    useEffect(() => {

        const controller = new AbortController();

        const { signal } = controller;

        async function loadEvaluation() {

            setLoading(true);

            setError(null);

            setData(null);

            try {

                // Load available experiments and accuracy chart

                const [results, accuracy] = await Promise.all([
                    getEvaluationResults(datasetSize, signal),
                    getAccuracy(signal)
                ]);

                if (signal.aborted) return;

                const sizes =
                    results.meta?.availableSizes ??
                    results.data.map((row) => row.events);

                setAvailableSizes(sizes);

                if (results.meta?.allowedSizes) {

                    setAllowedSizes(
                        results.meta.allowedSizes
                    );
                }

                // Handle unavailable dataset sizes

                if (!sizes.includes(datasetSize)) {

                    setData({
                        summary: null,
                        results: results.data,
                        accuracy,
                        memory: null,
                        executionTime: null
                    });

                    return;
                }

                // Load selected experiment

                const [
                    summary,
                    memory,
                    executionTime
                ] = await Promise.all([

                    getEvaluation(datasetSize, signal),

                    getMemory(datasetSize, signal),

                    getExecutionTime(datasetSize, signal)
                ]);

                if (signal.aborted) return;

                setData({

                    summary: summary.data,

                    results: results.data,

                    accuracy,

                    memory: memory.data,

                    executionTime: executionTime.data
                });

            } catch (error) {

                if (signal.aborted) return;

                setError(error);

                setData(null);

            } finally {

                if (!signal.aborted) {

                    setLoading(false);
                }
            }
        }

        loadEvaluation();

        return () => controller.abort();

    }, [datasetSize, revision]);

    // Refresh results from MongoDB

    function refetch() {

        setRevision((previous) => previous + 1);
    }

    return {

        data,

        loading,

        error,

        availableSizes,

        allowedSizes,

        refetch,

        isDatasetAvailable:
            availableSizes.includes(datasetSize)
    };
}