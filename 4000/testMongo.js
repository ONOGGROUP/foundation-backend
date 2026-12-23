"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const mongoose_1 = __importDefault(require("mongoose"));
async function testMongo() {
    try {
        await mongoose_1.default.connect("mongodb://127.0.0.1:27017/foundation_db");
        console.log("MongoDB Connected Successfully!");
        const result = await mongoose_1.default.connection.db?.admin().ping();
        console.log("MongoDB Ping:", result);
        await mongoose_1.default.disconnect();
        console.log("MongoDB Disconnected Successfully!");
    }
    catch (error) {
        console.log("MongoDB Error:", error instanceof Error ? error.message : error);
    }
}
void testMongo();
//# sourceMappingURL=testMongo.js.map