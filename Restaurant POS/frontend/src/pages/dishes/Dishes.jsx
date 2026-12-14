
import { useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";

import {
    fetchDishes,
    updateDishAvailability,
    deleteDish,
    resetDishStatus
} from "../../redux/slices/dishSlice";

import { fetchCategories } from "../../redux/slices/categorySlice";

import "./Dishes.css";

function Dishes() {
    const dispatch = useDispatch();
    const navigate = useNavigate();

    const {
        dishes = [],
        isLoading = false,
        isError = false,
        message = ""
    } = useSelector((state) => state.dishes || {});

    const {
        categories = []
    } = useSelector((state) => state.categories || {});

    const [search, setSearch] = useState("");
    const [categoryFilter, setCategoryFilter] = useState("all");
    const [availabilityFilter, setAvailabilityFilter] = useState("all");

    useEffect(() => {
        dispatch(fetchDishes());
        dispatch(fetchCategories());

        return () => {
            dispatch(resetDishStatus());
        };
    }, [dispatch]);

    const filteredDishes = useMemo(() => {
        return dishes.filter((dish) => {
            const matchesSearch = dish.name
                ?.toLowerCase()
                .includes(search.trim().toLowerCase());

            const dishCategoryId =
                typeof dish.category === "object"
                    ? dish.category?._id
                    : dish.category;

            const matchesCategory =
                categoryFilter === "all" ||
                dishCategoryId === categoryFilter;

            const matchesAvailability =
                availabilityFilter === "all" ||
                String(dish.isAvailable) === availabilityFilter;

            return (
                matchesSearch &&
                matchesCategory &&
                matchesAvailability
            );
        });
    }, [dishes, search, categoryFilter, availabilityFilter]);

    const availableCount = dishes.filter(
        (dish) => dish.isAvailable
    ).length;

    const unavailableCount = dishes.length - availableCount;

    const handleAddDish = () => {
        navigate("/manager/dishes/add");
    };

    const handleEditDish = (dish) => {
        navigate(`/manager/dishes/edit/${dish._id}`);
    };

    const handleAvailabilityChange = async (dish) => {
        try {
            await dispatch(
                updateDishAvailability({
                    dishId: dish._id,
                    isAvailable: !dish.isAvailable
                })
            ).unwrap();
        } catch (error) {
            console.error("Availability update failed:", error);

            window.alert(
                typeof error === "string"
                    ? error
                    : error?.message || "Unable to update dish availability."
            );
        }
    };

    const handleDelete = async (dish) => {
        const confirmed = window.confirm(
            `Are you sure you want to delete "${dish.name}"?`
        );

        if (!confirmed) return;

        try {
            await dispatch(deleteDish(dish._id)).unwrap();
        } catch (error) {
            window.alert(
                typeof error === "string"
                    ? error
                    : error?.message ||
                    "Unable to delete this dish. Please try again."
            );
        }
    };

    const getCategoryName = (category) => {
        if (typeof category === "object") {
            return category?.name || "Uncategorized";
        }

        return (
            categories.find((item) => item._id === category)?.name ||
            "Uncategorized"
        );
    };

    return (
        <div className="dishes-page">
            <div className="dishes-page-header">
                <div>
                    <span className="dishes-eyebrow">
                        MENU MANAGEMENT
                    </span>

                    <h1>Dishes</h1>

                    <p>
                        Manage your restaurant menu, prices, and availability.
                    </p>
                </div>

                <button
                    type="button"
                    className="dishes-primary-btn"
                    onClick={handleAddDish}
                >
                    <span aria-hidden="true">+</span>
                    Add New Dish
                </button>
            </div>

            <div className="dishes-stats">
                <div className="dishes-stat-card">
                    <span className="dishes-stat-label">
                        Total Dishes
                    </span>

                    <strong>{dishes.length}</strong>
                </div>

                <div className="dishes-stat-card">
                    <span className="dishes-stat-label">
                        Available
                    </span>

                    <strong className="dishes-stat-green">
                        {availableCount}
                    </strong>
                </div>

                <div className="dishes-stat-card">
                    <span className="dishes-stat-label">
                        Unavailable
                    </span>

                    <strong className="dishes-stat-red">
                        {unavailableCount}
                    </strong>
                </div>
            </div>

            <section className="dishes-content">
                <div className="dishes-toolbar">
                    <div className="dishes-search">
                        <span aria-hidden="true">⌕</span>

                        <input
                            type="search"
                            placeholder="Search dishes..."
                            value={search}
                            onChange={(event) =>
                                setSearch(event.target.value)
                            }
                        />
                    </div>

                    <div className="dishes-filters">
                        <select
                            value={categoryFilter}
                            onChange={(event) =>
                                setCategoryFilter(event.target.value)
                            }
                            aria-label="Filter by category"
                        >
                            <option value="all">
                                All Categories
                            </option>

                            {categories.map((category) => (
                                <option
                                    key={category._id}
                                    value={category._id}
                                >
                                    {category.name}
                                </option>
                            ))}
                        </select>

                        <select
                            value={availabilityFilter}
                            onChange={(event) =>
                                setAvailabilityFilter(event.target.value)
                            }
                            aria-label="Filter by availability"
                        >
                            <option value="all">
                                All Status
                            </option>

                            <option value="true">
                                Available
                            </option>

                            <option value="false">
                                Unavailable
                            </option>
                        </select>
                    </div>
                </div>

                {isError && (
                    <div
                        className="dishes-error-message"
                        role="alert"
                    >
                        {message ||
                            "Something went wrong while loading dishes."}
                    </div>
                )}

                {isLoading && dishes.length === 0 ? (
                    <div className="dishes-loading">
                        <span className="dishes-spinner"></span>
                        <p>Loading dishes...</p>
                    </div>
                ) : filteredDishes.length === 0 ? (
                    <div className="dishes-empty">
                        <div className="dishes-empty-icon">
                            —
                        </div>

                        <h3>No dishes found</h3>

                        <p>
                            {search ||
                                categoryFilter !== "all" ||
                                availabilityFilter !== "all"
                                ? "Try changing your search or filters."
                                : "Start building your menu by adding your first dish."}
                        </p>

                        {dishes.length === 0 && (
                            <button
                                type="button"
                                className="dishes-primary-btn"
                                onClick={handleAddDish}
                            >
                                Add Your First Dish
                            </button>
                        )}
                    </div>
                ) : (
                    <div className="dishes-table-wrapper">
                        <table className="dishes-table">
                            <thead>
                                <tr>
                                    <th>Dish</th>
                                    <th>Category</th>
                                    <th>Price</th>
                                    <th>GST</th>
                                    <th>Availability</th>
                                    <th>Actions</th>
                                </tr>
                            </thead>

                            <tbody>
                                {filteredDishes.map((dish) => (
                                    <tr key={dish._id}>
                                        <td>
                                            <div className="dishes-item">
                                                {dish.image ? (
                                                    <img
                                                        src={dish.image}
                                                        alt={dish.name}
                                                        className="dishes-item-image"
                                                    />
                                                ) : (
                                                    <div className="dishes-item-placeholder">
                                                        No Image
                                                    </div>
                                                )}

                                                <div className="dishes-item-info">
                                                    <strong>
                                                        {dish.name}
                                                    </strong>

                                                    <span>
                                                        {dish.description ||
                                                            "No description"}
                                                    </span>
                                                </div>
                                            </div>
                                        </td>

                                        <td>
                                            {getCategoryName(dish.category)}
                                        </td>

                                        <td className="dishes-price">
                                            ₹{Number(dish.price).toFixed(2)}
                                        </td>

                                        <td>
                                            {dish.gstRate}%
                                        </td>

                                        <td>
                                            <button
                                                type="button"
                                                className={`dishes-status-toggle ${dish.isAvailable
                                                        ? "is-available"
                                                        : "is-unavailable"
                                                    }`}
                                                onClick={() =>
                                                    handleAvailabilityChange(dish)
                                                }
                                                disabled={isLoading}
                                                aria-label={`Mark ${dish.name} as ${dish.isAvailable
                                                        ? "unavailable"
                                                        : "available"
                                                    }`}
                                            >
                                                <span></span>

                                                {dish.isAvailable
                                                    ? "Available"
                                                    : "Unavailable"}
                                            </button>
                                        </td>

                                        <td>
                                            <div className="dishes-actions">
                                                <button
                                                    type="button"
                                                    className="dishes-edit-btn"
                                                    onClick={() =>
                                                        handleEditDish(dish)
                                                    }
                                                >
                                                    Edit
                                                </button>

                                                <button
                                                    type="button"
                                                    className="dishes-delete-btn"
                                                    onClick={() =>
                                                        handleDelete(dish)
                                                    }
                                                >
                                                    Delete
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}

                <div className="dishes-results-count">
                    Showing {filteredDishes.length} of {dishes.length} dishes
                </div>
            </section>
        </div>
    );
}

export default Dishes;
