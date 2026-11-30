
import {
  initialEvents,
  nextEvent,
  initialStats,
} from "../../data/mockLive.js";

let events = initialEvents();

const statistics = {
  ...initialStats,
  eventsPerSecond: 0.5,
};

const MAX_EVENTS = 500;

// Generate a new simulated event every 2 seconds
function generateEvent() {
  const newEvent = nextEvent();

  events.unshift(newEvent);

  if (events.length > MAX_EVENTS) {
    events.pop();
  }

  statistics.totalEvents++;

  if (newEvent.bot) {
    statistics.botEvents++;
  } else {
    statistics.humanEvents++;
  }
}

const timer = setInterval(generateEvent, 2000);
timer.unref();

// Get events with search, filtering and sorting
export async function getLiveEvents(query = {}) {
  const {
    search = "",
    wiki = "all",
    bot = "all",
    limit = 15,
    sort = "desc",
  } = query;

  let result = [...events];

  // Search by article title or editor
  if (search) {
    const keyword = String(search).trim().toLowerCase();

    result = result.filter(function (event) {
      return (
        event.title.toLowerCase().includes(keyword) ||
        event.user.toLowerCase().includes(keyword)
      );
    });
  }

  // Filter by Wikipedia language
  if (wiki !== "all") {
    result = result.filter(function (event) {
      return event.wiki === wiki;
    });
  }

  // Filter bot events
  if (String(bot) === "true") {
    result = result.filter(function (event) {
      return event.bot === true;
    });
  }

  // Filter human events
  if (String(bot) === "false") {
    result = result.filter(function (event) {
      return event.bot === false;
    });
  }

  // Sort events by timestamp
  result.sort(function (a, b) {
    if (sort === "asc") {
      return a.timestamp - b.timestamp;
    }

    return b.timestamp - a.timestamp;
  });

  // Limit returned events
  const safeLimit = Math.min(
    Math.max(parseInt(limit, 10) || 15, 1),
    100
  );

  return {
    events: result.slice(0, safeLimit),
    total: result.length,
  };
}

// Get stream status and statistics
export async function getLiveStatus() {
  const humanPercentage =
    (statistics.humanEvents / statistics.totalEvents) * 100;

  const botPercentage =
    (statistics.botEvents / statistics.totalEvents) * 100;

  return {
    status: "demo",

    statistics: {
      ...statistics,
      humanPercentage: Number(humanPercentage.toFixed(2)),
      botPercentage: Number(botPercentage.toFixed(2)),
    },

    pipeline: {
      kafka: "demo",
      spark: "demo",
      mongodb: "demo",
    },

    lastUpdated: new Date().toISOString(),
  };
}
