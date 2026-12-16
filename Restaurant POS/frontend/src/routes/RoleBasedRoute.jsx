
import { Navigate, useLocation } from "react-router-dom";
import { useSelector } from "react-redux";

import Loader from "../components/common/Loader";
import { USER_ROLES, ROUTES } from "../utils/constants";

import "./RoleBasedRoute.css";

function RoleBasedRoute({ allowedRoles = [], children }) {
    const location = useLocation();

    const {
        user,
        isAuthenticated,
        isLoading
    } = useSelector((state) => state.auth);

    if (isLoading) {
        return (
            <Loader
                message="Checking authentication..."
                fullScreen
            />
        );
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
        const dashboardPath =
            user.role === USER_ROLES.MANAGER
                ? ROUTES.MANAGER_DASHBOARD
                : user.role === USER_ROLES.EMPLOYEE
                    ? ROUTES.EMPLOYEE_DASHBOARD
                    : user.role === USER_ROLES.KITCHEN
                        ? "/kitchen/orders"
                        : ROUTES.LOGIN;

        return (
            <Navigate
                to={dashboardPath}
                replace
            />
        );
    }

    return children;
}

export default RoleBasedRoute;
