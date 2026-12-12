
import { configureStore } from "@reduxjs/toolkit";

import authReducer from "./slices/authSlice";
import dashboardReducer from "./slices/dashboardSlice";
import categoryReducer from "./slices/categorySlice";
import dishReducer from "./slices/dishSlice";
import tableReducer from "./slices/tableSlice";
import waitingListReducer from "./slices/waitingListSlice";
import orderReducer from "./slices/orderSlice";
import paymentReducer from "./slices/paymentSlice";

export const store = configureStore({
    reducer: {
        auth: authReducer,
        dashboard: dashboardReducer,
        category: categoryReducer,
        dish: dishReducer,
        tables: tableReducer,
        waitingList: waitingListReducer,
        payments: paymentReducer,
        orders: orderReducer
    }
});
