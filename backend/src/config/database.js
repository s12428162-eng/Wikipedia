import { MongoClient } from "mongodb";

let client;

export function getArticleStats() {
  client ??= new MongoClient(process.env.MONGODB_URI || "mongodb://localhost:27017", {
    serverSelectionTimeoutMS: 5000,
  });
  return client.db(process.env.MONGODB_DATABASE || "wikipulse").collection("article_window_stats");
}
