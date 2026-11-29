import { useState, useEffect, useCallback, useRef } from "react";
import { initialEvents, initialStats, nextEvent } from "../data/mockEvents";
import { fetchLive, mockMode } from "../services/liveService";

export default function useLiveEvents(filters) {
  const [events, setEvents] = useState(() =>
    mockMode ? initialEvents() : []
  );

  const [stats, setStats] = useState(mockMode ? initialStats : null);
  const [paused, setPaused] = useState(false);
  const [loading, setLoading] = useState(!mockMode);
  const [error, setError] = useState("");
  const [updated, setUpdated] = useState(() =>
    mockMode ? Date.now() : null
  );
  const [pipeline, setPipeline] = useState({});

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

        if (
          controller.signal.aborted ||
          request.current !== controller
        ) return;

        setEvents(result.events);
        setStats(result.stats);
        setPipeline(result.pipeline);
      }

      setError("");
      setUpdated(Date.now());
    } catch (e) {
      if (
        !controller.signal.aborted &&
        request.current === controller
      ) {
        setError(e.message || "Connection failed");
      }
    } finally {
      if (request.current === controller) {
        request.current = null;
        setLoading(false);
      }
    }
  }, [filters]);

  useEffect(() => {
    if (paused) return;

    const initialTimer = !mockMode
      ? setTimeout(refresh, 0)
      : null;

    const timer = setInterval(
      refresh,
      Math.max(
        1000,
        Number(import.meta.env.VITE_POLL_INTERVAL) || 2500
      )
    );

    return () => {
      if (initialTimer !== null) {
        clearTimeout(initialTimer);
      }

      clearInterval(timer);
    };
  }, [paused, refresh]);

  useEffect(() => {
    return () => {
      request.current?.abort();
      request.current = null;
    };
  }, [refresh]);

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