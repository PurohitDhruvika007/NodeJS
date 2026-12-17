
import asyncHandler from "express-async-handler";
import mongoose from "mongoose";

import Advertisement from "../models/Advertisement.js";

import {
    uploadAdvertisementMedia,
    deleteMedia
} from "../config/cloudinary.js";

const getMediaType = (mimeType = "") => {
    return mimeType.startsWith("video/") ? "video" : "image";
};

const parseBoolean = (value, fallback = true) => {
    if (value === undefined) {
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

// GET INDIA'S CURRENT DAY RANGE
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

// GET PUBLIC ACTIVE ADVERTISEMENTS
export const getPublicAdvertisements = asyncHandler(
    async (req, res) => {
        const { dayStart, dayEnd } = getIndiaDayRange();

        const advertisements = await Advertisement.find({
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

// GET ALL ADVERTISEMENTS - MANAGER
export const getAdvertisements = asyncHandler(
    async (req, res) => {
        const advertisements = await Advertisement.find()
            .populate("createdBy", "name")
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

// CREATE ADVERTISEMENT
export const createAdvertisement = asyncHandler(
    async (req, res) => {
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
                await Advertisement.findById(advertisement._id)
                    .populate("createdBy", "name");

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

// UPDATE ADVERTISEMENT
export const updateAdvertisement = asyncHandler(
    async (req, res) => {
        if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
            res.status(400);
            throw new Error("Invalid advertisement ID.");
        }

        const advertisement = await Advertisement.findById(
            req.params.id
        );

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
            if (!title.trim()) {
                res.status(400);
                throw new Error(
                    "Advertisement title cannot be empty."
                );
            }

            advertisement.title = title.trim();
        }

        if (description !== undefined) {
            advertisement.description = description.trim();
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

        if (req.file) {
            const uploadedMedia =
                await uploadAdvertisementMedia(
                    req.file.buffer,
                    req.file.mimetype
                );

            oldMedia = {
                publicId: advertisement.mediaPublicId,
                resourceType:
                    advertisement.mediaType === "video"
                        ? "video"
                        : "image"
            };

            advertisement.mediaUrl = uploadedMedia.secure_url;
            advertisement.mediaPublicId = uploadedMedia.public_id;
            advertisement.mediaType = getMediaType(
                req.file.mimetype
            );
        }

        await advertisement.save();

        if (oldMedia?.publicId) {
            await deleteMedia(
                oldMedia.publicId,
                oldMedia.resourceType
            );
        }

        const updatedAdvertisement =
            await Advertisement.findById(advertisement._id)
                .populate("createdBy", "name");

        return res.status(200).json({
            success: true,
            message: "Advertisement updated successfully.",
            advertisement: updatedAdvertisement
        });
    }
);

// DELETE ADVERTISEMENT
export const deleteAdvertisement = asyncHandler(
    async (req, res) => {
        if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
            res.status(400);
            throw new Error("Invalid advertisement ID.");
        }

        const advertisement = await Advertisement.findById(
            req.params.id
        );

        if (!advertisement) {
            res.status(404);
            throw new Error("Advertisement not found.");
        }

        await advertisement.deleteOne();

        if (advertisement.mediaPublicId) {
            await deleteMedia(
                advertisement.mediaPublicId,
                advertisement.mediaType === "video"
                    ? "video"
                    : "image"
            );
        }

        return res.status(200).json({
            success: true,
            message: "Advertisement deleted successfully."
        });
    }
);
