package streaming

import org.apache.spark.sql.{DataFrame, SparkSession}
import org.apache.spark.sql.functions.col

object KafkaReader {
  def read(spark: SparkSession): DataFrame = {
    val reader = spark.readStream
      .format("kafka")
      .option("kafka.bootstrap.servers", sys.env.getOrElse("KAFKA_BOOTSTRAP_SERVERS", "localhost:9092"))
      .option("subscribe", sys.env.getOrElse("KAFKA_TOPIC", "wikipedia-edits"))
      .option("startingOffsets", sys.env.getOrElse("KAFKA_STARTING_OFFSETS", "earliest"))
      .option("failOnDataLoss", "true")
      .option("kafka.allow.auto.create.topics", "false")

    sys.env.get("KAFKA_MAX_OFFSETS_PER_TRIGGER").foreach { limit =>
      reader.option("maxOffsetsPerTrigger", limit)
    }

    reader.load().select(
      col("value").cast("string").as("payload"),
      col("key").cast("string").as("kafkaKey"),
      col("topic").as("kafkaTopic"),
      col("partition").as("kafkaPartition"),
      col("offset").as("kafkaOffset"),
      col("timestamp").as("kafkaTimestamp")
    )
  }
}
