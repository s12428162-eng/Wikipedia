ThisBuild / scalaVersion := "2.12.18"
ThisBuild / version := "1.0.0"

val sparkVersion = "3.5.3"

lazy val root = (project in file("."))
  .settings(
    name := "WikiPulseSpark",

    libraryDependencies ++= Seq(
      "org.apache.spark" %% "spark-core" % sparkVersion,
      "org.apache.spark" %% "spark-sql" % sparkVersion,
      "org.apache.spark" %% "spark-sql-kafka-0-10" % sparkVersion,
      "org.mongodb.spark" %% "mongo-spark-connector" % "10.7.0"
    )
  )
