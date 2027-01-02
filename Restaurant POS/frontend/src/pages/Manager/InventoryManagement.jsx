
import { useCallback, useEffect, useMemo, useState } from "react";
import {
    FaPlus,
    FaSearch,
    FaEdit,
    FaTrash,
    FaBoxes,
    FaTimes,
    FaHistory,
    FaShoppingCart
} from "react-icons/fa";

import "./InventoryManagement.css";
import inventoryService from "../../services/inventoryService";
import supplierService from "../../services/supplierService";
import purchaseService from "../../services/purchaseService";

const STANDARD_UNITS = [
    "mg",
    "g",
    "kg",
    "quintal",
    "tonne",
    "ml",
    "litre",
    "piece",
    "dozen"
];

const STOCK_UNITS = [
    ...STANDARD_UNITS,
    "packet",
    "box",
    "bottle",
    "other"
];

const UNIT_GROUPS = {
    weight: {
        mg: 0.000001,
        g: 0.001,
        kg: 1,
        quintal: 100,
        tonne: 1000
    },
    volume: {
        ml: 0.001,
        litre: 1
    },
    quantity: {
        piece: 1,
        dozen: 12
    }
};

const normalizeUnit = (unit) =>
    String(unit || "").trim().toLowerCase();

const getStandardRecipeUnits = (stockUnit) => {
    const stock = normalizeUnit(stockUnit);

    for (const group of Object.values(UNIT_GROUPS)) {
        if (Object.prototype.hasOwnProperty.call(group, stock)) {
            return Object.keys(group);
        }
    }

    return [];
};

const getDefaultConversion = () => ({
    enabled: false,
    recipeUnit: "",
    quantity: 1,
    units: []
});

const initialForm = {
    itemName: "",
    category: "",
    sku: "",
    unit: "kg",
    currentStock: 0,
    minimumStock: 0,
    maximumStock: 0,
    purchasePrice: 0,
    description: "",
    conversion: getDefaultConversion()
};

const getTodayDate = () => {
    const today = new Date();

    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, "0");
    const day = String(today.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
};

const initialPurchaseForm = {
    supplier: "",
    quantity: 1,
    purchasePrice: 0,
    gstPercentage: 0,
    purchaseDate: getTodayDate(),
    discount: 0,
    paidAmount: 0,
    paymentMethod: "Cash",
    invoiceNumber: "",
    notes: ""
};

