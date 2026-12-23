"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.CORS_ORIGINS = exports.DEBUG_DB = exports.PORT = exports.ADMINEMAIL = exports.AWS_ACCESS_KEY_ID = exports.AWS_SECRET_ACCESS_KEY = exports.SENDER_EMAIL_ADDRESS = exports.RAZORPAY_KEY = exports.RAZORPAY_SECRET_KEY = exports.SMS_AUTH_TOKEN = exports.SMS_SENDER_ID = exports.AWS_SECRETACCESSKEY = exports.AWS_REGION = exports.AWS_BUCKETNAME = exports.AWS_ACCESSKEYID = exports.AESHASH_PASS_PHRASE = exports.AESHASH_SALT = exports.AESHASH_IV = exports.REFRESH_TOKEN_SECRET = exports.ACCESS_TOKEN_SECRET = exports.REFRESH_TOKEN_EXPIRY = exports.MONGO_URI = exports.DB_NAME = exports.ACCESS_TOKEN_EXPIRY = void 0;
const dotenv_1 = __importDefault(require("dotenv"));
dotenv_1.default.config();
const env = process.env;
({ ACCESS_TOKEN_EXPIRY: exports.ACCESS_TOKEN_EXPIRY, DB_NAME: exports.DB_NAME, MONGO_URI: exports.MONGO_URI, REFRESH_TOKEN_EXPIRY: exports.REFRESH_TOKEN_EXPIRY, ACCESS_TOKEN_SECRET: exports.ACCESS_TOKEN_SECRET, REFRESH_TOKEN_SECRET: exports.REFRESH_TOKEN_SECRET, AESHASH_IV: exports.AESHASH_IV, AESHASH_SALT: exports.AESHASH_SALT, AESHASH_PASS_PHRASE: exports.AESHASH_PASS_PHRASE, AWS_ACCESSKEYID: exports.AWS_ACCESSKEYID, AWS_BUCKETNAME: exports.AWS_BUCKETNAME, AWS_REGION: exports.AWS_REGION, AWS_SECRETACCESSKEY: exports.AWS_SECRETACCESSKEY, SMS_SENDER_ID: exports.SMS_SENDER_ID, SMS_AUTH_TOKEN: exports.SMS_AUTH_TOKEN, RAZORPAY_SECRET_KEY: exports.RAZORPAY_SECRET_KEY, RAZORPAY_KEY: exports.RAZORPAY_KEY, SENDER_EMAIL_ADDRESS: exports.SENDER_EMAIL_ADDRESS, AWS_SECRET_ACCESS_KEY: exports.AWS_SECRET_ACCESS_KEY, AWS_ACCESS_KEY_ID: exports.AWS_ACCESS_KEY_ID, ADMINEMAIL: exports.ADMINEMAIL } = env);
exports.PORT = Number(env.PORT ?? 4000);
exports.DEBUG_DB = env.DEBUG_DB === "true";
exports.CORS_ORIGINS = env.CORS_ORIGINS
    ? JSON.parse(Buffer.from(env.CORS_ORIGINS, "base64").toString("utf8"))
    : ["http://127.0.0.1:5173"];
exports.default = env;
//# sourceMappingURL=envConfig.js.map