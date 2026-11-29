import { useState, useEffect, useCallback, useRef } from "react";
import { initialEvents, initialStats, nextEvent } from "../data/mockEvents";
import { fetchLive, mockMode } from "../services/liveService";
export default function useLiveEvents(filters) {
  const [events, setEvents] = useState(() => (mockMode ? initialEvents() : [])),
    [stats, setStats] = useState(mockMode ? initialStats : null),
    [paused, setPaused] = useState(false),
    [loading, setLoading] = useState(!mockMode),
    [error, setError] = useState(""),
    [updated, setUpdated] = useState(mockMode ? Date.now() : null),
    [pipeline, setPipeline] = useState({});
  const request = useRef(null);
  const refresh = useCallback(async () => {
    if (request.current) return;
    const controller = new AbortController();
    request.current = controller;
    setLoading(true);
    try {
      if (mockMode) {
        const e = nextEvent();
        setEvents((old) => [e, ...old].slice(0, 200));
        setStats((s) => ({
          ...s,
          totalEvents: s.totalEvents + 1,
          humanEvents: s.humanEvents + Number(!e.bot),
          botEvents: s.botEvents + Number(e.bot),
          eventsPerSecond: 0.4,
        }));
      } else {
        const result = await fetchLive(controller.signal, {
          limit: 200,
          ...filters,
        });
        setEvents(result.events);
        setStats(result.stats);
        setPipeline(result.pipeline);
      }
      setError("");
      setUpdated(Date.now());
    } catch (e) {
      if (!controller.signal.aborted)
        setError(e.message || "Connection failed");
    } finally {
      if (request.current === controller) {
        request.current = null;
        setLoading(false);
      }
    }
  }, [filters]);
  useEffect(() => {
    if (!mockMode && !paused) refresh();
    if (paused) return;
    const timer = setInterval(
      refresh,
      Math.max(1000, Number(import.meta.env.VITE_POLL_INTERVAL) || 2500),
    );
    return () => clearInterval(timer);
  }, [paused, refresh]);
  useEffect(
    () => () => {
      request.current?.abort();
      request.current = null;
    },
    [refresh],
  );
  return {
    events,
    stats,
    paused,
    setPaused,
    loading,
    error,
    updated,
    pipeline,
    refresh,
    mockMode,
  };
}
