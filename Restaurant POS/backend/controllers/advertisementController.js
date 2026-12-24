
import asyncHandler from "express-async-handler";
import mongoose from "mongoose";

import Advertisement from "../models/Advertisement.js";

import {
    uploadAdvertisementMedia,
    deleteMedia
} from "../config/cloudinary.js";

// --------------------------------------------------
// GET AUTHENTICATED RESTAURANT ID
// --------------------------------------------------

const getRestaurantId = (req) => {
    const restaurantId =
        req.restaurant?._id ||
        req.restaurant ||
        req.user?.restaurant?._id ||
        req.user?.restaurant;

    if (
        !restaurantId ||
        !mongoose.Types.ObjectId.isValid(restaurantId)
    ) {
        const error = new Error(
            "Your account is not linked to a valid restaurant."
        );

        error.statusCode = 403;
        throw error;
    }

    return restaurantId;
};

// --------------------------------------------------
// HELPERS
// --------------------------------------------------

const getMediaType = (mimeType = "") => {
    return mimeType.startsWith("video/") ? "video" : "image";
};

const parseBoolean = (value, fallback = true) => {
    if (value === undefined || value === null || value === "") {
        return fallback;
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

    if (start && end && end < start) {
        const error = new Error(
            "End date cannot be earlier than start date."
        );

        error.statusCode = 400;
        throw error;
    }

    return { start, end };
};

// --------------------------------------------------
// GET INDIA'S CURRENT DAY RANGE
// --------------------------------------------------

const getIndiaDayRange = () => {
    const now = new Date();

    const indiaTime = new Date(
        now.getTime() + 330 * 60 * 1000
    );

    const year = indiaTime.getUTCFullYear();
    const month = indiaTime.getUTCMonth();
    const date = indiaTime.getUTCDate();

    const dayStart = new Date(
        Date.UTC(year, month, date) - 330 * 60 * 1000
    );

    const dayEnd = new Date(
        Date.UTC(year, month, date + 1) -
        330 * 60 * 1000 -
        1
    );

    return { dayStart, dayEnd };
};

// --------------------------------------------------
// GET PUBLIC ACTIVE ADVERTISEMENTS
// --------------------------------------------------

export const getPublicAdvertisements = asyncHandler(
    async (req, res) => {
        const restaurantId = getRestaurantId(req);

        const { dayStart, dayEnd } = getIndiaDayRange();

        const advertisements = await Advertisement.find({
            restaurant: restaurantId,
            isActive: true,

            $and: [
                {
                    $or: [
                        { startDate: null },
                        { startDate: { $exists: false } },
                        { startDate: { $lte: dayEnd } }
                    ]
                },
                {
                    $or: [
                        { endDate: null },
                        { endDate: { $exists: false } },
                        { endDate: { $gte: dayStart } }
                    ]
                }
            ]
        })
            .select(
                "title description mediaUrl mediaType startDate endDate"
            )
            .sort({
                createdAt: -1
            });

        return res.status(200).json({
            success: true,
            count: advertisements.length,
            advertisements
        });
    }
);

// --------------------------------------------------
// GET ALL ADVERTISEMENTS - MANAGER (VIEW ONLY)
// --------------------------------------------------

export const getAdvertisements = asyncHandler(
    async (req, res) => {
        const restaurantId = getRestaurantId(req);

        const advertisements = await Advertisement.find({
            restaurant: restaurantId
        })
            .populate("createdBy", "name")
            .populate("createdBySuperAdmin", "name")
            .sort({
                createdAt: -1
            });

        return res.status(200).json({
            success: true,
            count: advertisements.length,
            advertisements
        });
    }
);

// --------------------------------------------------
// CREATE ADVERTISEMENT - LEGACY FUNCTION
// Not exposed through Manager routes.
// --------------------------------------------------

export const createAdvertisement = asyncHandler(
    async (req, res) => {
        const restaurantId = getRestaurantId(req);

        const {
            title,
            description,
            startDate,
            endDate,
            isActive
        } = req.body;

        if (!title?.trim()) {
            res.status(400);
            throw new Error("Advertisement title is required.");
        }

        if (!req.file) {
            res.status(400);
            throw new Error("Please select an image or video.");
        }

        const dates = validateDates(startDate, endDate);

        const uploadedMedia = await uploadAdvertisementMedia(
            req.file.buffer,
            req.file.mimetype
        );

        try {
            const advertisement = await Advertisement.create({
                restaurant: restaurantId,
                title: title.trim(),
                description: description?.trim() || "",
                mediaUrl: uploadedMedia.secure_url,
                mediaPublicId: uploadedMedia.public_id,
                mediaType: getMediaType(req.file.mimetype),
                startDate: dates.start,
                endDate: dates.end,
                isActive: parseBoolean(isActive),
                createdBy: req.user._id
            });

            const populatedAdvertisement =
                await Advertisement.findOne({
                    _id: advertisement._id,
                    restaurant: restaurantId
                })
                    .populate("createdBy", "name")
                    .populate("createdBySuperAdmin", "name");

            return res.status(201).json({
                success: true,
                message: "Advertisement created successfully.",
                advertisement: populatedAdvertisement
            });
        } catch (error) {
            await deleteMedia(
                uploadedMedia.public_id,
                uploadedMedia.resource_type
            );

            throw error;
        }
    }
);

// --------------------------------------------------
// UPDATE ADVERTISEMENT - LEGACY FUNCTION
// Not exposed through Manager routes.
// --------------------------------------------------

export const updateAdvertisement = asyncHandler(
    async (req, res) => {
        const restaurantId = getRestaurantId(req);

        if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
            res.status(400);
            throw new Error("Invalid advertisement ID.");
        }

        const advertisement = await Advertisement.findOne({
            _id: req.params.id,
            restaurant: restaurantId
        });

        if (!advertisement) {
            res.status(404);
            throw new Error("Advertisement not found.");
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
            advertisement.isActive = parseBoolean(
                isActive,
                advertisement.isActive
            );
        }

        let oldMedia = null;
        let uploadedMedia = null;

        if (req.file) {
            oldMedia = {
                publicId: advertisement.mediaPublicId,
                resourceType:
                    advertisement.mediaType === "video"
                        ? "video"
                        : "image"
            };

            uploadedMedia = await uploadAdvertisementMedia(
                req.file.buffer,
                req.file.mimetype
            );

            advertisement.mediaUrl = uploadedMedia.secure_url;
            advertisement.mediaPublicId = uploadedMedia.public_id;
            advertisement.mediaType = getMediaType(
                req.file.mimetype
            );
        }

        try {
            await advertisement.save();
        } catch (error) {
            if (uploadedMedia) {
                await deleteMedia(
                    uploadedMedia.public_id,
                    uploadedMedia.resource_type
                );
            }

            throw error;
        }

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
                .populate("createdBy", "name")
                .populate("createdBySuperAdmin", "name");

        return res.status(200).json({
            success: true,
            message: "Advertisement updated successfully.",
            advertisement: updatedAdvertisement
        });
    }
);

// --------------------------------------------------
// DELETE ADVERTISEMENT - LEGACY FUNCTION
// Not exposed through Manager routes.
// --------------------------------------------------

export const deleteAdvertisement = asyncHandler(
    async (req, res) => {
        const restaurantId = getRestaurantId(req);

        if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
            res.status(400);
            throw new Error("Invalid advertisement ID.");
        }

        const advertisement = await Advertisement.findOne({
            _id: req.params.id,
            restaurant: restaurantId
        });

        if (!advertisement) {
            res.status(404);
            throw new Error("Advertisement not found.");
        }

        const mediaPublicId = advertisement.mediaPublicId;
        const mediaType = advertisement.mediaType;

        await advertisement.deleteOne();

        if (mediaPublicId) {
            await deleteMedia(
                mediaPublicId,
                mediaType === "video" ? "video" : "image"
            );
        }

        return res.status(200).json({
            success: true,
            message: "Advertisement deleted successfully."
        });
    }
);
