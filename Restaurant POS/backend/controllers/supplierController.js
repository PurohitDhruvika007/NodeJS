
import mongoose from "mongoose";
import Supplier from "../models/Supplier.js";

const getRestaurantId = (req) => (
    req.restaurant?._id ||
    req.restaurant ||
    req.user?.restaurant?._id ||
    req.user?.restaurant
);

const getValidRestaurantId = (req) => {
    const restaurantId = getRestaurantId(req);

    if (!restaurantId || !mongoose.Types.ObjectId.isValid(restaurantId)) {
        const error = new Error("Your account is not linked to a valid restaurant.");
        error.statusCode = 400;
        throw error;
    }

    return restaurantId;
};

const handleError = (res, error) => {
    console.error("Supplier Controller Error:", error);

    if (error.code === 11000) {
        return res.status(400).json({
            success: false,
            message: "Duplicate supplier record."
        });
    }

    return res.status(error.statusCode || 500).json({
        success: false,
        message: error.message || "Internal server error."
    });
};

// CREATE SUPPLIER
export const createSupplier = async (req, res) => {
    try {
        const restaurantId = getValidRestaurantId(req);

        const {
            supplierName,
            contactPerson,
            phone,
            email,
            address,
            gstin,
            openingBalance,
            notes
        } = req.body;

        if (!supplierName?.trim()) {
            return res.status(400).json({
                success: false,
                message: "Supplier name is required."
            });
        }

        const balance = Number(openingBalance ?? 0);

        if (!Number.isFinite(balance) || balance < 0) {
            return res.status(400).json({
                success: false,
                message: "Opening balance must be a valid non-negative number."
            });
        }

        const supplier = await Supplier.create({
            restaurant: restaurantId,
            supplierName: supplierName.trim(),
            contactPerson: contactPerson?.trim() || "",
            phone: phone?.trim() || "",
            email: email?.trim() || "",
            address: address?.trim() || "",
            gstin: gstin?.trim().toUpperCase() || "",
            openingBalance: balance,
            notes: notes?.trim() || ""
        });

        return res.status(201).json({
            success: true,
            message: "Supplier created successfully.",
            supplier
        });
    } catch (error) {
        return handleError(res, error);
    }
};

// GET ALL SUPPLIERS
export const getSuppliers = async (req, res) => {
    try {
        const restaurantId = getValidRestaurantId(req);

        const {
            search = "",
            status = "Active",
            page = 1,
            limit = 10
        } = req.query;

        const currentPage = Math.max(1, Number(page) || 1);
        const pageLimit = Math.min(100, Math.max(1, Number(limit) || 10));

        const query = {
            restaurant: restaurantId
        };

        if (status === "Active") {
            query.isActive = true;
        } else if (status === "Inactive") {
            query.isActive = false;
        } else if (status !== "All") {
            return res.status(400).json({
                success: false,
                message: "Invalid supplier status filter."
            });
        }

        if (search.trim()) {
            const escapedSearch = search.trim().replace(
                /[.*+?^${}()|[\]\\]/g,
                "\\$&"
            );

            query.$or = [
                { supplierName: { $regex: escapedSearch, $options: "i" } },
                { contactPerson: { $regex: escapedSearch, $options: "i" } },
                { phone: { $regex: escapedSearch, $options: "i" } },
                { email: { $regex: escapedSearch, $options: "i" } },
                { gstin: { $regex: escapedSearch, $options: "i" } }
            ];
        }

        const [suppliers, totalSuppliers] = await Promise.all([
            Supplier.find(query)
                .sort({ createdAt: -1 })
                .skip((currentPage - 1) * pageLimit)
                .limit(pageLimit),

            Supplier.countDocuments(query)
        ]);

        return res.status(200).json({
            success: true,
            count: suppliers.length,
            totalSuppliers,
            currentPage,
            totalPages: Math.ceil(totalSuppliers / pageLimit),
            suppliers
        });
    } catch (error) {
        return handleError(res, error);
    }
};

// GET SINGLE SUPPLIER
export const getSupplierById = async (req, res) => {
    try {
        const restaurantId = getValidRestaurantId(req);
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid supplier ID."
            });
        }

        const supplier = await Supplier.findOne({
            _id: id,
            restaurant: restaurantId
        });

        if (!supplier) {
            return res.status(404).json({
                success: false,
                message: "Supplier not found."
            });
        }

        return res.status(200).json({
            success: true,
            supplier
        });
    } catch (error) {
        return handleError(res, error);
    }
};

// UPDATE SUPPLIER
export const updateSupplier = async (req, res) => {
    try {
        const restaurantId = getValidRestaurantId(req);
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid supplier ID."
            });
        }

        const supplier = await Supplier.findOne({
            _id: id,
            restaurant: restaurantId
        });

        if (!supplier) {
            return res.status(404).json({
                success: false,
                message: "Supplier not found."
            });
        }

        const allowedFields = [
            "supplierName",
            "contactPerson",
            "phone",
            "email",
            "address",
            "gstin",
            "openingBalance",
            "notes"
        ];

        for (const field of allowedFields) {
            if (req.body[field] === undefined) continue;

            const value = req.body[field];

            if (field === "openingBalance") {
                const balance = Number(value);

                if (!Number.isFinite(balance) || balance < 0) {
                    return res.status(400).json({
                        success: false,
                        message: "Opening balance must be a valid non-negative number."
                    });
                }

                supplier.openingBalance = balance;
            } else if (field === "supplierName") {
                if (!String(value).trim()) {
                    return res.status(400).json({
                        success: false,
                        message: "Supplier name cannot be empty."
                    });
                }

                supplier.supplierName = String(value).trim();
            } else if (field === "gstin") {
                supplier.gstin = String(value).trim().toUpperCase();
            } else {
                supplier[field] = String(value ?? "").trim();
            }
        }

        await supplier.save();

        return res.status(200).json({
            success: true,
            message: "Supplier updated successfully.",
            supplier
        });
    } catch (error) {
        return handleError(res, error);
    }
};

// ACTIVATE / DEACTIVATE SUPPLIER
export const updateSupplierStatus = async (req, res) => {
    try {
        const restaurantId = getValidRestaurantId(req);
        const { id } = req.params;
        const { isActive } = req.body;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid supplier ID."
            });
        }

        if (typeof isActive !== "boolean") {
            return res.status(400).json({
                success: false,
                message: "isActive must be true or false."
            });
        }

        const supplier = await Supplier.findOneAndUpdate(
            {
                _id: id,
                restaurant: restaurantId
            },
            {
                $set: { isActive }
            },
            {
                new: true,
                runValidators: true
            }
        );

        if (!supplier) {
            return res.status(404).json({
                success: false,
                message: "Supplier not found."
            });
        }

        return res.status(200).json({
            success: true,
            message: `Supplier ${isActive ? "activated" : "deactivated"} successfully.`,
            supplier
        });
    } catch (error) {
        return handleError(res, error);
    }
};

export default {
    createSupplier,
    getSuppliers,
    getSupplierById,
    updateSupplier,
    updateSupplierStatus
};
