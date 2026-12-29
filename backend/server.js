import http from "node:http";
import handleRequest from "./app.js";
import { getMongoUri, initDatabase } from "./db.js";

const PORT = Number(process.env.PORT || 5000);
const server = http.createServer(handleRequest);

if (!process.env.VERCEL) {
  if (getMongoUri()) {
    initDatabase()
      .then(() => {
        console.log("Connected to MongoDB database: trinetra");
      })
      .catch((err) => {
        console.error("[MongoDB startup warning]", err.message);
      });
  } else {
    console.warn(
      "[MongoDB warning] MONGODB_URI is not set. API will return 503 for DB routes until configured."
    );
  }

  server.listen(PORT, () => {
    console.log(`Trinetra Realty API server running on http://localhost:${PORT}`);
  });
}

export default handleRequest;
