
import asyncHandler from "express-async-handler";
import RestaurantSettings from "../models/RestaurantSettings.js";
import cloudinary from "../config/cloudinary.js";

const DAYS = [
    "Monday",
    "Tuesday",
    "Wednesday",
    "Thursday",
    "Friday",
    "Saturday",
    "Sunday"
];

const DEFAULT_SETTINGS = {
    name: "",
    logo: "",
    logoPublicId: "",
    address: "",
    phone: "",
    email: "",
    gstin: "",
    openTime: "09:00",
    closeTime: "22:00",
    operatingDays: DAYS,
    timezone: "Asia/Kolkata"
};

const isValidTime = (time) => {
    return typeof time === "string" &&
        /^([01]\d|2[0-3]):([0-5]\d)$/.test(time);
};

const parseOperatingDays = (value) => {
    if (Array.isArray(value)) {
        return value;
    }

    if (typeof value === "string") {
        try {
            const parsed = JSON.parse(value);

            if (Array.isArray(parsed)) {
                return parsed;
            }
        } catch {
            return value.split(",").map((day) => day.trim());
        }
    }

    return null;
};

// PUBLIC: Get restaurant details
export const getRestaurantSettings = asyncHandler(
    async (req, res) => {
        const settings = await RestaurantSettings.findOne()
            .select("-logoPublicId");

        return res.status(200).json({
            success: true,
            settings: settings || DEFAULT_SETTINGS
        });
    }
);

// MANAGER: Create or update restaurant details
export const updateRestaurantSettings = asyncHandler(
    async (req, res) => {
        const name = req.body.name?.trim();
        const address = req.body.address?.trim();
        const phone = req.body.phone?.trim();

        const email =
            req.body.email?.trim().toLowerCase() || "";

        const gstin =
            req.body.gstin?.trim().toUpperCase() || "";

        const openTime = req.body.openTime?.trim();
        const closeTime = req.body.closeTime?.trim();

        const timezone =
            req.body.timezone?.trim() || "Asia/Kolkata";

        const operatingDays = parseOperatingDays(
            req.body.operatingDays
        );

        if (!name || !address || !phone) {
            res.status(400);
            throw new Error(
                "Restaurant name, address and phone are required."
            );
        }

        if (name.length > 100) {
            res.status(400);
            throw new Error(
                "Restaurant name cannot exceed 100 characters."
            );
        }

        if (address.length > 500) {
            res.status(400);
            throw new Error(
                "Restaurant address cannot exceed 500 characters."
            );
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

        if (!isValidTime(openTime) || !isValidTime(closeTime)) {
            res.status(400);
            throw new Error(
                "Opening and closing time must use HH:mm format."
            );
        }

        if (openTime === closeTime) {
            res.status(400);
            throw new Error(
                "Opening and closing times cannot be the same."
            );
        }

        if (
            !operatingDays ||
            operatingDays.length === 0 ||
            operatingDays.some((day) => !DAYS.includes(day)) ||
            new Set(operatingDays).size !== operatingDays.length
        ) {
            res.status(400);
            throw new Error(
                "Select at least one valid operating day without duplicates."
            );
        }

        if (timezone.length > 100) {
            res.status(400);
            throw new Error("Invalid timezone.");
        }

        let settings = await RestaurantSettings.findOne();

        const oldLogoPublicId = settings?.logoPublicId || "";

        let newLogo = settings?.logo || "";
        let newLogoPublicId = oldLogoPublicId;
        let uploadedPublicId = "";

        try {
            if (req.file) {
                const base64Image =
                    `data:${req.file.mimetype};base64,${req.file.buffer.toString("base64")}`;

                const uploadResult =
                    await cloudinary.uploader.upload(
                        base64Image,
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
                logoPublicId: newLogoPublicId,
                openTime,
                closeTime,
                operatingDays,
                timezone
            };

            if (settings) {
                settings = await RestaurantSettings.findByIdAndUpdate(
                    settings._id,
                    {
                        $set: settingsData
                    },
                    {
                        new: true,
                        runValidators: true
                    }
                );
            } else {
                settings = await RestaurantSettings.create(
                    settingsData
                );
            }
        } catch (error) {
            if (uploadedPublicId) {
                try {
                    await cloudinary.uploader.destroy(
                        uploadedPublicId
                    );
                } catch (cleanupError) {
                    console.error(
                        "New logo cleanup failed:",
                        cleanupError.message
                    );
                }
            }

            throw error;
        }

        if (
            uploadedPublicId &&
            oldLogoPublicId &&
            oldLogoPublicId !== uploadedPublicId
        ) {
            try {
                await cloudinary.uploader.destroy(
                    oldLogoPublicId
                );
            } catch (cleanupError) {
                console.error(
                    "Old logo deletion failed:",
                    cleanupError.message
                );
            }
        }

        const responseSettings = settings.toObject();
        delete responseSettings.logoPublicId;

        return res.status(200).json({
            success: true,
            message: "Restaurant settings saved successfully.",
            settings: responseSettings
        });
    }
);