const InventoryManagement = () => {
    const [items, setItems] = useState([]);
    const [categories, setCategories] = useState([]);
    const [suppliers, setSuppliers] = useState([]);

    const [form, setForm] = useState(initialForm);
    const [purchaseForm, setPurchaseForm] = useState(initialPurchaseForm);

    const [editingId, setEditingId] = useState(null);
    const [selectedPurchaseItem, setSelectedPurchaseItem] = useState(null);

    const [showForm, setShowForm] = useState(false);
    const [showPurchaseForm, setShowPurchaseForm] = useState(false);

    const [search, setSearch] = useState("");
    const [categoryFilter, setCategoryFilter] = useState("");
    const [statusFilter, setStatusFilter] = useState("");

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [purchaseLoading, setPurchaseLoading] = useState(false);

    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    const loadInventory = useCallback(async () => {
        try {
            setLoading(true);
            setError("");

            const [inventoryResponse, categoryResponse] = await Promise.all([
                inventoryService.getInventoryItems({
                    search,
                    category: categoryFilter,
                    status: statusFilter
                }),
                inventoryService.getInventoryCategories()
            ]);

            setItems(
                inventoryResponse.inventory ||
                inventoryResponse.items ||
                []
            );

            setCategories(categoryResponse.categories || []);
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to load inventory."
            );
        } finally {
            setLoading(false);
        }
    }, [search, categoryFilter, statusFilter]);

    useEffect(() => {
        const timer = window.setTimeout(() => {
            loadInventory();
        }, 0);

        return () => window.clearTimeout(timer);
    }, [loadInventory]);

    const handleChange = (event) => {
        const { name, value } = event.target;

        if (name === "unit") {
            setForm((previous) => ({
                ...previous,
                unit: value,
                conversion: getDefaultConversion()
            }));

            return;
        }

        setForm((previous) => ({
            ...previous,
            [name]: value
        }));
    };

    const handleConversionChange = (event) => {
        const { checked } = event.target;

        setForm((previous) => ({
            ...previous,
            conversion: {
                ...previous.conversion,
                enabled: checked
            }
        }));
    };

    const handleRecipeUnitChange = (index, field, value) => {
        setForm((previous) => {
            const units = [...(previous.conversion.units || [])];

            units[index] = {
                ...units[index],
                [field]: value
            };

            return {
                ...previous,
                conversion: {
                    ...previous.conversion,
                    units
                }
            };
        });
    };

    const addRecipeUnit = () => {
        setForm((previous) => ({
            ...previous,
            conversion: {
                ...previous.conversion,
                enabled: true,
                units: [
                    ...(previous.conversion.units || []),
                    {
                        unit: "",
                        quantity: ""
                    }
                ]
            }
        }));
    };

    const removeRecipeUnit = (index) => {
        setForm((previous) => ({
            ...previous,
            conversion: {
                ...previous.conversion,
                units: previous.conversion.units.filter(
                    (_, unitIndex) => unitIndex !== index
                )
            }
        }));
    };

    const handlePurchaseChange = (event) => {
        const { name, value } = event.target;

        setPurchaseForm((previous) => ({
            ...previous,
            [name]: value
        }));
    };

    const resetForm = () => {
        setForm({
            ...initialForm,
            conversion: getDefaultConversion()
        });

        setEditingId(null);
        setShowForm(false);
    };

    const closePurchaseForm = () => {
        setShowPurchaseForm(false);
        setSelectedPurchaseItem(null);

        setPurchaseForm({
            ...initialPurchaseForm,
            purchaseDate: getTodayDate()
        });
    };


    const handleSubmit = async (event) => {
        event.preventDefault();

        try {
            setSaving(true);
            setError("");
            setSuccess("");

            const recipeUnits = (form.conversion.units || [])
                .map((item) => ({
                    unit: normalizeUnit(item.unit),
                    quantity: Number(item.quantity)
                }))
                .filter((item) => item.unit || item.quantity > 0);

            // Preserve custom conversions whenever conversion rows contain data.
            const conversionEnabled =
                Boolean(form.conversion.enabled) && recipeUnits.length > 0;

            if (conversionEnabled) {
                const usedUnits = new Set();
                const automaticUnits = getStandardRecipeUnits(form.unit);

                for (const item of recipeUnits) {
                    if (!item.unit) {
                        setError("Enter a name for every recipe unit.");
                        return;
                    }

                    if (
                        !Number.isFinite(item.quantity) ||
                        item.quantity <= 0
                    ) {
                        setError(
                            `Enter a valid conversion quantity for ${item.unit}.`
                        );
                        return;
                    }

                    if (item.unit === normalizeUnit(form.unit)) {
                        setError(
                            "Recipe unit cannot be the same as the inventory stock unit."
                        );
                        return;
                    }

                    if (automaticUnits.includes(item.unit)) {
                        setError(
                            `${item.unit} is already automatically supported for ${form.unit}. Remove this manual conversion.`
                        );
                        return;
                    }

                    if (usedUnits.has(item.unit)) {
                        setError(
                            `Duplicate recipe unit found: ${item.unit}.`
                        );
                        return;
                    }

                    usedUnits.add(item.unit);
                }
            }

            const activeUnits = conversionEnabled ? recipeUnits : [];
            const firstConversion = activeUnits[0];

            const payload = {
                ...form,
                currentStock: Number(form.currentStock),
                minimumStock: Number(form.minimumStock),
                maximumStock: Number(form.maximumStock),
                purchasePrice: Number(form.purchasePrice),
                conversion: {
                    enabled: conversionEnabled,
                    recipeUnit: firstConversion?.unit || "",
                    quantity: firstConversion?.quantity || 1,
                    units: activeUnits
                }
            };

            if (editingId) {
                delete payload.currentStock;

                await inventoryService.updateInventoryItem(
                    editingId,
                    payload
                );

                setSuccess("Inventory item updated successfully.");
            } else {
                await inventoryService.createInventoryItem(payload);

                setSuccess("Inventory item created successfully.");
            }

            resetForm();
            await loadInventory();
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to save inventory item."
            );
        } finally {
            setSaving(false);
        }
    };


    const handleEdit = (item) => {
        const savedConversion = item.conversion || {};

        let savedUnits = [];

        if (
            Array.isArray(savedConversion.units) &&
            savedConversion.units.length > 0
        ) {
            savedUnits = savedConversion.units.map((conversion) => ({
                unit: conversion.unit || "",
                quantity: conversion.quantity ?? 1
            }));
        } else if (
            savedConversion.enabled &&
            savedConversion.recipeUnit
        ) {
            savedUnits = [
                {
                    unit: savedConversion.recipeUnit,
                    quantity: savedConversion.quantity ?? 1
                }
            ];
        }

        setEditingId(item._id);

        setForm({
            itemName: item.itemName || "",
            category:
                typeof item.category === "object"
                    ? item.category?._id || ""
                    : item.category || "",
            sku: item.sku || "",
            unit: item.unit || "kg",
            currentStock: item.currentStock ?? 0,
            minimumStock: item.minimumStock ?? 0,
            maximumStock: item.maximumStock ?? 0,
            purchasePrice: item.purchasePrice ?? 0,
            description: item.description || "",
            conversion: {
                enabled: Boolean(savedConversion.enabled),
                recipeUnit: savedConversion.recipeUnit || "",
                quantity: savedConversion.quantity ?? 1,
                units: savedUnits
            }
        });

        setShowForm(true);
        setShowPurchaseForm(false);
        setError("");
        setSuccess("");
    };

    const handleDelete = async (itemId) => {
        if (!window.confirm("Are you sure you want to deactivate this item?")) {
            return;
        }

        try {
            setError("");
            setSuccess("");

            await inventoryService.deleteInventoryItem(itemId);

            setSuccess("Inventory item deactivated successfully.");

            await loadInventory();
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to delete inventory item."
            );
        }
    };

    const handleOpenPurchase = async (item) => {
        try {
            setError("");
            setSuccess("");
            setPurchaseLoading(true);

            const response = await supplierService.getSuppliers();

            const supplierList = response.suppliers || [];

            const activeSuppliers = supplierList.filter(
                (supplier) => supplier.isActive !== false
            );

            setSuppliers(activeSuppliers);
            setSelectedPurchaseItem(item);

            setPurchaseForm({
                ...initialPurchaseForm,
                purchaseDate: getTodayDate(),
                purchasePrice: item.purchasePrice ?? 0
            });

            setShowForm(false);
            setShowPurchaseForm(true);

            if (activeSuppliers.length === 0) {
                setError(
                    "No active supplier found. Please add a supplier first."
                );
            }
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to load suppliers."
            );
        } finally {
            setPurchaseLoading(false);
        }
    };

    const purchaseTotals = useMemo(() => {
        const quantity = Math.max(0, Number(purchaseForm.quantity) || 0);
        const price = Math.max(0, Number(purchaseForm.purchasePrice) || 0);
        const gstPercentage = Math.max(
            0,
            Number(purchaseForm.gstPercentage) || 0
        );
        const discount = Math.max(0, Number(purchaseForm.discount) || 0);

        const subtotal = quantity * price;
        const gstAmount = subtotal * gstPercentage / 100;
        const grandTotal = Math.max(0, subtotal + gstAmount - discount);

        return {
            subtotal,
            gstAmount,
            grandTotal,
            dueAmount: Math.max(
                0,
                grandTotal - (Number(purchaseForm.paidAmount) || 0)
            )
        };
    }, [purchaseForm]);

    const handlePurchaseSubmit = async (event) => {
        event.preventDefault();

        if (!selectedPurchaseItem) {
            setError("Please select an inventory item.");
            return;
        }

        if (!purchaseForm.supplier) {
            setError("Please select a supplier.");
            return;
        }

        if (Number(purchaseForm.quantity) <= 0) {
            setError("Purchase quantity must be greater than zero.");
            return;
        }

        if (Number(purchaseForm.purchasePrice) < 0) {
            setError("Purchase price cannot be negative.");
            return;
        }

        if (
            Number(purchaseForm.gstPercentage) < 0 ||
            Number(purchaseForm.gstPercentage) > 100
        ) {
            setError("GST must be between 0 and 100.");
            return;
        }

        if (Number(purchaseForm.discount) < 0) {
            setError("Discount cannot be negative.");
            return;
        }

        if (
            Number(purchaseForm.paidAmount) < 0 ||
            Number(purchaseForm.paidAmount) > purchaseTotals.grandTotal
        ) {
            setError("Paid amount cannot exceed the purchase total.");
            return;
        }

        try {
            setPurchaseLoading(true);
            setError("");
            setSuccess("");

            const purchasedItemName = selectedPurchaseItem.itemName;

            const payload = {
                supplier: purchaseForm.supplier,
                purchaseDate: purchaseForm.purchaseDate,
                items: [
                    {
                        inventory: selectedPurchaseItem._id,
                        quantity: Number(purchaseForm.quantity),
                        purchasePrice: Number(purchaseForm.purchasePrice),
                        gstPercentage: Number(purchaseForm.gstPercentage)
                    }
                ],
                discount: Number(purchaseForm.discount),
                paidAmount: Number(purchaseForm.paidAmount),
                paymentMethod: purchaseForm.paymentMethod,
                invoiceNumber: purchaseForm.invoiceNumber.trim(),
                notes: purchaseForm.notes.trim()
            };

            await purchaseService.createPurchase(payload);

            setSuccess(
                `Purchase saved successfully. ${purchasedItemName} stock has been updated.`
            );

            closePurchaseForm();

            await loadInventory();
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to save purchase."
            );
        } finally {
            setPurchaseLoading(false);
        }
    };

    const getStockStatus = (item) => {
        if (item.currentStock <= 0) return "Out of Stock";
        if (item.currentStock <= item.minimumStock) return "Low Stock";

        return "In Stock";
    };

    const getConversionDisplay = (item) => {
        const conversions = item.conversion?.units;

        if (
            item.conversion?.enabled &&
            Array.isArray(conversions) &&
            conversions.length > 0
        ) {
            return conversions
                .map(
                    (conversion) =>
                        `${conversion.unit} (${conversion.quantity} per ${item.unit})`
                )
                .join(", ");
        }

        if (
            item.conversion?.enabled &&
            item.conversion?.recipeUnit
        ) {
            return `${item.conversion.recipeUnit} (${item.conversion.quantity} per ${item.unit})`;
        }

        const standardUnits = getStandardRecipeUnits(item.unit).filter(
            (unit) => unit !== normalizeUnit(item.unit)
        );

        if (standardUnits.length > 0) {
            return `Automatic: ${standardUnits.join(", ")}`;
        }

        return item.unit;
    };

    return (
        <div className="container-fluid py-4 inventory-page">
            <div className="d-flex justify-content-between align-items-center flex-wrap gap-3 mb-4">
                <div>
                    <h3 className="fw-bold mb-1">Inventory Management</h3>
                    <p className="text-muted mb-0">
                        Manage inventory items, stock and purchases.
                    </p>
                </div>

                <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() => {
                        setForm({
                            ...initialForm,
                            conversion: getDefaultConversion()
                        });
                        setEditingId(null);
                        setShowForm(true);
                        setShowPurchaseForm(false);
                        setError("");
                    }}
                >
                    <FaPlus className="me-2" />
                    Add Inventory Item
                </button>
            </div>

            {error && (
                <div className="alert alert-danger alert-dismissible">
                    {error}
                    <button
                        type="button"
                        className="btn-close"
                        onClick={() => setError("")}
                        aria-label="Close error"
                    />
                </div>
            )}

            {success && (
                <div className="alert alert-success alert-dismissible">
                    {success}
                    <button
                        type="button"
                        className="btn-close"
                        onClick={() => setSuccess("")}
                        aria-label="Close success"
                    />
                </div>
            )}

            <div className="card border-0 shadow-sm mb-4">
                <div className="card-body">
                    <div className="row g-3">
                        <div className="col-md-5">
                            <div className="input-group">
                                <span className="input-group-text">
                                    <FaSearch />
                                </span>
                                <input
                                    type="text"
                                    className="form-control"
                                    placeholder="Search inventory..."
                                    value={search}
                                    onChange={(event) =>
                                        setSearch(event.target.value)
                                    }
                                />
                            </div>
                        </div>

                        <div className="col-md-3">
                            <select
                                className="form-select"
                                value={categoryFilter}
                                onChange={(event) =>
                                    setCategoryFilter(event.target.value)
                                }
                            >
                                <option value="">All Categories</option>
                                {categories.map((category) => (
                                    <option key={category} value={category}>
                                        {category}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div className="col-md-3">
                            <select
                                className="form-select"
                                value={statusFilter}
                                onChange={(event) =>
                                    setStatusFilter(event.target.value)
                                }
                            >
                                <option value="">All Stock Status</option>
                                <option value="In Stock">In Stock</option>
                                <option value="Low Stock">Low Stock</option>
                                <option value="Out of Stock">Out of Stock</option>
                            </select>
                        </div>

                        <div className="col-md-1">
                            <button
                                type="button"
                                className="btn btn-outline-secondary w-100"
                                onClick={loadInventory}
                                title="Refresh"
                            >
                                <FaHistory />
                            </button>
                        </div>
                    </div>
                </div>
            </div>

            {showForm && (
                <div className="card border-0 shadow-sm mb-4">
                    <div className="card-header bg-white d-flex justify-content-between align-items-center">
                        <h5 className="mb-0 fw-bold">
                            {editingId
                                ? "Edit Inventory Item"
                                : "Add Inventory Item"}
                        </h5>

                        <button
                            type="button"
                            className="btn btn-sm btn-light"
                            onClick={resetForm}
                        >
                            <FaTimes />
                        </button>
                    </div>

                    <div className="card-body">
                        <form onSubmit={handleSubmit}>
                            <div className="row g-3">
                                <div className="col-md-4">
                                    <label className="form-label">
                                        Item Name *
                                    </label>
                                    <input
                                        className="form-control"
                                        name="itemName"
                                        value={form.itemName}
                                        onChange={handleChange}
                                        required
                                    />
                                </div>

                                <div className="col-md-4">
                                    <label className="form-label">
                                        Category *
                                    </label>
                                    <input
                                        className="form-control"
                                        name="category"
                                        value={form.category}
                                        onChange={handleChange}
                                        required
                                    />
                                </div>

                                <div className="col-md-4">
                                    <label className="form-label">SKU</label>
                                    <input
                                        className="form-control"
                                        name="sku"
                                        value={form.sku}
                                        onChange={handleChange}
                                    />
                                </div>

                                <div className="col-md-3">
                                    <label className="form-label">
                                        Inventory Stock Unit *
                                    </label>

                                    <select
                                        className="form-select"
                                        name="unit"
                                        value={form.unit}
                                        onChange={handleChange}
                                        required
                                    >
                                        {STOCK_UNITS.map((unit) => (
                                            <option key={unit} value={unit}>
                                                {unit}
                                            </option>
                                        ))}
                                    </select>

                                    <small className="text-muted">
                                        Unit used to maintain physical stock.
                                    </small>
                                </div>

                                {!editingId && (
                                    <div className="col-md-3">
                                        <label className="form-label">
                                            Opening Stock *
                                        </label>
                                        <input
                                            type="number"
                                            min="0"
                                            step="0.001"
                                            className="form-control"
                                            name="currentStock"
                                            value={form.currentStock}
                                            onChange={handleChange}
                                            required
                                        />
                                    </div>
                                )}

                                <div className="col-md-3">
                                    <label className="form-label">
                                        Minimum Stock
                                    </label>
                                    <input
                                        type="number"
                                        min="0"
                                        step="0.001"
                                        className="form-control"
                                        name="minimumStock"
                                        value={form.minimumStock}
                                        onChange={handleChange}
                                    />
                                </div>

                                <div className="col-md-3">
                                    <label className="form-label">
                                        Maximum Stock
                                    </label>
                                    <input
                                        type="number"
                                        min="0"
                                        step="0.001"
                                        className="form-control"
                                        name="maximumStock"
                                        value={form.maximumStock}
                                        onChange={handleChange}
                                    />
                                </div>

                                <div className="col-md-4">
                                    <label className="form-label">
                                        Purchase Price (₹) *
                                    </label>
                                    <input
                                        type="number"
                                        min="0"
                                        step="0.01"
                                        className="form-control"
                                        name="purchasePrice"
                                        value={form.purchasePrice}
                                        onChange={handleChange}
                                        required
                                    />
                                </div>

                                <div className="col-md-8">
                                    <label className="form-label">
                                        Description
                                    </label>
                                    <input
                                        className="form-control"
                                        name="description"
                                        value={form.description}
                                        onChange={handleChange}
                                    />
                                </div>
                            </div>

                            <div className="border rounded p-3 mt-4">
                                <h6 className="fw-bold mb-2">
                                    Recipe Unit Conversions
                                </h6>

                                <p className="text-muted small mb-3">
                                    Standard units convert automatically.
                                    Configure this section only for additional
                                    custom units such as slices, sachets or
                                    individual portions.
                                </p>

                                <div className="alert alert-info">
                                    <strong>Automatic conversions:</strong>
                                    <div className="mt-1">
                                        {getStandardRecipeUnits(form.unit).length > 0
                                            ? getStandardRecipeUnits(form.unit)
                                                .filter(
                                                    (unit) =>
                                                        unit !== normalizeUnit(form.unit)
                                                )
                                                .join(", ") ||
                                            "No additional standard units."
                                            : "No automatic conversion for this stock unit."}
                                    </div>
                                    <small>
                                        These units are available automatically
                                        in Add Dish and Edit Dish.
                                    </small>
                                </div>

                                <div className="form-check mb-3">
                                    <input
                                        className="form-check-input"
                                        type="checkbox"
                                        id="conversionEnabled"
                                        checked={form.conversion.enabled}
                                        onChange={handleConversionChange}
                                    />
                                    <label
                                        className="form-check-label fw-semibold"
                                        htmlFor="conversionEnabled"
                                    >
                                        Enable custom recipe unit conversions
                                    </label>
                                </div>

                                {form.conversion.enabled && (
                                    <>
                                        <div className="mb-3">
                                            <label className="form-label">
                                                Inventory Stock Unit
                                            </label>
                                            <input
                                                className="form-control"
                                                value={form.unit}
                                                disabled
                                            />
                                        </div>

                                        <div className="d-flex justify-content-between align-items-center mb-2">
                                            <strong>Custom Conversion Ratios</strong>
                                            <button
                                                type="button"
                                                className="btn btn-sm btn-outline-primary"
                                                onClick={addRecipeUnit}
                                            >
                                                <FaPlus className="me-1" />
                                                Add Custom Unit
                                            </button>
                                        </div>

                                        {(form.conversion.units || []).length === 0 ? (
                                            <div className="alert alert-secondary">
                                                No custom units configured.
                                                Click Add Custom Unit to create
                                                a conversion.
                                            </div>
                                        ) : (
                                            <div className="table-responsive">
                                                <table className="table table-bordered align-middle mb-3">
                                                    <thead>
                                                        <tr>
                                                            <th>Custom Recipe Unit *</th>
                                                            <th>
                                                                Quantity per 1 {form.unit} *
                                                            </th>
                                                            <th className="text-center">
                                                                Action
                                                            </th>
                                                        </tr>
                                                    </thead>

                                                    <tbody>
                                                        {form.conversion.units.map(
                                                            (conversion, index) => (
                                                                <tr key={index}>
                                                                    <td>
                                                                        <input
                                                                            type="text"
                                                                            className="form-control"
                                                                            value={conversion.unit}
                                                                            onChange={(event) =>
                                                                                handleRecipeUnitChange(
                                                                                    index,
                                                                                    "unit",
                                                                                    event.target.value
                                                                                )
                                                                            }
                                                                            placeholder="Example: slices"
                                                                            required
                                                                        />
                                                                    </td>

                                                                    <td>
                                                                        <input
                                                                            type="number"
                                                                            min="0.000001"
                                                                            step="any"
                                                                            className="form-control"
                                                                            value={conversion.quantity}
                                                                            onChange={(event) =>
                                                                                handleRecipeUnitChange(
                                                                                    index,
                                                                                    "quantity",
                                                                                    event.target.value
                                                                                )
                                                                            }
                                                                            required
                                                                        />
                                                                    </td>

                                                                    <td className="text-center">
                                                                        <button
                                                                            type="button"
                                                                            className="btn btn-sm btn-outline-danger"
                                                                            onClick={() =>
                                                                                removeRecipeUnit(index)
                                                                            }
                                                                            title="Remove conversion"
                                                                        >
                                                                            <FaTrash />
                                                                        </button>
                                                                    </td>
                                                                </tr>
                                                            )
                                                        )}
                                                    </tbody>
                                                </table>
                                            </div>
                                        )}

                                        <div className="alert alert-info mb-0">
                                            <strong>Conversion preview:</strong>
                                            <div className="mt-2">
                                                1 {form.unit} ={" "}
                                                {(form.conversion.units || [])
                                                    .filter(
                                                        (conversion) =>
                                                            conversion.unit.trim() &&
                                                            Number(conversion.quantity) > 0
                                                    )
                                                    .map(
                                                        (conversion) =>
                                                            `${conversion.quantity} ${normalizeUnit(conversion.unit)}`
                                                    )
                                                    .join(" | ") ||
                                                    "No custom units configured"}
                                            </div>
                                        </div>
                                    </>
                                )}
                            </div>

                            <div className="d-flex justify-content-end gap-2 mt-4">
                                <button
                                    type="button"
                                    className="btn btn-light"
                                    onClick={resetForm}
                                >
                                    Cancel
                                </button>

                                <button
                                    type="submit"
                                    className="btn btn-primary"
                                    disabled={saving}
                                >
                                    {saving ? "Saving..." : "Save Item"}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {showPurchaseForm && selectedPurchaseItem && (
                <div className="card border-0 shadow-sm mb-4">
                    <div className="card-header bg-white d-flex justify-content-between align-items-center">
                        <div>
                            <h5 className="fw-bold mb-1">Purchase Stock</h5>
                            <small className="text-muted">
                                Item: {selectedPurchaseItem.itemName}
                            </small>
                        </div>

                        <button
                            type="button"
                            className="btn btn-sm btn-light"
                            onClick={closePurchaseForm}
                        >
                            <FaTimes />
                        </button>
                    </div>

                    <div className="card-body">
                        <div className="row g-3 mb-3">
                            <div className="col-md-4">
                                <div className="p-3 bg-light rounded">
                                    <small className="text-muted">
                                        Current Stock
                                    </small>
                                    <h5 className="mb-0">
                                        {Number(selectedPurchaseItem.currentStock || 0).toFixed(2)}{" "}
                                        {selectedPurchaseItem.unit}
                                    </h5>
                                </div>
                            </div>

                            <div className="col-md-4">
                                <div className="p-3 bg-light rounded">
                                    <small className="text-muted">
                                        Minimum Stock
                                    </small>
                                    <h5 className="mb-0">
                                        {selectedPurchaseItem.minimumStock}{" "}
                                        {selectedPurchaseItem.unit}
                                    </h5>
                                </div>
                            </div>

                            <div className="col-md-4">
                                <div className="p-3 bg-light rounded">
                                    <small className="text-muted">
                                        Current Purchase Price
                                    </small>
                                    <h5 className="mb-0">
                                        ₹{Number(
                                            selectedPurchaseItem.purchasePrice || 0
                                        ).toFixed(2)}
                                    </h5>
                                </div>
                            </div>
                        </div>

                        {suppliers.length === 0 ? (
                            <div className="alert alert-warning">
                                No active supplier available. Add a supplier
                                from Supplier Management before purchasing stock.
                            </div>
                        ) : (
                            <form onSubmit={handlePurchaseSubmit}>
                                <div className="row g-3">
                                    <div className="col-md-4">
                                        <label className="form-label">
                                            Supplier *
                                        </label>
                                        <select
                                            className="form-select"
                                            name="supplier"
                                            value={purchaseForm.supplier}
                                            onChange={handlePurchaseChange}
                                            required
                                        >
                                            <option value="">
                                                Select Supplier
                                            </option>
                                            {suppliers.map((supplier) => (
                                                <option
                                                    key={supplier._id}
                                                    value={supplier._id}
                                                >
                                                    {supplier.supplierName}
                                                </option>
                                            ))}
                                        </select>
                                    </div>

                                    <div className="col-md-4">
                                        <label className="form-label">
                                            Purchase Date *
                                        </label>
                                        <input
                                            type="date"
                                            className="form-control"
                                            name="purchaseDate"
                                            value={purchaseForm.purchaseDate}
                                            onChange={handlePurchaseChange}
                                            required
                                        />
                                    </div>

                                    <div className="col-md-4">
                                        <label className="form-label">
                                            Quantity ({selectedPurchaseItem.unit}) *
                                        </label>
                                        <input
                                            type="number"
                                            min="0.001"
                                            step="0.001"
                                            className="form-control"
                                            name="quantity"
                                            value={purchaseForm.quantity}
                                            onChange={handlePurchaseChange}
                                            required
                                        />
                                    </div>

                                    <div className="col-md-4">
                                        <label className="form-label">
                                            Purchase Price per Unit (₹) *
                                        </label>
                                        <input
                                            type="number"
                                            min="0"
                                            step="0.01"
                                            className="form-control"
                                            name="purchasePrice"
                                            value={purchaseForm.purchasePrice}
                                            onChange={handlePurchaseChange}
                                            required
                                        />
                                    </div>

                                    <div className="col-md-4">
                                        <label className="form-label">GST (%)</label>
                                        <input
                                            type="number"
                                            min="0"
                                            max="100"
                                            step="0.01"
                                            className="form-control"
                                            name="gstPercentage"
                                            value={purchaseForm.gstPercentage}
                                            onChange={handlePurchaseChange}
                                        />
                                    </div>

                                    <div className="col-md-4">
                                        <label className="form-label">
                                            Discount (₹)
                                        </label>
                                        <input
                                            type="number"
                                            min="0"
                                            step="0.01"
                                            className="form-control"
                                            name="discount"
                                            value={purchaseForm.discount}
                                            onChange={handlePurchaseChange}
                                        />
                                    </div>

                                    <div className="col-md-4">
                                        <label className="form-label">
                                            Paid Amount (₹)
                                        </label>
                                        <input
                                            type="number"
                                            min="0"
                                            step="0.01"
                                            max={purchaseTotals.grandTotal}
                                            className="form-control"
                                            name="paidAmount"
                                            value={purchaseForm.paidAmount}
                                            onChange={handlePurchaseChange}
                                        />
                                    </div>

                                    <div className="col-md-4">
                                        <label className="form-label">
                                            Payment Method
                                        </label>
                                        <select
                                            className="form-select"
                                            name="paymentMethod"
                                            value={purchaseForm.paymentMethod}
                                            onChange={handlePurchaseChange}
                                        >
                                            {[
                                                "Cash",
                                                "UPI",
                                                "Card",
                                                "Bank Transfer",
                                                "Cheque",
                                                "Other"
                                            ].map((method) => (
                                                <option key={method} value={method}>
                                                    {method}
                                                </option>
                                            ))}
                                        </select>
                                    </div>

                                    <div className="col-md-4">
                                        <label className="form-label">
                                            Supplier Invoice Number
                                        </label>
                                        <input
                                            className="form-control"
                                            name="invoiceNumber"
                                            value={purchaseForm.invoiceNumber}
                                            onChange={handlePurchaseChange}
                                        />
                                    </div>

                                    <div className="col-12">
                                        <label className="form-label">Notes</label>
                                        <textarea
                                            className="form-control"
                                            rows="2"
                                            name="notes"
                                            value={purchaseForm.notes}
                                            onChange={handlePurchaseChange}
                                        />
                                    </div>
                                </div>

                                <div className="card bg-light border-0 mt-4">
                                    <div className="card-body">
                                        <h6 className="fw-bold mb-3">
                                            Purchase Summary
                                        </h6>

                                        <div className="d-flex justify-content-between mb-2">
                                            <span>Subtotal</span>
                                            <strong>
                                                ₹{purchaseTotals.subtotal.toFixed(2)}
                                            </strong>
                                        </div>

                                        <div className="d-flex justify-content-between mb-2">
                                            <span>GST</span>
                                            <strong>
                                                ₹{purchaseTotals.gstAmount.toFixed(2)}
                                            </strong>
                                        </div>

                                        <div className="d-flex justify-content-between mb-2">
                                            <span>Discount</span>
                                            <strong>
                                                ₹{Number(
                                                    purchaseForm.discount || 0
                                                ).toFixed(2)}
                                            </strong>
                                        </div>

                                        <hr />

                                        <div className="d-flex justify-content-between mb-2">
                                            <strong>Grand Total</strong>
                                            <strong>
                                                ₹{purchaseTotals.grandTotal.toFixed(2)}
                                            </strong>
                                        </div>

                                        <div className="d-flex justify-content-between">
                                            <span>Due Amount</span>
                                            <strong>
                                                ₹{purchaseTotals.dueAmount.toFixed(2)}
                                            </strong>
                                        </div>
                                    </div>
                                </div>

                                <div className="d-flex justify-content-end gap-2 mt-4">
                                    <button
                                        type="button"
                                        className="btn btn-light"
                                        onClick={closePurchaseForm}
                                        disabled={purchaseLoading}
                                    >
                                        Cancel
                                    </button>

                                    <button
                                        type="submit"
                                        className="btn btn-primary"
                                        disabled={purchaseLoading}
                                    >
                                        <FaShoppingCart className="me-2" />
                                        {purchaseLoading
                                            ? "Saving Purchase..."
                                            : "Save Purchase"}
                                    </button>
                                </div>
                            </form>
                        )}
                    </div>
                </div>
            )}

            <div className="card border-0 shadow-sm">
                <div className="card-body">
                    {loading ? (
                        <div className="text-center py-5">
                            Loading inventory...
                        </div>
                    ) : items.length === 0 ? (
                        <div className="text-center py-5">
                            <FaBoxes
                                size={35}
                                className="text-muted mb-3"
                            />
                            <h5>No inventory items found</h5>
                            <p className="text-muted mb-0">
                                Add your first inventory item to get started.
                            </p>
                        </div>
                    ) : (
                        <div className="table-responsive">
                            <table className="table table-hover align-middle">
                                <thead>
                                    <tr>
                                        <th>Item</th>
                                        <th>Category</th>
                                        <th>SKU</th>
                                        <th>Current Stock</th>
                                        <th>Recipe Units</th>
                                        <th>Min. Stock</th>
                                        <th>Purchase Price</th>
                                        <th>Status</th>
                                        <th className="text-end">Actions</th>
                                    </tr>
                                </thead>

                                <tbody>
                                    {items.map((item) => {
                                        const status = getStockStatus(item);

                                        return (
                                            <tr key={item._id}>
                                                <td className="fw-semibold">
                                                    {item.itemName}
                                                </td>
                                                <td>{item.category}</td>
                                                <td>{item.sku || "—"}</td>
                                                <td>
                                                    {Number(item.currentStock || 0).toFixed(2)} {item.unit}
                                                </td>
                                                <td>
                                                    {getConversionDisplay(item)}
                                                </td>
                                                <td>
                                                    {item.minimumStock} {item.unit}
                                                </td>
                                                <td>
                                                    ₹{Number(
                                                        item.purchasePrice || 0
                                                    ).toFixed(2)}
                                                </td>
                                                <td>
                                                    <span
                                                        className={`badge ${status === "In Stock"
                                                            ? "bg-success"
                                                            : status === "Low Stock"
                                                                ? "bg-warning text-dark"
                                                                : "bg-danger"
                                                            }`}
                                                    >
                                                        {status}
                                                    </span>
                                                </td>
                                                <td className="text-end text-nowrap">
                                                    <button
                                                        type="button"
                                                        className="btn btn-sm btn-outline-success me-2"
                                                        onClick={() =>
                                                            handleOpenPurchase(item)
                                                        }
                                                        title="Purchase Stock"
                                                        disabled={purchaseLoading}
                                                    >
                                                        <FaShoppingCart />
                                                    </button>

                                                    <button
                                                        type="button"
                                                        className="btn btn-sm btn-outline-primary me-2"
                                                        onClick={() =>
                                                            handleEdit(item)
                                                        }
                                                        title="Edit"
                                                    >
                                                        <FaEdit />
                                                    </button>

                                                    <button
                                                        type="button"
                                                        className="btn btn-sm btn-outline-danger"
                                                        onClick={() =>
                                                            handleDelete(item._id)
                                                        }
                                                        title="Deactivate"
                                                    >
                                                        <FaTrash />
                                                    </button>
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default InventoryManagement;
