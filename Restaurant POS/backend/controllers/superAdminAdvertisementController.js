
import asyncHandler from "express-async-handler";
import mongoose from "mongoose";

import Advertisement from "../models/Advertisement.js";
import Restaurant from "../models/Restaurant.js";

import {
    uploadAdvertisementMedia,
    deleteMedia
} from "../config/cloudinary.js";

// --------------------------------------------------
// VALIDATE IDS
// --------------------------------------------------

const validateIds = (restaurantId, advertisementId = null) => {
    if (!mongoose.Types.ObjectId.isValid(restaurantId)) {
        const error = new Error("Invalid restaurant ID.");
        error.statusCode = 400;
        throw error;
    }

    if (
        advertisementId &&
        !mongoose.Types.ObjectId.isValid(advertisementId)
    ) {
        const error = new Error("Invalid advertisement ID.");
        error.statusCode = 400;
        throw error;
    }
};

// --------------------------------------------------
// GET RESTAURANT
// --------------------------------------------------

const getRestaurant = async (restaurantId) => {
    const restaurant = await Restaurant.findById(restaurantId);

    if (!restaurant) {
        const error = new Error("Restaurant not found.");
        error.statusCode = 404;
        throw error;
    }

    return restaurant;
};

// --------------------------------------------------
// HELPERS
// --------------------------------------------------

const parseBoolean = (value, defaultValue = true) => {
    if (value === undefined || value === null || value === "") {
        return defaultValue;
    }

    return value === true || value === "true";
};

const validateDates = (startDate, endDate) => {
    const start = startDate ? new Date(startDate) : null;
    const end = endDate ? new Date(endDate) : null;

    if (start && Number.isNaN(start.getTime())) {
        const error = new Error("Invalid advertisement start date.");
        error.statusCode = 400;
        throw error;
    }

    if (end && Number.isNaN(end.getTime())) {
        const error = new Error("Invalid advertisement end date.");
        error.statusCode = 400;
        throw error;
    }

    if (start && end && end <= start) {
        const error = new Error(
            "End date must be after start date."
        );
        error.statusCode = 400;
        throw error;
    }

    return { start, end };
};

const getMediaType = (mimeType = "") => {
    return mimeType.startsWith("video/") ? "video" : "image";
};

// --------------------------------------------------
// GET RESTAURANT ADVERTISEMENTS
// --------------------------------------------------

export const getRestaurantAdvertisements = asyncHandler(
    async (req, res) => {
        const { restaurantId } = req.params;

        validateIds(restaurantId);

        const restaurant = await getRestaurant(restaurantId);

        const advertisements = await Advertisement.find({
            restaurant: restaurant._id
        })
            .populate("createdBy", "name email")
            .populate("createdBySuperAdmin", "name email")
            .sort({ createdAt: -1 })
            .lean();

        return res.status(200).json({
            success: true,
            restaurant: {
                _id: restaurant._id,
                restaurantName: restaurant.restaurantName
            },
            count: advertisements.length,
            advertisements
        });
    }
);

// --------------------------------------------------
// CREATE ADVERTISEMENT
// --------------------------------------------------

export const createAdvertisement = asyncHandler(
    async (req, res) => {
        const { restaurantId } = req.params;

        validateIds(restaurantId);

        const restaurant = await getRestaurant(restaurantId);

        const title = String(req.body.title || "").trim();
        const description = String(
            req.body.description || ""
        ).trim();

        if (!title) {
            res.status(400);
            throw new Error("Advertisement title is required.");
        }

        if (!req.file) {
            res.status(400);
            throw new Error("Advertisement media is required.");
        }

        const { start, end } = validateDates(
            req.body.startDate,
            req.body.endDate
        );

        const uploaded = await uploadAdvertisementMedia(
            req.file.buffer,
            req.file.mimetype
        );

        try {
            const advertisement = await Advertisement.create({
                restaurant: restaurant._id,
                title,
                description,
                mediaUrl: uploaded.secure_url,
                mediaPublicId: uploaded.public_id,
                mediaType: getMediaType(req.file.mimetype),
                startDate: start,
                endDate: end,
                isActive: parseBoolean(req.body.isActive),
                createdBySuperAdmin: req.superAdmin._id
            });

            const populatedAdvertisement =
                await Advertisement.findById(advertisement._id)
                    .populate("createdBy", "name email")
                    .populate("createdBySuperAdmin", "name email");

            return res.status(201).json({
                success: true,
                message: "Advertisement created successfully.",
                advertisement: populatedAdvertisement
            });
        } catch (error) {
            await deleteMedia(
                uploaded.public_id,
                uploaded.resource_type
            );

            throw error;
        }
    }
);

