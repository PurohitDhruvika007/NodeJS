
import { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import { Eye, EyeOff, LockKeyhole, Mail, Store } from "lucide-react";

import { superAdminLogin } from "../../redux/slices/superAdminAuthSlice";

import "./SuperAdminLogin.css";

const SuperAdminLogin = () => {
    const dispatch = useDispatch();
    const navigate = useNavigate();

    const { isLoading, error } = useSelector(
        (state) => state.superAdminAuth
    );

    const [formData, setFormData] = useState({
        email: "",
        password: ""
    });

    const [showPassword, setShowPassword] = useState(false);
    const [validationError, setValidationError] = useState("");

    const handleChange = (event) => {
        const { name, value } = event.target;

        setFormData((previous) => ({
            ...previous,
            [name]: value
        }));

        setValidationError("");
    };

    const handleSubmit = async (event) => {
        event.preventDefault();

        if (!formData.email.trim() || !formData.password) {
            setValidationError("Email and password are required.");
            return;
        }

        try {
            await dispatch(
                superAdminLogin({
                    email: formData.email.trim(),
                    password: formData.password
                })
            ).unwrap();

            navigate("/super-admin/dashboard", { replace: true });
        } catch {
            // Login error is displayed from Redux state.
        }
    };

    return (
        <div className="super-admin-login-page">
            <div className="super-admin-login-card">
                <div className="super-admin-login-brand">
                    <div className="super-admin-login-logo">
                        <Store size={27} />
                    </div>

                    <h1>RestroPro</h1>
                    <p>Super Admin Portal</p>
                </div>

                <div className="super-admin-login-heading">
                    <h2>Welcome Back!</h2>
                    <p>Sign in to manage your platform.</p>
                </div>

                <form
                    className="super-admin-login-form"
                    onSubmit={handleSubmit}
                >
                    <div className="super-admin-login-field">
                        <label htmlFor="super-admin-email">
                            Email Address
                        </label>

                        <div className="super-admin-login-input">
                            <Mail size={18} />

                            <input
                                id="super-admin-email"
                                type="email"
                                name="email"
                                placeholder="Enter your email"
                                value={formData.email}
                                onChange={handleChange}
                                autoComplete="username"
                                required
                            />
                        </div>
                    </div>

                    <div className="super-admin-login-field">
                        <label htmlFor="super-admin-password">
                            Password
                        </label>

                        <div className="super-admin-login-input">
                            <LockKeyhole size={18} />

                            <input
                                id="super-admin-password"
                                type={showPassword ? "text" : "password"}
                                name="password"
                                placeholder="Enter your password"
                                value={formData.password}
                                onChange={handleChange}
                                autoComplete="current-password"
                                required
                            />

                            <button
                                type="button"
                                className="super-admin-password-toggle"
                                onClick={() =>
                                    setShowPassword((previous) => !previous)
                                }
                                aria-label={
                                    showPassword
                                        ? "Hide password"
                                        : "Show password"
                                }
                            >
                                {showPassword ? (
                                    <EyeOff size={18} />
                                ) : (
                                    <Eye size={18} />
                                )}
                            </button>
                        </div>
                    </div>

                    {(validationError || error) && (
                        <div className="super-admin-login-error">
                            {validationError || error}
                        </div>
                    )}

                    <button
                        type="submit"
                        className="super-admin-login-submit"
                        disabled={isLoading}
                    >
                        {isLoading ? "Signing in..." : "Sign In"}
                    </button>
                </form>

                <div className="super-admin-login-footer">
                    Secure Super Admin Access
                </div>
            </div>
        </div>
    );
};

export default SuperAdminLogin;
