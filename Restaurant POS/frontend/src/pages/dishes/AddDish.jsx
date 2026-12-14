
import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import { FaArrowLeft, FaCloudUploadAlt, FaTimes } from "react-icons/fa";

import {
    createDish,
    resetDishStatus
} from "../../redux/slices/dishSlice";

import {
    fetchCategories
} from "../../redux/slices/categorySlice";

import "./AddDish.css";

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

function AddDish() {
    const dispatch = useDispatch();
    const navigate = useNavigate();

    const { isLoading } = useSelector((state) => state.dishes);
    const { categories = [] } = useSelector((state) => state.categories);

    const [formData, setFormData] = useState(initialFormData);
    const [imagePreview, setImagePreview] = useState("");
    const [error, setError] = useState("");

    useEffect(() => {
        dispatch(fetchCategories());

        return () => {
            dispatch(resetDishStatus());
        };
    }, [dispatch]);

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
            setError("Unable to preview the selected image.");
        };

        reader.readAsDataURL(file);
    };

    const handleRemoveImage = () => {
        setFormData((prev) => ({
            ...prev,
            image: null
        }));

        setImagePreview("");

        const fileInput = document.getElementById("dish-image");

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
            costPrice: Number(formData.costPrice),
            isAvailable: formData.isAvailable,
            image: formData.image
        };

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
                    : err?.message || "Unable to create dish. Please try again."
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
                        Add a new dish to your restaurant menu.
                    </p>
                </div>
            </div>

            <form
                className="add-dish-form"
                onSubmit={handleSubmit}
            >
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

                                    {activeCategories.length === 0 && (
                                        <small>
                                            No active categories available. Create a category first.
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
                                        value={formData.costPrice}
                                        onChange={handleChange}
                                        min="0"
                                        step="0.01"
                                    />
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

                                        <span>
                                            JPG, PNG or WEBP
                                        </span>

                                        <span>
                                            Maximum size: 5 MB
                                        </span>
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
                                <p>Control whether customers can order this dish.</p>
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
                        disabled={isLoading || activeCategories.length === 0}
                    >
                        {isLoading ? "Saving Dish..." : "Save Dish"}
                    </button>
                </div>
            </form>
        </div>
    );
}

export default AddDish;
