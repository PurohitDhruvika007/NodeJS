import { v2 as cloudinary } from "cloudinary";

cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET
});

// UPLOAD DISH IMAGE
export const uploadImage = async (
    fileBuffer,
    mimeType
) => {
    const base64Image =
        `data:${mimeType};base64,${fileBuffer.toString("base64")}`;

    return await cloudinary.uploader.upload(
        base64Image,
        {
            folder: "restaurant-pos/dishes",
            resource_type: "image"
        }
    );
};

// UPLOAD ADVERTISEMENT IMAGE OR VIDEO
export const uploadAdvertisementMedia = async (
    fileBuffer,
    mimeType
) => {
    const resourceType = mimeType.startsWith("video/")
        ? "video"
        : "image";

    const base64Media =
        `data:${mimeType};base64,${fileBuffer.toString("base64")}`;

    return await cloudinary.uploader.upload(
        base64Media,
        {
            folder: "restaurant-pos/advertisements",
            resource_type: resourceType
        }
    );
};

// DELETE DISH IMAGE
export const deleteImage = async (publicId) => {
    if (!publicId) return;

    return await cloudinary.uploader.destroy(
        publicId
    );
};

// DELETE ADVERTISEMENT IMAGE OR VIDEO
export const deleteMedia = async (
    publicId,
    resourceType = "image"
) => {
    if (!publicId) return;

    return await cloudinary.uploader.destroy(
        publicId,
        {
            resource_type: resourceType
        }
    );
};

export default cloudinary;