// --------------------------------------------------
// UPDATE ADVERTISEMENT
// --------------------------------------------------

export const updateAdvertisement = asyncHandler(
    async (req, res) => {
        const { restaurantId, id } = req.params;

        validateIds(restaurantId, id);

        await getRestaurant(restaurantId);

        const advertisement = await Advertisement.findOne({
            _id: id,
            restaurant: restaurantId
        });

        if (!advertisement) {
            res.status(404);
            throw new Error(
                "Advertisement not found for this restaurant."
            );
        }

        const {
            title,
            description,
            startDate,
            endDate,
            isActive
        } = req.body;

        if (title !== undefined) {
            if (!String(title).trim()) {
                res.status(400);
                throw new Error(
                    "Advertisement title cannot be empty."
                );
            }

            advertisement.title = String(title).trim();
        }

        if (description !== undefined) {
            advertisement.description = String(description).trim();
        }

        if (
            startDate !== undefined ||
            endDate !== undefined
        ) {
            const dates = validateDates(
                startDate !== undefined
                    ? startDate
                    : advertisement.startDate,

                endDate !== undefined
                    ? endDate
                    : advertisement.endDate
            );

            advertisement.startDate = dates.start;
            advertisement.endDate = dates.end;
        }

        if (isActive !== undefined) {
            advertisement.isActive = parseBoolean(isActive);
        }

        // Capture old media BEFORE replacing it.
        let oldMedia = null;
        let uploaded = null;

        if (req.file) {
            oldMedia = {
                publicId: advertisement.mediaPublicId,
                resourceType:
                    advertisement.mediaType === "video"
                        ? "video"
                        : "image"
            };

            uploaded = await uploadAdvertisementMedia(
                req.file.buffer,
                req.file.mimetype
            );

            advertisement.mediaUrl = uploaded.secure_url;
            advertisement.mediaPublicId = uploaded.public_id;
            advertisement.mediaType = getMediaType(
                req.file.mimetype
            );
        }

        try {
            await advertisement.save();
        } catch (error) {
            if (uploaded) {
                await deleteMedia(
                    uploaded.public_id,
                    uploaded.resource_type
                );
            }

            throw error;
        }

        // Delete old Cloudinary media after successful DB save.
        if (oldMedia?.publicId) {
            await deleteMedia(
                oldMedia.publicId,
                oldMedia.resourceType
            );
        }

        const updatedAdvertisement =
            await Advertisement.findOne({
                _id: advertisement._id,
                restaurant: restaurantId
            })
                .populate("createdBy", "name email")
                .populate("createdBySuperAdmin", "name email");

        return res.status(200).json({
            success: true,
            message: "Advertisement updated successfully.",
            advertisement: updatedAdvertisement
        });
    }
);

// --------------------------------------------------
// DELETE ADVERTISEMENT
// --------------------------------------------------

export const deleteAdvertisement = asyncHandler(
    async (req, res) => {
        const { restaurantId, id } = req.params;

        validateIds(restaurantId, id);

        await getRestaurant(restaurantId);

        const advertisement = await Advertisement.findOne({
            _id: id,
            restaurant: restaurantId
        });

        if (!advertisement) {
            res.status(404);
            throw new Error(
                "Advertisement not found for this restaurant."
            );
        }

        const mediaPublicId = advertisement.mediaPublicId;
        const mediaType = advertisement.mediaType;

        await advertisement.deleteOne();

        if (mediaPublicId) {
            await deleteMedia(mediaPublicId, mediaType);
        }

        return res.status(200).json({
            success: true,
            message: "Advertisement deleted successfully."
        });
    }
);
