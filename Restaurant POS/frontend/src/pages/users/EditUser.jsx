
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

function EditUser() {
    const { id } = useParams();
    const dispatch = useDispatch();
    const navigate = useNavigate();

    const {
        selectedUser,
        isLoading,
        isError,
        isSuccess,
        message
    } = useSelector((state) => state.users);

    const [editState, setEditState] = useState({
        userId: null,
        values: {}
    });

    const [errors, setErrors] = useState({});

    const initialFormData = selectedUser
        ? {
            name:
                selectedUser.name ||
                selectedUser.fullName ||
                `${selectedUser.firstName || ""} ${selectedUser.lastName || ""}`.trim(),
            email: selectedUser.email || "",
            phone: selectedUser.phone || selectedUser.phoneNumber || "",
            role: selectedUser.role || "employee",
            isActive:
                selectedUser.isActive ??
                selectedUser.status === "Active"
        }
        : {
            name: "",
            email: "",
            phone: "",
            role: "employee",
            isActive: true
        };

    const formData = {
        ...initialFormData,
        ...(editState.userId === id ? editState.values : {})
    };

    useEffect(() => {
        dispatch(fetchUserById(id));

        return () => {
            dispatch(resetUserStatus());
        };
    }, [dispatch, id]);

    useEffect(() => {
        if (isSuccess) {
            navigate("/manager/employees");
        }
    }, [isSuccess, navigate]);

    const handleChange = (event) => {
        const { name, value, checked, type } = event.target;

        setEditState((previous) => ({
            userId: id,
            values: {
                ...(previous.userId === id ? previous.values : {}),
                [name]: type === "checkbox" ? checked : value
            }
        }));

        setErrors((previous) => ({
            ...previous,
            [name]: ""
        }));
    };

    const validateForm = () => {
        const newErrors = {};

        if (!formData.name.trim()) {
            newErrors.name = "Employee name is required";
        }

        if (!formData.email.trim()) {
            newErrors.email = "Email address is required";
        } else if (
            !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)
        ) {
            newErrors.email = "Enter a valid email address";
        }

        if (!formData.phone.trim()) {
            newErrors.phone = "Phone number is required";
        } else if (!/^[0-9]{10}$/.test(formData.phone.trim())) {
            newErrors.phone = "Enter a valid 10-digit phone number";
        }

        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const handleSubmit = (event) => {
        event.preventDefault();

        if (!validateForm()) return;

        dispatch(
            updateUser({
                id,
                userData: {
                    name: formData.name.trim(),
                    email: formData.email.trim(),
                    phone: formData.phone.trim(),
                    role: formData.role,
                    isActive: formData.isActive
                }
            })
        );
    };

    if (isLoading && !selectedUser) {
        return <Loader />;
    }

    if (!selectedUser && isError) {
        return (
            <div className="edit-user-page">
                <div className="edit-user-error">
                    <h3>Employee not found</h3>
                    <p>{message || "Unable to load employee details."}</p>
                    <Link to="/manager/employees" className="edit-user-back">
                        Back to Employees
                    </Link>
                </div>
            </div>
        );
    }

    if (!selectedUser) return null;

    return (
        <div className="edit-user-page">
            <div className="edit-user-header">
                <div>
                    <h2>Edit Employee</h2>
                    <p>Update employee information and account status.</p>
                </div>

                <Link to="/manager/employees" className="edit-user-back">
                    Back to Employees
                </Link>
            </div>

            <div className="edit-user-card">
                <form onSubmit={handleSubmit}>
                    <div className="edit-user-section-title">
                        <h3>Employee Information</h3>
                        <p>Update the details below.</p>
                    </div>

                    <div className="edit-user-form-grid">
                        <div className="edit-user-field">
                            <label htmlFor="name">Full Name</label>
                            <input
                                id="name"
                                type="text"
                                name="name"
                                placeholder="Enter employee name"
                                value={formData.name}
                                onChange={handleChange}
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
                            />
                            {errors.phone && (
                                <span className="edit-user-field-error">
                                    {errors.phone}
                                </span>
                            )}
                        </div>

                        <div className="edit-user-field">
                            <label htmlFor="role">Role</label>
                            <select
                                id="role"
                                name="role"
                                value={formData.role}
                                onChange={handleChange}
                            >
                                <option value="employee">Employee</option>
                                <option value="manager">Manager</option>
                            </select>
                        </div>
                    </div>

                    <div className="edit-user-status">
                        <div>
                            <h4>Account Status</h4>
                            <p>
                                {formData.isActive
                                    ? "Employee account is active."
                                    : "Employee account is inactive."}
                            </p>
                        </div>

                        <label className="edit-user-switch">
                            <input
                                type="checkbox"
                                name="isActive"
                                checked={formData.isActive}
                                onChange={handleChange}
                            />
                            <span className="edit-user-slider"></span>
                        </label>
                    </div>

                    {isError && (
                        <div className="edit-user-error-message">
                            {message || "Unable to update employee."}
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
                            disabled={isLoading}
                        >
                            {isLoading ? "Updating..." : "Update Employee"}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}

export default EditUser;
