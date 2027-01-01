import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import {
    FaArrowLeft,
    FaCloudUploadAlt,
    FaTimes,
    FaPlus,
    FaTrash
} from "react-icons/fa";

import {
    createDish,
    resetDishStatus
} from "../../redux/slices/dishSlice";

import { fetchCategories } from "../../redux/slices/categorySlice";
import inventoryService from "../../services/inventoryService";

import "./AddDish.css";
import "../Manager/ManagerModules.css";

const initialFormData = {
    name: "",
    category: "",
    description: "",
    price: "",
    gstRate: "5",
    costPrice: "0",
    isAvailable: true,
    image: null
};

const initialIngredient = {
    inventory: "",
    quantity: "",
    unit: ""
};

// Base values: kg, litre and piece respectively.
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

const getStandardConversionFactor = (stockUnit, recipeUnit) => {
    const stock = normalizeUnit(stockUnit);
    const recipe = normalizeUnit(recipeUnit);

    if (!stock || !recipe) return 0;

    if (stock === recipe) return 1;

    for (const group of Object.values(UNIT_GROUPS)) {
        const stockValue = group[stock];
        const recipeValue = group[recipe];

        if (
            Number.isFinite(stockValue) &&
            Number.isFinite(recipeValue)
        ) {
            return stockValue / recipeValue;
        }
    }

    return 0;
};

