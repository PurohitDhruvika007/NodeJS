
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

function EditDish() {
    const dispatch = useDispatch();
    const navigate = useNavigate();
    const { id } = useParams();

    const {
        selectedDish,
        isLoading,
        message
    } = useSelector((state) => state.dishes);

    const { categories = [] } = useSelector((state) => state.categories);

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

    if (isLoading && !selectedDish) {
        return <Loader />;
    }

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
                    <FaArrowLeft />
                    Back to Dishes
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

                    navigate("/manager/dishes", {
                        replace: true
                    });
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

    const existingRecipe = dish.recipe || null;

    const [ingredients, setIngredients] = useState(() => {
        return (existingRecipe?.ingredients || []).map((ingredient) => ({
            inventory:
                typeof ingredient.inventory === "object"
                    ? ingredient.inventory?._id || ""
                    : ingredient.inventory || "",
            quantity: String(ingredient.quantity ?? "")
        }));
    });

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
        let isActive = true;

        const loadInventory = async () => {
            try {
                setInventoryLoading(true);

                const response = await inventoryService.getInventoryItems({
                    limit: 1000,
                    isActive: true
                });

                const items =
                    response?.inventoryItems ||
                    response?.items ||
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
            } catch (error) {
                if (isActive) {
                    setPageError(
                        error?.response?.data?.message ||
                        "Unable to load inventory items."
                    );
                }
            } finally {
                if (isActive) {
                    setInventoryLoading(false);
                }
            }
        };

        Promise.resolve().then(loadInventory);

        return () => {
            isActive = false;
        };
    }, [setPageError]);

    const totalRecipeCost = useMemo(() => {
        return ingredients.reduce((total, ingredient) => {
            const inventory = inventoryItems.find(
                (item) => item._id === ingredient.inventory
            );

            if (!inventory) return total;

            return (
                total +
                (Number(ingredient.quantity) || 0) *
                (Number(inventory.purchasePrice) || 0)
            );
        }, 0);
    }, [ingredients, inventoryItems]);

    const handleChange = (event) => {
        const { name, value, type, checked } = event.target;

        setFormData((prev) => ({
            ...prev,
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

        setFormData((prev) => ({
            ...prev,
            image: file
        }));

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
        setFormData((prev) => ({
            ...prev,
            image: null
        }));

        setImagePreview(dish.image || "");

        const fileInput = document.getElementById("edit-dish-image");

        if (fileInput) {
            fileInput.value = "";
        }
    };

    const handleAddIngredient = () => {
        setIngredients((prev) => [
            ...prev,
            {
                inventory: "",
                quantity: ""
            }
        ]);
    };

    const handleIngredientChange = (index, field, value) => {
        setIngredients((prev) =>
            prev.map((ingredient, ingredientIndex) =>
                ingredientIndex === index
                    ? { ...ingredient, [field]: value }
                    : ingredient
            )
        );
    };

    const handleRemoveIngredient = (index) => {
        setIngredients((prev) =>
            prev.filter((_, ingredientIndex) => ingredientIndex !== index)
        );
    };

    const getIngredientCost = (ingredient) => {
        const inventory = inventoryItems.find(
            (item) => item._id === ingredient.inventory
        );

        if (!inventory) return 0;

        return (
            (Number(ingredient.quantity) || 0) *
            (Number(inventory.purchasePrice) || 0)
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

        if (
            ingredients.length > 0 &&
            inventoryItems.length === 0
        ) {
            return "Inventory items are not available.";
        }

        for (const ingredient of ingredients) {
            if (!ingredient.inventory) {
                return "Please select inventory for every recipe ingredient.";
            }

            if (
                !ingredient.quantity ||
                !Number.isFinite(Number(ingredient.quantity)) ||
                Number(ingredient.quantity) <= 0
            ) {
                return "Please enter a valid quantity for every ingredient.";
            }
        }

        const inventoryIds = ingredients.map(
            (ingredient) => ingredient.inventory
        );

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

        if (ingredients.length > 0) {
            dishData.recipe = JSON.stringify({
                ingredients: ingredients.map((ingredient) => ({
                    inventory: ingredient.inventory,
                    quantity: Number(ingredient.quantity)
                })),
                preparationInstructions: preparationInstructions.trim(),
                preparationTime: Number(preparationTime) || 0,
                servingSize: Number(servingSize)
            });
        } else {
            dishData.costPrice = Number(formData.costPrice) || 0;
        }

        if (formData.image) {
            dishData.image = formData.image;
        }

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

                    <p>
                        Update the details of {dish.name}.
                    </p>
                </div>
            </div>

            <form
                className="edit-dish-form"
                onSubmit={handleSubmit}
            >
                {pageError && (
                    <div className="edit-dish-error">
                        {pageError}
                    </div>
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
                                        type="text"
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
                                        <option value="">
                                            Select category
                                        </option>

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
                                        <option value="0">0%</option>
                                        <option value="5">5%</option>
                                        <option value="12">12%</option>
                                        <option value="18">18%</option>
                                        <option value="28">28%</option>
                                    </select>
                                </div>
                            </div>
                        </div>

                        {/* Recipe Management */}
                        <div className="edit-dish-card">
                            <div className="edit-dish-card-header">
                                <h2>Recipe & Ingredients</h2>
                                <p>
                                    Update the inventory items and quantities required to prepare this dish.
                                </p>
                            </div>

                            <div className="edit-dish-fields">
                                {inventoryLoading ? (
                                    <p>Loading inventory items...</p>
                                ) : (
                                    <>
                                        <div className="full-width">
                                            <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-3">
                                                <strong>
                                                    Recipe Ingredients
                                                </strong>

                                                <button
                                                    type="button"
                                                    className="btn btn-primary btn-sm"
                                                    onClick={handleAddIngredient}
                                                >
                                                    <FaPlus className="me-2" />
                                                    Add Ingredient
                                                </button>
                                            </div>

                                            {ingredients.length === 0 && (
                                                <p className="text-muted">
                                                    No recipe ingredients added.
                                                </p>
                                            )}

                                            {ingredients.map((ingredient, index) => {
                                                const selectedItem =
                                                    inventoryItems.find(
                                                        (item) =>
                                                            item._id === ingredient.inventory
                                                    );

                                                return (
                                                    <div
                                                        className="border rounded p-3 mb-3"
                                                        key={`ingredient-${index}`}
                                                    >
                                                        <div className="row g-3 align-items-end">
                                                            <div className="col-md-5">
                                                                <label className="form-label">
                                                                    Inventory Item
                                                                </label>

                                                                <select
                                                                    className="form-select"
                                                                    value={ingredient.inventory}
                                                                    onChange={(event) =>
                                                                        handleIngredientChange(
                                                                            index,
                                                                            "inventory",
                                                                            event.target.value
                                                                        )
                                                                    }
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

                                                            <div className="col-md-2">
                                                                <label className="form-label">
                                                                    Quantity
                                                                </label>

                                                                <input
                                                                    type="number"
                                                                    className="form-control"
                                                                    min="0.001"
                                                                    step="0.001"
                                                                    placeholder="Quantity"
                                                                    value={ingredient.quantity}
                                                                    onChange={(event) =>
                                                                        handleIngredientChange(
                                                                            index,
                                                                            "quantity",
                                                                            event.target.value
                                                                        )
                                                                    }
                                                                />
                                                            </div>

                                                            <div className="col-md-2">
                                                                <label className="form-label">
                                                                    Unit
                                                                </label>

                                                                <input
                                                                    type="text"
                                                                    className="form-control"
                                                                    value={selectedItem?.unit || ""}
                                                                    readOnly
                                                                    placeholder="Unit"
                                                                />
                                                            </div>

                                                            <div className="col-md-2">
                                                                <label className="form-label">
                                                                    Cost (₹)
                                                                </label>

                                                                <input
                                                                    type="text"
                                                                    className="form-control"
                                                                    value={getIngredientCost(ingredient).toFixed(2)}
                                                                    readOnly
                                                                />
                                                            </div>

                                                            <div className="col-md-1">
                                                                <button
                                                                    type="button"
                                                                    className="btn btn-outline-danger"
                                                                    onClick={() =>
                                                                        handleRemoveIngredient(index)
                                                                    }
                                                                    title="Remove ingredient"
                                                                >
                                                                    <FaTrash />
                                                                </button>
                                                            </div>
                                                        </div>
                                                    </div>
                                                );
                                            })}
                                        </div>

                                        <div className="full-width border-top pt-3">
                                            <div className="d-flex justify-content-between align-items-center">
                                                <strong>
                                                    Total Recipe Cost
                                                </strong>

                                                <strong>
                                                    ₹{totalRecipeCost.toFixed(2)}
                                                </strong>
                                            </div>
                                        </div>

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
                                                    setPreparationInstructions(event.target.value)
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
                                                    setPreparationTime(event.target.value)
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
                                                    setServingSize(event.target.value)
                                                }
                                            />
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
                                    Upload a new image if you want to replace the current one.
                                </p>
                            </div>

                            <div className="edit-dish-image-upload">
                                {imagePreview ? (
                                    <div className="edit-dish-image-preview">
                                        <img
                                            src={imagePreview}
                                            alt={dish.name}
                                        />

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
