package evaluation

import org.apache.spark.sql.{Column, DataFrame}
import org.apache.spark.sql.functions._

object HyperLogLog {

  val DefaultRSD: Double = 0.05

  // Remove missing and empty editor names
  def validEditors(data: DataFrame): DataFrame = {
    data.filter(
      col("user").isNotNull &&
      length(trim(col("user"))) > 0
    )
  }

  // Exact distinct editor count
  def exactCount(data: DataFrame): Long = {
    validEditors(data)
      .agg(countDistinct(col("user")).alias("exactCount"))
      .first()
      .getAs[Long]("exactCount")
  }

  // Approximate distinct editor count using HLL++
  def approximateCount(
      data: DataFrame,
      rsd: Double = DefaultRSD
  ): Long = {
    validEditors(data)
      .agg(
        approx_count_distinct(col("user"), rsd)
          .alias("approxCount")
      )
      .first()
      .getAs[Long]("approxCount")
  }

  // Relative error percentage
  def relativeError(
      exact: Long,
      approximate: Long
  ): Double = {
    if (exact == 0L) {
      0.0
    } else {
      math.abs(approximate.toDouble - exact.toDouble) /
        exact.toDouble * 100.0
    }
  }

  // Estimated payload of distinct editor names
  def exactStateBytes(data: DataFrame): Long = {

    validEditors(data)
      .select(col("user"))
      .distinct()
      .agg(
        coalesce(
          sum(length(encode(col("user"), "UTF-8"))
            .cast("long")),
          lit(0L)
        ).alias("stateBytes")
      )
      .first()
      .getAs[Long]("stateBytes")
  }

  // Single HLL++ sketch payload in Spark 3.5.3
  // Verified using the execution plan at RSD = 0.05
  def hllStateBytes(): Long = {

    val bufferWords = 52L
    val bytesPerWord = 8L

    bufferWords * bytesPerWord
  }

  // HLL++ aggregation for streaming windows
  def streamingApproxCount(
      rsd: Double = DefaultRSD
  ): Column = {
    approx_count_distinct(
      when(length(trim(col("user"))) > 0, col("user")),
      rsd
    ).alias("estimatedUniqueEditors")
  }
}