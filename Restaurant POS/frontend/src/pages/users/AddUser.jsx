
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

    const { isCreating } = useSelector((state) => state.users);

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
            return "Please enter name.";
        }

        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email.trim())) {
            return "Please enter a valid email address.";
        }

        if (!/^[0-9]{10}$/.test(formData.phone.trim())) {
            return "Please enter a valid 10-digit phone number.";
        }

        if (formData.password.length < 6) {
            return "Password must contain at least 6 characters.";
        }

        if (formData.password !== formData.confirmPassword) {
            return "Password and confirm password do not match.";
        }

        if (!["manager", "employee", "kitchen"].includes(formData.role)) {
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
            phone: formData.phone.trim(),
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
                    : err?.message || "Unable to create user. Please try again."
            );
        }
    };

    const handleCancel = () => {
        navigate("/manager/employees");
    };

    const roleLabel = {
        manager: "Manager",
        employee: "Employee",
        kitchen: "Kitchen"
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

                    <h1>Add New User</h1>

                    <p>
                        Create a Manager, Employee or Kitchen account.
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
                        <h2>User Information</h2>
                        <p>
                            Enter the user's personal and login details.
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
                                placeholder="user@example.com"
                                value={formData.email}
                                onChange={handleChange}
                                autoComplete="email"
                                required
                            />
                        </div>

                        <div className="add-user-field">
                            <label htmlFor="employee-phone">
                                Phone Number <span>*</span>
                            </label>

                            <input
                                id="employee-phone"
                                type="tel"
                                name="phone"
                                placeholder="10-digit phone number"
                                value={formData.phone}
                                onChange={handleChange}
                                maxLength={10}
                                minLength={10}
                                inputMode="numeric"
                                autoComplete="tel"
                                required
                            />
                        </div>

                        <div className="add-user-field">
                            <label htmlFor="employee-role">
                                User Role <span>*</span>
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
                                <option value="kitchen">Kitchen</option>
                            </select>

                            <small>
                                Selected role: {roleLabel[formData.role]}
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
                                    onClick={() => setShowPassword((previous) => !previous)}
                                    aria-label={showPassword ? "Hide password" : "Show password"}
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
                                    onClick={() => setShowConfirmPassword((previous) => !previous)}
                                    aria-label={showConfirmPassword ? "Hide password" : "Show password"}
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
                                Allow this user to access their account.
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
                        disabled={isCreating}
                    >
                        Cancel
                    </button>

                    <button
                        type="submit"
                        className="add-user-submit-button"
                        disabled={isCreating}
                    >
                        {isCreating ? "Creating User..." : "Create User"}
                    </button>
                </div>
            </form>
        </div>
    );
}

export default AddUser;
