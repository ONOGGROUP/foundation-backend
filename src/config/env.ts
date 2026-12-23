import dotenv from "dotenv";

dotenv.config();

const parsePort = (value: string | undefined, fallback: number): number => {
  if (!value) return fallback;
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) && parsed > 0 && parsed <= 65535
    ? parsed
    : fallback;
};

const parseCorsOrigins = (value: string | undefined): string[] | "*" => {
  if (!value || value.trim() === "*") return "*";
  const origins = value
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);
  return origins.length > 0 ? origins : "*";
};

export const env = {
  NODE_ENV: process.env.NODE_ENV ?? "development",
  IS_PRODUCTION: process.env.NODE_ENV === "production",
  PORT: parsePort(process.env.PORT, 5000),
  CORS_ORIGIN: parseCorsOrigins(process.env.CORS_ORIGIN),
  MONGO_URI: process.env.MONGO_URI ?? "",
  DB_NAME: process.env.DB_NAME ?? "",
  DATABASE_URL: process.env.DATABASE_URL ?? "",
  JWT_SECRET: process.env.JWT_SECRET ?? "",
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN ?? "1d",
  JWT_REMEMBER_EXPIRES_IN: process.env.JWT_REMEMBER_EXPIRES_IN ?? "30d",
  FRONTEND_URL: (process.env.FRONTEND_URL ?? "http://localhost:3000").replace(
    /\/+$/,
    ""
  ),
  RESET_TOKEN_EXPIRES_MINUTES: parsePort(
    process.env.RESET_TOKEN_EXPIRES_MINUTES,
    30
  ),
  SUPERADMIN_NAME: process.env.SUPERADMIN_NAME ?? "",
  SUPERADMIN_EMAIL: process.env.SUPERADMIN_EMAIL?.trim().toLowerCase() ?? "",
  SUPERADMIN_PASSWORD: process.env.SUPERADMIN_PASSWORD ?? "",
} as const;

export const requireEnv = (key: keyof typeof env): string => {
  const value = env[key];
  if (typeof value !== "string" || value.trim().length === 0) {
    throw new Error(`Missing required environment variable: ${key}`);
  }
  return value;
};
