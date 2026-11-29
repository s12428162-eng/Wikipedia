import api from "./api";
export const mockMode = import.meta.env.VITE_USE_MOCK_DATA !== "false";
export async function fetchLive(signal, params) {
  const [events, status] = await Promise.all([
    api.get("/live/events", { signal, params }),
    api.get("/live/status", { signal }),
  ]);
  return {
    events: events.data.events ?? events.data,
    stats: status.data.statistics ?? status.data,
    pipeline: status.data.pipeline ?? {},
  };
}
