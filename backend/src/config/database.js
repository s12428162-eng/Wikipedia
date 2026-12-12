import { MongoClient } from "mongodb";

let client;

function getDatabase() {
  client ??= new MongoClient(
    process.env.MONGODB_URI || "mongodb://localhost:27017",
    {
      serverSelectionTimeoutMS: 5000,
    }
  );

  return client.db(
    process.env.MONGODB_DATABASE || "wikipulse"
  );
}

export function getArticleStats() {
  return getDatabase().collection("article_window_stats");
}

export function getDashboardWindows() {
  return getDatabase().collection(
   process.env.MONGODB_DASHBOARD_COLLECTION || "dashboard_windows_hll_v2"
  );
}
export async function checkMongoConnection() {
  try {
    const result = await getDatabase().command({ ping: 1 });
    return result.ok === 1;
  } catch {
    return false;
  }
}