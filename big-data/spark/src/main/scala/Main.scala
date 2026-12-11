import analytics.DashboardAnalytics
import common.{SparkConfig, WikipediaEvent}
import storage.{MongoConfig, MongoSink}
import streaming.{DataCleaner, EventSchema, KafkaReader}

object Main {
  def main(args: Array[String]): Unit = {
    val checkpoint = SparkConfig.dashboardCheckpoint()
    val spark = SparkConfig.session()

    try {
      val messages = KafkaReader.read(spark)
      val events = WikipediaEvent.asDataset(DataCleaner.clean(EventSchema.parse(messages)))
      val windows = DashboardAnalytics.aggregate(events.toDF())

      val query = MongoSink.start(windows, MongoConfig.from(spark), checkpoint)
      try query.awaitTermination()
      finally if (query.isActive) query.stop()
    } finally {
      spark.stop()
    }
  }
}
