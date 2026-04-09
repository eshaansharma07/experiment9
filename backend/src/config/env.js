import dotenv from "dotenv";

dotenv.config();

const requiredKeys = ["PORT", "MONGODB_URI", "CLIENT_URL"];

for (const key of requiredKeys) {
  if (!process.env[key]) {
    throw new Error(`Missing required environment variable: ${key}`);
  }
}

export const env = {
  nodeEnv: process.env.NODE_ENV || "development",
  port: Number(process.env.PORT || 5000),
  mongoUri: process.env.MONGODB_URI,
  clientUrl: process.env.CLIENT_URL,
  logLevel: process.env.LOG_LEVEL || "dev",
};

