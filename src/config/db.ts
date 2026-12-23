import mongoose from "mongoose";

const connectDB = async (): Promise<void> => {
    try {
        await mongoose.connect(process.env.MONGO_URI as string);
        console.log("MongoDB Connected Successfully");
    } catch (error) {
        console.error(
            "MongoDB Error:",
            error instanceof Error ? error.message : error
        );
        process.exit(1);
    }
};

export default connectDB;
