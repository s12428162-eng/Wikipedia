
# WikiPulse - Big Data Pipeline

## Overview

WikiPulse is a real-time Wikipedia edit monitoring and analytics platform. It collects Wikipedia edit events from Wikimedia EventStreams, publishes them to Kafka, processes them using Spark, stores analytics in MongoDB, and displays results through a React dashboard.

## Technologies

- Docker & Docker Compose
- Apache Kafka 3.9.1
- MongoDB 7.0
- Apache Spark 3.5.3
- Spark SQL
- Spark Structured Streaming
- Scala 2.12.18
- HyperLogLog++ (HLL++)
- Node.js and Express.js
- KafkaJS
- React and Vite
- Wikimedia EventStreams

## Architecture

Wikimedia EventStreams -> Kafka Producer -> Kafka -> Spark Structured Streaming -> MongoDB -> Backend API -> Dashboard

The backend also consumes Kafka events directly for Live Monitoring.

## Dataset

- Source: Real Wikipedia edit events.
- Format: JSONL.
- Validated dataset: 62,475 unique event IDs in the local evaluation run.
- HLL++ benchmark sizes: 1,000, 5,000, 10,000, 25,000 and 50,000 events.
- Replay rate: approximately 50 events per second.

Dataset location:

```text
big-data/data/wikipedia-edits.jsonl
```

The full dataset is shared separately with team members.

## Requirements

- Docker Desktop
- Node.js 24 recommended
- JDK 17
- sbt
- Git
- IntelliJ IDEA with Scala plugin (optional)

## Getting Started

### 1. Start Kafka and MongoDB

From the project root:

```powershell
cd big-data
docker compose up -d
docker compose ps -a
```

### 2. Install Producer Dependencies

From the big-data directory:

```powershell
cd producer
npm ci
```

### 3. Event Ingestion Modes

#### Continuous Live Streaming

Receive real-time Wikipedia events and publish them to Kafka:

```powershell
node producer.js --live
```

#### Dataset Collection

Collect and save events locally up to the configured target:

```powershell
node producer.js
```

#### Dataset Replay

Replay previously collected events:

```powershell
node replay.js
```

Run these commands from big-data/producer.

Use separate Kafka topics, checkpoints and MongoDB collections for independent replay experiments when necessary. Replaying old events into an active live stream may result in late events being discarded by the watermark.

### 4. Run Spark Structured Streaming

From big-data/spark:

```powershell
$env:SPARK_CHECKPOINT_DIR = "$env:USERPROFILE\WikiPulse-checkpoints"
sbt "runMain Main"
```

The checkpoint directory must be an absolute path outside the repository.

IntelliJ users can run the Main class using JDK 17 and the following VM option:

```text
--add-opens=java.base/sun.nio.ch=ALL-UNNAMED
```

## Streaming Analytics

Spark processes events using five-minute event-time windows and a two-minute watermark.

Finalized results are stored in the dashboard_windows_hll_v2 collection.

Each window includes:

- Total edits
- Human edits
- Bot edits
- Unknown editor type counts
- Wikipedia edition statistics
- Estimated distinct editors using HLL++

HyperLogLog++ uses Spark's approx_count_distinct with RSD = 0.05.

MongoDB documents are upserted using a stable identifier based on the window timestamp and Wikipedia edition.

The Overview Dashboard displays the estimated distinct editor count for the latest finalized five-minute window and a chart of estimates over time.

Distinct editor counts from separate windows are not added together.

The last window may remain open when no new events arrive.

## Article Analytics

Run the batch analysis from big-data/spark:

```powershell
sbt "runMain batch.ArticleAnalytics ../data/wikipedia-edits.jsonl"
```

Results are stored in MongoDB and displayed in the Articles Analytics page.

## HyperLogLog++ Evaluation

Run the complete evaluation from big-data/spark:

```powershell
sbt "runMain evaluation.HLLEvaluation ../data/wikipedia-edits.jsonl"
```

For a quick test using 30 events:

```powershell
sbt "runMain evaluation.HLLEvaluation ../data/wikipedia-edits.jsonl --test"
```

Test mode does not save results to MongoDB.

The evaluation compares:

- Exact distinct editor count
- Approximate distinct editor count
- Relative error
- Median execution time over five repetitions
- Peak Spark task execution memory
- Estimated algorithm state payload

Results are stored in the hll_evaluation collection.

RSD is a relative standard deviation target, not a guaranteed maximum error. Estimated state payload is different from actual Spark execution memory.

## Run Backend and Frontend

From the project root, open two separate terminals.

Backend:

```powershell
npm --prefix backend ci
npm --prefix backend run dev
```

Frontend:

```powershell
npm --prefix frontend ci
npm --prefix frontend run dev
```

## Application Pages

- Overview Dashboard
- Live Monitoring
- Articles Analytics
- HLL++ Evaluation

## Connection Details

| Service | Address |
|---|---|
| Kafka | localhost:9092 |
| Kafka Topic | wikipedia-edits |
| Kafka Partitions | 3 |
| MongoDB | localhost:27017 |
| Backend | http://localhost:5000 |
| Frontend | http://localhost:5173 |
| Spark UI (default) | http://localhost:4040 |

## MongoDB Collections

| Collection | Purpose |
|---|---|
| dashboard_windows_hll_v2 | Streaming dashboard aggregates with HLL++ |
| processed_article_edits | Processed batch edit events |
| article_window_stats | Article statistics and rankings |
| hll_evaluation | HLL++ benchmark results |

## Environment Variables

| Variable | Default |
|---|---|
| SPARK_MASTER | local[*] |
| SPARK_CHECKPOINT_DIR | Required for streaming |
| KAFKA_BOOTSTRAP_SERVERS | localhost:9092 |
| KAFKA_TOPIC | wikipedia-edits |
| KAFKA_STARTING_OFFSETS | earliest on a new checkpoint |
| KAFKA_MAX_OFFSETS_PER_TRIGGER | Unset |
| MONGODB_URI | mongodb://localhost:27017 |
| MONGODB_DATABASE | wikipulse |
| MONGODB_DASHBOARD_COLLECTION | dashboard_windows_hll_v2 |
| SPARK_UI_URL | http://localhost:4040 |

Spark MongoDB write configuration settings take precedence over their corresponding environment variables.

## Checkpointing

The current streaming checkpoint version is dashboard-v2.

The checkpoint stores Kafka offsets and streaming aggregation state.

Previous dashboard-v1 checkpoints are incompatible with the new HLL++ aggregation schema and should be preserved separately.

Resume streaming with the same checkpoint, Kafka topic and MongoDB destination.

## Stop Services

1. Stop the Kafka producer.
2. Stop Spark Streaming.
3. Stop the frontend and backend.
4. From big-data, run:

```powershell
docker compose stop
```

Do not use docker compose down -v unless you intend to delete stored Docker volume data.
