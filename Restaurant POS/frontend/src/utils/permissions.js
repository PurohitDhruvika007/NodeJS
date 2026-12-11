
import { USER_ROLES } from "./constants";

export const hasRole = (user, allowedRoles = []) => {
    if (!user || !user.role || !Array.isArray(allowedRoles)) {
        return false;
    }

    return allowedRoles.includes(user.role);
};

export const isManager = (user) => {
    return hasRole(user, [USER_ROLES.MANAGER]);
};

export const isEmployee = (user) => {
    return hasRole(user, [USER_ROLES.EMPLOYEE]);
};

export const canAccessManagerDashboard = (user) => {
    return isManager(user);
};

export const canAccessEmployeeDashboard = (user) => {
    return isEmployee(user);
};
