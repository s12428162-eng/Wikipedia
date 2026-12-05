import { Kafka, Partitioners } from "kafkajs";
import { createReadStream } from "node:fs";
import { createInterface } from "node:readline";
import { setTimeout as delay } from "node:timers/promises";

const kafka = new Kafka({
    clientId: "wikipulse-replay",
    brokers: ["localhost:9092"]
});

const producer = kafka.producer({
    allowAutoTopicCreation: false,
    createPartitioner: Partitioners.DefaultPartitioner
});

const TEST_MODE = process.argv.includes("--test");

const TOPIC = TEST_MODE
    ? "wikipulse-replay-test"
    : "wikipedia-edits";

const DATA_FILE = new URL(
    TEST_MODE
        ? "../data/wikipedia-edits-test.jsonl"
        : "../data/wikipedia-edits.jsonl",
    import.meta.url
);

const EVENTS_PER_SECOND = 50;
const BATCH_SIZE = 5;

let stopping = false;

process.once("SIGINT", () => {
    stopping = true;
    console.log("\nStopping replay...");
});

async function sendBatch(batch) {
    const start = performance.now();

    await producer.send({
        topic: TOPIC,
        messages: batch
    });

    const duration =
        batch.length / EVENTS_PER_SECOND * 1000;

    const elapsed = performance.now() - start;

    await delay(Math.max(0, duration - elapsed));
}

async function startReplay() {
    let totalEvents = 0;
    let batch = [];

    try {
        await producer.connect();

        console.log("Replay connected to Kafka");
        console.log(`Target rate: ${EVENTS_PER_SECOND} events/sec`);

        const lines = createInterface({
            input: createReadStream(DATA_FILE, {
                encoding: "utf8"
            }),
            crlfDelay: Infinity
        });

        for await (const line of lines) {
            if (stopping) break;
            if (!line.trim()) continue;

            const event = JSON.parse(line);

            batch.push({
                key: `${event.wiki}:${event.title}`,
                value: JSON.stringify(event)
            });

            if (batch.length === BATCH_SIZE) {
                await sendBatch(batch);

                totalEvents += batch.length;
                batch = [];

                if (totalEvents % 1000 === 0) {
                    console.log(`Replayed: ${totalEvents}`);
                }
            }
        }

        if (batch.length > 0) {
            await sendBatch(batch);
            totalEvents += batch.length;
        }

    } catch (error) {
        console.error("Replay error:", error.message);
        process.exitCode = 1;

    } finally {
        await producer.disconnect();
        console.log(`Total replayed events: ${totalEvents}`);
    }
}

startReplay();