import mongoose, { Document, InferSchemaType, Model } from "mongoose";
import bcrypt from "bcryptjs";

const userSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: true,
            trim: true
        },
        email: {
            type: String,
            required: true,
            unique: true,
            lowercase: true,
            trim: true
        },
        password: {
            type: String,
            required: true,
            select: false
        },
        role: {
            type: String,
            enum: ["superadmin", "admin", "user"],
            default: "user"
        },
        department: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Department",
            default: null
        },
        permissions: {
            type: [String],
            default: []
        },
        status: {
            type: String,
            enum: ["active", "inactive", "blocked"],
            default: "active"
        },
        lastLogin: {
            type: Date,
            default: null
        }
    },
    {
        timestamps: true
    }
);

userSchema.pre("save", async function (this: IUser & Document) {
    if (!this.isModified("password")) return;
    this.password = await bcrypt.hash(this.password, 12);
});

export interface IUser {
    name: string;
    email: string;
    password: string;
    role: "superadmin" | "admin" | "user";
    department: mongoose.Types.ObjectId | null;
    permissions: string[];
    status: "active" | "inactive" | "blocked";
    lastLogin: Date | null;
}

export type UserDocument = Document & InferSchemaType<typeof userSchema>;
const User: Model<UserDocument> = mongoose.model<UserDocument>("User", userSchema);

export default User;
