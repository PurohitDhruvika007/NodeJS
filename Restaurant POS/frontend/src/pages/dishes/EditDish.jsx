
import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate, useParams } from "react-router-dom";
import {
    FaArrowLeft,
    FaCloudUploadAlt,
    FaTimes
} from "react-icons/fa";

import {
    fetchDishById,
    updateDish,
    clearSelectedDish,
    resetDishStatus
} from "../../redux/slices/dishSlice";

import { fetchCategories } from "../../redux/slices/categorySlice";

import Loader from "../../components/common/Loader";
import "./EditDish.css";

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

    const activeCategories = categories.filter(
        (category) => category.isActive !== false
    );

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
            Number(formData.gstRate) < 0
        ) {
            return "Please enter a valid GST rate.";
        }

        if (
            formData.costPrice === "" ||
            !Number.isFinite(Number(formData.costPrice)) ||
            Number(formData.costPrice) < 0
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
            costPrice: Number(formData.costPrice),
            isAvailable: formData.isAvailable
        };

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
                                        value={formData.costPrice}
                                        onChange={handleChange}
                                        min="0"
                                        step="0.01"
                                    />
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
                    </div>

                    <div className="edit-dish-side-section">
                        <div className="edit-dish-card">
                            <div className="edit-dish-card-header">
                                <h2>Dish Image</h2>
                                <p>Upload a new image if you want to replace the current one.</p>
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
                                <p>Control whether customers can order this dish.</p>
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
                        disabled={isLoading}
                    >
                        {isLoading ? "Updating Dish..." : "Update Dish"}
                    </button>
                </div>
            </form>
        </div>
    );
}

export default EditDish;
