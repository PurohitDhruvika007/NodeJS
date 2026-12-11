
import { Routes, Route, Navigate } from "react-router-dom";
import { useSelector } from "react-redux";

import Login from "../pages/auth/Login";
import NotFound from "../pages/errors/NotFound";

import ManagerDashboard from "../pages/dashboard/ManagerDashboard";
import EmployeeDashboard from "../pages/dashboard/EmployeeDashboard";

import CategoryManagement from "../pages/categories/CategoryManagement";
import Dishes from "../pages/dishes/Dishes";
import AddDish from "../pages/dishes/AddDish";
import EditDish from "../pages/dishes/EditDish";

import Tables from "../pages/tables/Tables";
import AddTable from "../pages/tables/AddTable";
import EditTable from "../pages/tables/EditTable";

import DiningSessions from "../pages/dining-sessions/DiningSessions";
import DiningSessionDetails from "../pages/dining-sessions/DiningSessionDetails";
import OpenDiningSession from "../pages/dining-sessions/OpenDiningSession";

import WaitingList from "../pages/waiting-list/WaitingList";

import Orders from "../pages/orders/Orders";
import CreateOrder from "../pages/orders/CreateOrder";
import OrderDetails from "../pages/orders/OrderDetails";

import RoleBasedRoute from "./RoleBasedRoute";
import MainLayout from "../components/layout/MainLayout";

import { ROUTES, USER_ROLES } from "../utils/constants";

function HomeRedirect() {
    const { user, isAuthenticated } = useSelector(
        (state) => state.auth
    );

    if (!isAuthenticated || !user) {
        return <Navigate to={ROUTES.LOGIN} replace />;
    }

    if (user.role === USER_ROLES.MANAGER) {
        return <Navigate to={ROUTES.MANAGER_DASHBOARD} replace />;
    }

    if (user.role === USER_ROLES.EMPLOYEE) {
        return <Navigate to={ROUTES.EMPLOYEE_DASHBOARD} replace />;
    }

    return <Navigate to={ROUTES.LOGIN} replace />;
}

function AppRoutes() {
    return (
        <Routes>
            <Route
                path={ROUTES.LOGIN}
                element={<Login />}
            />

            {/* Manager Routes */}
            <Route
                element={
                    <RoleBasedRoute allowedRoles={[USER_ROLES.MANAGER]}>
                        <MainLayout title="Manager Dashboard" />
                    </RoleBasedRoute>
                }
            >
                <Route
                    path={ROUTES.MANAGER_DASHBOARD}
                    element={<ManagerDashboard />}
                />

                <Route
                    path="/manager/categories"
                    element={<CategoryManagement />}
                />

                <Route
                    path="/manager/dishes"
                    element={<Dishes />}
                />

                <Route
                    path="/manager/dishes/add"
                    element={<AddDish />}
                />

                <Route
                    path="/manager/dishes/edit/:id"
                    element={<EditDish />}
                />

                <Route
                    path="/manager/tables"
                    element={<Tables />}
                />

                <Route
                    path="/manager/tables/add"
                    element={<AddTable />}
                />

                <Route
                    path="/manager/tables/edit/:id"
                    element={<EditTable />}
                />

                <Route
                    path="/manager/dining-sessions"
                    element={<DiningSessions />}
                />

                <Route
                    path="/manager/dining-sessions/open"
                    element={<OpenDiningSession />}
                />

                <Route
                    path="/manager/dining-sessions/:id"
                    element={<DiningSessionDetails />}
                />

                <Route
                    path="/manager/waiting-list"
                    element={<WaitingList />}
                />

                <Route
                    path="/manager/orders"
                    element={<Orders />}
                />

                <Route
                    path="/manager/orders/:id"
                    element={<OrderDetails />}
                />
            </Route>

            {/* Employee Routes */}
            <Route
                element={
                    <RoleBasedRoute allowedRoles={[USER_ROLES.EMPLOYEE]}>
                        <MainLayout title="Employee Dashboard" />
                    </RoleBasedRoute>
                }
            >
                <Route
                    path={ROUTES.EMPLOYEE_DASHBOARD}
                    element={<EmployeeDashboard />}
                />

                <Route
                    path="/employee/dishes"
                    element={<Dishes />}
                />

                <Route
                    path="/employee/tables"
                    element={<Tables />}
                />

                <Route
                    path="/employee/dining-sessions"
                    element={<DiningSessions />}
                />

                <Route
                    path="/employee/dining-sessions/open"
                    element={<OpenDiningSession />}
                />

                <Route
                    path="/employee/dining-sessions/:id"
                    element={<DiningSessionDetails />}
                />

                <Route
                    path="/employee/waiting-list"
                    element={<WaitingList />}
                />

                <Route
                    path="/employee/orders"
                    element={<Orders />}
                />

                <Route
                    path="/employee/orders/create"
                    element={<CreateOrder />}
                />

                <Route
                    path="/employee/orders/:id"
                    element={<OrderDetails />}
                />
            </Route>

            <Route
                path="/"
                element={<HomeRedirect />}
            />

            <Route
                path="*"
                element={<NotFound />}
            />
        </Routes>
    );
}

export default AppRoutes;
