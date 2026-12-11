package batch

import org.apache.spark.sql.{DataFrame, SparkSession}
import org.apache.spark.sql.expressions.Window
import org.apache.spark.sql.functions._
import org.apache.spark.sql.types._

object ArticleAnalytics {
  private val eventSchema = new StructType()
    .add("id", StringType)
    .add("title", StringType)
    .add("user", StringType)
    .add("wiki", StringType)
    .add("bot", BooleanType)
    .add("type", StringType)
    .add("timestamp", LongType)
    .add("namespace", IntegerType)

  def main(args: Array[String]): Unit = {
    val input = args.headOption.getOrElse("../data/wikipedia-edits-test.jsonl")
    val mongoUri = sys.env.getOrElse("MONGODB_URI", "mongodb://localhost:27017")
    val database = sys.env.getOrElse("MONGODB_DATABASE", "wikipulse")
    val spark = SparkSession.builder()
      .appName("Article Analytics")
      .master(sys.env.getOrElse("SPARK_MASTER", "local[*]"))
      .config("spark.sql.session.timeZone", "UTC")
      .config("spark.mongodb.write.connection.uri", mongoUri)
      .getOrCreate()

    try {
      val edits = spark.read.schema(eventSchema).json(input)
        .filter(
          col("type") === "edit" && col("namespace") === 0 &&
          length(trim(col("id"))) > 0 && length(trim(col("wiki"))) > 0 &&
          length(trim(col("title"))) > 0 && col("timestamp") > 0L
        )
        .dropDuplicates("id")
        .withColumn("eventTime", expr("timestamp_seconds(timestamp)"))

      val ranking = Window.partitionBy("windowStart", "windowEnd")
        .orderBy(desc("edits"), asc("wiki"), asc("title"))

      val results = edits
        .groupBy(window(col("eventTime"), "5 minutes"), col("wiki"), col("title"))
        .agg(count(lit(1)).as("edits"))
        .select(
          col("window.start").as("windowStart"),
          col("window.end").as("windowEnd"),
          col("wiki"),
          col("title"),
          col("edits")
        )
        .withColumn("rank", row_number().over(ranking))
        .withColumn("_id", sha2(to_json(struct(col("windowStart"), col("wiki"), col("title"))), 256))

      writeToMongo(edits.withColumnRenamed("id", "_id"), database, "processed_article_edits")
      writeToMongo(results, database, "article_window_stats")
      results.filter(col("rank") <= 10)
        .drop("_id")
        .orderBy(col("windowStart"), col("rank"))
        .show(50, truncate = false)
    } finally {
      spark.stop()
    }
  }

  private def writeToMongo(data: DataFrame, database: String, collection: String): Unit = {
    data.write.format("mongodb")
      .mode("append")
      .option("database", database)
      .option("collection", collection)
      .option("operationType", "replace")
      .option("upsertDocument", "true")
      .save()
  }
}
