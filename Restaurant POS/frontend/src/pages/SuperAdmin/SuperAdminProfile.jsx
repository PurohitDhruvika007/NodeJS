
import { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { changeSuperAdminPassword } from "../../redux/slices/superAdminAuthSlice";
import "./SuperAdminProfile.css";

const SuperAdminProfile = () => {
    const dispatch = useDispatch();

    const { superAdmin, isSubmitting, error, message } = useSelector(
        (state) => state.superAdminAuth
    );

    const [formData, setFormData] = useState({
        currentPassword: "",
        newPassword: "",
        confirmPassword: "",
    });

    const [showPasswords, setShowPasswords] = useState(false);
    const [validationError, setValidationError] = useState("");

    const handleChange = (e) => {
        setFormData((prev) => ({
            ...prev,
            [e.target.name]: e.target.value,
        }));

        setValidationError("");
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setValidationError("");

        if (
            !formData.currentPassword ||
            !formData.newPassword ||
            !formData.confirmPassword
        ) {
            setValidationError("Please fill in all password fields.");
            return;
        }

        if (formData.newPassword.length < 8) {
            setValidationError("New password must be at least 8 characters.");
            return;
        }

        if (formData.newPassword !== formData.confirmPassword) {
            setValidationError("New password and confirm password do not match.");
            return;
        }

        if (formData.currentPassword === formData.newPassword) {
            setValidationError("New password must be different from current password.");
            return;
        }

        const result = await dispatch(
            changeSuperAdminPassword({
                currentPassword: formData.currentPassword,
                newPassword: formData.newPassword,
            })
        );

        if (changeSuperAdminPassword.fulfilled.match(result)) {
            setFormData({
                currentPassword: "",
                newPassword: "",
                confirmPassword: "",
            });
        }
    };

    const getInitials = () => {
        const name = superAdmin?.name || "Super Admin";

        return name
            .split(" ")
            .filter(Boolean)
            .slice(0, 2)
            .map((part) => part.charAt(0).toUpperCase())
            .join("");
    };

    return (
        <div className="super-profile-page">
            <div className="super-profile-heading">
                <div>
                    <h1>My Profile</h1>
                    <p>Manage your Super Admin account and security.</p>
                </div>
            </div>

            <div className="super-profile-grid">
                <div className="super-profile-card">
                    <div className="super-profile-cover"></div>

                    <div className="super-profile-details">
                        <div className="super-profile-avatar">
                            {getInitials()}
                        </div>

                        <h2>{superAdmin?.name || "Super Admin"}</h2>

                        <p>{superAdmin?.email || "Email unavailable"}</p>

                        <span className="super-profile-role">
                            Super Administrator
                        </span>
                    </div>

                    <div className="super-profile-info">
                        <div className="super-profile-info-row">
                            <span>Full Name</span>
                            <strong>{superAdmin?.name || "—"}</strong>
                        </div>

                        <div className="super-profile-info-row">
                            <span>Email Address</span>
                            <strong>{superAdmin?.email || "—"}</strong>
                        </div>

                        <div className="super-profile-info-row">
                            <span>Account Role</span>
                            <strong>Super Admin</strong>
                        </div>

                        <div className="super-profile-info-row">
                            <span>Account Status</span>
                            <strong className="super-profile-active">
                                Active
                            </strong>
                        </div>
                    </div>
                </div>

                <div className="super-password-card">
                    <div className="super-password-heading">
                        <div className="super-password-icon">
                            <i className="bi bi-shield-lock"></i>
                        </div>

                        <div>
                            <h3>Change Password</h3>
                            <p>Update your account password regularly.</p>
                        </div>
                    </div>

                    <form onSubmit={handleSubmit}>
                        <div className="super-password-field">
                            <label htmlFor="currentPassword">
                                Current Password
                            </label>

                            <input
                                id="currentPassword"
                                type={showPasswords ? "text" : "password"}
                                name="currentPassword"
                                value={formData.currentPassword}
                                onChange={handleChange}
                                placeholder="Enter current password"
                            />
                        </div>

                        <div className="super-password-field">
                            <label htmlFor="newPassword">
                                New Password
                            </label>

                            <input
                                id="newPassword"
                                type={showPasswords ? "text" : "password"}
                                name="newPassword"
                                value={formData.newPassword}
                                onChange={handleChange}
                                placeholder="Enter new password"
                            />
                        </div>

                        <div className="super-password-field">
                            <label htmlFor="confirmPassword">
                                Confirm New Password
                            </label>

                            <input
                                id="confirmPassword"
                                type={showPasswords ? "text" : "password"}
                                name="confirmPassword"
                                value={formData.confirmPassword}
                                onChange={handleChange}
                                placeholder="Confirm new password"
                            />
                        </div>

                        <label className="super-password-show">
                            <input
                                type="checkbox"
                                checked={showPasswords}
                                onChange={(e) =>
                                    setShowPasswords(e.target.checked)
                                }
                            />
                            Show passwords
                        </label>

                        {(validationError || error) && (
                            <div className="super-profile-error">
                                {validationError || error}
                            </div>
                        )}

                        {message && (
                            <div className="super-profile-success">
                                {message}
                            </div>
                        )}

                        <button
                            type="submit"
                            className="super-password-submit"
                            disabled={isSubmitting}
                        >
                            {isSubmitting ? "Updating..." : "Update Password"}
                        </button>
                    </form>
                </div>
            </div>
        </div>
    );
};

export default SuperAdminProfile;
