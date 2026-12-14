
import { useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import {
    fetchCategories,
    createCategory,
    updateCategory,
    deleteCategory,
    resetCategoryStatus
} from "../../redux/slices/categorySlice";

import "./CategoryManagement.css";

function CategoryManagement() {
    const dispatch = useDispatch();

    const {
        categories = [],
        isLoading = false,
        isError = false,
        message = ""
    } = useSelector((state) => state.categories || {});

    const [searchTerm, setSearchTerm] = useState("");
    const [showForm, setShowForm] = useState(false);
    const [editingCategory, setEditingCategory] = useState(null);
    const [formData, setFormData] = useState({
        name: "",
        description: ""
    });
    const [formError, setFormError] = useState("");
    const [actionError, setActionError] = useState("");

    useEffect(() => {
        dispatch(fetchCategories());

        return () => {
            dispatch(resetCategoryStatus());
        };
    }, [dispatch]);

    const filteredCategories = useMemo(() => {
        return categories.filter((category) =>
            category.name.toLowerCase().includes(searchTerm.toLowerCase())
        );
    }, [categories, searchTerm]);

    const activeCount = categories.filter(
        (category) => category.isActive
    ).length;

    const inactiveCount = categories.length - activeCount;

    const openCreateForm = () => {
        setEditingCategory(null);
        setFormData({
            name: "",
            description: ""
        });
        setFormError("");
        setActionError("");
        setShowForm(true);
    };

    const openEditForm = (category) => {
        setEditingCategory(category);
        setFormData({
            name: category.name,
            description: category.description || ""
        });
        setFormError("");
        setActionError("");
        setShowForm(true);
    };

    const closeForm = () => {
        setShowForm(false);
        setEditingCategory(null);
        setFormData({
            name: "",
            description: ""
        });
        setFormError("");
    };

    const handleInputChange = (event) => {
        const { name, value } = event.target;

        setFormData((previous) => ({
            ...previous,
            [name]: value
        }));
    };

    const handleSubmit = async (event) => {
        event.preventDefault();

        const trimmedName = formData.name.trim();

        if (!trimmedName) {
            setFormError("Category name is required.");
            return;
        }

        setFormError("");
        setActionError("");
        dispatch(resetCategoryStatus());

        const categoryData = {
            name: trimmedName,
            description: formData.description.trim()
        };

        try {
            if (editingCategory) {
                await dispatch(
                    updateCategory({
                        categoryId: editingCategory._id,
                        categoryData
                    })
                ).unwrap();
            } else {
                await dispatch(createCategory(categoryData)).unwrap();
            }

            closeForm();
        } catch (error) {
            setFormError(
                typeof error === "string"
                    ? error
                    : "Unable to save category. Please try again."
            );
        }
    };

    const handleToggleStatus = async (category) => {
        setActionError("");
        dispatch(resetCategoryStatus());

        try {
            await dispatch(
                updateCategory({
                    categoryId: category._id,
                    categoryData: {
                        isActive: !category.isActive
                    }
                })
            ).unwrap();
        } catch (error) {
            setActionError(
                typeof error === "string"
                    ? error
                    : "Unable to update category status."
            );
        }
    };

    const handleDelete = async (category) => {
        const confirmed = window.confirm(
            `Are you sure you want to delete "${category.name}"?`
        );

        if (!confirmed) return;

        setActionError("");
        dispatch(resetCategoryStatus());

        try {
            await dispatch(deleteCategory(category._id)).unwrap();
        } catch (error) {
            setActionError(
                typeof error === "string"
                    ? error
                    : "Unable to delete category."
            );
        }
    };

    return (
        <div className="category-management">
            <div className="category-page-header">
                <div>
                    <span className="category-page-eyebrow">
                        MENU MANAGEMENT
                    </span>

                    <h1>Categories</h1>

                    <p>
                        Organize and manage your restaurant menu categories.
                    </p>
                </div>

                <button
                    type="button"
                    className="category-primary-btn"
                    onClick={openCreateForm}
                >
                    <span>+</span>
                    Add Category
                </button>
            </div>

            <div className="category-stat-grid">
                <div className="category-stat-card">
                    <span className="category-stat-label">
                        Total Categories
                    </span>
                    <strong>{categories.length}</strong>
                </div>

                <div className="category-stat-card">
                    <span className="category-stat-label">
                        Active Categories
                    </span>
                    <strong>{activeCount}</strong>
                </div>

                <div className="category-stat-card">
                    <span className="category-stat-label">
                        Inactive Categories
                    </span>
                    <strong>{inactiveCount}</strong>
                </div>
            </div>

            {isError && (
                <div className="category-alert category-alert-error">
                    {message || "Something went wrong while loading categories."}
                </div>
            )}

            {actionError && (
                <div className="category-alert category-alert-error">
                    {actionError}
                </div>
            )}

            <div className="category-content-card">
                <div className="category-toolbar">
                    <div>
                        <h2>All Categories</h2>
                        <p>Manage your menu categories here.</p>
                    </div>

                    <div className="category-search">
                        <input
                            type="search"
                            placeholder="Search categories..."
                            value={searchTerm}
                            onChange={(event) =>
                                setSearchTerm(event.target.value)
                            }
                        />
                    </div>
                </div>

                {showForm && (
                    <form
                        className="category-form"
                        onSubmit={handleSubmit}
                    >
                        <div className="category-form-heading">
                            <h3>
                                {editingCategory
                                    ? "Edit Category"
                                    : "Add New Category"}
                            </h3>

                            <button
                                type="button"
                                className="category-close-btn"
                                onClick={closeForm}
                                aria-label="Close form"
                            >
                                ×
                            </button>
                        </div>

                        <div className="category-form-grid">
                            <div className="category-form-group">
                                <label htmlFor="category-name">
                                    Category Name
                                </label>

                                <input
                                    id="category-name"
                                    type="text"
                                    name="name"
                                    placeholder="Enter category name"
                                    value={formData.name}
                                    onChange={handleInputChange}
                                    maxLength={60}
                                    required
                                />
                            </div>

                            <div className="category-form-group">
                                <label htmlFor="category-description">
                                    Description
                                </label>

                                <input
                                    id="category-description"
                                    type="text"
                                    name="description"
                                    placeholder="Enter description (optional)"
                                    value={formData.description}
                                    onChange={handleInputChange}
                                    maxLength={200}
                                />
                            </div>
                        </div>

                        {formError && (
                            <p className="category-form-error">
                                {formError}
                            </p>
                        )}

                        <div className="category-form-actions">
                            <button
                                type="button"
                                className="category-cancel-btn"
                                onClick={closeForm}
                                disabled={isLoading}
                            >
                                Cancel
                            </button>

                            <button
                                type="submit"
                                className="category-primary-btn"
                                disabled={isLoading}
                            >
                                {isLoading
                                    ? "Saving..."
                                    : editingCategory
                                        ? "Update Category"
                                        : "Create Category"}
                            </button>
                        </div>
                    </form>
                )}

                {isLoading && categories.length === 0 ? (
                    <div className="category-loading">
                        Loading categories...
                    </div>
                ) : filteredCategories.length === 0 ? (
                    <div className="category-empty">
                        <h3>No categories found</h3>
                        <p>
                            {searchTerm
                                ? "Try another search term."
                                : "Start by adding your first menu category."}
                        </p>

                        {!searchTerm && (
                            <button
                                type="button"
                                className="category-primary-btn"
                                onClick={openCreateForm}
                            >
                                Add Category
                            </button>
                        )}
                    </div>
                ) : (
                    <div className="category-table-wrapper">
                        <table className="category-table">
                            <thead>
                                <tr>
                                    <th>Category Name</th>
                                    <th>Description</th>
                                    <th>Status</th>
                                    <th>Actions</th>
                                </tr>
                            </thead>

                            <tbody>
                                {filteredCategories.map((category) => (
                                    <tr key={category._id}>
                                        <td>
                                            <span className="category-name">
                                                {category.name}
                                            </span>
                                        </td>

                                        <td>
                                            <span className="category-description">
                                                {category.description || "—"}
                                            </span>
                                        </td>

                                        <td>
                                            <span
                                                className={`category-status ${category.isActive
                                                        ? "active"
                                                        : "inactive"
                                                    }`}
                                            >
                                                {category.isActive
                                                    ? "Active"
                                                    : "Inactive"}
                                            </span>
                                        </td>

                                        <td>
                                            <div className="category-actions">
                                                <button
                                                    type="button"
                                                    className="category-edit-btn"
                                                    onClick={() =>
                                                        openEditForm(category)
                                                    }
                                                >
                                                    Edit
                                                </button>

                                                <button
                                                    type="button"
                                                    className="category-toggle-btn"
                                                    onClick={() =>
                                                        handleToggleStatus(category)
                                                    }
                                                    disabled={isLoading}
                                                >
                                                    {category.isActive
                                                        ? "Deactivate"
                                                        : "Activate"}
                                                </button>

                                                <button
                                                    type="button"
                                                    className="category-delete-btn"
                                                    onClick={() =>
                                                        handleDelete(category)
                                                    }
                                                    disabled={isLoading}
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
            </div>
        </div>
    );
}

export default CategoryManagement;
