import { useState, useEffect, useCallback } from "react";
import { dashboardService } from "../services/dashboardService";
import { TIME_RANGES } from "../data/dashboardMock";

export default function useDashboard(initialRange = "Last Hour") {
  const [range, updateRange] = useState(initialRange);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [lastUpdated, setLastUpdated] = useState(null);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    const signal = controller.signal;

    Promise.resolve()
      .then(() => {
        if (signal.aborted) return;

        return Promise.all([
          dashboardService.getSummary(range, signal),
          dashboardService.getLanguages(range, signal),
          dashboardService.getBotHuman(range, signal),
          dashboardService.getActivity(range, signal),
          dashboardService.getEditors(range, signal),
        ]);
      })
      .then((result) => {
        if (signal.aborted || !result) return;

        const [summary, languages, botHuman, activity, editors] =
          result;

        setData({
          summary,
          languages,
          botHuman,
          activity,
          editors,
        });

        setLastUpdated(Date.now());
      })
      .catch((e) => {
        if (!signal.aborted) {
          setError(e?.message || "Failed to load dashboard");
        }
      })
      .finally(() => {
        if (!signal.aborted) {
          setLoading(false);
        }
      });

    return () => controller.abort();
  }, [range, refreshKey]);

  const setRange = useCallback((newRange) => {
    if (newRange === range) return;

    setLoading(true);
    setError("");
    updateRange(newRange);
  }, [range]);

  const refresh = useCallback(() => {
    setLoading(true);
    setError("");
    setRefreshKey((previous) => previous + 1);
  }, []);

  return {
    range,
    setRange,
    ranges: TIME_RANGES,
    data,
    loading,
    error,
    lastUpdated,
    refresh,
  };
}