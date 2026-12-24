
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
        isLoading,
        subscriptionAccess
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
                        ? ROUTES.KITCHEN_ORDERS
                        : ROUTES.LOGIN;

        return (
            <Navigate
                to={dashboardPath}
                replace
            />
        );
    }

    const isManager = user.role === USER_ROLES.MANAGER;

    const isRenewalPage =
        location.pathname === "/manager/subscription-payment";

    // Manager can access the renewal page even when expired.
    if (
        isManager &&
        subscriptionAccess?.allowed === false &&
        !isRenewalPage
    ) {
        return (
            <Navigate
                to="/manager/subscription-payment"
                replace
                state={{
                    subscriptionAccess
                }}
            />
        );
    }

    // Employee and Kitchen cannot access POS routes
    // if their subscription is no longer valid.
    if (
        !isManager &&
        subscriptionAccess?.allowed === false
    ) {
        return (
            <Navigate
                to={ROUTES.LOGIN}
                replace
                state={{
                    subscriptionExpired: true,
                    message: subscriptionAccess.message
                }}
            />
        );
    }

    return children;
}

export default RoleBasedRoute;
