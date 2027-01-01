
import { useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate, useParams } from "react-router-dom";
import {
    FaArrowLeft,
    FaCloudUploadAlt,
    FaTimes,
    FaPlus,
    FaTrash
} from "react-icons/fa";

import {
    fetchDishById,
    updateDish,
    clearSelectedDish,
    resetDishStatus
} from "../../redux/slices/dishSlice";

import { fetchCategories } from "../../redux/slices/categorySlice";
import inventoryService from "../../services/inventoryService";

import Loader from "../../components/common/Loader";
import "./EditDish.css";
import "../Manager/ManagerModules.css";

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

    if (!stock || !recipe) return null;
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

    return null;
};

const getStandardRecipeUnits = (stockUnit) => {
    const stock = normalizeUnit(stockUnit);

    if (!stock) return [];

    for (const group of Object.values(UNIT_GROUPS)) {
        if (Object.prototype.hasOwnProperty.call(group, stock)) {
            return Object.keys(group);
        }
    }

    return [stock];
};

const getCustomConversions = (inventory) => {
    const conversion = inventory?.conversion || {};

    if (!conversion.enabled) return [];

    const configuredUnits = (conversion.units || [])
        .map((item) => ({
            unit: normalizeUnit(item.unit),
            quantity: Number(item.quantity)
        }))
        .filter(
            (item) =>
                item.unit &&
                Number.isFinite(item.quantity) &&
                item.quantity > 0
        );

    if (
        conversion.recipeUnit &&
        !configuredUnits.some(
            (item) =>
                item.unit === normalizeUnit(conversion.recipeUnit)
        )
    ) {
        const quantity = Number(conversion.quantity);

        if (Number.isFinite(quantity) && quantity > 0) {
            configuredUnits.push({
                unit: normalizeUnit(conversion.recipeUnit),
                quantity
            });
        }
    }

    return configuredUnits;
};

const getRecipeUnitOptions = (inventory) => {
    if (!inventory) return [];

    return [
        ...new Set([
            normalizeUnit(inventory.unit),
            ...getStandardRecipeUnits(inventory.unit),
            ...getCustomConversions(inventory).map(
                (item) => item.unit
            )
        ].filter(Boolean))
    ];
};

const getConversionFactor = (inventory, recipeUnit) => {
    if (!inventory || !recipeUnit) return null;

    const standardFactor = getStandardConversionFactor(
        inventory.unit,
        recipeUnit
    );

    if (standardFactor !== null) {
        return standardFactor;
    }

    const customConversion = getCustomConversions(inventory).find(
        (item) => item.unit === normalizeUnit(recipeUnit)
    );

    return customConversion?.quantity ?? null;
};

function EditDish() {
    const dispatch = useDispatch();
    const navigate = useNavigate();
    const { id } = useParams();

    const { selectedDish, isLoading, message } = useSelector(
        (state) => state.dishes
    );

    const { categories = [] } = useSelector(
        (state) => state.categories
    );

    const [pageError, setPageError] = useState("");

    useEffect(() => {
        dispatch(clearSelectedDish());
        dispatch(resetDishStatus());
        dispatch(fetchCategories());
        dispatch(fetchDishById(id));

        return () => {
            dispatch(clearSelectedDish());
            dispatch(resetDishStatus());
        };
    }, [dispatch, id]);

    if (isLoading && !selectedDish) return <Loader />;

    if (!selectedDish) {
        return (
            <div className="edit-dish-page">
                <div className="edit-dish-error">
                    {message || "Dish not found or unable to load dish details."}
                </div>

                <button
                    type="button"
                    className="edit-dish-back-button"
                    onClick={() => navigate("/manager/dishes")}
                >
                    <FaArrowLeft /> Back to Dishes
                </button>
            </div>
        );
    }

    return (
        <EditDishForm
            key={selectedDish._id}
            dish={selectedDish}
            categories={categories}
            isLoading={isLoading}
            pageError={pageError}
            setPageError={setPageError}
            onSubmit={async (dishData) => {
                try {
                    await dispatch(
                        updateDish({
                            dishId: selectedDish._id,
                            dishData
                        })
                    ).unwrap();

                    dispatch(clearSelectedDish());
                    dispatch(resetDishStatus());

                    navigate("/manager/dishes", { replace: true });
                } catch (error) {
                    setPageError(
                        typeof error === "string"
                            ? error
                            : error?.message || "Unable to update dish."
                    );
                }
            }}
        />
    );
}

