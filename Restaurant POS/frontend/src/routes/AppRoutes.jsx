
import { Routes, Route, Navigate } from "react-router-dom";
import { useSelector } from "react-redux";

import Login from "../pages/auth/Login";
import NotFound from "../pages/errors/NotFound";
import PublicOrdering from "../pages/public/PublicOrdering";
import CustomerDisplay from "../pages/public/CustomerDisplay";

import ManagerDashboard from "../pages/dashboard/ManagerDashboard";
import EmployeeDashboard from "../pages/dashboard/EmployeeDashboard";

import CategoryManagement from "../pages/categories/CategoryManagement";

import Dishes from "../pages/dishes/Dishes";
import AddDish from "../pages/dishes/AddDish";
import EditDish from "../pages/dishes/EditDish";

import Advertisements from "../pages/advertisements/Advertisements";

import Tables from "../pages/tables/Tables";
import AddTable from "../pages/tables/AddTable";
import EditTable from "../pages/tables/EditTable";

import Users from "../pages/users/Users";
import AddUser from "../pages/users/AddUser";
import EditUser from "../pages/users/EditUser";

import Invoices from "../pages/invoices/Invoices";
import InvoiceDetails from "../pages/invoices/InvoiceDetails";

import RestaurantSettings from "../pages/settings/RestaurantSettings";

import Notifications from "../pages/notifications/Notifications";
import Profile from "../pages/profile/Profile";

import WaitingList from "../pages/waiting-list/WaitingList";

import Orders from "../pages/orders/Orders";
import CreateOrder from "../pages/orders/CreateOrder";
import OrderDetails from "../pages/orders/OrderDetails";
import KitchenOrders from "../pages/orders/KitchenOrders";
import PublicOrderQueue from "../pages/orders/PublicOrderQueue";
import OnlineOrders from "../pages/orders/OnlineOrders";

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

    if (user.role === USER_ROLES.KITCHEN) {
        return <Navigate to={ROUTES.KITCHEN_ORDERS} replace />;
    }

    return <Navigate to={ROUTES.LOGIN} replace />;
}

function AppRoutes() {
    return (
        <Routes>
            {/* Public Routes */}
            <Route
                path="/order"
                element={<PublicOrdering />}
            />

            <Route
                path="/customer-display"
                element={<CustomerDisplay />}
            />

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
                    path="/manager/employees"
                    element={<Users />}
                />

                <Route
                    path="/manager/employees/add"
                    element={<AddUser />}
                />

                <Route
                    path="/manager/employees/edit/:id"
                    element={<EditUser />}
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
                    path="/manager/advertisements"
                    element={<Advertisements />}
                />

                <Route
                    path="/manager/kitchen"
                    element={<KitchenOrders />}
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

                {/* Manager Orders */}
                <Route
                    path="/manager/orders"
                    element={<Orders />}
                />

                <Route
                    path="/manager/orders/create"
                    element={<CreateOrder />}
                />

                <Route
                    path="/manager/orders/:id"
                    element={<OrderDetails />}
                />

                {/* Manager Online Orders */}
                <Route
                    path="/manager/online-orders"
                    element={<OnlineOrders />}
                />

                {/* Manager Invoices */}
                <Route
                    path="/manager/invoices"
                    element={<Invoices />}
                />

                <Route
                    path="/manager/invoices/:id"
                    element={<InvoiceDetails />}
                />

                {/* Manager Settings */}
                <Route
                    path="/manager/settings"
                    element={<RestaurantSettings />}
                />

                <Route
                    path="/manager/notifications"
                    element={<Notifications />}
                />

                <Route
                    path="/manager/profile"
                    element={<Profile />}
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
                    path="/employee/tables"
                    element={<Tables />}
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

                <Route
                    path="/employee/public-orders"
                    element={<PublicOrderQueue />}
                />

                <Route
                    path="/employee/notifications"
                    element={<Notifications />}
                />

                <Route
                    path="/employee/profile"
                    element={<Profile />}
                />
            </Route>

            {/* Kitchen Routes */}
            <Route
                element={
                    <RoleBasedRoute allowedRoles={[USER_ROLES.KITCHEN]}>
                        <MainLayout title="Kitchen Orders" />
                    </RoleBasedRoute>
                }
            >
                <Route
                    path={ROUTES.KITCHEN_ORDERS}
                    element={<KitchenOrders />}
                />

                <Route
                    path={ROUTES.KITCHEN_PROFILE}
                    element={<Profile />}
                />

                <Route
                    path={ROUTES.KITCHEN_NOTIFICATIONS}
                    element={<Notifications />}
                />
            </Route>

            {/* Home Redirect */}
            <Route
                path="/"
                element={<HomeRedirect />}
            />

            {/* Not Found */}
            <Route
                path="*"
                element={<NotFound />}
            />
        </Routes>
    );
}

export default AppRoutes;
