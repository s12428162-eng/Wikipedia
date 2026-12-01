import { useEffect, useMemo, useRef, useState } from 'react';
import {
  getAccuracy, getEvaluation, getEvaluationResults, getExecutionTime, getMemory, simulateEvaluation,
} from '../services/hllApi';

export default function useHllEvaluation(datasetSize) {
  const [revision, setRevision] = useState(0);
  const [load, setLoad] = useState(null);
  const [simulation, setSimulation] = useState(null);
  const activeSimulation = useRef(null);
  const request = useMemo(() => ({ datasetSize, revision }), [datasetSize, revision]);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    const { datasetSize } = request;

    async function loadEvaluation() {
      try {
        const [summary, results, accuracy, memory, executionTime] = await Promise.all([
          getEvaluation(datasetSize, signal),
          getEvaluationResults(datasetSize, signal),
          getAccuracy(signal),
          getMemory(datasetSize, signal),
          getExecutionTime(datasetSize, signal),
        ]);
        if (signal.aborted) return;
        setLoad({
          request,
          data: {
            summary: summary.data,
            results: results.data,
            accuracy,
            memory: memory.data,
            executionTime: executionTime.data,
          },
        });
      } catch (error) {
        if (signal.aborted) return;
        controller.abort();
       setLoad({
    request,
    error,
    data: null
});
      }
    }

    loadEvaluation();
    return () => controller.abort();
  }, [request]);

  useEffect(() => () => activeSimulation.current?.abort(), []);

  function refetch() {
    setRevision((previous) => previous + 1);
  }

  async function simulate() {
    if (activeSimulation.current) return;
    const controller = new AbortController();
    activeSimulation.current = controller;
    setSimulation({ running: true });

    try {
      const { data } = await simulateEvaluation(datasetSize, controller.signal);
      if (controller.signal.aborted) return;
      setSimulation({ result: data.result });
      refetch();
    } catch (error) {
    if (!controller.signal.aborted) {
        setSimulation({ error, datasetSize });

        if (error.code === "NETWORK_ERROR" || error.status >= 500) {
            refetch();
        }
    }
} finally {
      activeSimulation.current = null;
    }
  }

  const loading = load?.request !== request;
  return {
    data: load?.data,
    loading,
    error: loading ? null : load.error,
    running: simulation?.running ?? false,
    simulationError: simulation?.datasetSize === datasetSize ? simulation.error : null,
    simulationUpdated: !loading && !load.error && Boolean(simulation?.result) &&
      simulation.result.id === load.data.summary.result.id,
    simulate,
    refetch,
  };
}
