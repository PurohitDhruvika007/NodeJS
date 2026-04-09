import mongoose from "mongoose";

const authScema = mongoose.Schema({
    name: String,
    email: String,
    password: String
}, { timestamps: true });

export const authCollection = mongoose.model("auth", authScema);

