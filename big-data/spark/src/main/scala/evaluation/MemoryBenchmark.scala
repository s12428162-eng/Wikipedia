package evaluation

import org.apache.spark.scheduler._
import scala.collection.mutable

class MemoryBenchmark extends SparkListener {

  private val stageIds = mutable.Set.empty[Int]

  private val pendingJobs = mutable.Set.empty[Int]

  private var peakMemoryBytes: Long = 0L

  private var taskCount: Long = 0L

  private var activeGroup: String = ""

  // Reset measurements before each experiment
  def reset(groupId: String): Unit = synchronized {

    activeGroup = groupId

    stageIds.clear()
    pendingJobs.clear()

    peakMemoryBytes = 0L
    taskCount = 0L
  }

  // Track jobs belonging to the current experiment
  override def onJobStart(
      event: SparkListenerJobStart
  ): Unit = synchronized {

    if (
      event.properties != null &&
      event.properties.getProperty("spark.jobGroup.id") == activeGroup
    ) {

      stageIds ++= event.stageIds

      pendingJobs += event.jobId
    }
  }

  // Collect peak execution memory from Spark tasks
  override def onTaskEnd(
      event: SparkListenerTaskEnd
  ): Unit = synchronized {

    if (
      stageIds.contains(event.stageId) &&
      event.taskMetrics != null
    ) {

      val memory =
        event.taskMetrics.peakExecutionMemory

      peakMemoryBytes = math.max(
        peakMemoryBytes,
        memory
      )

      taskCount += 1
    }
  }

  // Remove completed jobs
  override def onJobEnd(
      event: SparkListenerJobEnd
  ): Unit = synchronized {

    pendingJobs -= event.jobId
  }

  // Return peak memory in bytes
  def getPeakMemoryBytes: Long = synchronized {
    peakMemoryBytes
  }

  // Convert bytes to MiB
  def getPeakMemoryMB: Double = synchronized {
    peakMemoryBytes / (1024.0 * 1024.0)
  }

  // Return number of monitored tasks
  def getTaskCount: Long = synchronized {
    taskCount
  }

  // Return number of unfinished jobs
  def getPendingJobs: Int = synchronized {
    pendingJobs.size
  }
}