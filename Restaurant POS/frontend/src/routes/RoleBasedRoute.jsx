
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
        let redirectPath = ROUTES.LOGIN;

        if (user.role === USER_ROLES.MANAGER) {
            redirectPath = ROUTES.MANAGER_DASHBOARD;
        } else if (user.role === USER_ROLES.EMPLOYEE) {
            redirectPath = ROUTES.EMPLOYEE_DASHBOARD;
        } else if (user.role === USER_ROLES.KITCHEN) {
            redirectPath = ROUTES.KITCHEN_ORDERS;
        }

        return (
            <Navigate
                to={redirectPath}
                replace
            />
        );
    }

    return children;
}

export default RoleBasedRoute;
