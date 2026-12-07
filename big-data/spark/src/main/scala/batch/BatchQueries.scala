package batch

import org.apache.spark.sql.DataFrame
import org.apache.spark.sql.functions.col

object BatchQueries {
  def editActivity(windows: DataFrame): DataFrame =
    windows
      .filter(col("code").isNull)
      .select("timestamp", "windowStart", "windowEnd", "edits")
      .orderBy(col("timestamp"))
}
