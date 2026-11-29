import mongoose from "mongoose";
import { config } from "./config.js";
import { createApp } from "./app.js";

await mongoose.connect(config.mongoUri);
console.log("MongoDB connected");
const app=createApp();
app.listen(config.port,()=>console.log(`FinTrack API listening on http://localhost:${config.port}`));
