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

    const handleChange = (event) => {
        const { name, value, type, checked } = event.target;

        setFormData((previous) => ({
            ...previous,
            [name]: type === "checkbox" ? checked : value
        }));
    };

    const validateForm = () => {
        if (!formData.name.trim()) {
            return "Please enter employee name.";
        }

        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email.trim())) {
            return "Please enter a valid email address.";
        }

        if (
            formData.phone &&
            !/^[0-9+\-\s()]{7,15}$/.test(formData.phone.trim())
        ) {
            return "Please enter a valid phone number.";
        }

        if (formData.password.length < 6) {
            return "Password must contain at least 6 characters.";
        }

        if (formData.password !== formData.confirmPassword) {
            return "Password and confirm password do not match.";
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
            phone: formData.phone.trim(),
            password: formData.password,
            role: "employee",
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
                    : err?.message || "Unable to create employee. Please try again."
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

                    <h1>Add New Employee</h1>

                    <p>
                        Create an employee account for your restaurant.
                    </p>
                </div>
            </div>

            <form
                className="add-user-form"
                onSubmit={handleSubmit}
            >
                {error && (
                    <div className="add-user-error">
                        {error}
                    </div>
                )}

                <div className="add-user-card">
                    <div className="add-user-card-header">
                        <h2>Employee Information</h2>
                        <p>
                            Enter the employee's personal and login details.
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
                                placeholder="Enter employee name"
                                value={formData.name}
                                onChange={handleChange}
                                maxLength={100}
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
                                placeholder="employee@example.com"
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
                                placeholder="Enter phone number"
                                value={formData.phone}
                                onChange={handleChange}
                                maxLength={15}
                                autoComplete="tel"
                            />
                        </div>

                        <div className="add-user-field">
                            <label htmlFor="employee-role">
                                Employee Role
                            </label>

                            <input
                                id="employee-role"
                                type="text"
                                value="Employee"
                                disabled
                            />

                            <small>
                                Employee accounts have operational access only.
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
                                    minLength={6}
                                    autoComplete="new-password"
                                    required
                                />

                                <button
                                    type="button"
                                    onClick={() =>
                                        setShowPassword((previous) => !previous)
                                    }
                                    aria-label={
                                        showPassword
                                            ? "Hide password"
                                            : "Show password"
                                    }
                                >
                                    {showPassword ? <FaEyeSlash /> : <FaEye />}
                                </button>
                            </div>

                            <small>
                                Password must contain at least 6 characters.
                            </small>
                        </div>

                        <div className="add-user-field">
                            <label htmlFor="employee-confirm-password">
                                Confirm Password <span>*</span>
                            </label>

                            <div className="add-user-password-wrapper">
                                <input
                                    id="employee-confirm-password"
                                    type={
                                        showConfirmPassword
                                            ? "text"
                                            : "password"
                                    }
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
                                        setShowConfirmPassword(
                                            (previous) => !previous
                                        )
                                    }
                                    aria-label={
                                        showConfirmPassword
                                            ? "Hide password"
                                            : "Show password"
                                    }
                                >
                                    {showConfirmPassword
                                        ? <FaEyeSlash />
                                        : <FaEye />}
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
                                Allow this employee to access their account.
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

                    <span className={`add-user-status-label ${formData.isActive ? "active" : "inactive"}`}>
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
                        {isLoading ? "Creating Employee..." : "Create Employee"}
                    </button>
                </div>
            </form>
        </div>
    );
}

export default AddUser;