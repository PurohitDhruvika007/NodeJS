
import { Routes, Route } from "react-router-dom";

import Login from "../pages/auth/Login";
import NotFound from "../pages/errors/NotFound";
import PublicOrdering from "../pages/public/PublicOrdering";
import CustomerDisplay from "../pages/public/CustomerDisplay";
import SaaSLandingPage from "../pages/public/SaaSLandingPage";
import CheckoutPage from "../pages/public/CheckoutPage";
import RestaurantSubscriptionPayment from "../pages/subscription/RestaurantSubscriptionPayment";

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
import SmsMessagePanel from "../pages/Manager/SmsMessagePanel";

// Inventory, Supplier, Purchase and Recipe Management
import InventoryManagement from "../pages/Manager/InventoryManagement";
import SupplierManagement from "../pages/Manager/SupplierManagement";
import PurchaseManagement from "../pages/Manager/PurchaseManagement";
import RecipeManagement from "../pages/Manager/RecipeManagement";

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

import RoleBasedRoute from "./RoleBasedRoute";
import MainLayout from "../components/layout/MainLayout";

import { ROUTES, USER_ROLES } from "../utils/constants";

// Super Admin Pages
import SuperAdminLogin from "../pages/SuperAdmin/SuperAdminLogin";
import SuperAdminDashboard from "../pages/SuperAdmin/SuperAdminDashboard";
import Restaurants from "../pages/SuperAdmin/Restaurants";
import RestaurantDetails from "../pages/SuperAdmin/RestaurantDetails";
import SubscriptionPlans from "../pages/SuperAdmin/SubscriptionPlans";
import Subscriptions from "../pages/SuperAdmin/Subscriptions";
import SubscriptionDetails from "../pages/SuperAdmin/SubscriptionDetails";
import Payments from "../pages/SuperAdmin/Payments";
import SuperAdminNotifications from "../pages/SuperAdmin/Notifications";
import SuperAdminProfile from "../pages/SuperAdmin/SuperAdminProfile";
import SuperAdminAdvertisements from "../pages/SuperAdmin/SuperAdminAdvertisements";

// Super Admin Components
import SuperAdminLayout from "../components/SuperAdmin/SuperAdminLayout";
import SuperAdminProtectedRoute from "../components/SuperAdmin/SuperAdminProtectedRoute";

function AppRoutes() {
    return (
        <Routes>
            {/* SaaS Landing Page */}
            <Route
                path="/"
                element={<SaaSLandingPage />}
            />

            {/* Subscription Checkout */}
            <Route
                path="/checkout/:planId"
                element={<CheckoutPage />}
            />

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

            {/* Super Admin Login */}
            <Route
                path="/super-admin/login"
                element={<SuperAdminLogin />}
            />

            {/* Super Admin Protected Routes */}
            <Route
                element={
                    <SuperAdminProtectedRoute>
                        <SuperAdminLayout />
                    </SuperAdminProtectedRoute>
                }
            >
                <Route
                    path="/super-admin/dashboard"
                    element={<SuperAdminDashboard />}
                />

                <Route
                    path="/super-admin/restaurants"
                    element={<Restaurants />}
                />

                <Route
                    path="/super-admin/restaurants/:id"
                    element={<RestaurantDetails />}
                />

                <Route
                    path="/super-admin/subscription-plans"
                    element={<SubscriptionPlans />}
                />

                <Route
                    path="/super-admin/subscriptions"
                    element={<Subscriptions />}
                />

                <Route
                    path="/super-admin/subscriptions/:id"
                    element={<SubscriptionDetails />}
                />

                <Route
                    path="/super-admin/payments"
                    element={<Payments />}
                />

                <Route
                    path="/super-admin/advertisements"
                    element={<SuperAdminAdvertisements />}
                />

                <Route
                    path="/super-admin/notifications"
                    element={<SuperAdminNotifications />}
                />

                <Route
                    path="/super-admin/profile"
                    element={<SuperAdminProfile />}
                />
            </Route>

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
                    path="/manager/subscription-payment"
                    element={<RestaurantSubscriptionPayment />}
                />

                <Route
                    path="/manager/sms-messages"
                    element={<SmsMessagePanel />}
                />

                {/* Employee Management */}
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

                {/* Category Management */}
                <Route
                    path="/manager/categories"
                    element={<CategoryManagement />}
                />

                {/* Dish Management */}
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

                {/* Inventory Management */}
                <Route
                    path="/manager/inventory"
                    element={<InventoryManagement />}
                />

                {/* Supplier Management */}
                <Route
                    path="/manager/suppliers"
                    element={<SupplierManagement />}
                />

                {/* Purchase Management */}
                <Route
                    path="/manager/purchases"
                    element={<PurchaseManagement />}
                />

                {/* Recipe Management */}
                <Route
                    path="/manager/recipes"
                    element={<RecipeManagement />}
                />

                {/* Advertisement Management */}
                <Route
                    path="/manager/advertisements"
                    element={<Advertisements />}
                />

                {/* Kitchen */}
                <Route
                    path="/manager/kitchen"
                    element={<KitchenOrders />}
                />

                {/* Table Management */}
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

                {/* Order Management */}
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

                {/* Invoice Management */}
                <Route
                    path="/manager/invoices"
                    element={<Invoices />}
                />

                <Route
                    path="/manager/invoices/:id"
                    element={<InvoiceDetails />}
                />

                {/* Settings */}
                <Route
                    path="/manager/settings"
                    element={<RestaurantSettings />}
                />

                {/* Notifications and Profile */}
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

            {/* Not Found */}
            <Route
                path="*"
                element={<NotFound />}
            />
        </Routes>
    );
}

export default AppRoutes;
