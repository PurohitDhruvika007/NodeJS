
import { configureStore } from "@reduxjs/toolkit";

import authReducer from "./slices/authSlice";
import dashboardReducer from "./slices/dashboardSlice";
import categoryReducer from "./slices/categorySlice";
import dishReducer from "./slices/dishSlice";
import tableReducer from "./slices/tableSlice";
import waitingListReducer from "./slices/waitingListSlice";
import orderReducer from "./slices/orderSlice";
import paymentReducer from "./slices/paymentSlice";
import invoiceReducer from "./slices/invoiceSlice";
import userReducer from "./slices/userSlice";
import notificationReducer from "./slices/notificationSlice";

import superAdminAuthReducer from "./slices/superAdminAuthSlice";
import superAdminDashboardReducer from "./slices/superAdminDashboardSlice";
import restaurantReducer from "./slices/restaurantSlice";
import subscriptionReducer from "./slices/subscriptionSlice";
import superAdminNotificationReducer from "./slices/superAdminNotificationSlice";
import superAdminPaymentReducer from "./slices/superAdminPaymentSlice";

export const store = configureStore({
    reducer: {
        // Restaurant POS
        auth: authReducer,
        dashboard: dashboardReducer,
        categories: categoryReducer,
        dishes: dishReducer,
        tables: tableReducer,
        waitingList: waitingListReducer,
        orders: orderReducer,
        payments: paymentReducer,
        invoices: invoiceReducer,
        users: userReducer,
        notifications: notificationReducer,

        // Super Admin
        superAdminAuth: superAdminAuthReducer,
        superAdminDashboard: superAdminDashboardReducer,
        restaurants: restaurantReducer,
        subscriptions: subscriptionReducer,
        superAdminNotifications: superAdminNotificationReducer,
        superAdminPayments: superAdminPaymentReducer,
    },

    middleware: (getDefaultMiddleware) =>
        getDefaultMiddleware({
            serializableCheck: false,
        }),
});

export default store;
