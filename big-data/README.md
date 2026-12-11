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

The Scala project under `spark/` processes Kafka events and writes dashboard aggregates to MongoDB. The current backend dashboard API still serves mock data, so the stored aggregates can be inspected directly in MongoDB.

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
| `SPARK_CHECKPOINT_DIR` | Required. MongoDB uses the `dashboard-v1` subdirectory. |
| `KAFKA_BOOTSTRAP_SERVERS` | `localhost:9092` |
| `KAFKA_TOPIC` | `wikipedia-edits` |
| `KAFKA_STARTING_OFFSETS` | `earliest` on a new checkpoint |
| `KAFKA_MAX_OFFSETS_PER_TRIGGER` | Unset. Set a positive limit to bound catch-up batches. |
| `MONGODB_URI` | `mongodb://localhost:27017` |
| `MONGODB_DATABASE` | `wikipulse` |
| `MONGODB_DASHBOARD_COLLECTION` | `dashboard_windows` |

Spark settings `spark.mongodb.write.connection.uri`, `spark.mongodb.write.database`, and `spark.mongodb.write.collection` take precedence over the matching environment variables.

The Spark Structured Streaming pipeline reads Wikipedia events from Kafka, parses JSON, cleans and filters events, and uses Dataset and DataFrame transformations to calculate dashboard statistics.

Spark writes finalized five-minute event-time windows after the two-minute watermark reaches the window end. The last window can remain open when input stops.

MongoDB stores one overall document per populated window and one document per known Wikipedia edition in that window. Overall documents have a null `code`. Edition documents include the wiki code (for example, `enwiki`) and normalized `language` (for example, `en`). `timestamp` is the window start in Unix seconds. `windowStart` and `windowEnd` are BSON dates. Counts include `totalEdits`, `edits`, `botEdits`, `humanEdits`, and `unknownEditorEdits`.

The sink replaces or inserts documents by a stable `_id` built from the window timestamp and edition code, with `all` used for the overall document. Retrying a write for the same window and edition keeps one document. Resume with the same checkpoint, Kafka topic, and MongoDB destination to recover offsets and window state. Use separate checkpoint roots and collections for independent replays.

To inspect the five most recent overall windows with the default Compose configuration, run from `big-data`:

```powershell
docker compose exec mongodb mongosh wikipulse --quiet --eval 'db.dashboard_windows.find({code: null}).sort({timestamp: -1}).limit(5).toArray()'
```

Read overall documents in ascending `timestamp` order for the edit activity series.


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
