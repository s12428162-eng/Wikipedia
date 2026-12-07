import analytics.DashboardAnalytics
import common.{SparkConfig, WikipediaEvent}
import streaming.{DataCleaner, EventSchema, KafkaReader}

object Main {
  def main(args: Array[String]): Unit = {
    val checkpoint = SparkConfig.dashboardCheckpoint()
    val spark = SparkConfig.session()
    spark.sparkContext.setLogLevel("WARN")
    try {
      val messages = KafkaReader.read(spark)
      val events = WikipediaEvent.asDataset(DataCleaner.clean(EventSchema.parse(messages)))
      val windows = DashboardAnalytics.aggregate(events.toDF())

      val query = windows.writeStream
        .format("console")
        .outputMode("append")
        .option("truncate", "false")
        .option("checkpointLocation", checkpoint + "-console")
        .start()
      try query.awaitTermination()
      finally if (query.isActive) query.stop()
    } finally {
      spark.stop()
    }
  }
}
