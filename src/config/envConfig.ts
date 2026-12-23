
import dotenv from "dotenv";

dotenv.config();

const env = process.env;

export const {
    ACCESS_TOKEN_EXPIRY,
    DB_NAME,
    MONGO_URI,
    REFRESH_TOKEN_EXPIRY,
    ACCESS_TOKEN_SECRET,
    REFRESH_TOKEN_SECRET,
    AESHASH_IV,
    AESHASH_SALT,
    AESHASH_PASS_PHRASE,
    AWS_ACCESSKEYID,
    AWS_BUCKETNAME,
    AWS_REGION,
    AWS_SECRETACCESSKEY,
    SMS_SENDER_ID,
    SMS_AUTH_TOKEN,
    RAZORPAY_SECRET_KEY,
    RAZORPAY_KEY,
    SENDER_EMAIL_ADDRESS,
    AWS_SECRET_ACCESS_KEY,
    AWS_ACCESS_KEY_ID,
    ADMINEMAIL
} = env;

export const PORT = Number(env.PORT ?? 4000);

export const DEBUG_DB = env.DEBUG_DB === "true";

export const CORS_ORIGINS: string[] = env.CORS_ORIGINS
    ? JSON.parse(
        Buffer.from(env.CORS_ORIGINS, "base64").toString("utf8")
    )
    : ["http://127.0.0.1:5173"];

export default env;
