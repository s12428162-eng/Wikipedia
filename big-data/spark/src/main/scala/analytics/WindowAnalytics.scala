package analytics

import org.apache.spark.sql.{Column, DataFrame, RelationalGroupedDataset}
import org.apache.spark.sql.functions.{col, window}

object WindowAnalytics {
  val duration = "5 minutes"
  val watermarkDelay = "10 minutes"

  def group(events: DataFrame, dimensions: Column*): RelationalGroupedDataset =
    events.withWatermark("eventTime", watermarkDelay).groupBy((Seq(window(col("eventTime"), duration).as("window")) ++ dimensions): _*)
}
