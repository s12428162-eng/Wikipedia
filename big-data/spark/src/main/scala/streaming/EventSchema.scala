package streaming

import org.apache.spark.sql.DataFrame
import org.apache.spark.sql.functions.{col, from_json}
import org.apache.spark.sql.types._

object EventSchema {
  private val corruptRecord = "_corrupt_record"

  val schema: StructType = new StructType()
    .add(StructField("id", StringType))
    .add(StructField("title", StringType))
    .add(StructField("user", StringType))
    .add(StructField("wiki", StringType))
    .add(StructField("bot", BooleanType))
    .add(StructField("type", StringType))
    .add(StructField("timestamp", LongType))
    .add(StructField("namespace", IntegerType))
    .add(StructField(corruptRecord, StringType))

  def parse(messages: DataFrame): DataFrame =
    messages
      .withColumn("event", from_json(col("payload"), schema, Map(
        "mode" -> "PERMISSIVE",
        "columnNameOfCorruptRecord" -> corruptRecord,
        "allowSingleQuotes" -> "false"
      )))
      .filter(col("event").isNotNull && col(s"event.$corruptRecord").isNull)
      .select(
        col("event.*"), col("kafkaKey"), col("kafkaTopic"), col("kafkaPartition"),
        col("kafkaOffset"), col("kafkaTimestamp")
      )
      .drop(corruptRecord)
}
