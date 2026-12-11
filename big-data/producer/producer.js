import { Kafka, Partitioners } from "kafkajs";
import { mkdir, readFile, appendFile } from "node:fs/promises";
import { setTimeout as delay } from "node:timers/promises";

const kafka = new Kafka({
    clientId: "wikipulse-producer",
    brokers: ["localhost:9092"]
});

const producer = kafka.producer({
    allowAutoTopicCreation: false,
    createPartitioner: Partitioners.DefaultPartitioner
});

const STREAM_URL =
    "https://stream.wikimedia.org/v2/stream/recentchange";

const TOPIC = "wikipedia-edits";
const TARGET_EVENTS = 50000;
const LIVE_MODE = process.argv.includes("--live");

const DATA_DIR = new URL("../data/", import.meta.url);
const DATA_FILE = new URL(
    "wikipedia-edits.jsonl",
    DATA_DIR
);

const controller = new AbortController();

process.once("SIGINT", () => {
    console.log("\nStopping producer safely...");
    controller.abort();
});

// Read previously saved events
async function loadSavedIds() {
    try {
        const content = await readFile(DATA_FILE, "utf8");

        return new Set(
            content
                .split("\n")
                .filter(line => line.trim())
                .map(line => JSON.parse(line).id)
        );
    } catch (error) {
        if (error.code === "ENOENT") {
            return new Set();
        }

        throw error;
    }
}

// Receive events and reconnect if necessary
async function* receiveEvents() {
    while (!controller.signal.aborted) {
        try {
            const response = await fetch(STREAM_URL, {
                headers: {
                    "Accept": "application/json",
                    "User-Agent": "WikiPulse/1.0 (https://github.com/s12428162-eng/Wikipedia)"
                },
                signal: controller.signal
            });

            if (!response.ok) {
                throw new Error(`HTTP ${response.status}`);
            }

            console.log("Connected to Wikimedia");

            let buffer = "";

            const stream = response.body.pipeThrough(
                new TextDecoderStream()
            );

            for await (const chunk of stream) {
                buffer += chunk;

                const lines = buffer.split("\n");
                buffer = lines.pop();

                for (const line of lines) {
                    if (controller.signal.aborted) return;
                    if (!line.trim()) continue;

                    yield JSON.parse(line);
                }
            }

        } catch (error) {
            if (controller.signal.aborted) return;

            console.error(
                "Wikimedia connection error:",
                error.message
            );
        }

        if (controller.signal.aborted) return;

        console.log("Reconnecting in 5 seconds...");
        await delay(5000);
    }
}

// Main producer
async function startProducer() {
    let savedIds = new Set();
    let liveCount = 0;

    try {
        if (!LIVE_MODE) {
            await mkdir(DATA_DIR, { recursive: true });

            savedIds = await loadSavedIds();

            console.log(`Previously saved: ${savedIds.size}`);

            if (savedIds.size >= TARGET_EVENTS) {
                console.log("Target already reached");
                return;
            }
        } else {
            console.log("Live Streaming Mode");
        }

        await producer.connect();
        console.log("Connected to Kafka");

        for await (const data of receiveEvents()) {

            if (controller.signal.aborted) break;

            if (data.meta?.domain === "canary") continue;
            if (!data.server_name?.endsWith(".wikipedia.org")) continue;
            if (data.type !== "edit") continue;
            if (data.namespace !== 0) continue;

            const event = {
                id: data.meta?.id ?? `${data.wiki}:${data.id}`,
                title: data.title,
                user: data.user,
                wiki: data.wiki,
                bot: data.bot,
                type: data.type,
                timestamp: data.timestamp,
                namespace: data.namespace
            };

            if (savedIds.has(event.id)) continue;

            const message = JSON.stringify(event);

            await producer.send({
                topic: TOPIC,
                messages: [{
                    key: `${event.wiki}:${event.title}`,
                    value: message
                }]
            });

            await appendFile(
                DATA_FILE,
                message + "\n",
                "utf8"
            );

         savedIds.add(event.id);

if (LIVE_MODE) {
    liveCount++;

    if (savedIds.size > 10000) {
        savedIds.delete(savedIds.values().next().value);
    }

    console.log(
        `[LIVE ${liveCount}] ${event.wiki} | ${event.title}`
    );
} else {
    await appendFile(
        DATA_FILE,
        message + "\n",
        "utf8"
    );

    console.log(
        `[${savedIds.size}/${TARGET_EVENTS}] ${event.wiki} | ${event.title}`
    );

    if (savedIds.size >= TARGET_EVENTS) break;
}
        }
    } catch (error) {
        console.error("Producer error:", error.message);
        process.exitCode = 1;

    } finally {
        controller.abort();
        await producer.disconnect();

       console.log(
        LIVE_MODE
        ? `Total live events sent: ${liveCount}`
        : `Total saved events: ${savedIds.size}`
);
    }
}

startProducer();