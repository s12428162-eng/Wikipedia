package analytics

import evaluation.HyperLogLog
import org.apache.spark.sql.DataFrame
import org.apache.spark.sql.functions._

object DashboardAnalytics {
  def aggregate(events: DataFrame): DataFrame = {
    val wikiCode = when(col("language").isNotNull, col("wiki"))
    val scopes = array_distinct(array(lit(null).cast("string"), wikiCode))
    val scopedEdits = events.withColumn("code", explode(scopes))

    WindowAnalytics.group(scopedEdits, col("code"))
      .agg(
        count(lit(1)).as("totalEdits"),
        count(when(col("bot") === true, lit(1))).as("botEdits"),
        count(when(col("bot") === false, lit(1))).as("humanEdits"),
        count(when(col("bot").isNull, lit(1))).as("unknownEditorEdits"),
        HyperLogLog.streamingApproxCount()
      )
      .select(
        col("window.start").as("windowStart"),
        col("window.end").as("windowEnd"),
        unix_seconds(col("window.start")).as("timestamp"),
        col("code"),
        regexp_replace(regexp_extract(col("code"), "^(.+)wiki$", 1), "_", "-").as("language"),
        col("totalEdits"),
        col("totalEdits").as("edits"),
        col("botEdits"),
        col("humanEdits"),
        col("unknownEditorEdits"),
        col("estimatedUniqueEditors")
      )
  }
}