import mongoose from "mongoose";

async function testMongo(): Promise<void> {
    try {
        await mongoose.connect(
            "mongodb://127.0.0.1:27017/foundation_db"
        );

        console.log("MongoDB Connected Successfully!");

        const result = await mongoose.connection.db?.admin().ping();

        console.log("MongoDB Ping:", result);

        await mongoose.disconnect();

        console.log("MongoDB Disconnected Successfully!");
    } catch (error) {
        console.log(
            "MongoDB Error:",
            error instanceof Error ? error.message : error
        );
    }
}

void testMongo();
