package common

import org.apache.spark.SparkConf
import org.apache.spark.sql.SparkSession

object SparkConfig {
  def session(): SparkSession = {
    val config = new SparkConf()
    if (!config.contains("spark.master")) {
      config.setMaster(sys.env.getOrElse("SPARK_MASTER", "local[*]"))
    }

    SparkSession.builder()
      .config(config)
      .appName("WikiPulseSpark")
      .config("spark.sql.session.timeZone", "UTC")
      .getOrCreate()
  }
}
