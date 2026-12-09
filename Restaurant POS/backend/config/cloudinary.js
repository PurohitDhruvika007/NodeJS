
import dotenv from "dotenv";
dotenv.config();

import { v2 as cloudinary } from "cloudinary";

cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET
});

export const uploadImage = async (fileBuffer, mimeType) => {
    const base64Image = `data:${mimeType};base64,${fileBuffer.toString("base64")}`;

    return await cloudinary.uploader.upload(base64Image, {
        folder: "restaurant-pos/dishes",
        resource_type: "image"
    });
};

export const deleteImage = async (publicId) => {
    if (!publicId) return;
    return await cloudinary.uploader.destroy(publicId);
};

export default cloudinary;
