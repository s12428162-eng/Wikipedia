package common

import org.apache.hadoop.fs.Path
import org.apache.spark.SparkConf
import org.apache.spark.sql.SparkSession

object SparkConfig {
  def dashboardCheckpoint(): String = {
    val root = sys.env.get("SPARK_CHECKPOINT_DIR").map(_.trim).filter(_.nonEmpty)
      .getOrElse(throw new IllegalArgumentException(
        "Set SPARK_CHECKPOINT_DIR to a persistent checkpoint root outside the repository"
      ))
    val path = new Path(root)
    require(path.isAbsolute, "SPARK_CHECKPOINT_DIR must be an absolute path or filesystem URI")
    new Path(path, "dashboard-v1").toString
  }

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
