import { getKafkaSnapshot } from "../../config/kafkaConsumer.js";
import { checkMongoConnection } from "../../config/database.js";

export async function getLiveEvents(query = {}) {
  const {
    search = "",
    wiki = "all",
    bot = "all",
    limit = 15,
    sort = "desc",
  } = query;

  let { events: result } = getKafkaSnapshot();

  if (search) {
    const keyword = String(search).trim().toLowerCase();

    result = result.filter((event) =>
      String(event.title).toLowerCase().includes(keyword) ||
      String(event.user).toLowerCase().includes(keyword)
    );
  }

  if (wiki !== "all") {
    result = result.filter((event) => event.wiki === wiki);
  }

  if (String(bot) === "true") {
    result = result.filter((event) => event.bot === true);
  }

  if (String(bot) === "false") {
    result = result.filter((event) => event.bot === false);
  }

  result.sort((a, b) =>
    sort === "asc"
      ? a.timestamp - b.timestamp
      : b.timestamp - a.timestamp
  );

  const safeLimit = Math.min(
    Math.max(parseInt(limit, 10) || 15, 1),
    100
  );

  return {
    events: result.slice(0, safeLimit),
    total: result.length,
  };
}

async function getSparkStatus() {
  try {
    const baseUrl = (
      process.env.SPARK_UI_URL || "http://localhost:4040"
    ).replace(/\/+$/, "");

    const response = await fetch(`${baseUrl}/StreamingQuery/`, {
      signal: AbortSignal.timeout(2000),
    });

    if (!response.ok) return "Unknown";

    const html = await response.text();

    const running =
      /<td>\s*wikipulse-dashboard\s*<\/td>\s*<td>\s*RUNNING\s*<\/td>/i.test(html);

    return running ? "Online" : "Offline";
  } catch {
    return "Unknown";
  }
}

export async function getLiveStatus() {
  const { statistics, connected, lastUpdated } =
    getKafkaSnapshot();

  const [mongoOnline, sparkStatus] = await Promise.all([
    checkMongoConnection(),
    getSparkStatus(),
  ]);

  const total = statistics.totalEvents;

  const percentage = (count) =>
    total ? Number(((count / total) * 100).toFixed(2)) : 0;

  return {
    status: connected ? "running" : "disconnected",

    statistics: {
      ...statistics,
      humanPercentage: percentage(statistics.humanEvents),
      botPercentage: percentage(statistics.botEvents),
    },

    pipeline: {
      kafka: connected ? "Online" : "Offline",
      spark: sparkStatus,
      mongodb: mongoOnline ? "Online" : "Offline",
    },

    lastUpdated,
  };
}