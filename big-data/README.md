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

The Scala project under `spark/` provides the entry point and modules for ingestion, analytics, and storage. MongoDB is the handoff to the backend. The current backend dashboard API serves mock data and has no database reader.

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
