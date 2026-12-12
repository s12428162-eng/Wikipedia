package storage

import org.apache.spark.sql.SparkSession

final case class MongoConfig(uri: String, database: String, collection: String)

object MongoConfig {
  def from(spark: SparkSession): MongoConfig = {
    def setting(option: String, env: String, default: String): String =
      spark.conf.getOption(s"spark.mongodb.write.$option").map(_.trim).filter(_.nonEmpty)
        .orElse(sys.env.get(env).map(_.trim).filter(_.nonEmpty))
        .getOrElse(default)

    MongoConfig(
      uri = setting("connection.uri", "MONGODB_URI", "mongodb://localhost:27017"),
      database = setting("database", "MONGODB_DATABASE", "wikipulse"),
      collection = setting("collection", "MONGODB_DASHBOARD_COLLECTION", "dashboard_windows_hll_v2")
    )
  }
}
