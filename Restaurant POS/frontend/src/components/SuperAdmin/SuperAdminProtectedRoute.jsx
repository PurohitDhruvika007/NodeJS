
import { useEffect } from "react";
import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";

import { getCurrentSuperAdmin } from "../../redux/slices/superAdminAuthSlice";
import "./SuperAdminProtectedRoute.css";

const SuperAdminProtectedRoute = ({ children }) => {
    const dispatch = useDispatch();
    const location = useLocation();

    const { isAuthenticated, isInitialized } = useSelector(
        (state) => state.superAdminAuth
    );

    useEffect(() => {
        if (!isInitialized) {
            dispatch(getCurrentSuperAdmin());
        }
    }, [dispatch, isInitialized]);

    if (!isInitialized) {
        return (
            <div className="super-admin-auth-loader">
                <div className="super-admin-spinner"></div>
                <p>Checking authentication...</p>
            </div>
        );
    }

    if (!isAuthenticated) {
        return (
            <Navigate
                to="/super-admin/login"
                state={{ from: location }}
                replace
            />
        );
    }

    console.log("SUPER ADMIN PROTECTED ROUTE PASSED");

    return children || <Outlet />;
};

export default SuperAdminProtectedRoute;
