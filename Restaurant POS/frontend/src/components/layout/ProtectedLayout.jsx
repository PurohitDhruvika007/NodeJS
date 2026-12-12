import { Navigate, Outlet } from "react-router-dom";
import { useSelector } from "react-redux";

import Loader from "../common/Loader";

function ProtectedLayout() {
    const { isAuthenticated, isLoading } = useSelector(
        (state) => state.auth
    );

    if (isLoading) {
        return <Loader message="Checking authentication..." fullScreen />;
    }

    if (!isAuthenticated) {
        return <Navigate to="/login" replace />;
    }

    return <Outlet />;
}

export default ProtectedLayout;