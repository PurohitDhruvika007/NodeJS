
import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";

import {
    loginUser,
    resetAuthStatus
} from "../../redux/slices/authSlice";

import { USER_ROLES, ROUTES } from "../../utils/constants";

import "./Login.css";

function Login() {
    const dispatch = useDispatch();
    const navigate = useNavigate();

    const {
        user,
        isAuthenticated,
        isLoading,
        isError,
        message
    } = useSelector((state) => state.auth);

    const [formData, setFormData] = useState({
        email: "",
        password: ""
    });

    const [validationError, setValidationError] = useState("");

    useEffect(() => {
        dispatch(resetAuthStatus());
    }, [dispatch]);

    useEffect(() => {
        if (!isAuthenticated || !user?.role) return;

        switch (user.role) {
            case USER_ROLES.MANAGER:
                navigate(ROUTES.MANAGER_DASHBOARD, { replace: true });
                break;

            case USER_ROLES.EMPLOYEE:
                navigate(ROUTES.EMPLOYEE_DASHBOARD, { replace: true });
                break;

            case USER_ROLES.KITCHEN:
                navigate("/kitchen/orders", { replace: true });
                break;

            default:
                navigate(ROUTES.LOGIN, { replace: true });
                break;
        }
    }, [isAuthenticated, user, navigate]);

    const handleChange = (event) => {
        const { name, value } = event.target;

        setFormData((previous) => ({
            ...previous,
            [name]: value
        }));

        setValidationError("");

        if (isError) {
            dispatch(resetAuthStatus());
        }
    };

    const handleSubmit = async (event) => {
        event.preventDefault();

        if (isLoading) return;

        const email = formData.email.trim().toLowerCase();
        const password = formData.password;

        if (!email || !password) {
            setValidationError("Please enter both email and password.");
            return;
        }

        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
            setValidationError("Please enter a valid email address.");
            return;
        }

        setValidationError("");
        dispatch(resetAuthStatus());

        try {
            await dispatch(
                loginUser({ email, password })
            ).unwrap();
        } catch (error) {
            console.error("Login failed:", error);
        }
    };

    return (
        <div className="login-page">
            <div className="login-container">

                <div className="login-brand">
                    <h1>RestroPro</h1>
                    <p>Restaurant Management System</p>
                </div>

                <div className="login-card">
                    <div className="login-heading">
                        <h2>Welcome Back</h2>
                        <p>Sign in to manage your restaurant</p>
                    </div>

                    <form onSubmit={handleSubmit}>
                        <div className="login-form-group">
                            <label htmlFor="email">
                                Email Address
                            </label>

                            <input
                                type="email"
                                id="email"
                                name="email"
                                placeholder="Enter your email"
                                value={formData.email}
                                onChange={handleChange}
                                autoComplete="username"
                                disabled={isLoading}
                                required
                            />
                        </div>

                        <div className="login-form-group">
                            <label htmlFor="password">
                                Password
                            </label>

                            <input
                                type="password"
                                id="password"
                                name="password"
                                placeholder="Enter your password"
                                value={formData.password}
                                onChange={handleChange}
                                autoComplete="current-password"
                                disabled={isLoading}
                                required
                            />
                        </div>

                        {(validationError || isError) && (
                            <div
                                className="login-error"
                                role="alert"
                            >
                                {validationError ||
                                    message ||
                                    "Unable to sign in. Please try again."}
                            </div>
                        )}

                        <button
                            type="submit"
                            className="login-submit"
                            disabled={isLoading}
                        >
                            {isLoading
                                ? "Signing In..."
                                : "Sign In"}
                        </button>
                    </form>
                </div>

                <p className="login-footer">
                    © {new Date().getFullYear()} RestroPro.
                    All rights reserved.
                </p>

            </div>
        </div>
    );
}

export default Login;
