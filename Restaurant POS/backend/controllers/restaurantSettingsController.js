import asyncHandler from "express-async-handler";
import RestaurantSettings from "../models/RestaurantSettings.js";
import cloudinary from "../config/cloudinary.js";

// Get restaurant settings
export const getRestaurantSettings = asyncHandler(async (req, res) => {
    let settings = await RestaurantSettings.findOne();

    if (!settings) {
        return res.status(404).json({
            success: false,
            message: "Restaurant settings not found."
        });
    }

    res.status(200).json({
        success: true,
        settings
    });
});

// Create or update restaurant settings
export const updateRestaurantSettings = asyncHandler(async (req, res) => {
    const { name, address, phone, email, gstin } = req.body;

    let settings = await RestaurantSettings.findOne();

    if (!name || !address || !phone) {
        res.status(400);
        throw new Error("Name, address and phone are required.");
    }

    let logo = settings?.logo || "";
    let logoPublicId = settings?.logoPublicId || "";

    if (req.file) {
        const result = await cloudinary.uploader.upload(req.file.path, {
            folder: "restaurant-pos/settings"
        });

        if (logoPublicId) {
            await cloudinary.uploader.destroy(logoPublicId);
        }

        logo = result.secure_url;
        logoPublicId = result.public_id;
    }

    const settingsData = {
        name,
        address,
        phone,
        email,
        gstin,
        logo,
        logoPublicId
    };

    if (settings) {
        settings = await RestaurantSettings.findByIdAndUpdate(
            settings._id,
            settingsData,
            { new: true, runValidators: true }
        );
    } else {
        settings = await RestaurantSettings.create(settingsData);
    }

    res.status(200).json({
        success: true,
        message: "Restaurant settings saved successfully.",
        settings
    });
});