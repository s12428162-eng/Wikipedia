package common

import java.sql.Timestamp

import org.apache.spark.sql.{DataFrame, Dataset, Encoders}

final case class WikipediaEvent(
  id: String,
  title: String,
  user: Option[String],
  wiki: Option[String],
  bot: Option[Boolean],
  `type`: String,
  timestamp: Long,
  namespace: Int,
  eventTime: Timestamp,
  language: Option[String],
  kafkaKey: Option[String],
  kafkaTopic: String,
  kafkaPartition: Int,
  kafkaOffset: Long,
  kafkaTimestamp: Option[Timestamp]
)

object WikipediaEvent {
  def asDataset(cleaned: DataFrame): Dataset[WikipediaEvent] =
    cleaned.as[WikipediaEvent](Encoders.product[WikipediaEvent])
}
