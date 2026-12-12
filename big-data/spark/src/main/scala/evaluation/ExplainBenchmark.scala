package evaluation

import common.SparkConfig
import org.apache.spark.sql.functions._

object ExplainBenchmark {

  def main(args: Array[String]): Unit = {

    val spark = SparkConfig.session()
    spark.sparkContext.setLogLevel("WARN")

    try {

      val data = spark.read
        .json("../data/wikipedia-edits.jsonl")
        .filter(col("id").isNotNull)
        .dropDuplicates("id")
        .orderBy(col("timestamp"), col("id"))
        .limit(10000)
        .cache()

      try {

        println(s"Dataset size: ${data.count()}")

        val editors = HyperLogLog.validEditors(data)

        val exact = editors.agg(
          countDistinct(col("user")).alias("exactCount")
        )

        val approximate = editors.agg(
          approx_count_distinct(
            col("user"),
            HyperLogLog.DefaultRSD
          ).alias("approxCount")
        )

        println("\n===== EXACT EXECUTION PLAN =====")

        exact.collect()
        exact.explain("formatted")

        println("\n===== HLL++ EXECUTION PLAN =====")

        approximate.collect()
        approximate.explain("formatted")

      } finally {
        data.unpersist()
      }

    } finally {
      spark.stop()
    }
  }
}