import { useCallback, useEffect, useState } from "react";
import "./RecipeManagement.css";

import {
    FaSearch,
    FaEye,
    FaTrash,
    FaTimes,
    FaUtensils,
    FaBoxes
} from "react-icons/fa";

import recipeService from "../../services/recipeService";

const RecipeManagement = () => {
    const [recipes, setRecipes] = useState([]);
    const [selectedRecipe, setSelectedRecipe] = useState(null);

    const [showDetails, setShowDetails] = useState(false);

    const [search, setSearch] = useState("");
    const [loading, setLoading] = useState(true);
    const [detailsLoading, setDetailsLoading] = useState(false);

    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    const loadRecipes = useCallback(async () => {
        try {
            setLoading(true);
            setError("");

            const response = await recipeService.getRecipes({
                search
            });

            setRecipes(response.recipes || []);
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to load recipes."
            );
        } finally {
            setLoading(false);
        }
    }, [search]);

    useEffect(() => {
        const request = Promise.resolve().then(loadRecipes);

        return () => {
            void request;
        };
    }, [loadRecipes]);

    const formatCurrency = (amount) =>
        `₹${Number(amount || 0).toFixed(2)}`;

    const handleView = async (recipeId) => {
        try {
            setDetailsLoading(true);
            setError("");
            setSelectedRecipe(null);
            setShowDetails(true);

            const response =
                await recipeService.getRecipeById(recipeId);

            setSelectedRecipe(response.recipe || response);
        } catch (err) {
            setShowDetails(false);

            setError(
                err.response?.data?.message ||
                "Unable to load recipe details."
            );
        } finally {
            setDetailsLoading(false);
        }
    };

    const closeDetails = () => {
        setShowDetails(false);
        setSelectedRecipe(null);
    };

    const handleDelete = async (recipe) => {
        const dishName =
            recipe.dish?.name ||
            recipe.dishName ||
            "this dish";

        if (
            !window.confirm(
                `Are you sure you want to deactivate the recipe for ${dishName}?`
            )
        ) {
            return;
        }

        try {
            setError("");
            setSuccess("");

            await recipeService.deleteRecipe(recipe._id);

            setSuccess(
                `Recipe for ${dishName} deactivated successfully.`
            );

            await loadRecipes();

            if (selectedRecipe?._id === recipe._id) {
                closeDetails();
            }
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to deactivate recipe."
            );
        }
    };

    return (
        <div className="container-fluid py-4 recipe-management-page">

            {/* Header */}
            <div className="d-flex justify-content-between align-items-center flex-wrap gap-3 mb-4">
                <div>
                    <h3 className="fw-bold mb-1">
                        Recipe Management
                    </h3>

                    <p className="text-muted mb-0">
                        View dish recipes, ingredients and preparation costs.
                    </p>
                </div>
            </div>

            {/* Alerts */}
            {error && (
                <div className="alert alert-danger alert-dismissible">
                    {error}

                    <button
                        type="button"
                        className="btn-close"
                        onClick={() => setError("")}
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
                    />
                </div>
            )}

            {/* Search */}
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

            {/* Recipe List */}
            <div className="card border-0 shadow-sm">
                <div className="card-header bg-white py-3">
                    <div className="d-flex justify-content-between align-items-center">
                        <h5 className="fw-bold mb-0">
                            Recipe List
                        </h5>

                        <span className="badge bg-light text-dark">
                            {recipes.length} Recipes
                        </span>
                    </div>
                </div>

                <div className="card-body">

                    {loading ? (
                        <div className="text-center py-5">
                            <div
                                className="spinner-border text-primary mb-3"
                                role="status"
                            />

                            <p className="text-muted mb-0">
                                Loading recipes...
                            </p>
                        </div>
                    ) : recipes.length === 0 ? (
                        <div className="text-center py-5">
                            <FaUtensils
                                size={35}
                                className="text-muted mb-3"
                            />

                            <h5>No recipes found</h5>

                            <p className="text-muted mb-0">
                                Add ingredients while creating or editing a dish
                                to create its recipe.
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
                                                <span className="d-flex align-items-center gap-2">
                                                    <FaBoxes className="text-muted" />

                                                    {recipe.ingredients?.length || 0}
                                                </span>
                                            </td>

                                            <td>
                                                {recipe.preparationTime || 0} min
                                            </td>

                                            <td>
                                                {recipe.servingSize || 1}
                                            </td>

                                            <td className="fw-semibold">
                                                {formatCurrency(
                                                    recipe.totalIngredientCost
                                                )}
                                            </td>

                                            <td>
                                                <span
                                                    className={`badge ${recipe.isActive !== false
                                                        ? "bg-success"
                                                        : "bg-secondary"
                                                        }`}
                                                >
                                                    {recipe.isActive !== false
                                                        ? "Active"
                                                        : "Inactive"}
                                                </span>
                                            </td>

                                            <td>
                                                <button
                                                    type="button"
                                                    className="btn btn-sm btn-outline-primary me-2"
                                                    title="View Recipe"
                                                    onClick={() =>
                                                        handleView(recipe._id)
                                                    }
                                                >
                                                    <FaEye />
                                                </button>

                                                {recipe.isActive !== false && (
                                                    <button
                                                        type="button"
                                                        className="btn btn-sm btn-outline-danger"
                                                        title="Deactivate Recipe"
                                                        onClick={() =>
                                                            handleDelete(recipe)
                                                        }
                                                    >
                                                        <FaTrash />
                                                    </button>
                                                )}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>
            </div>

            {/* Recipe Details Modal */}
            {showDetails && (
                <div
                    className="modal d-block"
                    tabIndex="-1"
                    style={{
                        background: "rgba(0,0,0,0.5)"
                    }}
                >
                    <div className="modal-dialog modal-lg modal-dialog-centered modal-dialog-scrollable">
                        <div className="modal-content">

                            <div className="modal-header">
                                <h5 className="modal-title fw-bold">
                                    Recipe Details
                                </h5>

                                <button
                                    type="button"
                                    className="btn btn-light btn-sm"
                                    onClick={closeDetails}
                                >
                                    <FaTimes />
                                </button>
                            </div>

                            <div className="modal-body">

                                {detailsLoading ? (
                                    <div className="text-center py-5">
                                        <div
                                            className="spinner-border text-primary mb-3"
                                            role="status"
                                        />

                                        <p className="text-muted mb-0">
                                            Loading recipe details...
                                        </p>
                                    </div>
                                ) : selectedRecipe ? (
                                    <>
                                        <div className="d-flex justify-content-between align-items-start flex-wrap gap-2">
                                            <h5 className="fw-bold mb-0">
                                                {selectedRecipe.dish?.name ||
                                                    selectedRecipe.dishName ||
                                                    "Recipe"}
                                            </h5>

                                            <span
                                                className={`badge ${selectedRecipe.isActive !== false
                                                    ? "bg-success"
                                                    : "bg-secondary"
                                                    }`}
                                            >
                                                {selectedRecipe.isActive !== false
                                                    ? "Active"
                                                    : "Inactive"}
                                            </span>
                                        </div>

                                        <div className="row g-3 my-3">

                                            <div className="col-md-4">
                                                <div className="border rounded p-3 h-100">
                                                    <small className="text-muted">
                                                        Preparation Time
                                                    </small>

                                                    <h5 className="fw-bold mb-0 mt-1">
                                                        {selectedRecipe.preparationTime || 0} min
                                                    </h5>
                                                </div>
                                            </div>

                                            <div className="col-md-4">
                                                <div className="border rounded p-3 h-100">
                                                    <small className="text-muted">
                                                        Serving Size
                                                    </small>

                                                    <h5 className="fw-bold mb-0 mt-1">
                                                        {selectedRecipe.servingSize || 1}
                                                    </h5>
                                                </div>
                                            </div>

                                            <div className="col-md-4">
                                                <div className="border rounded p-3 h-100">
                                                    <small className="text-muted">
                                                        Ingredient Cost
                                                    </small>

                                                    <h5 className="fw-bold mb-0 mt-1">
                                                        {formatCurrency(
                                                            selectedRecipe.totalIngredientCost
                                                        )}
                                                    </h5>
                                                </div>
                                            </div>

                                        </div>

                                        <h6 className="fw-bold mt-4 mb-3">
                                            Ingredients
                                        </h6>

                                        <div className="table-responsive">
                                            <table className="table table-bordered align-middle">
                                                <thead>
                                                    <tr>
                                                        <th>Ingredient</th>
                                                        <th>Quantity</th>
                                                        <th>Unit</th>
                                                        <th>Cost Per Unit</th>
                                                        <th>Total Cost</th>
                                                    </tr>
                                                </thead>

                                                <tbody>
                                                    {(selectedRecipe.ingredients || []).length === 0 ? (
                                                        <tr>
                                                            <td
                                                                colSpan="5"
                                                                className="text-center text-muted"
                                                            >
                                                                No ingredients found.
                                                            </td>
                                                        </tr>
                                                    ) : (
                                                        selectedRecipe.ingredients.map(
                                                            (item, index) => (
                                                                <tr
                                                                    key={
                                                                        item._id ||
                                                                        index
                                                                    }
                                                                >
                                                                    <td>
                                                                        {item.ingredientName ||
                                                                            item.inventory?.itemName ||
                                                                            "—"}
                                                                    </td>

                                                                    <td>
                                                                        {item.quantity}
                                                                    </td>

                                                                    <td>
                                                                        {item.unit || "—"}
                                                                    </td>

                                                                    <td>
                                                                        {formatCurrency(
                                                                            item.costPerUnit
                                                                        )}
                                                                    </td>

                                                                    <td className="fw-semibold">
                                                                        {formatCurrency(
                                                                            item.totalCost
                                                                        )}
                                                                    </td>
                                                                </tr>
                                                            )
                                                        )
                                                    )}
                                                </tbody>

                                                <tfoot>
                                                    <tr>
                                                        <td
                                                            colSpan="4"
                                                            className="text-end fw-bold"
                                                        >
                                                            Total Ingredient Cost
                                                        </td>

                                                        <td className="fw-bold">
                                                            {formatCurrency(
                                                                selectedRecipe.totalIngredientCost
                                                            )}
                                                        </td>
                                                    </tr>
                                                </tfoot>
                                            </table>
                                        </div>

                                        <h6 className="fw-bold mt-4">
                                            Preparation Instructions
                                        </h6>

                                        <div className="border rounded p-3">
                                            <p className="text-muted mb-0">
                                                {selectedRecipe.preparationInstructions ||
                                                    "No preparation instructions added."}
                                            </p>
                                        </div>
                                    </>
                                ) : (
                                    <div className="text-center py-4 text-muted">
                                        Recipe details are unavailable.
                                    </div>
                                )}

                            </div>

                            <div className="modal-footer">
                                <button
                                    type="button"
                                    className="btn btn-secondary"
                                    onClick={closeDetails}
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