function EditDishForm({
    dish,
    categories,
    isLoading,
    pageError,
    setPageError,
    onSubmit
}) {
    const navigate = useNavigate();
    const existingRecipe = dish.recipe || null;

    const [formData, setFormData] = useState({
        name: dish.name || "",
        category:
            typeof dish.category === "object"
                ? dish.category?._id || ""
                : dish.category || "",
        description: dish.description || "",
        price: String(dish.price ?? ""),
        gstRate: String(dish.gstRate ?? 5),
        costPrice: String(dish.costPrice ?? 0),
        isAvailable: dish.isAvailable ?? true,
        image: null
    });

    const [imagePreview, setImagePreview] = useState(dish.image || "");
    const [inventoryItems, setInventoryItems] = useState([]);
    const [inventoryLoading, setInventoryLoading] = useState(false);

    const [ingredients, setIngredients] = useState(() =>
        (existingRecipe?.ingredients || []).map((ingredient, index) => ({
            id: `existing-${index}-${ingredient.inventory?._id || ingredient.inventory}`,
            inventory:
                typeof ingredient.inventory === "object"
                    ? ingredient.inventory?._id || ""
                    : ingredient.inventory || "",
            quantity: String(ingredient.quantity ?? ""),
            unit: normalizeUnit(
                ingredient.unit ||
                (
                    typeof ingredient.inventory === "object"
                        ? ingredient.inventory?.unit
                        : ""
                )
            )
        }))
    );

    const [preparationInstructions, setPreparationInstructions] = useState(
        existingRecipe?.preparationInstructions || ""
    );

    const [preparationTime, setPreparationTime] = useState(
        String(existingRecipe?.preparationTime ?? "")
    );

    const [servingSize, setServingSize] = useState(
        String(existingRecipe?.servingSize ?? 1)
    );

    const activeCategories = categories.filter(
        (category) => category.isActive !== false
    );

    useEffect(() => {
        let active = true;

        const loadInventory = async () => {
            try {
                setInventoryLoading(true);

                const response = await inventoryService.getInventoryItems({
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

                if (active) {
                    setInventoryItems(
                        Array.isArray(items)
                            ? items.filter((item) => item.isActive !== false)
                            : []
                    );
                }
            } catch (error) {
                if (active) {
                    setPageError(
                        error?.response?.data?.message ||
                        "Unable to load inventory items."
                    );
                }
            } finally {
                if (active) setInventoryLoading(false);
            }
        };

        loadInventory();

        return () => {
            active = false;
        };
    }, [setPageError]);

    const totalRecipeCost = useMemo(() => {
        return ingredients.reduce((total, ingredient) => {
            const item = inventoryItems.find(
                (inventory) => inventory._id === ingredient.inventory
            );

            const conversionFactor = getConversionFactor(
                item,
                ingredient.unit || item?.unit
            );

            if (
                !Number.isFinite(conversionFactor) ||
                conversionFactor <= 0
            ) {
                return total;
            }

            const costPerRecipeUnit =
                (Number(item?.purchasePrice) || 0) / conversionFactor;

            return total +
                (Number(ingredient.quantity) || 0) *
                costPerRecipeUnit;
        }, 0);
    }, [ingredients, inventoryItems]);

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

        if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
            setPageError("Only JPG, PNG and WEBP images are allowed.");
            event.target.value = "";
            return;
        }

        if (file.size > 5 * 1024 * 1024) {
            setPageError("Image size must be less than 5 MB.");
            event.target.value = "";
            return;
        }

        setPageError("");

        setFormData((previous) => ({ ...previous, image: file }));

        const reader = new FileReader();

        reader.onload = () => {
            if (typeof reader.result === "string") {
                setImagePreview(reader.result);
            }
        };

        reader.onerror = () => {
            setPageError("Unable to preview the selected image.");
        };

        reader.readAsDataURL(file);
    };

    const handleRemoveNewImage = () => {
        setFormData((previous) => ({ ...previous, image: null }));
        setImagePreview(dish.image || "");

        const input = document.getElementById("edit-dish-image");
        if (input) input.value = "";
    };

    const handleAddIngredient = () => {
        setIngredients((previous) => [
            ...previous,
            {
                id: `new-${Date.now()}-${previous.length}`,
                inventory: "",
                quantity: "",
                unit: ""
            }
        ]);
    };

    const handleIngredientChange = (id, field, value) => {
        setIngredients((previous) =>
            previous.map((ingredient) => {
                if (ingredient.id !== id) return ingredient;

                if (field === "inventory") {
                    const selectedItem = inventoryItems.find(
                        (item) => item._id === value
                    );

                    return {
                        ...ingredient,
                        inventory: value,
                        unit: normalizeUnit(selectedItem?.unit)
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

    const getIngredientCost = (ingredient) => {
        const item = inventoryItems.find(
            (inventory) => inventory._id === ingredient.inventory
        );

        const conversionFactor = getConversionFactor(
            item,
            ingredient.unit || item?.unit
        );

        if (
            !Number.isFinite(conversionFactor) ||
            conversionFactor <= 0
        ) {
            return 0;
        }

        return (
            (Number(ingredient.quantity) || 0) *
            ((Number(item?.purchasePrice) || 0) / conversionFactor)
        );
    };

    const validateForm = () => {
        if (!formData.name.trim()) return "Please enter dish name.";
        if (!formData.category) return "Please select a category.";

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

        if (ingredients.length > 0 && inventoryItems.length === 0) {
            return "Inventory items are not available.";
        }

        const inventoryIds = [];

        for (const ingredient of ingredients) {
            if (!ingredient.inventory) {
                return "Please select inventory for every recipe ingredient.";
            }

            const item = inventoryItems.find(
                (inventory) => inventory._id === ingredient.inventory
            );

            if (!item || item.isActive === false) {
                return "One or more selected inventory items are unavailable.";
            }

            if (
                !ingredient.quantity ||
                !Number.isFinite(Number(ingredient.quantity)) ||
                Number(ingredient.quantity) <= 0
            ) {
                return "Please enter a valid quantity for every ingredient.";
            }

            if (!ingredient.unit) {
                return `Please select a recipe unit for ${item.itemName}.`;
            }

            const conversionFactor = getConversionFactor(
                item,
                ingredient.unit
            );

            if (
                !Number.isFinite(conversionFactor) ||
                conversionFactor <= 0
            ) {
                return `No valid conversion is configured for ${item.itemName} (${item.unit} to ${ingredient.unit}).`;
            }

            inventoryIds.push(ingredient.inventory);
        }

        if (new Set(inventoryIds).size !== inventoryIds.length) {
            return "Duplicate inventory items are not allowed in a recipe.";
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

        if (
            ingredients.length === 0 &&
            !existingRecipe &&
            (
                formData.costPrice === "" ||
                !Number.isFinite(Number(formData.costPrice)) ||
                Number(formData.costPrice) < 0
            )
        ) {
            return "Please enter a valid cost price.";
        }

        return "";
    };

    const handleSubmit = async (event) => {
        event.preventDefault();

        const validationError = validateForm();

        if (validationError) {
            setPageError(validationError);
            return;
        }

        setPageError("");

        const dishData = {
            name: formData.name.trim(),
            category: formData.category,
            description: formData.description.trim(),
            price: Number(formData.price),
            gstRate: Number(formData.gstRate),
            isAvailable: formData.isAvailable
        };

        if (existingRecipe || ingredients.length > 0) {
            dishData.recipe = JSON.stringify({
                ingredients: ingredients.map((ingredient) => ({
                    inventory: ingredient.inventory,
                    quantity: Number(ingredient.quantity),
                    unit: normalizeUnit(ingredient.unit)
                })),
                preparationInstructions: preparationInstructions.trim(),
                preparationTime: Number(preparationTime) || 0,
                servingSize: Number(servingSize)
            });

            dishData.costPrice = Number(totalRecipeCost.toFixed(2));
        } else {
            dishData.costPrice = Number(formData.costPrice);
        }

        if (formData.image) dishData.image = formData.image;

        await onSubmit(dishData);
    };

    return (
        <div className="edit-dish-page">
            <div className="edit-dish-page-header">
                <div>
                    <button
                        type="button"
                        className="edit-dish-back-button"
                        onClick={() => navigate("/manager/dishes")}
                    >
                        <FaArrowLeft />
                        <span>Back to Dishes</span>
                    </button>

                    <h1>Edit Dish</h1>
                    <p>Update the details of {dish.name}.</p>
                </div>
            </div>

            <form className="edit-dish-form" onSubmit={handleSubmit}>
                {pageError && (
                    <div className="edit-dish-error">{pageError}</div>
                )}

                <div className="edit-dish-form-grid">
                    <div className="edit-dish-main-section">
                        <div className="edit-dish-card">
                            <div className="edit-dish-card-header">
                                <h2>Dish Information</h2>
                                <p>Update the basic details of your dish.</p>
                            </div>

                            <div className="edit-dish-fields">
                                <div className="edit-dish-field">
                                    <label htmlFor="edit-dish-name">
                                        Dish Name <span>*</span>
                                    </label>
                                    <input
                                        id="edit-dish-name"
                                        name="name"
                                        value={formData.name}
                                        onChange={handleChange}
                                        maxLength={100}
                                        required
                                    />
                                </div>

                                <div className="edit-dish-field">
                                    <label htmlFor="edit-dish-category">
                                        Category <span>*</span>
                                    </label>
                                    <select
                                        id="edit-dish-category"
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
                                </div>

                                <div className="edit-dish-field full-width">
                                    <label htmlFor="edit-dish-description">
                                        Description
                                    </label>
                                    <textarea
                                        id="edit-dish-description"
                                        name="description"
                                        value={formData.description}
                                        onChange={handleChange}
                                        rows={5}
                                        maxLength={500}
                                        placeholder="Enter dish description"
                                    />
                                    <small>
                                        {formData.description.length}/500 characters
                                    </small>
                                </div>
                            </div>
                        </div>

                        <div className="edit-dish-card">
                            <div className="edit-dish-card-header">
                                <h2>Pricing Details</h2>
                                <p>Update the price and tax information.</p>
                            </div>

                            <div className="edit-dish-fields pricing-fields">
                                <div className="edit-dish-field">
                                    <label htmlFor="edit-dish-price">
                                        Selling Price (₹) <span>*</span>
                                    </label>
                                    <input
                                        id="edit-dish-price"
                                        type="number"
                                        name="price"
                                        value={formData.price}
                                        onChange={handleChange}
                                        min="0"
                                        step="0.01"
                                        required
                                    />
                                </div>

                                <div className="edit-dish-field">
                                    <label htmlFor="edit-dish-cost">
                                        Cost Price (₹)
                                    </label>
                                    <input
                                        id="edit-dish-cost"
                                        type="number"
                                        name="costPrice"
                                        value={
                                            ingredients.length > 0 || existingRecipe
                                                ? totalRecipeCost.toFixed(2)
                                                : formData.costPrice
                                        }
                                        onChange={handleChange}
                                        min="0"
                                        step="0.01"
                                        disabled={
                                            ingredients.length > 0 ||
                                            Boolean(existingRecipe)
                                        }
                                    />
                                    {(ingredients.length > 0 || existingRecipe) && (
                                        <small>
                                            Automatically calculated from recipe ingredients.
                                        </small>
                                    )}
                                </div>

                                <div className="edit-dish-field">
                                    <label htmlFor="edit-dish-gst">
                                        GST Rate (%) <span>*</span>
                                    </label>
                                    <select
                                        id="edit-dish-gst"
                                        name="gstRate"
                                        value={formData.gstRate}
                                        onChange={handleChange}
                                        required
                                    >
                                        {[0, 5, 12, 18, 28].map((rate) => (
                                            <option key={rate} value={rate}>
                                                {rate}%
                                            </option>
                                        ))}
                                    </select>
                                </div>
                            </div>
                        </div>

                        <div className="edit-dish-card">
                            <div className="edit-dish-card-header">
                                <h2>Recipe & Ingredients</h2>
                                <p>
                                    Update the inventory items and quantities
                                    required to prepare this dish.
                                </p>
                            </div>

                            <div className="edit-dish-recipe-section">
                                {inventoryLoading ? (
                                    <p className="edit-dish-loading">
                                        Loading inventory items...
                                    </p>
                                ) : (
                                    <>
                                        <div className="edit-dish-ingredients-heading">
                                            <strong>Recipe Ingredients</strong>
                                            <button
                                                type="button"
                                                className="edit-dish-add-ingredient"
                                                onClick={handleAddIngredient}
                                                disabled={!inventoryItems.length}
                                            >
                                                <FaPlus /> Add Ingredient
                                            </button>
                                        </div>

                                        {!inventoryItems.length && (
                                            <p className="edit-dish-empty-ingredients">
                                                No active inventory items available.
                                            </p>
                                        )}

                                        {ingredients.length === 0 && (
                                            <p className="edit-dish-empty-ingredients">
                                                No recipe ingredients added.
                                            </p>
                                        )}

                                        <div className="edit-dish-ingredient-list">
                                            {ingredients.map((ingredient, index) => {
                                                const selectedItem = inventoryItems.find(
                                                    (item) =>
                                                        item._id === ingredient.inventory
                                                );

                                                const unitOptions =
                                                    getRecipeUnitOptions(selectedItem);

                                                return (
                                                    <div
                                                        className="edit-dish-ingredient-row"
                                                        key={ingredient.id}
                                                    >
                                                        <div className="edit-dish-ingredient-number">
                                                            Ingredient {index + 1}
                                                        </div>

                                                        <div className="edit-dish-ingredient-grid">
                                                            <div className="edit-dish-ingredient-field inventory-field">
                                                                <label>
                                                                    Inventory Item *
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
                                                                            {item.itemName} (
                                                                            {item.currentStock} {item.unit})
                                                                        </option>
                                                                    ))}
                                                                </select>
                                                            </div>

                                                            <div className="edit-dish-ingredient-field">
                                                                <label>Quantity *</label>
                                                                <input
                                                                    type="number"
                                                                    min="0.001"
                                                                    step="0.001"
                                                                    placeholder="Quantity"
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

                                                            <div className="edit-dish-ingredient-field">
                                                                <label>Recipe Unit *</label>
                                                                <select
                                                                    value={ingredient.unit}
                                                                    onChange={(event) =>
                                                                        handleIngredientChange(
                                                                            ingredient.id,
                                                                            "unit",
                                                                            event.target.value
                                                                        )
                                                                    }
                                                                    required
                                                                    disabled={!selectedItem}
                                                                >
                                                                    <option value="">
                                                                        Select unit
                                                                    </option>
                                                                    {unitOptions.map((unit) => (
                                                                        <option
                                                                            key={unit}
                                                                            value={unit}
                                                                        >
                                                                            {unit}
                                                                        </option>
                                                                    ))}
                                                                </select>
                                                            </div>

                                                            <div className="edit-dish-ingredient-field">
                                                                <label>Cost (₹)</label>
                                                                <input
                                                                    value={getIngredientCost(
                                                                        ingredient
                                                                    ).toFixed(2)}
                                                                    readOnly
                                                                />
                                                            </div>

                                                            <button
                                                                type="button"
                                                                className="edit-dish-delete-ingredient"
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

                                        <div className="edit-dish-recipe-total">
                                            <span>Total Recipe Cost</span>
                                            <strong>
                                                ₹{totalRecipeCost.toFixed(2)}
                                            </strong>
                                        </div>

                                        <div className="edit-dish-recipe-extra">
                                            <div className="edit-dish-field full-width">
                                                <label htmlFor="edit-preparation-instructions">
                                                    Preparation Instructions
                                                </label>
                                                <textarea
                                                    id="edit-preparation-instructions"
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

                                            <div className="edit-dish-field">
                                                <label htmlFor="edit-preparation-time">
                                                    Preparation Time (Minutes)
                                                </label>
                                                <input
                                                    id="edit-preparation-time"
                                                    type="number"
                                                    min="0"
                                                    step="1"
                                                    value={preparationTime}
                                                    onChange={(event) =>
                                                        setPreparationTime(
                                                            event.target.value
                                                        )
                                                    }
                                                />
                                            </div>

                                            <div className="edit-dish-field">
                                                <label htmlFor="edit-serving-size">
                                                    Serving Size
                                                </label>
                                                <input
                                                    id="edit-serving-size"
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
                                    </>
                                )}
                            </div>
                        </div>
                    </div>

                    <div className="edit-dish-side-section">
                        <div className="edit-dish-card">
                            <div className="edit-dish-card-header">
                                <h2>Dish Image</h2>
                                <p>
                                    Upload a new image to replace the current one.
                                </p>
                            </div>

                            <div className="edit-dish-image-upload">
                                {imagePreview ? (
                                    <div className="edit-dish-image-preview">
                                        <img src={imagePreview} alt={dish.name} />
                                        {formData.image && (
                                            <button
                                                type="button"
                                                className="edit-dish-remove-image"
                                                onClick={handleRemoveNewImage}
                                                aria-label="Remove new image"
                                            >
                                                <FaTimes />
                                            </button>
                                        )}
                                    </div>
                                ) : (
                                    <label
                                        htmlFor="edit-dish-image"
                                        className="edit-dish-upload-label"
                                    >
                                        <FaCloudUploadAlt />
                                        <strong>Click to upload image</strong>
                                        <span>JPG, PNG or WEBP</span>
                                        <span>Maximum size: 5 MB</span>
                                    </label>
                                )}

                                <input
                                    id="edit-dish-image"
                                    type="file"
                                    accept="image/jpeg,image/png,image/webp"
                                    onChange={handleImageChange}
                                    hidden
                                />

                                {imagePreview && !formData.image && (
                                    <label
                                        htmlFor="edit-dish-image"
                                        className="edit-dish-change-image"
                                    >
                                        Change Image
                                    </label>
                                )}
                            </div>
                        </div>

                        <div className="edit-dish-card">
                            <div className="edit-dish-card-header">
                                <h2>Availability</h2>
                                <p>
                                    Control whether customers can order this dish.
                                </p>
                            </div>

                            <label className="edit-dish-availability">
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

                <div className="edit-dish-form-actions">
                    <button
                        type="button"
                        className="edit-dish-cancel-button"
                        onClick={() => navigate("/manager/dishes")}
                        disabled={isLoading}
                    >
                        Cancel
                    </button>

                    <button
                        type="submit"
                        className="edit-dish-submit-button"
                        disabled={isLoading || inventoryLoading}
                    >
                        {isLoading ? "Updating Dish..." : "Update Dish"}
                    </button>
                </div>
            </form>
        </div>
    );
}

export default EditDish;
