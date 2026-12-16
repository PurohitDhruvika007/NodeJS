
import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Link, useNavigate, useParams } from "react-router-dom";

import {
    fetchUserById,
    updateUser,
    resetUserStatus
} from "../../redux/slices/userSlice";

import Loader from "../../components/common/Loader";
import "./EditUser.css";

function EditUserForm({ selectedUser, id }) {
    const dispatch = useDispatch();
    const navigate = useNavigate();

    const { isUpdating, isError, message, isSuccess } = useSelector(
        (state) => state.users
    );

    const [formData, setFormData] = useState(() => ({
        name:
            selectedUser.name ||
            selectedUser.fullName ||
            `${selectedUser.firstName || ""} ${selectedUser.lastName || ""}`.trim(),
        email: selectedUser.email || "",
        phone: selectedUser.phone || selectedUser.phoneNumber || "",
        role: String(selectedUser.role || "employee").toLowerCase(),
        isActive:
            selectedUser.isActive ??
            (selectedUser.status === "Active")
    }));

    const [errors, setErrors] = useState({});

    useEffect(() => {
        if (isSuccess) {
            navigate("/manager/employees", { replace: true });
        }
    }, [isSuccess, navigate]);

    const handleChange = (event) => {
        const { name, value, checked, type } = event.target;

        setFormData((previous) => ({
            ...previous,
            [name]: type === "checkbox" ? checked : value
        }));

        setErrors((previous) => ({
            ...previous,
            [name]: ""
        }));
    };

    const validateForm = () => {
        const newErrors = {};

        if (!formData.name.trim()) {
            newErrors.name = "Name is required.";
        }

        if (!formData.email.trim()) {
            newErrors.email = "Email address is required.";
        } else if (
            !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email.trim())
        ) {
            newErrors.email = "Enter a valid email address.";
        }

        if (!/^[0-9]{10}$/.test(formData.phone.trim())) {
            newErrors.phone = "Enter a valid 10-digit phone number.";
        }

        if (!["manager", "employee", "kitchen"].includes(formData.role)) {
            newErrors.role = "Select a valid user role.";
        }

        setErrors(newErrors);

        return Object.keys(newErrors).length === 0;
    };

    const handleSubmit = async (event) => {
        event.preventDefault();

        if (!validateForm()) return;

        try {
            await dispatch(
                updateUser({
                    id,
                    userData: {
                        name: formData.name.trim(),
                        email: formData.email.trim().toLowerCase(),
                        phone: formData.phone.trim(),
                        role: formData.role,
                        isActive: formData.isActive
                    }
                })
            ).unwrap();
        } catch {
            // Error is displayed from Redux state.
        }
    };

    return (
        <div className="edit-user-page">
            <div className="edit-user-header">
                <div>
                    <h2>Edit User</h2>
                    <p>Update user information and account status.</p>
                </div>

                <Link
                    to="/manager/employees"
                    className="edit-user-back"
                >
                    Back to Employees
                </Link>
            </div>

            <div className="edit-user-card">
                <form onSubmit={handleSubmit}>
                    <div className="edit-user-section-title">
                        <h3>User Information</h3>
                        <p>Update the details below.</p>
                    </div>

                    <div className="edit-user-form-grid">
                        <div className="edit-user-field">
                            <label htmlFor="name">Full Name</label>

                            <input
                                id="name"
                                type="text"
                                name="name"
                                placeholder="Enter full name"
                                value={formData.name}
                                onChange={handleChange}
                                maxLength={100}
                                required
                            />

                            {errors.name && (
                                <span className="edit-user-field-error">
                                    {errors.name}
                                </span>
                            )}
                        </div>

                        <div className="edit-user-field">
                            <label htmlFor="email">Email Address</label>

                            <input
                                id="email"
                                type="email"
                                name="email"
                                placeholder="Enter email address"
                                value={formData.email}
                                onChange={handleChange}
                                required
                            />

                            {errors.email && (
                                <span className="edit-user-field-error">
                                    {errors.email}
                                </span>
                            )}
                        </div>

                        <div className="edit-user-field">
                            <label htmlFor="phone">Phone Number</label>

                            <input
                                id="phone"
                                type="tel"
                                name="phone"
                                placeholder="Enter 10-digit phone number"
                                value={formData.phone}
                                onChange={handleChange}
                                maxLength={10}
                                minLength={10}
                                inputMode="numeric"
                                required
                            />

                            {errors.phone && (
                                <span className="edit-user-field-error">
                                    {errors.phone}
                                </span>
                            )}
                        </div>

                        <div className="edit-user-field">
                            <label htmlFor="role">User Role</label>

                            <select
                                id="role"
                                name="role"
                                value={formData.role}
                                onChange={handleChange}
                                required
                            >
                                <option value="employee">Employee</option>
                                <option value="manager">Manager</option>
                                <option value="kitchen">Kitchen</option>
                            </select>

                            {errors.role && (
                                <span className="edit-user-field-error">
                                    {errors.role}
                                </span>
                            )}
                        </div>
                    </div>

                    <div className="edit-user-status">
                        <div>
                            <h4>Account Status</h4>
                            <p>
                                {formData.isActive
                                    ? "User account is active."
                                    : "User account is inactive."}
                            </p>
                        </div>

                        <label className="edit-user-switch">
                            <input
                                type="checkbox"
                                name="isActive"
                                checked={formData.isActive}
                                onChange={handleChange}
                            />

                            <span className="edit-user-slider" />
                        </label>
                    </div>

                    {isError && (
                        <div className="edit-user-error-message">
                            {message || "Unable to update user."}
                        </div>
                    )}

                    <div className="edit-user-actions">
                        <Link
                            to="/manager/employees"
                            className="edit-user-cancel"
                        >
                            Cancel
                        </Link>

                        <button
                            type="submit"
                            className="edit-user-submit"
                            disabled={isUpdating}
                        >
                            {isUpdating ? "Updating..." : "Update User"}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}

function EditUser() {
    const { id } = useParams();
    const dispatch = useDispatch();

    const {
        selectedUser,
        isLoading,
        isError,
        message
    } = useSelector((state) => state.users);

    useEffect(() => {
        dispatch(fetchUserById(id));

        return () => {
            dispatch(resetUserStatus());
        };
    }, [dispatch, id]);

    if (isLoading || !selectedUser || selectedUser._id !== id) {
        if (isError) {
            return (
                <div className="edit-user-page">
                    <div className="edit-user-error">
                        <h3>User not found</h3>
                        <p>{message || "Unable to load user details."}</p>

                        <Link
                            to="/manager/employees"
                            className="edit-user-back"
                        >
                            Back to Employees
                        </Link>
                    </div>
                </div>
            );
        }

        return <Loader />;
    }

    return (
        <EditUserForm
            key={id}
            id={id}
            selectedUser={selectedUser}
        />
    );
}

export default EditUser;
