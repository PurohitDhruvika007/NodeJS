import { useCallback, useEffect, useState } from "react";
import "./ManagerModules.css";
import {
    FaPlus,
    FaSearch,
    FaEye,
    FaEdit,
    FaTrash,
    FaTimes
} from "react-icons/fa";

import recipeService from "../../services/recipeService";
import dishService from "../../services/dishService";
import inventoryService from "../../services/inventoryService";

const initialForm = {
    dish: "",
    ingredients: [
        {
            inventory: "",
            quantity: 1
        }
    ],
    preparationInstructions: "",
    preparationTime: 15,
    servingSize: 1
};

const RecipeManagement = () => {
    const [recipes, setRecipes] = useState([]);
    const [dishes, setDishes] = useState([]);
    const [inventory, setInventory] = useState([]);

    const [form, setForm] = useState(initialForm);
    const [editingId, setEditingId] = useState(null);
    const [selectedRecipe, setSelectedRecipe] = useState(null);

    const [showForm, setShowForm] = useState(false);
    const [showDetails, setShowDetails] = useState(false);

    const [search, setSearch] = useState("");
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);

    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    const loadData = useCallback(async () => {
        try {
            setLoading(true);
            setError("");

            const [recipeResponse, dishResponse, inventoryResponse] =
                await Promise.all([
                    recipeService.getRecipes({ search }),
                    dishService.getDishes(),
                    inventoryService.getInventoryItems()
                ]);

            setRecipes(recipeResponse.recipes || []);
            setDishes(dishResponse.dishes || []);
            setInventory(
                inventoryResponse.inventory ||
                inventoryResponse.items ||
                []
            );
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to load recipe data."
            );
        } finally {
            setLoading(false);
        }
    }, [search]);

    useEffect(() => {
        let active = true;

        const fetchData = async () => {
            try {
                setError("");

                const [recipeResponse, dishResponse, inventoryResponse] =
                    await Promise.all([
                        recipeService.getRecipes({ search }),
                        dishService.getDishes(),
                        inventoryService.getInventoryItems()
                    ]);

                if (!active) return;

                setRecipes(recipeResponse.recipes || []);
                setDishes(dishResponse.dishes || []);
                setInventory(
                    inventoryResponse.inventory ||
                    inventoryResponse.items ||
                    []
                );
            } catch (err) {
                if (!active) return;

                setError(
                    err.response?.data?.message ||
                    "Unable to load recipe data."
                );
            } finally {
                if (active) setLoading(false);
            }
        };

        const request = Promise.resolve().then(fetchData);

        return () => {
            active = false;
            void request;
        };
    }, [search]);

    const resetForm = () => {
        setForm({
            ...initialForm,
            ingredients: [{ inventory: "", quantity: 1 }]
        });

        setEditingId(null);
        setShowForm(false);
    };

    const addIngredient = () => {
        setForm((previous) => ({
            ...previous,
            ingredients: [
                ...previous.ingredients,
                { inventory: "", quantity: 1 }
            ]
        }));
    };

    const removeIngredient = (index) => {
        setForm((previous) => ({
            ...previous,
            ingredients: previous.ingredients.filter(
                (_, itemIndex) => itemIndex !== index
            )
        }));
    };

    const updateIngredient = (index, field, value) => {
        setForm((previous) => {
            const ingredients = [...previous.ingredients];

            ingredients[index] = {
                ...ingredients[index],
                [field]: value
            };

            return {
                ...previous,
                ingredients
            };
        });
    };

    const calculateCost = (ingredient) => {
        const item = inventory.find(
            (entry) => entry._id === ingredient.inventory
        );

        return (
            Number(item?.purchasePrice || 0) *
            Number(ingredient.quantity || 0)
        );
    };

    const totalCost = form.ingredients.reduce(
        (total, ingredient) =>
            total + calculateCost(ingredient),
        0
    );

    const openCreateForm = () => {
        setForm({
            ...initialForm,
            ingredients: [{ inventory: "", quantity: 1 }]
        });

        setEditingId(null);
        setShowForm(true);
    };

    const openEditForm = (recipe) => {
        setEditingId(recipe._id);

        setForm({
            dish: recipe.dish?._id || recipe.dish || "",
            ingredients: (recipe.ingredients || []).map((item) => ({
                inventory:
                    item.inventory?._id ||
                    item.inventory ||
                    "",
                quantity: item.quantity
            })),
            preparationInstructions:
                recipe.preparationInstructions || "",
            preparationTime: recipe.preparationTime || 15,
            servingSize: recipe.servingSize || 1
        });

        setShowForm(true);
    };

    const handleSubmit = async (event) => {
        event.preventDefault();

        try {
            setSaving(true);
            setError("");
            setSuccess("");

            const payload = {
                dish: form.dish,
                ingredients: form.ingredients.map((item) => ({
                    inventory: item.inventory,
                    quantity: Number(item.quantity)
                })),
                preparationInstructions:
                    form.preparationInstructions,
                preparationTime: Number(form.preparationTime),
                servingSize: Number(form.servingSize)
            };

            if (editingId) {
                await recipeService.updateRecipe(
                    editingId,
                    payload
                );

                setSuccess("Recipe updated successfully.");
            } else {
                await recipeService.createRecipe(payload);

                setSuccess("Recipe created successfully.");
            }

            resetForm();
            await loadData();
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to save recipe."
            );
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = async (recipe) => {
        if (
            !window.confirm(
                `Are you sure you want to deactivate the recipe for ${recipe.dish?.name || recipe.dishName}?`
            )
        ) {
            return;
        }

        try {
            setError("");
            setSuccess("");

            await recipeService.deleteRecipe(recipe._id);

            setSuccess("Recipe deleted successfully.");
            await loadData();
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to delete recipe."
            );
        }
    };

    const handleView = async (recipeId) => {
        try {
            setError("");

            const response =
                await recipeService.getRecipeById(recipeId);

            setSelectedRecipe(response.recipe || response);
            setShowDetails(true);
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to load recipe details."
            );
        }
    };

    const formatCurrency = (amount) =>
        `₹${Number(amount || 0).toFixed(2)}`;

    return (
        <div className="container-fluid py-4">
            <div className="d-flex justify-content-between align-items-center flex-wrap gap-3 mb-4">
                <div>
                    <h3 className="fw-bold mb-1">
                        Recipe Management
                    </h3>
                    <p className="text-muted mb-0">
                        Manage dish recipes and inventory ingredients.
                    </p>
                </div>

                <button
                    type="button"
                    className="btn btn-primary"
                    onClick={openCreateForm}
                >
                    <FaPlus className="me-2" />
                    Create Recipe
                </button>
            </div>

            {error && (
                <div className="alert alert-danger">
                    {error}
                </div>
            )}

            {success && (
                <div className="alert alert-success">
                    {success}
                </div>
            )}

            <div className="card border-0 shadow-sm mb-4">
                <div className="card-body">
                    <div className="input-group">
                        <span className="input-group-text bg-white">
                            <FaSearch />
                        </span>

                        <input
                            type="text"
                            className="form-control"
                            placeholder="Search recipes or dishes..."
                            value={search}
                            onChange={(event) =>
                                setSearch(event.target.value)
                            }
                        />
                    </div>
                </div>
            </div>

            {showForm && (
                <div className="card border-0 shadow-sm mb-4">
                    <div className="card-header bg-white d-flex justify-content-between align-items-center">
                        <h5 className="fw-bold mb-0">
                            {editingId ? "Edit Recipe" : "Create Recipe"}
                        </h5>

                        <button
                            type="button"
                            className="btn btn-light btn-sm"
                            onClick={resetForm}
                        >
                            <FaTimes />
                        </button>
                    </div>

                    <div className="card-body">
                        <form onSubmit={handleSubmit}>
                            <div className="row g-3 mb-4">
                                <div className="col-md-6">
                                    <label className="form-label">
                                        Select Dish *
                                    </label>

                                    <select
                                        className="form-select"
                                        value={form.dish}
                                        onChange={(event) =>
                                            setForm((previous) => ({
                                                ...previous,
                                                dish: event.target.value
                                            }))
                                        }
                                        required
                                        disabled={Boolean(editingId)}
                                    >
                                        <option value="">
                                            Select Dish
                                        </option>

                                        {dishes.map((dish) => (
                                            <option
                                                key={dish._id}
                                                value={dish._id}
                                            >
                                                {dish.name}
                                            </option>
                                        ))}
                                    </select>

                                    <small className="text-muted">
                                        Dishes that already have a recipe cannot
                                        have a second recipe.
                                    </small>
                                </div>

                                <div className="col-md-3">
                                    <label className="form-label">
                                        Preparation Time (Minutes)
                                    </label>

                                    <input
                                        type="number"
                                        min="1"
                                        className="form-control"
                                        value={form.preparationTime}
                                        onChange={(event) =>
                                            setForm((previous) => ({
                                                ...previous,
                                                preparationTime:
                                                    event.target.value
                                            }))
                                        }
                                    />
                                </div>

                                <div className="col-md-3">
                                    <label className="form-label">
                                        Serving Size
                                    </label>

                                    <input
                                        type="number"
                                        min="1"
                                        className="form-control"
                                        value={form.servingSize}
                                        onChange={(event) =>
                                            setForm((previous) => ({
                                                ...previous,
                                                servingSize:
                                                    event.target.value
                                            }))
                                        }
                                    />
                                </div>
                            </div>

                            <div className="d-flex justify-content-between align-items-center mb-3">
                                <h5 className="fw-bold mb-0">
                                    Ingredients
                                </h5>

                                <button
                                    type="button"
                                    className="btn btn-outline-primary btn-sm"
                                    onClick={addIngredient}
                                >
                                    <FaPlus className="me-1" />
                                    Add Ingredient
                                </button>
                            </div>

                            {form.ingredients.map((ingredient, index) => {
                                const selectedItem = inventory.find(
                                    (item) =>
                                        item._id === ingredient.inventory
                                );

                                return (
                                    <div
                                        className="border rounded p-3 mb-3"
                                        key={index}
                                    >
                                        <div className="row g-3 align-items-end">
                                            <div className="col-md-5">
                                                <label className="form-label">
                                                    Inventory Item *
                                                </label>

                                                <select
                                                    className="form-select"
                                                    value={ingredient.inventory}
                                                    onChange={(event) =>
                                                        updateIngredient(
                                                            index,
                                                            "inventory",
                                                            event.target.value
                                                        )
                                                    }
                                                    required
                                                >
                                                    <option value="">
                                                        Select Ingredient
                                                    </option>

                                                    {inventory
                                                        .filter(
                                                            (item) =>
                                                                item.isActive
                                                        )
                                                        .map((item) => (
                                                            <option
                                                                key={item._id}
                                                                value={item._id}
                                                            >
                                                                {item.itemName} ({item.unit})
                                                            </option>
                                                        ))}
                                                </select>
                                            </div>

                                            <div className="col-md-2">
                                                <label className="form-label">
                                                    Quantity *
                                                </label>

                                                <input
                                                    type="number"
                                                    min="0.001"
                                                    step="0.001"
                                                    className="form-control"
                                                    value={ingredient.quantity}
                                                    onChange={(event) =>
                                                        updateIngredient(
                                                            index,
                                                            "quantity",
                                                            event.target.value
                                                        )
                                                    }
                                                    required
                                                />
                                            </div>

                                            <div className="col-md-2">
                                                <label className="form-label">
                                                    Unit
                                                </label>

                                                <input
                                                    className="form-control"
                                                    value={
                                                        selectedItem?.unit || ""
                                                    }
                                                    readOnly
                                                />
                                            </div>

                                            <div className="col-md-2">
                                                <label className="form-label">
                                                    Ingredient Cost
                                                </label>

                                                <input
                                                    className="form-control bg-light"
                                                    value={formatCurrency(
                                                        calculateCost(
                                                            ingredient
                                                        )
                                                    )}
                                                    readOnly
                                                />
                                            </div>

                                            <div className="col-md-1">
                                                {form.ingredients.length > 1 && (
                                                    <button
                                                        type="button"
                                                        className="btn btn-outline-danger"
                                                        onClick={() =>
                                                            removeIngredient(index)
                                                        }
                                                        title="Remove ingredient"
                                                    >
                                                        <FaTrash />
                                                    </button>
                                                )}
                                            </div>
                                        </div>

                                        {selectedItem && (
                                            <small className="text-muted d-block mt-2">
                                                Available stock:{" "}
                                                {selectedItem.currentStock}{" "}
                                                {selectedItem.unit}
                                            </small>
                                        )}
                                    </div>
                                );
                            })}

                            <div className="card bg-light border-0 mb-4">
                                <div className="card-body d-flex justify-content-between">
                                    <strong>
                                        Total Ingredient Cost
                                    </strong>

                                    <strong className="fs-5">
                                        {formatCurrency(totalCost)}
                                    </strong>
                                </div>
                            </div>

                            <div className="mb-4">
                                <label className="form-label">
                                    Preparation Instructions
                                </label>

                                <textarea
                                    className="form-control"
                                    rows="4"
                                    placeholder="Enter preparation instructions..."
                                    value={form.preparationInstructions}
                                    onChange={(event) =>
                                        setForm((previous) => ({
                                            ...previous,
                                            preparationInstructions:
                                                event.target.value
                                        }))
                                    }
                                />
                            </div>

                            <div className="d-flex justify-content-end gap-2">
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
                                    {saving
                                        ? "Saving..."
                                        : editingId
                                            ? "Update Recipe"
                                            : "Save Recipe"}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            <div className="card border-0 shadow-sm">
                <div className="card-body">
                    {loading ? (
                        <div className="text-center py-5">
                            Loading recipes...
                        </div>
                    ) : recipes.length === 0 ? (
                        <div className="text-center py-5">
                            <h5>No recipes found</h5>
                            <p className="text-muted mb-0">
                                Create a recipe to get started.
                            </p>
                        </div>
                    ) : (
                        <div className="table-responsive">
                            <table className="table table-hover align-middle">
                                <thead>
                                    <tr>
                                        <th>Dish Name</th>
                                        <th>Ingredients</th>
                                        <th>Preparation Time</th>
                                        <th>Serving Size</th>
                                        <th>Ingredient Cost</th>
                                        <th>Status</th>
                                        <th>Actions</th>
                                    </tr>
                                </thead>

                                <tbody>
                                    {recipes.map((recipe) => (
                                        <tr key={recipe._id}>
                                            <td className="fw-semibold">
                                                {recipe.dish?.name ||
                                                    recipe.dishName ||
                                                    "—"}
                                            </td>

                                            <td>
                                                {recipe.ingredients?.length || 0}
                                            </td>

                                            <td>
                                                {recipe.preparationTime || 0} min
                                            </td>

                                            <td>
                                                {recipe.servingSize || 1}
                                            </td>

                                            <td>
                                                {formatCurrency(
                                                    recipe.totalIngredientCost
                                                )}
                                            </td>

                                            <td>
                                                <span
                                                    className={`badge ${recipe.isActive
                                                        ? "bg-success"
                                                        : "bg-secondary"
                                                        }`}
                                                >
                                                    {recipe.isActive
                                                        ? "Active"
                                                        : "Inactive"}
                                                </span>
                                            </td>

                                            <td>
                                                <button
                                                    type="button"
                                                    className="btn btn-sm btn-outline-primary me-1"
                                                    title="View Recipe"
                                                    onClick={() =>
                                                        handleView(recipe._id)
                                                    }
                                                >
                                                    <FaEye />
                                                </button>

                                                <button
                                                    type="button"
                                                    className="btn btn-sm btn-outline-secondary me-1"
                                                    title="Edit Recipe"
                                                    onClick={() =>
                                                        openEditForm(recipe)
                                                    }
                                                >
                                                    <FaEdit />
                                                </button>

                                                <button
                                                    type="button"
                                                    className="btn btn-sm btn-outline-danger"
                                                    title="Delete Recipe"
                                                    onClick={() =>
                                                        handleDelete(recipe)
                                                    }
                                                >
                                                    <FaTrash />
                                                </button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>
            </div>

            {showDetails && selectedRecipe && (
                <div
                    className="modal d-block"
                    tabIndex="-1"
                    style={{ background: "rgba(0,0,0,0.5)" }}
                >
                    <div className="modal-dialog modal-lg modal-dialog-centered modal-dialog-scrollable">
                        <div className="modal-content">
                            <div className="modal-header">
                                <h5 className="modal-title fw-bold">
                                    Recipe Details
                                </h5>

                                <button
                                    type="button"
                                    className="btn-close"
                                    onClick={() => {
                                        setShowDetails(false);
                                        setSelectedRecipe(null);
                                    }}
                                />
                            </div>

                            <div className="modal-body">
                                <h5 className="fw-bold">
                                    {selectedRecipe.dish?.name ||
                                        selectedRecipe.dishName}
                                </h5>

                                <div className="row g-3 my-2">
                                    <div className="col-md-4">
                                        <small className="text-muted">
                                            Preparation Time
                                        </small>
                                        <p className="fw-semibold mb-0">
                                            {selectedRecipe.preparationTime} min
                                        </p>
                                    </div>

                                    <div className="col-md-4">
                                        <small className="text-muted">
                                            Serving Size
                                        </small>
                                        <p className="fw-semibold mb-0">
                                            {selectedRecipe.servingSize}
                                        </p>
                                    </div>

                                    <div className="col-md-4">
                                        <small className="text-muted">
                                            Ingredient Cost
                                        </small>
                                        <p className="fw-semibold mb-0">
                                            {formatCurrency(
                                                selectedRecipe.totalIngredientCost
                                            )}
                                        </p>
                                    </div>
                                </div>

                                <h6 className="fw-bold mt-4">
                                    Ingredients
                                </h6>

                                <div className="table-responsive">
                                    <table className="table table-bordered">
                                        <thead>
                                            <tr>
                                                <th>Ingredient</th>
                                                <th>Quantity</th>
                                                <th>Unit</th>
                                                <th>Cost</th>
                                            </tr>
                                        </thead>

                                        <tbody>
                                            {(selectedRecipe.ingredients || []).map(
                                                (item, index) => (
                                                    <tr key={item._id || index}>
                                                        <td>
                                                            {item.ingredientName ||
                                                                item.inventory?.itemName ||
                                                                "—"}
                                                        </td>

                                                        <td>
                                                            {item.quantity}
                                                        </td>

                                                        <td>{item.unit}</td>

                                                        <td>
                                                            {formatCurrency(
                                                                item.totalCost
                                                            )}
                                                        </td>
                                                    </tr>
                                                )
                                            )}
                                        </tbody>
                                    </table>
                                </div>

                                <h6 className="fw-bold mt-4">
                                    Preparation Instructions
                                </h6>

                                <p className="text-muted">
                                    {selectedRecipe.preparationInstructions ||
                                        "No instructions added."}
                                </p>
                            </div>

                            <div className="modal-footer">
                                <button
                                    type="button"
                                    className="btn btn-secondary"
                                    onClick={() => {
                                        setShowDetails(false);
                                        setSelectedRecipe(null);
                                    }}
                                >
                                    Close
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default RecipeManagement;