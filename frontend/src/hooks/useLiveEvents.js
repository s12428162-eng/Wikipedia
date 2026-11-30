
import {
    useState,
    useEffect,
    useCallback,
    useRef
} from "react";

import {
    initialEvents,
    initialStats,
    nextEvent
} from "../data/mockEvents";

import {
    fetchLive,
    mockMode
} from "../services/liveService";

export default function useLiveEvents(filters = {}) {

    const {
        search = "",
        wiki = "all",
        bot = "all",
        sort = "desc"
    } = filters;

    const [events, setEvents] = useState(
        () => mockMode ? initialEvents() : []
    );

    const [stats, setStats] = useState(
        mockMode ? initialStats : null
    );

    const [paused, setPaused] = useState(false);
    const [loading, setLoading] = useState(!mockMode);
    const [error, setError] = useState("");

    const [updated, setUpdated] = useState(
        () => mockMode ? Date.now() : null
    );

    const [pipeline, setPipeline] = useState({});

    const request = useRef(null);

    const refresh = useCallback(async function () {

        // Prevent duplicate requests
        if (request.current && !request.current.signal.aborted) {
            return;
        }

        const controller = new AbortController();

        request.current = controller;

        setLoading(true);

        try {

            if (mockMode) {

                const event = nextEvent();

                setEvents(function (old) {
                    return [event, ...old].slice(0, 100);
                });

                setStats(function (old) {
                    return {
                        ...old,
                        totalEvents: old.totalEvents + 1,
                        humanEvents: old.humanEvents + Number(!event.bot),
                        botEvents: old.botEvents + Number(event.bot),
                        eventsPerSecond: 0.4
                    };
                });

            } else {

                const result = await fetchLive(
                    controller.signal,
                    {
                        limit: 100,
                        search,
                        wiki,
                        bot,
                        sort
                    }
                );

                if (controller.signal.aborted) {
                    return;
                }

                setEvents(result.events);
                setStats(result.stats);
                setPipeline(result.pipeline);
            }

            setError("");
            setUpdated(Date.now());

        } catch (error) {

            if (!controller.signal.aborted) {
                setError(error.message || "Connection failed");
            }

        } finally {

            if (request.current === controller) {
                request.current = null;
                setLoading(false);
            }
        }

    }, [search, wiki, bot, sort]);

    // Automatic refresh
    useEffect(function () {

        if (paused) {
            return;
        }

        const initialTimer = mockMode
            ? null
            : setTimeout(refresh, 0);

        const timer = setInterval(refresh, 2500);

        return function () {

            if (initialTimer !== null) {
                clearTimeout(initialTimer);
            }

            clearInterval(timer);

            if (request.current) {
                request.current.abort();
            }
        };

    }, [paused, refresh]);

    // Cancel requests when leaving the page
    useEffect(function () {

        return function () {
            if (request.current) {
                request.current.abort();
            }
        };

    }, []);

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
        mockMode
    };
}
