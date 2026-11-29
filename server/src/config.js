import dotenv from "dotenv";
dotenv.config({ path: new URL("../.env", import.meta.url).pathname });

export const config = {
  port: Number(process.env.PORT || 5000),
  mongoUri: process.env.MONGO_URI || "mongodb://localhost:27017/fintrack",
  jwtSecret: process.env.JWT_SECRET || "development-only-secret-change-for-production",
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || "7d",
  clientUrl: process.env.CLIENT_URL || "http://localhost:5173",
  nodeEnv: process.env.NODE_ENV || "development"
};
