import mongoose from "mongoose";
import { config } from "./config.js";
import { createApp } from "./app.js";

await mongoose.connect(config.mongoUri);
console.log("MongoDB connected");

const app = createApp();

app.listen(config.port, "0.0.0.0", () => {
  console.log(`FinTrack API listening on port ${config.port}`);
});
