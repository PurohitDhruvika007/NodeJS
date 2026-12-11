
import { Navigate, useLocation } from "react-router-dom";
import { useSelector } from "react-redux";

import Loader from "../components/common/Loader";
import { USER_ROLES, ROUTES } from "../utils/constants";

import "./RoleBasedRoute.css";

function RoleBasedRoute({ allowedRoles = [], children }) {
    const location = useLocation();

    const { user, isAuthenticated, isLoading } = useSelector(
        (state) => state.auth
    );

    if (isLoading) {
        return <Loader message="Checking authentication..." fullScreen />;
    }

    if (!isAuthenticated || !user) {
        return (
            <Navigate
                to={ROUTES.LOGIN}
                replace
                state={{ from: location }}
            />
        );
    }

    if (!allowedRoles.includes(user.role)) {
        if (user.role === USER_ROLES.MANAGER) {
            return (
                <Navigate
                    to={ROUTES.MANAGER_DASHBOARD}
                    replace
                />
            );
        }

        if (user.role === USER_ROLES.EMPLOYEE) {
            return (
                <Navigate
                    to={ROUTES.EMPLOYEE_DASHBOARD}
                    replace
                />
            );
        }

        return <Navigate to={ROUTES.LOGIN} replace />;
    }

    return children;
}

export default RoleBasedRoute;
