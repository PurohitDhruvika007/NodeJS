
import { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import { FaArrowLeft, FaEye, FaEyeSlash } from "react-icons/fa";

import {
    createUser,
    resetUserStatus
} from "../../redux/slices/userSlice";

import "./AddUser.css";

const initialFormData = {
    name: "",
    email: "",
    phone: "",
    password: "",
    confirmPassword: "",
    role: "employee",
    isActive: true
};

function AddUser() {
    const dispatch = useDispatch();
    const navigate = useNavigate();

    const { isLoading } = useSelector((state) => state.users);

    const [formData, setFormData] = useState(initialFormData);
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);
    const [error, setError] = useState("");

    const roleLabel =
        formData.role === "manager" ? "Manager" : "Employee";

    const handleChange = (event) => {
        const { name, value, type, checked } = event.target;

        if (name === "phone") {
            setFormData((previous) => ({
                ...previous,
                phone: value.replace(/\D/g, "").slice(0, 10)
            }));
            return;
        }

        setFormData((previous) => ({
            ...previous,
            [name]: type === "checkbox" ? checked : value
        }));

        setError("");
    };

    const validateForm = () => {
        if (!formData.name.trim() || formData.name.trim().length < 2) {
            return "Name must contain at least 2 characters.";
        }

        if (formData.name.trim().length > 50) {
            return "Name cannot exceed 50 characters.";
        }

        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email.trim())) {
            return "Please enter a valid email address.";
        }

        if (formData.phone && !/^\d{10}$/.test(formData.phone)) {
            return "Phone number must contain exactly 10 digits.";
        }

        if (formData.password.length < 8) {
            return "Password must contain at least 8 characters.";
        }

        if (formData.password !== formData.confirmPassword) {
            return "Password and confirm password do not match.";
        }

        if (!["employee", "manager"].includes(formData.role)) {
            return "Please select a valid role.";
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

        const userData = {
            name: formData.name.trim(),
            email: formData.email.trim().toLowerCase(),
            phone: formData.phone,
            password: formData.password,
            role: formData.role,
            isActive: formData.isActive
        };

        try {
            await dispatch(createUser(userData)).unwrap();

            dispatch(resetUserStatus());

            navigate("/manager/employees", {
                replace: true
            });
        } catch (err) {
            setError(
                typeof err === "string"
                    ? err
                    : err?.message ||
                    `Unable to create ${roleLabel.toLowerCase()}. Please try again.`
            );
        }
    };

    const handleCancel = () => {
        navigate("/manager/employees");
    };

    return (
        <div className="add-user-page">
            <div className="add-user-page-header">
                <div>
                    <button
                        type="button"
                        className="add-user-back-button"
                        onClick={handleCancel}
                    >
                        <FaArrowLeft />
                        <span>Back to Employees</span>
                    </button>

                    <h1>Add New {roleLabel}</h1>

                    <p>
                        Create a {roleLabel.toLowerCase()} account for your restaurant.
                    </p>
                </div>
            </div>

            <form className="add-user-form" onSubmit={handleSubmit}>
                {error && (
                    <div className="add-user-error">
                        {error}
                    </div>
                )}

                <div className="add-user-card">
                    <div className="add-user-card-header">
                        <h2>{roleLabel} Information</h2>
                        <p>
                            Enter personal and login details.
                        </p>
                    </div>

                    <div className="add-user-fields">
                        <div className="add-user-field">
                            <label htmlFor="employee-name">
                                Full Name <span>*</span>
                            </label>

                            <input
                                id="employee-name"
                                type="text"
                                name="name"
                                placeholder="Enter full name"
                                value={formData.name}
                                onChange={handleChange}
                                maxLength={50}
                                autoComplete="name"
                                required
                            />
                        </div>

                        <div className="add-user-field">
                            <label htmlFor="employee-email">
                                Email Address <span>*</span>
                            </label>

                            <input
                                id="employee-email"
                                type="email"
                                name="email"
                                placeholder="example@restaurant.com"
                                value={formData.email}
                                onChange={handleChange}
                                autoComplete="email"
                                required
                            />
                        </div>

                        <div className="add-user-field">
                            <label htmlFor="employee-phone">
                                Phone Number
                            </label>

                            <input
                                id="employee-phone"
                                type="tel"
                                name="phone"
                                placeholder="Enter 10-digit phone number"
                                value={formData.phone}
                                onChange={handleChange}
                                maxLength={10}
                                inputMode="numeric"
                                autoComplete="tel"
                            />

                            <small>
                                Enter exactly 10 digits. This field is optional.
                            </small>
                        </div>

                        <div className="add-user-field">
                            <label htmlFor="employee-role">
                                Account Role <span>*</span>
                            </label>

                            <select
                                id="employee-role"
                                name="role"
                                value={formData.role}
                                onChange={handleChange}
                                required
                            >
                                <option value="employee">Employee</option>
                                <option value="manager">Manager</option>
                            </select>

                            <small>
                                Select Employee or Manager access.
                            </small>
                        </div>

                        <div className="add-user-field">
                            <label htmlFor="employee-password">
                                Password <span>*</span>
                            </label>

                            <div className="add-user-password-wrapper">
                                <input
                                    id="employee-password"
                                    type={showPassword ? "text" : "password"}
                                    name="password"
                                    placeholder="Create password"
                                    value={formData.password}
                                    onChange={handleChange}
                                    minLength={8}
                                    autoComplete="new-password"
                                    required
                                />

                                <button
                                    type="button"
                                    onClick={() =>
                                        setShowPassword((previous) => !previous)
                                    }
                                    aria-label={
                                        showPassword ? "Hide password" : "Show password"
                                    }
                                >
                                    {showPassword ? <FaEyeSlash /> : <FaEye />}
                                </button>
                            </div>

                            <small>
                                Password must contain at least 8 characters.
                            </small>
                        </div>

                        <div className="add-user-field">
                            <label htmlFor="employee-confirm-password">
                                Confirm Password <span>*</span>
                            </label>

                            <div className="add-user-password-wrapper">
                                <input
                                    id="employee-confirm-password"
                                    type={showConfirmPassword ? "text" : "password"}
                                    name="confirmPassword"
                                    placeholder="Confirm password"
                                    value={formData.confirmPassword}
                                    onChange={handleChange}
                                    autoComplete="new-password"
                                    required
                                />

                                <button
                                    type="button"
                                    onClick={() =>
                                        setShowConfirmPassword((previous) => !previous)
                                    }
                                    aria-label={
                                        showConfirmPassword
                                            ? "Hide password"
                                            : "Show password"
                                    }
                                >
                                    {showConfirmPassword ? <FaEyeSlash /> : <FaEye />}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>

                <div className="add-user-card add-user-status-card">
                    <div className="add-user-status-content">
                        <div>
                            <strong>Account Status</strong>
                            <p>
                                Allow this {roleLabel.toLowerCase()} to access their account.
                            </p>
                        </div>

                        <label className="add-user-switch">
                            <input
                                type="checkbox"
                                name="isActive"
                                checked={formData.isActive}
                                onChange={handleChange}
                            />

                            <span className="add-user-switch-slider" />
                        </label>
                    </div>

                    <span
                        className={`add-user-status-label ${formData.isActive ? "active" : "inactive"
                            }`}
                    >
                        {formData.isActive ? "Active" : "Inactive"}
                    </span>
                </div>

                <div className="add-user-form-actions">
                    <button
                        type="button"
                        className="add-user-cancel-button"
                        onClick={handleCancel}
                        disabled={isLoading}
                    >
                        Cancel
                    </button>

                    <button
                        type="submit"
                        className="add-user-submit-button"
                        disabled={isLoading}
                    >
                        {isLoading
                            ? `Creating ${roleLabel}...`
                            : `Create ${roleLabel}`}
                    </button>
                </div>
            </form>
        </div>
    );
}

export default AddUser;
