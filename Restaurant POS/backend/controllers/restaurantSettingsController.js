
import asyncHandler from "express-async-handler";
import RestaurantSettings from "../models/RestaurantSettings.js";
import cloudinary from "../config/cloudinary.js";

// Get restaurant settings
export const getRestaurantSettings = asyncHandler(async (req, res) => {
    const settings = await RestaurantSettings.findOne();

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
    const name = req.body.name?.trim();
    const address = req.body.address?.trim();
    const phone = req.body.phone?.trim();
    const email = req.body.email?.trim().toLowerCase() || "";
    const gstin = req.body.gstin?.trim().toUpperCase() || "";

    if (!name || !address || !phone) {
        res.status(400);
        throw new Error("Name, address and phone are required.");
    }

    const normalizedPhone = phone.replace(/[\s()-]/g, "");

    if (!/^\+?[0-9]{7,15}$/.test(normalizedPhone)) {
        res.status(400);
        throw new Error("Please enter a valid phone number.");
    }

    if (
        email &&
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
    ) {
        res.status(400);
        throw new Error("Please enter a valid email address.");
    }

    if (
        gstin &&
        !/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/.test(gstin)
    ) {
        res.status(400);
        throw new Error("Please enter a valid GSTIN.");
    }

    let settings = await RestaurantSettings.findOne();

    const oldLogoPublicId = settings?.logoPublicId || "";

    let newLogo = settings?.logo || "";
    let newLogoPublicId = oldLogoPublicId;

    let uploadedPublicId = "";

    try {
        // Upload new logo if provided
        if (req.file) {
            const uploadResult = await cloudinary.uploader.upload(
                req.file.path,
                {
                    folder: "restaurant-pos/settings",
                    resource_type: "image"
                }
            );

            newLogo = uploadResult.secure_url;
            newLogoPublicId = uploadResult.public_id;
            uploadedPublicId = uploadResult.public_id;
        }

        const settingsData = {
            name,
            address,
            phone: normalizedPhone,
            email,
            gstin,
            logo: newLogo,
            logoPublicId: newLogoPublicId
        };

        if (settings) {
            settings = await RestaurantSettings.findByIdAndUpdate(
                settings._id,
                { $set: settingsData },
                {
                    new: true,
                    runValidators: true
                }
            );
        } else {
            settings = await RestaurantSettings.create(settingsData);
        }
    } catch (error) {
        // Remove newly uploaded logo if database saving fails
        if (uploadedPublicId) {
            try {
                await cloudinary.uploader.destroy(uploadedPublicId);
            } catch (cleanupError) {
                console.error(
                    "New logo cleanup failed:",
                    cleanupError.message
                );
            }
        }

        throw error;
    }

    // Delete previous logo only after database saving succeeds
    if (
        uploadedPublicId &&
        oldLogoPublicId &&
        oldLogoPublicId !== uploadedPublicId
    ) {
        try {
            await cloudinary.uploader.destroy(oldLogoPublicId);
        } catch (cleanupError) {
            console.error(
                "Old logo deletion failed:",
                cleanupError.message
            );
        }
    }

    res.status(200).json({
        success: true,
        message: "Restaurant settings saved successfully.",
        settings
    });
});
