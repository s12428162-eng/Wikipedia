package evaluation

import common.SparkConfig
import org.apache.spark.sql.functions._
import scala.collection.mutable.ArrayBuffer

object HLLEvaluation {

  val DatasetSizes: Seq[Int] =
    Seq(1000, 5000, 10000, 25000, 50000)

  case class EvaluationResult(
      datasetSize: Int,
      exactCount: Long,
      approxCount: Long,
      relativeError: Double,
      exactRuntime: Double,
      hllRuntime: Double,
      exactMemory: MemoryBenchmark,
      hllMemory: MemoryBenchmark,
      exactStateBytes: Long,
      hllStateBytes: Long
  )

  def measureTime[T](operation: => T): (T, Double) = {

    val start = System.nanoTime()
    val result = operation
    val seconds = (System.nanoTime() - start) / 1e9

    (result, seconds)
  }

  def median(values: Seq[Double]): Double = {

    require(values.nonEmpty)

    val sorted = values.sorted
    val middle = sorted.size / 2

    if (sorted.size % 2 == 0)
      (sorted(middle - 1) + sorted(middle)) / 2.0
    else
      sorted(middle)
  }

  def main(args: Array[String]): Unit = {

    val spark = SparkConfig.session()
    val sc = spark.sparkContext

    sc.setLogLevel("WARN")

    val testMode = args.contains("--test")

    val results =
      ArrayBuffer.empty[EvaluationResult]

    try {

      val inputPath = args
        .find(arg => !arg.startsWith("--"))
        .getOrElse("../data/wikipedia-edits.jsonl")

      val data = spark.read
        .json(inputPath)
        .filter(col("id").isNotNull)
        .dropDuplicates("id")
        .cache()

      val totalEvents = data.count()

      println(s"Total available events: $totalEvents")

      val sizes =
        if (testMode) Seq(30)
        else DatasetSizes

      try {

        for (size <- sizes) {

          if (totalEvents >= size) {

            val sample = data
              .orderBy(col("timestamp"), col("id"))
              .limit(size)
              .cache()

            try {

              sample.count()

              // Estimate algorithm state payload
              // Outside timed benchmark operations
              val exactStateBytes =
                HyperLogLog.exactStateBytes(sample)

              val hllStateBytes =
                HyperLogLog.hllStateBytes()

              // Warm-up
              HyperLogLog.exactCount(sample)
              HyperLogLog.approximateCount(sample)

              val exactMemory = new MemoryBenchmark
              val hllMemory = new MemoryBenchmark

              val exactGroup = s"exact-$size"
              val hllGroup = s"hll-$size"

              exactMemory.reset(exactGroup)
              hllMemory.reset(hllGroup)

              sc.addSparkListener(exactMemory)
              sc.addSparkListener(hllMemory)

              val exactTimes =
                ArrayBuffer.empty[Double]

              val hllTimes =
                ArrayBuffer.empty[Double]

              var exactCount = 0L
              var approxCount = 0L

              def runExact(): Unit = {

                sc.setJobGroup(
                  exactGroup,
                  s"Exact Count - $size"
                )

                try {

                  val (count, runtime) =
                    measureTime {
                      HyperLogLog.exactCount(sample)
                    }

                  exactCount = count
                  exactTimes += runtime

                } finally {
                  sc.clearJobGroup()
                }
              }

              def runHll(): Unit = {

                sc.setJobGroup(
                  hllGroup,
                  s"HLL++ Count - $size"
                )

                try {

                  val (count, runtime) =
                    measureTime {
                      HyperLogLog.approximateCount(sample)
                    }

                  approxCount = count
                  hllTimes += runtime

                } finally {
                  sc.clearJobGroup()
                }
              }

              // Run each algorithm five times
              for (run <- 1 to 5) {

                if (run % 2 == 1) {
                  runExact()
                  runHll()
                } else {
                  runHll()
                  runExact()
                }
              }

              val relativeError =
                HyperLogLog.relativeError(
                  exactCount,
                  approxCount
                )

              results += EvaluationResult(
                datasetSize = size,
                exactCount = exactCount,
                approxCount = approxCount,
                relativeError = relativeError,
                exactRuntime = median(exactTimes.toSeq),
                hllRuntime = median(hllTimes.toSeq),
                exactMemory = exactMemory,
                hllMemory = hllMemory,
                exactStateBytes = exactStateBytes,
                hllStateBytes = hllStateBytes
              )

              println(
                s"Completed experiment: $size events"
              )

            } finally {
              sample.unpersist()
            }

          } else {

            println(
              s"Skipping $size: insufficient events"
            )
          }
        }

      } finally {
        data.unpersist()
      }

    } finally {
      spark.stop()
    }

    // Read completed memory measurements
    for (result <- results) {

      val exactMemoryMB =
        result.exactMemory.getPeakMemoryMB

      val hllMemoryMB =
        result.hllMemory.getPeakMemoryMB

      val validMemory =
        result.exactMemory.getTaskCount > 0 &&
        result.hllMemory.getTaskCount > 0 &&
        result.exactMemory.getPendingJobs == 0 &&
        result.hllMemory.getPendingJobs == 0

      val stateReduction =
        if (result.exactStateBytes > 0)
          (
            1.0 -
              result.hllStateBytes.toDouble /
              result.exactStateBytes.toDouble
          ) * 100.0
        else
          Double.NaN

      println("\n================================")

      println(
        s"Dataset Size: ${result.datasetSize}"
      )

      println(
        s"Exact Count: ${result.exactCount}"
      )

      println(
        s"HLL++ Count: ${result.approxCount}"
      )

      println(
        f"Relative Error: ${result.relativeError}%.2f%%"
      )

      println(
        f"Exact Runtime: ${result.exactRuntime}%.4f sec"
      )

      println(
        f"HLL++ Runtime: ${result.hllRuntime}%.4f sec"
      )

      println(
        f"Exact Peak Task Memory: $exactMemoryMB%.6f MiB"
      )

      println(
        f"HLL++ Peak Task Memory: $hllMemoryMB%.6f MiB"
      )

      println(
        s"Exact Monitored Tasks: ${result.exactMemory.getTaskCount}"
      )

      println(
        s"HLL++ Monitored Tasks: ${result.hllMemory.getTaskCount}"
      )

      // Algorithm state payload comparison
      println(
        s"Exact State Payload: ${result.exactStateBytes} Bytes"
      )

      println(
        s"HLL++ Sketch Payload: ${result.hllStateBytes} Bytes"
      )

      if (result.exactStateBytes > 0) {
        println(
          f"Estimated State Payload Reduction: $stateReduction%.2f%%"
        )
      } else {
        println("Estimated State Payload Reduction: N/A")
      }

      if (!validMemory) {

        println(
          "WARNING: Incomplete memory metrics. Result not saved."
        )

      } else if (testMode) {

        println(
          "Test mode: MongoDB storage skipped."
        )

      } else {

        HLLEvaluationSink.save(
          datasetSize = result.datasetSize,
          exactCount = result.exactCount,
          approxCount = result.approxCount,
          relativeError = result.relativeError,
          exactRuntime = result.exactRuntime,
          hllRuntime = result.hllRuntime,
          exactMemory = exactMemoryMB,
          hllMemory = hllMemoryMB,
          exactStateBytes = result.exactStateBytes,
          hllStateBytes = result.hllStateBytes
        )
      }

      println("================================")
    }
  }
}