package analytics

import org.apache.spark.sql.DataFrame
import org.apache.spark.sql.functions.{col, count, lit}

object DashboardAnalytics {
  def aggregate(events: DataFrame): DataFrame =
    WindowAnalytics.group(events)
      .agg(count(lit(1)).as("totalEdits"))
      .select(
        col("window.start").as("windowStart"),
        col("window.end").as("windowEnd"),
        col("totalEdits")
      )
}
