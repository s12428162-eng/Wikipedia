package streaming

import org.apache.spark.sql.{Column, DataFrame}
import org.apache.spark.sql.functions._

object DataCleaner {
  private val latestEpochSecond = 253402300799L
  private val wikiPattern = "^([a-z]{2,}(?:[_-][a-z0-9]+)*)wiki$"

  private def nonBlank(value: Column): Column = {
    val trimmed = trim(value)
    when(length(trimmed) > 0, trimmed)
  }

  def clean(events: DataFrame): DataFrame = {
    val normalized = events
      .withColumn("id", nonBlank(col("id")))
      .withColumn("title", nonBlank(col("title")))
      .withColumn("user", nonBlank(col("user")))
      .withColumn("wiki", lower(nonBlank(col("wiki"))))
      .withColumn("type", lower(nonBlank(col("type"))))

    normalized
      .filter(
        col("id").isNotNull && col("title").isNotNull &&
          col("type") === "edit" && col("namespace") === 0
      )
      .withColumn("language", regexp_replace(
        nonBlank(regexp_extract(col("wiki"), wikiPattern, 1)), "_", "-"
      ))
      .filter(col("timestamp").between(1L, latestEpochSecond))
      .withColumn("eventTime", timestamp_seconds(col("timestamp")))
      .filter(
        col("kafkaTimestamp").isNull ||
          col("eventTime") <= col("kafkaTimestamp") + expr("INTERVAL 5 MINUTES")
      )
  }
}
