# WikiPulse - Big Data Pipeline

## Overview

WikiPulse collects real-time Wikipedia edits using Wikimedia EventStreams and publishes them to Apache Kafka for processing with Spark Structured Streaming.

## Technologies

- Docker & Docker Compose
- Apache Kafka 3.9.1
- MongoDB 7.0
- Node.js
- KafkaJS
- Wikimedia EventStreams

## Dataset

- Total collected events: 50,000
- Format: JSONL
- Replay rate: approximately 50 events/second
- Source: Real Wikipedia edits

## Getting Started

### 1. Requirements

- Docker Desktop
- Node.js
- Git

### 2. Start Kafka and MongoDB

From the project root:

```bash
cd big-data
docker compose up -d
```

### 3. Check services

```bash
docker compose ps -a
```

Kafka should be healthy, MongoDB should be running, and initialization services should exit successfully.

### 4. Install producer dependencies

```bash
cd producer
npm ci
```

### 5. Collect live events

```bash
node producer.js
```

### 6. Replay collected events

Place the collected dataset in:

```text
big-data/data/wikipedia-edits.jsonl
```

Then, from the producer directory:

```bash
node replay.js
```

### Connection Details

| Service | Address |
|---|---|
| Kafka | localhost:9092 |
| Kafka Topic | wikipedia-edits |
| Partitions | 3 |
| MongoDB | localhost:27017 |

## Data Pipeline

Wikimedia EventStreams → Kafka Producer → Kafka → Spark Structured Streaming → MongoDB → Backend API → Dashboard

The producer and replay tool both publish the same JSON format to `wikipedia-edits`. Each message contains the fields `id`, `title`, `user`, `wiki`, `bot`, `type`, `timestamp`, and `namespace`. `timestamp` is Wikimedia event time in Unix seconds. The Kafka record key combines the wiki and article title, and the producer retains only main-namespace Wikipedia edits.

The Scala project under `spark/` provides the entry point and modules for ingestion and analytics. Dashboard results are currently displayed in the console. MongoDB integration will be handled separately by the storage module. The current backend dashboard API serves mock data.

### Run the Spark dashboard stream

Use JDK 17 and sbt. Set `SPARK_CHECKPOINT_DIR` to an absolute path on persistent storage outside the repository.

From `big-data/spark`, run the following commands in Windows PowerShell:

```powershell
$env:SPARK_CHECKPOINT_DIR = "$env:USERPROFILE\wikipulse-test-checkpoint"
$env:JDK_JAVA_OPTIONS = "--add-opens=java.base/sun.nio.ch=ALL-UNNAMED"
sbt run
```

| Environment variable | Default |
|---|---|
| `SPARK_MASTER` | `local[*]` when Spark's master is unset |
| `SPARK_CHECKPOINT_DIR` | Required. The console query uses the `dashboard-v1-console` subdirectory. |
| `KAFKA_BOOTSTRAP_SERVERS` | `localhost:9092` |
| `KAFKA_TOPIC` | `wikipedia-edits` |
| `KAFKA_STARTING_OFFSETS` | `earliest` on a new checkpoint |
| `KAFKA_MAX_OFFSETS_PER_TRIGGER` | Unset. Set a positive limit to bound catch-up batches. |

The Spark Structured Streaming pipeline reads Wikipedia events from Kafka, parses JSON, cleans and filters events, and uses Dataset and DataFrame transformations to calculate dashboard statistics.

Spark uses five-minute event-time windows and a two-minute watermark. Finalized windows are displayed in the console. The last window can remain open when input stops.

The output includes overall and per-edition statistics, including `timestamp`, `windowStart`, `windowEnd`, `totalEdits`, `edits`, `botEdits`, `humanEdits`, and `unknownEditorEdits`.

Checkpointing allows the streaming query to resume its offsets and window state. Use separate checkpoint roots for independent runs.

MongoDB storage and integration will be handled separately by the storage module. HLL++ results will be integrated once the HLL++ module is ready.


## Stop Services

From the big-data directory:

```bash
docker compose down
```

Do not use `docker compose down -v` unless you intend to delete the stored Docker volume data.

## Notes

- The Kafka topic is created automatically.
- Kafka storage permissions are configured automatically.
- Ports 9092 and 27017 must be available.
- The full dataset is shared separately with team members.
- Docker Compose was successfully tested with fresh volumes.
- Replay was tested with 30 events. Full dataset replay testing is pending.
