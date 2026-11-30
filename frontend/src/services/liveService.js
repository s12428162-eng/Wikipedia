
import { getData } from "./api";

export const mockMode =
    import.meta.env.VITE_USE_MOCK_DATA === "true";
    
export async function fetchLive(signal, params = {}) {
    const [events, status] = await Promise.all([
        getData("/live/events", { signal, params }),
        getData("/live/status", { signal })
    ]);

    return {
        events: events.events ?? events,
        stats: status.statistics ?? status,
        pipeline: status.pipeline ?? {}
    };
}
