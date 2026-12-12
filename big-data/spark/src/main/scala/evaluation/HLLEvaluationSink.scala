package evaluation

import com.mongodb.client.MongoClients
import com.mongodb.client.model.ReplaceOptions
import org.bson.Document
import java.util.Date

object HLLEvaluationSink {

  private val mongoUri =
    sys.env.getOrElse(
      "MONGODB_URI",
      "mongodb://localhost:27017"
    )

  private val database =
    sys.env.getOrElse(
      "MONGODB_DATABASE",
      "wikipulse"
    )

  private val collection = "hll_evaluation"

  def save(
      datasetSize: Int,
      exactCount: Long,
      approxCount: Long,
      relativeError: Double,
      exactRuntime: Double,
      hllRuntime: Double,
      exactMemory: Double,
      hllMemory: Double,
      exactStateBytes: Long,
      hllStateBytes: Long
  ): Unit = {

    val client = MongoClients.create(mongoUri)

    try {

      val target = client
        .getDatabase(database)
        .getCollection(collection)

      val id = s"hll-$datasetSize"

      val document = new Document("_id", id)
        .append("datasetSize", datasetSize)
        .append("exactCount", exactCount)
        .append("approxCount", approxCount)
        .append("relativeError", relativeError)
        .append("exactRuntimeSec", exactRuntime)
        .append("hllRuntimeSec", hllRuntime)
        .append("exactMemoryMB", exactMemory)
        .append("hllMemoryMB", hllMemory)
        .append("memoryMetric", "peakTaskExecutionMemory")
        .append("memoryUnit", "MiB")
        .append("exactStateBytes", exactStateBytes)
        .append("hllStateBytes", hllStateBytes)
        .append("stateMemoryUnit", "Bytes")
        .append("stateMemoryMetric", "estimatedPayloadBytes")
        .append("exactStateMetric", "distinctEditorUtf8Bytes")
        .append("hllStateMetric", "singleSketchLongBufferBytes")
        .append("runtimeMetric", "median")
        .append("repetitions", 5)
        .append("rsd", HyperLogLog.DefaultRSD)
        .append("createdAt", new Date())

      target.replaceOne(
        new Document("_id", id),
        document,
        new ReplaceOptions().upsert(true)
      )

      println(s"Saved evaluation: $datasetSize events")

    } finally {
      client.close()
    }
  }
}