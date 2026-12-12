
import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import {
    FaUserCircle,
    FaEnvelope,
    FaIdBadge,
    FaLock,
    FaShieldAlt
} from "react-icons/fa";

import {
    updatePassword,
    resetAuthStatus
} from "../../redux/slices/authSlice";

import "./Profile.css";

function Profile() {
    const dispatch = useDispatch();

    const {
        user,
        isChangingPassword,
        isError,
        isSuccess,
        message
    } = useSelector((state) => state.auth);

    const [passwordData, setPasswordData] = useState({
        currentPassword: "",
        newPassword: "",
        confirmPassword: ""
    });

    const [validationError, setValidationError] = useState("");

    useEffect(() => {
        return () => {
            dispatch(resetAuthStatus());
        };
    }, [dispatch]);

    const handleChange = (event) => {
        const { name, value } = event.target;

        setPasswordData((previous) => ({
            ...previous,
            [name]: value
        }));

        setValidationError("");

        if (isError || isSuccess) {
            dispatch(resetAuthStatus());
        }
    };

    const handlePasswordSubmit = async (event) => {
        event.preventDefault();

        const {
            currentPassword,
            newPassword,
            confirmPassword
        } = passwordData;

        if (!currentPassword || !newPassword || !confirmPassword) {
            setValidationError("Please fill in all password fields.");
            return;
        }

        if (newPassword.length < 8) {
            setValidationError(
                "New password must contain at least 8 characters."
            );
            return;
        }

        if (newPassword !== confirmPassword) {
            setValidationError(
                "New password and confirm password do not match."
            );
            return;
        }

        if (currentPassword === newPassword) {
            setValidationError(
                "New password must be different from current password."
            );
            return;
        }

        setValidationError("");
        dispatch(resetAuthStatus());

        try {
            await dispatch(
                updatePassword({
                    currentPassword,
                    newPassword
                })
            ).unwrap();

            setPasswordData({
                currentPassword: "",
                newPassword: "",
                confirmPassword: ""
            });
        } catch {
            // Error message is managed by Redux.
        }
    };

    const getInitials = () => {
        const name = user?.name || "User";

        return name
            .trim()
            .split(/\s+/)
            .slice(0, 2)
            .map((part) => part.charAt(0).toUpperCase())
            .join("");
    };

    return (
        <div className="profile-page">
            <div className="profile-page-header">
                <div>
                    <h2>My Profile</h2>
                    <p>
                        View your account information and manage your password.
                    </p>
                </div>
            </div>

            <div className="profile-layout">
                <section className="profile-card">
                    <div className="profile-card-header">
                        <h3>Personal Information</h3>
                        <span className="profile-status">Active Account</span>
                    </div>

                    <div className="profile-user-overview">
                        <div className="profile-avatar">
                            {getInitials()}
                        </div>

                        <div>
                            <h3>{user?.name || "User"}</h3>
                            <span>{user?.role || "Employee"}</span>
                        </div>
                    </div>

                    <div className="profile-information-list">
                        <div className="profile-information-item">
                            <div className="profile-information-icon">
                                <FaUserCircle />
                            </div>

                            <div>
                                <span>Full Name</span>
                                <strong>
                                    {user?.name || "Not available"}
                                </strong>
                            </div>
                        </div>

                        <div className="profile-information-item">
                            <div className="profile-information-icon">
                                <FaEnvelope />
                            </div>

                            <div>
                                <span>Email Address</span>
                                <strong>
                                    {user?.email || "Not available"}
                                </strong>
                            </div>
                        </div>

                        <div className="profile-information-item">
                            <div className="profile-information-icon">
                                <FaIdBadge />
                            </div>

                            <div>
                                <span>Account Role</span>
                                <strong>
                                    {user?.role || "Not available"}
                                </strong>
                            </div>
                        </div>

                        <div className="profile-information-item">
                            <div className="profile-information-icon">
                                <FaShieldAlt />
                            </div>

                            <div>
                                <span>Account Status</span>
                                <strong>Active</strong>
                            </div>
                        </div>
                    </div>
                </section>

                <section className="profile-card profile-password-card">
                    <div className="profile-card-header">
                        <div>
                            <h3>Change Password</h3>
                            <p>
                                Keep your account secure with a strong password.
                            </p>
                        </div>

                        <div className="profile-password-icon">
                            <FaLock />
                        </div>
                    </div>

                    <form
                        className="profile-password-form"
                        onSubmit={handlePasswordSubmit}
                    >
                        <div className="profile-form-group">
                            <label htmlFor="currentPassword">
                                Current Password
                            </label>

                            <input
                                id="currentPassword"
                                type="password"
                                name="currentPassword"
                                value={passwordData.currentPassword}
                                onChange={handleChange}
                                placeholder="Enter current password"
                                autoComplete="current-password"
                                required
                                disabled={isChangingPassword}
                            />
                        </div>

                        <div className="profile-form-group">
                            <label htmlFor="newPassword">
                                New Password
                            </label>

                            <input
                                id="newPassword"
                                type="password"
                                name="newPassword"
                                value={passwordData.newPassword}
                                onChange={handleChange}
                                placeholder="Enter new password"
                                autoComplete="new-password"
                                minLength={8}
                                required
                                disabled={isChangingPassword}
                            />

                            <small>Use at least 8 characters.</small>
                        </div>

                        <div className="profile-form-group">
                            <label htmlFor="confirmPassword">
                                Confirm New Password
                            </label>

                            <input
                                id="confirmPassword"
                                type="password"
                                name="confirmPassword"
                                value={passwordData.confirmPassword}
                                onChange={handleChange}
                                placeholder="Confirm new password"
                                autoComplete="new-password"
                                required
                                disabled={isChangingPassword}
                            />
                        </div>

                        {validationError && (
                            <div className="profile-message error" role="alert">
                                {validationError}
                            </div>
                        )}

                        {isError && message && (
                            <div className="profile-message error" role="alert">
                                {message}
                            </div>
                        )}

                        {isSuccess && message && (
                            <div
                                className="profile-message success"
                                role="status"
                            >
                                {message}
                            </div>
                        )}

                        <button
                            type="submit"
                            className="profile-submit-button"
                            disabled={isChangingPassword}
                        >
                            <FaLock />
                            {isChangingPassword
                                ? "Updating..."
                                : "Update Password"}
                        </button>
                    </form>
                </section>
            </div>
        </div>
    );
}

export default Profile;
