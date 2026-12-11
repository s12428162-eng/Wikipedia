import "dotenv/config";
import app from "./app.js";
import { startKafkaConsumer } from "./config/kafkaConsumer.js";

const PORT = Number(process.env.PORT) || 5000;

app.listen(PORT, () => {
  console.log("================================");
  console.log("WikiPulse Backend is running");
  console.log(`Server: http://localhost:${PORT}`);
  console.log(`Health: http://localhost:${PORT}/api/health`);
  console.log("================================");

  startKafkaConsumer()
    .then(() => console.log("Kafka Consumer started"))
    .catch((error) => {
      console.error("Kafka Consumer failed:", error.message);
    });
});