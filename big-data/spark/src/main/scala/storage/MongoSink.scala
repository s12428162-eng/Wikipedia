package storage

import org.apache.spark.sql.DataFrame
import org.apache.spark.sql.functions.{coalesce, col, concat, lit}
import org.apache.spark.sql.streaming.StreamingQuery

object MongoSink {
  def start(windows: DataFrame, config: MongoConfig, checkpoint: String): StreamingQuery = {
    val documentId = concat(col("timestamp").cast("string"), lit(":"), coalesce(col("code"), lit("all")))

    windows
      .withColumn("_id", documentId)
      .writeStream
      .format("mongodb")
      .outputMode("append")
      .option("queryname", "wikipulse-dashboard")
      .option("checkpointlocation", checkpoint)
      .option("connection.uri", config.uri)
      .option("database", config.database)
      .option("collection", config.collection)
      .option("idfieldlist", "_id")
      .option("operationtype", "replace")
      .option("upsertdocument", "true")
      .start()
  }
}