function AddDish() {
    const dispatch = useDispatch();
    const navigate = useNavigate();

    const { isLoading } = useSelector((state) => state.dishes);
    const { categories = [] } = useSelector((state) => state.categories);

    const [formData, setFormData] = useState(initialFormData);
    const [imagePreview, setImagePreview] = useState("");
    const [error, setError] = useState("");

    const [inventoryItems, setInventoryItems] = useState([]);
    const [inventoryLoading, setInventoryLoading] = useState(false);

    const [ingredients, setIngredients] = useState([]);
    const [preparationInstructions, setPreparationInstructions] = useState("");
    const [preparationTime, setPreparationTime] = useState("");
    const [servingSize, setServingSize] = useState("1");

    useEffect(() => {
        dispatch(fetchCategories());

        return () => {
            dispatch(resetDishStatus());
        };
    }, [dispatch]);

    useEffect(() => {
        let isActive = true;

        const loadInventory = async () => {
            try {
                setInventoryLoading(true);

                const response =
                    await inventoryService.getInventoryItems({
                        limit: 1000,
                        isActive: true
                    });

                const items =
                    response?.inventory ||
                    response?.inventoryItems ||
                    response?.items ||
                    response?.data?.inventory ||
                    response?.data?.inventoryItems ||
                    response?.data?.items ||
                    [];

                if (isActive) {
                    setInventoryItems(
                        Array.isArray(items)
                            ? items.filter((item) => item.isActive !== false)
                            : []
                    );
                }
            } catch (err) {
                if (isActive) {
                    setError(
                        err?.response?.data?.message ||
                        "Unable to load inventory items."
                    );
                }
            } finally {
                if (isActive) {
                    setInventoryLoading(false);
                }
            }
        };

        loadInventory();

        return () => {
            isActive = false;
        };
    }, []);

    const activeCategories = categories.filter(
        (category) => category.isActive !== false
    );

    const getInventoryItem = (inventoryId) => {
        return inventoryItems.find(
            (item) => item._id === inventoryId
        );
    };

    // Returns every standard unit compatible with the stock unit.
    const getStandardRecipeUnits = (stockUnit) => {
        const stock = normalizeUnit(stockUnit);

        for (const group of Object.values(UNIT_GROUPS)) {
            if (Object.prototype.hasOwnProperty.call(group, stock)) {
                return Object.keys(group);
            }
        }

        return stock ? [stock] : [];
    };

    // Returns manually configured custom conversions.
    // No assumed conversion is made for packet, box or bottle.
    const getCustomConversions = (inventory) => {
        if (!inventory?.conversion?.enabled) {
            return [];
        }

        const configuredUnits = Array.isArray(
            inventory.conversion.units
        )
            ? inventory.conversion.units
            : [];

        const legacyUnits = inventory.conversion.recipeUnit
            ? [{
                unit: inventory.conversion.recipeUnit,
                quantity: inventory.conversion.quantity
            }]
            : [];

        const allUnits = [
            ...configuredUnits,
            ...legacyUnits
        ];

        const uniqueConversions = new Map();

        allUnits.forEach((conversion) => {
            const unit = normalizeUnit(conversion.unit);
            const quantity = Number(conversion.quantity);

            if (
                unit &&
                unit !== normalizeUnit(inventory.unit) &&
                Number.isFinite(quantity) &&
                quantity > 0
            ) {
                uniqueConversions.set(unit, {
                    unit,
                    quantity
                });
            }
        });

        return Array.from(uniqueConversions.values());
    };

    // Stock unit + standard related units + configured custom units.
    const getRecipeUnitOptions = (inventory) => {
        if (!inventory) return [];

        const stockUnit = normalizeUnit(inventory.unit);

        if (!stockUnit) return [];

        const standardUnits = getStandardRecipeUnits(stockUnit);

        const customUnits = getCustomConversions(inventory)
            .map((conversion) => conversion.unit);

        return [
            ...new Set([
                stockUnit,
                ...standardUnits,
                ...customUnits
            ])
        ];
    };

    const getDefaultRecipeUnit = (inventory) => {
        return normalizeUnit(inventory?.unit);
    };

    // Returns recipe units contained in one stock unit.
    const getConversionFactor = (inventory, selectedUnit) => {
        if (!inventory || !selectedUnit) return 0;

        const stockUnit = normalizeUnit(inventory.unit);
        const recipeUnit = normalizeUnit(selectedUnit);

        if (!stockUnit || !recipeUnit) return 0;

        // Standard conversions work in both directions.
        const standardFactor = getStandardConversionFactor(
            stockUnit,
            recipeUnit
        );

        if (standardFactor > 0) {
            return standardFactor;
        }

        // Custom conversions require an explicitly configured ratio.
        const customConversion = getCustomConversions(inventory).find(
            (conversion) =>
                normalizeUnit(conversion.unit) === recipeUnit
        );

        return customConversion
            ? Number(customConversion.quantity)
            : 0;
    };

    const getRecipeUnitPrice = (inventory, selectedUnit) => {
        if (!inventory || !selectedUnit) return 0;

        const purchasePrice = Number(inventory.purchasePrice) || 0;

        const conversionFactor = getConversionFactor(
            inventory,
            selectedUnit
        );

        if (conversionFactor <= 0) return 0;

        return purchasePrice / conversionFactor;
    };

    const getIngredientCost = (ingredient) => {
        const inventory = getInventoryItem(ingredient.inventory);

        if (!inventory) return 0;

        const quantity = Number(ingredient.quantity) || 0;

        const unitPrice = getRecipeUnitPrice(
            inventory,
            ingredient.unit
        );

        return quantity * unitPrice;
    };

    const totalRecipeCost = ingredients.reduce((total, ingredient) => {
        const inventory = inventoryItems.find(
            (item) => item._id === ingredient.inventory
        );

        if (!inventory || !ingredient.unit) {
            return total;
        }

        const quantity = Number(ingredient.quantity) || 0;

        const conversionFactor = getConversionFactor(
            inventory,
            ingredient.unit
        );

        if (conversionFactor <= 0) {
            return total;
        }

        const purchasePrice =
            Number(inventory.purchasePrice) || 0;

        return total + (
            quantity * purchasePrice / conversionFactor
        );
    }, 0);

    const handleChange = (event) => {
        const { name, value, type, checked } = event.target;

        setFormData((previous) => ({
            ...previous,
            [name]: type === "checkbox" ? checked : value
        }));
    };

    const handleImageChange = (event) => {
        const file = event.target.files?.[0];

        if (!file) return;

        const allowedTypes = [
            "image/jpeg",
            "image/png",
            "image/webp"
        ];

        if (!allowedTypes.includes(file.type)) {
            setError("Only JPG, PNG and WEBP images are allowed.");
            event.target.value = "";
            return;
        }

        if (file.size > 5 * 1024 * 1024) {
            setError("Image size must be less than 5 MB.");
            event.target.value = "";
            return;
        }

        setError("");

        setFormData((previous) => ({
            ...previous,
            image: file
        }));

        const reader = new FileReader();

        reader.onload = () => {
            if (typeof reader.result === "string") {
                setImagePreview(reader.result);
            }
        };

        reader.onerror = () => {
            setError("Unable to preview the selected image.");
        };

        reader.readAsDataURL(file);
    };

    const handleRemoveImage = () => {
        setFormData((previous) => ({
            ...previous,
            image: null
        }));

        setImagePreview("");

        const fileInput = document.getElementById("dish-image");

        if (fileInput) {
            fileInput.value = "";
        }
    };

    const handleAddIngredient = () => {
        setIngredients((previous) => [
            ...previous,
            {
                ...initialIngredient,
                id: `${Date.now()}-${previous.length}`
            }
        ]);
    };

    const handleIngredientChange = (id, field, value) => {
        setIngredients((previous) =>
            previous.map((ingredient) => {
                if (ingredient.id !== id) {
                    return ingredient;
                }

                if (field === "inventory") {
                    const selectedInventory = getInventoryItem(value);

                    return {
                        ...ingredient,
                        inventory: value,
                        unit: getDefaultRecipeUnit(selectedInventory)
                    };
                }

                return {
                    ...ingredient,
                    [field]: value
                };
            })
        );
    };

    const handleRemoveIngredient = (id) => {
        setIngredients((previous) =>
            previous.filter((ingredient) => ingredient.id !== id)
        );
    };

    const validateForm = () => {
        if (!formData.name.trim()) {
            return "Please enter dish name.";
        }

        if (!formData.category) {
            return "Please select a category.";
        }

        if (
            formData.price === "" ||
            !Number.isFinite(Number(formData.price)) ||
            Number(formData.price) < 0
        ) {
            return "Please enter a valid selling price.";
        }

        if (
            formData.gstRate === "" ||
            !Number.isFinite(Number(formData.gstRate)) ||
            Number(formData.gstRate) < 0 ||
            Number(formData.gstRate) > 100
        ) {
            return "Please enter a valid GST rate.";
        }

        if (ingredients.length > 0) {
            const selectedInventoryIds = [];

            for (const ingredient of ingredients) {
                if (!ingredient.inventory) {
                    return "Please select inventory for every recipe ingredient.";
                }

                const inventory = getInventoryItem(
                    ingredient.inventory
                );

                if (!inventory || inventory.isActive === false) {
                    return "One or more selected inventory items are unavailable.";
                }

                if (
                    !ingredient.quantity ||
                    !Number.isFinite(Number(ingredient.quantity)) ||
                    Number(ingredient.quantity) <= 0
                ) {
                    return "Please enter a valid quantity for every ingredient.";
                }

                const availableUnits = getRecipeUnitOptions(inventory);

                if (
                    !ingredient.unit ||
                    !availableUnits.some(
                        (unit) =>
                            normalizeUnit(unit) ===
                            normalizeUnit(ingredient.unit)
                    )
                ) {
                    return `Please select a valid recipe unit for ${inventory.itemName}.`;
                }

                if (
                    getConversionFactor(inventory, ingredient.unit) <= 0
                ) {
                    return `Invalid recipe unit for ${inventory.itemName}.`;
                }

                selectedInventoryIds.push(ingredient.inventory);
            }

            if (
                new Set(selectedInventoryIds).size !==
                selectedInventoryIds.length
            ) {
                return "Duplicate inventory items are not allowed in a recipe.";
            }
        } else if (
            formData.costPrice === "" ||
            !Number.isFinite(Number(formData.costPrice)) ||
            Number(formData.costPrice) < 0
        ) {
            return "Please enter a valid cost price.";
        }

        if (
            preparationTime !== "" &&
            (
                !Number.isFinite(Number(preparationTime)) ||
                Number(preparationTime) < 0
            )
        ) {
            return "Please enter a valid preparation time.";
        }

        if (
            !servingSize ||
            !Number.isFinite(Number(servingSize)) ||
            Number(servingSize) <= 0
        ) {
            return "Please enter a valid serving size.";
        }

        return "";
    };

    const handleSubmit = async (event) => {
        event.preventDefault();

        const validationError = validateForm();

        if (validationError) {
            setError(validationError);
            return;
        }

        setError("");

        const dishData = {
            name: formData.name.trim(),
            category: formData.category,
            description: formData.description.trim(),
            price: Number(formData.price),
            gstRate: Number(formData.gstRate),
            isAvailable: formData.isAvailable,
            image: formData.image,
            costPrice:
                ingredients.length > 0
                    ? Number(totalRecipeCost.toFixed(2))
                    : Number(formData.costPrice)
        };

        if (ingredients.length > 0) {
            dishData.recipe = JSON.stringify({
                ingredients: ingredients.map((ingredient) => ({
                    inventory: ingredient.inventory,
                    quantity: Number(ingredient.quantity),
                    unit: normalizeUnit(ingredient.unit)
                })),
                preparationInstructions:
                    preparationInstructions.trim(),
                preparationTime: Number(preparationTime) || 0,
                servingSize: Number(servingSize)
            });
        }

        try {
            await dispatch(createDish(dishData)).unwrap();

            dispatch(resetDishStatus());

            navigate("/manager/dishes", {
                replace: true
            });
        } catch (err) {
            setError(
                typeof err === "string"
                    ? err
                    : err?.message ||
                    "Unable to create dish. Please try again."
            );
        }
    };

    const handleCancel = () => {
        navigate("/manager/dishes");
    };

    return (
        <div className="add-dish-page">
            <div className="add-dish-page-header">
                <div>
                    <button
                        type="button"
                        className="add-dish-back-button"
                        onClick={handleCancel}
                    >
                        <FaArrowLeft />
                        <span>Back to Dishes</span>
                    </button>

                    <h1>Add New Dish</h1>

                    <p>
                        Add dish details, pricing and recipe ingredients.
                    </p>
                </div>
            </div>

            <form className="add-dish-form" onSubmit={handleSubmit}>
                {error && (
                    <div className="add-dish-error">
                        {error}
                    </div>
                )}

                <div className="add-dish-form-grid">
                    <div className="add-dish-main-section">

                        <div className="add-dish-card">
                            <div className="add-dish-card-header">
                                <h2>Dish Information</h2>
                                <p>Enter the basic details of your dish.</p>
                            </div>

                            <div className="add-dish-fields">
                                <div className="add-dish-field">
                                    <label htmlFor="dish-name">
                                        Dish Name <span>*</span>
                                    </label>

                                    <input
                                        id="dish-name"
                                        type="text"
                                        name="name"
                                        placeholder="Enter dish name"
                                        value={formData.name}
                                        onChange={handleChange}
                                        maxLength={100}
                                        required
                                    />
                                </div>

                                <div className="add-dish-field">
                                    <label htmlFor="dish-category">
                                        Category <span>*</span>
                                    </label>

                                    <select
                                        id="dish-category"
                                        name="category"
                                        value={formData.category}
                                        onChange={handleChange}
                                        required
                                    >
                                        <option value="">Select category</option>

                                        {activeCategories.map((category) => (
                                            <option
                                                key={category._id}
                                                value={category._id}
                                            >
                                                {category.name}
                                            </option>
                                        ))}
                                    </select>

                                    {activeCategories.length === 0 && (
                                        <small>
                                            No active categories available.
                                            Create a category first.
                                        </small>
                                    )}
                                </div>

                                <div className="add-dish-field full-width">
                                    <label htmlFor="dish-description">
                                        Description
                                    </label>

                                    <textarea
                                        id="dish-description"
                                        name="description"
                                        placeholder="Enter dish description"
                                        value={formData.description}
                                        onChange={handleChange}
                                        rows={5}
                                        maxLength={500}
                                    />

                                    <small>
                                        {formData.description.length}/500 characters
                                    </small>
                                </div>
                            </div>
                        </div>

                        <div className="add-dish-card">
                            <div className="add-dish-card-header">
                                <h2>Pricing Details</h2>
                                <p>Set the price and tax information.</p>
                            </div>

                            <div className="add-dish-fields pricing-fields">
                                <div className="add-dish-field">
                                    <label htmlFor="dish-price">
                                        Selling Price (₹) <span>*</span>
                                    </label>

                                    <input
                                        id="dish-price"
                                        type="number"
                                        name="price"
                                        placeholder="Enter selling price"
                                        value={formData.price}
                                        onChange={handleChange}
                                        min="0"
                                        step="0.01"
                                        required
                                    />
                                </div>

                                <div className="add-dish-field">
                                    <label htmlFor="dish-cost-price">
                                        Cost Price (₹)
                                    </label>

                                    <input
                                        id="dish-cost-price"
                                        type="number"
                                        name="costPrice"
                                        placeholder="Enter cost price"
                                        value={
                                            ingredients.length > 0
                                                ? totalRecipeCost.toFixed(2)
                                                : formData.costPrice
                                        }
                                        onChange={handleChange}
                                        min="0"
                                        step="0.01"
                                        disabled={ingredients.length > 0}
                                    />

                                    {ingredients.length > 0 && (
                                        <small>
                                            Automatically calculated from recipe ingredients.
                                        </small>
                                    )}
                                </div>

                                <div className="add-dish-field">
                                    <label htmlFor="dish-gst">
                                        GST Rate (%) <span>*</span>
                                    </label>

                                    <select
                                        id="dish-gst"
                                        name="gstRate"
                                        value={formData.gstRate}
                                        onChange={handleChange}
                                        required
                                    >
                                        <option value="0">0%</option>
                                        <option value="5">5%</option>
                                        <option value="12">12%</option>
                                        <option value="18">18%</option>
                                        <option value="28">28%</option>
                                    </select>
                                </div>
                            </div>
                        </div>

                        <div className="add-dish-card">
                            <div className="add-dish-card-header">
                                <h2>Recipe & Ingredients</h2>
                                <p>
                                    Add inventory items and quantities required
                                    to prepare this dish.
                                </p>
                            </div>

                            {inventoryLoading ? (
                                <p className="add-dish-loading">
                                    Loading inventory items...
                                </p>
                            ) : (
                                <div className="add-dish-recipe-section">
                                    {inventoryItems.length === 0 && (
                                        <div className="add-dish-error">
                                            No active inventory items found.
                                            You can save the dish without a recipe,
                                            or add inventory items first.
                                        </div>
                                    )}

                                    <div className="add-dish-ingredients-heading">
                                        <div>
                                            <h3>Recipe Ingredients</h3>
                                            <p>
                                                Add the ingredients required for one serving.
                                            </p>
                                        </div>

                                        <button
                                            type="button"
                                            className="add-dish-add-ingredient"
                                            onClick={handleAddIngredient}
                                            disabled={inventoryItems.length === 0}
                                        >
                                            <FaPlus />
                                            Add Ingredient
                                        </button>
                                    </div>

                                    {ingredients.length === 0 ? (
                                        <div className="add-dish-empty-ingredients">
                                            <span>No ingredients added yet.</span>
                                            <p>
                                                Click Add Ingredient to create your recipe.
                                            </p>
                                        </div>
                                    ) : (
                                        <div className="add-dish-ingredient-list">
                                            {ingredients.map((ingredient, index) => {
                                                const selectedItem =
                                                    getInventoryItem(
                                                        ingredient.inventory
                                                    );

                                                const recipeUnitOptions =
                                                    getRecipeUnitOptions(selectedItem);

                                                const recipeUnitPrice =
                                                    getRecipeUnitPrice(
                                                        selectedItem,
                                                        ingredient.unit
                                                    );

                                                const ingredientCost =
                                                    getIngredientCost(ingredient);

                                                const conversionFactor =
                                                    getConversionFactor(
                                                        selectedItem,
                                                        ingredient.unit
                                                    );

                                                return (
                                                    <div
                                                        className="add-dish-ingredient-row"
                                                        key={ingredient.id}
                                                    >
                                                        <div className="add-dish-ingredient-number">
                                                            Ingredient {index + 1}
                                                        </div>

                                                        <div className="add-dish-ingredient-grid">
                                                            <div className="add-dish-ingredient-field inventory-field">
                                                                <label>
                                                                    Inventory Item <span>*</span>
                                                                </label>

                                                                <select
                                                                    value={ingredient.inventory}
                                                                    onChange={(event) =>
                                                                        handleIngredientChange(
                                                                            ingredient.id,
                                                                            "inventory",
                                                                            event.target.value
                                                                        )
                                                                    }
                                                                    required
                                                                >
                                                                    <option value="">
                                                                        Select inventory item
                                                                    </option>

                                                                    {inventoryItems.map((item) => (
                                                                        <option
                                                                            key={item._id}
                                                                            value={item._id}
                                                                        >
                                                                            {item.itemName} ({item.currentStock} {item.unit})
                                                                        </option>
                                                                    ))}
                                                                </select>
                                                            </div>

                                                            <div className="add-dish-ingredient-field">
                                                                <label>
                                                                    Quantity <span>*</span>
                                                                </label>

                                                                <input
                                                                    type="number"
                                                                    min="0.001"
                                                                    step="0.001"
                                                                    placeholder="Enter quantity"
                                                                    value={ingredient.quantity}
                                                                    onChange={(event) =>
                                                                        handleIngredientChange(
                                                                            ingredient.id,
                                                                            "quantity",
                                                                            event.target.value
                                                                        )
                                                                    }
                                                                    required
                                                                />
                                                            </div>

                                                            <div className="add-dish-ingredient-field">
                                                                <label>
                                                                    Recipe Unit <span>*</span>
                                                                </label>

                                                                <select
                                                                    value={ingredient.unit}
                                                                    onChange={(event) =>
                                                                        handleIngredientChange(
                                                                            ingredient.id,
                                                                            "unit",
                                                                            event.target.value
                                                                        )
                                                                    }
                                                                    disabled={!selectedItem}
                                                                    required
                                                                >
                                                                    <option value="">
                                                                        Select unit
                                                                    </option>

                                                                    {recipeUnitOptions.map((unit) => (
                                                                        <option
                                                                            key={unit}
                                                                            value={unit}
                                                                        >
                                                                            {unit}
                                                                        </option>
                                                                    ))}
                                                                </select>

                                                                {selectedItem && (
                                                                    <small>
                                                                        Stock unit: {selectedItem.unit}
                                                                        {conversionFactor > 0 &&
                                                                            ` | 1 ${selectedItem.unit} = ${conversionFactor} ${ingredient.unit}`}
                                                                    </small>
                                                                )}
                                                            </div>

                                                            <div className="add-dish-ingredient-field">
                                                                <label>
                                                                    Price per {ingredient.unit || "unit"} (₹)
                                                                </label>

                                                                <input
                                                                    type="text"
                                                                    value={
                                                                        selectedItem
                                                                            ? recipeUnitPrice.toFixed(4)
                                                                            : ""
                                                                    }
                                                                    readOnly
                                                                    placeholder="0.0000"
                                                                />
                                                            </div>

                                                            <div className="add-dish-ingredient-field">
                                                                <label>
                                                                    Ingredient Cost (₹)
                                                                </label>

                                                                <input
                                                                    type="text"
                                                                    value={ingredientCost.toFixed(2)}
                                                                    readOnly
                                                                />
                                                            </div>

                                                            <button
                                                                type="button"
                                                                className="add-dish-delete-ingredient"
                                                                onClick={() =>
                                                                    handleRemoveIngredient(
                                                                        ingredient.id
                                                                    )
                                                                }
                                                                title="Remove ingredient"
                                                                aria-label={`Remove ingredient ${index + 1}`}
                                                            >
                                                                <FaTrash />
                                                            </button>
                                                        </div>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    )}

                                    <div className="add-dish-recipe-total">
                                        <span>Total Recipe Cost</span>
                                        <strong>
                                            ₹{totalRecipeCost.toFixed(2)}
                                        </strong>
                                    </div>

                                    <div className="add-dish-fields add-dish-recipe-extra">
                                        <div className="add-dish-field full-width">
                                            <label htmlFor="preparation-instructions">
                                                Preparation Instructions
                                            </label>

                                            <textarea
                                                id="preparation-instructions"
                                                rows={4}
                                                maxLength={2000}
                                                placeholder="Enter cooking and preparation instructions..."
                                                value={preparationInstructions}
                                                onChange={(event) =>
                                                    setPreparationInstructions(
                                                        event.target.value
                                                    )
                                                }
                                            />
                                        </div>

                                        <div className="add-dish-field">
                                            <label htmlFor="preparation-time">
                                                Preparation Time (Minutes)
                                            </label>

                                            <input
                                                id="preparation-time"
                                                type="number"
                                                min="0"
                                                step="1"
                                                placeholder="Example: 20"
                                                value={preparationTime}
                                                onChange={(event) =>
                                                    setPreparationTime(
                                                        event.target.value
                                                    )
                                                }
                                            />
                                        </div>

                                        <div className="add-dish-field">
                                            <label htmlFor="serving-size">
                                                Serving Size
                                            </label>

                                            <input
                                                id="serving-size"
                                                type="number"
                                                min="1"
                                                step="1"
                                                value={servingSize}
                                                onChange={(event) =>
                                                    setServingSize(
                                                        event.target.value
                                                    )
                                                }
                                            />
                                        </div>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>

                    <div className="add-dish-side-section">
                        <div className="add-dish-card">
                            <div className="add-dish-card-header">
                                <h2>Dish Image</h2>
                                <p>Upload a photo of your dish.</p>
                            </div>

                            <div className="add-dish-image-upload">
                                {imagePreview ? (
                                    <div className="add-dish-image-preview">
                                        <img
                                            src={imagePreview}
                                            alt="Dish preview"
                                        />

                                        <button
                                            type="button"
                                            className="add-dish-remove-image"
                                            onClick={handleRemoveImage}
                                            aria-label="Remove image"
                                        >
                                            <FaTimes />
                                        </button>
                                    </div>
                                ) : (
                                    <label
                                        htmlFor="dish-image"
                                        className="add-dish-upload-label"
                                    >
                                        <FaCloudUploadAlt />

                                        <strong>
                                            Click to upload image
                                        </strong>

                                        <span>JPG, PNG or WEBP</span>
                                        <span>Maximum size: 5 MB</span>
                                    </label>
                                )}

                                <input
                                    id="dish-image"
                                    type="file"
                                    accept="image/jpeg,image/png,image/webp"
                                    onChange={handleImageChange}
                                    hidden
                                />
                            </div>
                        </div>

                        <div className="add-dish-card">
                            <div className="add-dish-card-header">
                                <h2>Availability</h2>
                                <p>
                                    Control whether customers can order this dish.
                                </p>
                            </div>

                            <label className="add-dish-availability">
                                <div>
                                    <strong>Available</strong>
                                    <span>
                                        Show this dish as available for ordering.
                                    </span>
                                </div>

                                <input
                                    type="checkbox"
                                    name="isAvailable"
                                    checked={formData.isAvailable}
                                    onChange={handleChange}
                                />
                            </label>
                        </div>
                    </div>
                </div>

                <div className="add-dish-form-actions">
                    <button
                        type="button"
                        className="add-dish-cancel-button"
                        onClick={handleCancel}
                        disabled={isLoading}
                    >
                        Cancel
                    </button>

                    <button
                        type="submit"
                        className="add-dish-submit-button"
                        disabled={
                            isLoading ||
                            activeCategories.length === 0 ||
                            inventoryLoading
                        }
                    >
                        {isLoading ? "Saving Dish..." : "Save Dish"}
                    </button>
                </div>
            </form>
        </div>
    );
}

export default AddDish;
