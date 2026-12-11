import { Kafka, logLevel } from "kafkajs";
import { randomUUID } from "node:crypto";

const kafka = new Kafka({
  clientId: "wikipulse-backend",
  brokers: ["localhost:9092"],
  logLevel: logLevel.WARN,
});

const consumer = kafka.consumer({
  groupId: `wikipulse-live-${randomUUID()}`,
});

const MAX_EVENTS = 500;

const events = [];
const offsets = new Map();
const buckets = new Map();

let connected = false;
let lastUpdated = null;

const statistics = {
  totalEvents: 0,
  humanEvents: 0,
  botEvents: 0,
  unknownEvents: 0,
};

consumer.on(consumer.events.GROUP_JOIN, () => {
  connected = true;
});

consumer.on(consumer.events.DISCONNECT, () => {
  connected = false;
});

consumer.on(consumer.events.CRASH, () => {
  connected = false;
});

export async function startKafkaConsumer() {
  await consumer.connect();

  await consumer.subscribe({
    topics: ["wikipedia-edits"],
    fromBeginning: true,
  });

  await consumer.run({
    autoCommit: false,

    eachMessage: async ({ topic, partition, message }) => {
      let event;

      try {
        event = JSON.parse(message.value.toString());
      } catch {
        return;
      }

      if (!event?.title || !event?.wiki) return;
      if (event.type !== "edit" || event.namespace !== 0) return;

      const timestamp = Number(event.timestamp);
      if (!Number.isFinite(timestamp) || timestamp <= 0) return;

      const key = `${topic}:${partition}`;
      const offset = BigInt(message.offset);

      if (offset <= (offsets.get(key) ?? -1n)) return;

      offsets.set(key, offset);

    events.push({
  ...event,
  user: event.user || "Unknown editor",
  originalId: event.id,
  id: `${key}:${message.offset}`,
  timestamp,
});
      events.sort((a, b) => b.timestamp - a.timestamp);

      if (events.length > MAX_EVENTS) {
        events.pop();
      }

      statistics.totalEvents++;

      if (event.bot === true) {
        statistics.botEvents++;
      } else if (event.bot === false) {
        statistics.humanEvents++;
      } else {
        statistics.unknownEvents++;
      }

      const second = Math.floor(Date.now() / 1000);

      buckets.set(second, (buckets.get(second) || 0) + 1);

      for (const time of buckets.keys()) {
        if (time <= second - 10) buckets.delete(time);
      }

      lastUpdated = new Date().toISOString();
    },
  });
}

export function getKafkaSnapshot() {
  const now = Math.floor(Date.now() / 1000);

  const received = [...buckets.entries()]
    .filter(([time]) => time > now - 10)
    .reduce((sum, [, count]) => sum + count, 0);

  return {
    connected,
    events: [...events],
    statistics: {
      ...statistics,
      eventsPerSecond: Number((received / 10).toFixed(2)),
    },
    lastUpdated,
  };
}