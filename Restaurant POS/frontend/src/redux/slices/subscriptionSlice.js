
import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import api from "../../services/api";

// ==========================================
// PUBLIC SUBSCRIPTION PLANS
// ==========================================

export const fetchPublicSubscriptionPlans = createAsyncThunk(
    "subscriptions/fetchPublicPlans",
    async (_, thunkAPI) => {
        try {
            const response = await api.get(
                "/super-admin/subscriptions/plans/public"
            );

            return (
                response.data?.plans ||
                response.data?.data?.plans ||
                response.data?.data ||
                []
            );
        } catch (error) {
            return thunkAPI.rejectWithValue(
                error.response?.data?.message ||
                "Failed to fetch subscription plans."
            );
        }
    }
);

// ==========================================
// SUPER ADMIN PLAN MANAGEMENT
// ==========================================

export const fetchSubscriptionPlans = createAsyncThunk(
    "subscriptions/fetchPlans",
    async (_, thunkAPI) => {
        try {
            const response = await api.get(
                "/super-admin/subscriptions/plans"
            );

            return response.data?.data || response.data;
        } catch (error) {
            return thunkAPI.rejectWithValue(
                error.response?.data?.message ||
                "Failed to fetch subscription plans."
            );
        }
    }
);

export const createSubscriptionPlan = createAsyncThunk(
    "subscriptions/createPlan",
    async (planData, thunkAPI) => {
        try {
            const response = await api.post(
                "/super-admin/subscriptions/plans",
                planData
            );

            return response.data?.data || response.data;
        } catch (error) {
            return thunkAPI.rejectWithValue(
                error.response?.data?.message ||
                "Failed to create subscription plan."
            );
        }
    }
);

export const updateSubscriptionPlan = createAsyncThunk(
    "subscriptions/updatePlan",
    async ({ id, planData, data }, thunkAPI) => {
        try {
            const response = await api.put(
                `/super-admin/subscriptions/plans/${id}`,
                planData || data
            );

            return response.data?.data || response.data;
        } catch (error) {
            return thunkAPI.rejectWithValue(
                error.response?.data?.message ||
                "Failed to update subscription plan."
            );
        }
    }
);

export const deleteSubscriptionPlan = createAsyncThunk(
    "subscriptions/deletePlan",
    async (id, thunkAPI) => {
        try {
            await api.delete(
                `/super-admin/subscriptions/plans/${id}`
            );

            return id;
        } catch (error) {
            return thunkAPI.rejectWithValue(
                error.response?.data?.message ||
                "Failed to delete subscription plan."
            );
        }
    }
);

// ==========================================
// SUBSCRIPTION MANAGEMENT
// ==========================================

export const fetchSubscriptions = createAsyncThunk(
    "subscriptions/fetchAll",
    async (params = {}, thunkAPI) => {
        try {
            const response = await api.get(
                "/super-admin/subscriptions",
                { params }
            );

            return response.data?.data || response.data;
        } catch (error) {
            return thunkAPI.rejectWithValue(
                error.response?.data?.message ||
                "Failed to fetch subscriptions."
            );
        }
    }
);

export const fetchSubscriptionById = createAsyncThunk(
    "subscriptions/fetchById",
    async (id, thunkAPI) => {
        try {
            const response = await api.get(
                `/super-admin/subscriptions/${id}`
            );

            return response.data?.data || response.data;
        } catch (error) {
            return thunkAPI.rejectWithValue(
                error.response?.data?.message ||
                "Failed to fetch subscription details."
            );
        }
    }
);

export const createSubscription = createAsyncThunk(
    "subscriptions/create",
    async (subscriptionData, thunkAPI) => {
        try {
            const response = await api.post(
                "/super-admin/subscriptions",
                subscriptionData
            );

            return response.data?.data || response.data;
        } catch (error) {
            return thunkAPI.rejectWithValue(
                error.response?.data?.message ||
                "Failed to create subscription."
            );
        }
    }
);

export const cancelSubscription = createAsyncThunk(
    "subscriptions/cancel",
    async (id, thunkAPI) => {
        try {
            const response = await api.patch(
                `/super-admin/subscriptions/${id}/cancel`
            );

            return {
                id,
                data: response.data?.data || response.data
            };
        } catch (error) {
            return thunkAPI.rejectWithValue(
                error.response?.data?.message ||
                "Failed to cancel subscription."
            );
        }
    }
);

export const updateSubscriptionStatus = createAsyncThunk(
    "subscriptions/updateStatus",
    async ({ id, status }, thunkAPI) => {
        try {
            const response = await api.patch(
                `/super-admin/subscriptions/${id}/status`,
                { status }
            );

            return {
                id,
                data: response.data?.data || response.data
            };
        } catch (error) {
            return thunkAPI.rejectWithValue(
                error.response?.data?.message ||
                "Failed to update subscription status."
            );
        }
    }
);

// ==========================================
// RESTAURANT OWNER SUBSCRIPTION PAYMENTS
// ==========================================

// Fetch logged-in restaurant payment history
export const fetchMySubscriptionPayments = createAsyncThunk(
    "subscriptions/fetchMyPayments",
    async (_, thunkAPI) => {
        try {
            const response = await api.get(
                "/subscription-payments"
            );

            return (
                response.data?.payments ||
                response.data?.data?.payments ||
                []
            );
        } catch (error) {
            return thunkAPI.rejectWithValue(
                error.response?.data?.message ||
                "Failed to fetch payment history."
            );
        }
    }
);

// Submit restaurant subscription payment
export const submitRestaurantSubscriptionPayment = createAsyncThunk(
    "subscriptions/submitRestaurantPayment",
    async (paymentData, thunkAPI) => {
        try {
            const response = await api.post(
                "/subscription-payments",
                paymentData
            );

            return response.data?.payment ||
                response.data?.data?.payment ||
                response.data?.data;
        } catch (error) {
            return thunkAPI.rejectWithValue(
                error.response?.data?.message ||
                "Failed to submit subscription payment."
            );
        }
    }
);

// ==========================================
// INITIAL STATE
// ==========================================

const initialState = {
    // Public plans
    publicPlans: [],
    publicPlansLoading: false,
    publicPlansError: null,

    // Super Admin plans
    plans: [],

    // Subscriptions
    subscriptions: [],
    selectedSubscription: null,
    pagination: null,

    // Restaurant owner payments
    mySubscriptionPayments: [],
    ownerPaymentLoading: false,
    ownerPaymentSubmitting: false,
    ownerPaymentError: null,

    // Common states
    isLoading: false,
    isSubmitting: false,
    error: null,
    message: null
};

// ==========================================
// SLICE
// ==========================================

const subscriptionSlice = createSlice({
    name: "subscriptions",
    initialState,

    reducers: {
        clearSubscriptionError: (state) => {
            state.error = null;
            state.publicPlansError = null;
        },

        clearSubscriptionMessage: (state) => {
            state.message = null;
        },

        clearSelectedSubscription: (state) => {
            state.selectedSubscription = null;
        },

        clearOwnerPaymentError: (state) => {
            state.ownerPaymentError = null;
        },

        clearOwnerPaymentState: (state) => {
            state.ownerPaymentError = null;
            state.ownerPaymentSubmitting = false;
        }
    },

    extraReducers: (builder) => {
        builder

            // ==================================
            // PUBLIC PLANS
            // ==================================

            .addCase(fetchPublicSubscriptionPlans.pending, (state) => {
                state.publicPlansLoading = true;
                state.publicPlansError = null;
            })

            .addCase(fetchPublicSubscriptionPlans.fulfilled, (state, action) => {
                state.publicPlansLoading = false;

                const result = action.payload;

                state.publicPlans = Array.isArray(result)
                    ? result
                    : result?.plans || [];
            })

            .addCase(fetchPublicSubscriptionPlans.rejected, (state, action) => {
                state.publicPlansLoading = false;
                state.publicPlansError = action.payload;
            })

            // ==================================
            // FETCH ALL PLANS
            // ==================================

            .addCase(fetchSubscriptionPlans.pending, (state) => {
                state.isLoading = true;
                state.error = null;
            })

            .addCase(fetchSubscriptionPlans.fulfilled, (state, action) => {
                state.isLoading = false;

                const result = action.payload;

                state.plans = Array.isArray(result)
                    ? result
                    : result?.plans || [];
            })

            .addCase(fetchSubscriptionPlans.rejected, (state, action) => {
                state.isLoading = false;
                state.error = action.payload;
            })

            // ==================================
            // CREATE PLAN
            // ==================================

            .addCase(createSubscriptionPlan.pending, (state) => {
                state.isSubmitting = true;
                state.error = null;
            })

            .addCase(createSubscriptionPlan.fulfilled, (state, action) => {
                state.isSubmitting = false;

                const plan = action.payload?.plan || action.payload;

                if (plan?._id) {
                    state.plans.unshift(plan);
                }

                state.message = "Subscription plan created successfully.";
            })

            .addCase(createSubscriptionPlan.rejected, (state, action) => {
                state.isSubmitting = false;
                state.error = action.payload;
            })

            // ==================================
            // UPDATE PLAN
            // ==================================

            .addCase(updateSubscriptionPlan.pending, (state) => {
                state.isSubmitting = true;
                state.error = null;
            })

            .addCase(updateSubscriptionPlan.fulfilled, (state, action) => {
                state.isSubmitting = false;

                const plan = action.payload?.plan || action.payload;

                const index = state.plans.findIndex(
                    (item) => item._id === plan?._id
                );

                if (index !== -1) {
                    state.plans[index] = plan;
                }

                state.message = "Subscription plan updated successfully.";
            })

            .addCase(updateSubscriptionPlan.rejected, (state, action) => {
                state.isSubmitting = false;
                state.error = action.payload;
            })

            // ==================================
            // DELETE PLAN
            // ==================================

            .addCase(deleteSubscriptionPlan.pending, (state) => {
                state.isSubmitting = true;
                state.error = null;
            })

            .addCase(deleteSubscriptionPlan.fulfilled, (state, action) => {
                state.isSubmitting = false;

                state.plans = state.plans.filter(
                    (item) => item._id !== action.payload
                );

                state.message = "Subscription plan deleted successfully.";
            })

            .addCase(deleteSubscriptionPlan.rejected, (state, action) => {
                state.isSubmitting = false;
                state.error = action.payload;
            })

            // ==================================
            // FETCH SUBSCRIPTIONS
            // ==================================

            .addCase(fetchSubscriptions.pending, (state) => {
                state.isLoading = true;
                state.error = null;
            })

            .addCase(fetchSubscriptions.fulfilled, (state, action) => {
                state.isLoading = false;

                const result = action.payload;

                state.subscriptions = Array.isArray(result)
                    ? result
                    : result?.subscriptions || [];

                state.pagination = result?.pagination || null;
            })

            .addCase(fetchSubscriptions.rejected, (state, action) => {
                state.isLoading = false;
                state.error = action.payload;
            })

            // ==================================
            // FETCH SUBSCRIPTION BY ID
            // ==================================

            .addCase(fetchSubscriptionById.pending, (state) => {
                state.isLoading = true;
                state.error = null;
            })

            .addCase(fetchSubscriptionById.fulfilled, (state, action) => {
                state.isLoading = false;

                state.selectedSubscription =
                    action.payload?.subscription || action.payload;
            })

            .addCase(fetchSubscriptionById.rejected, (state, action) => {
                state.isLoading = false;
                state.error = action.payload;
            })

            // ==================================
            // CREATE SUBSCRIPTION
            // ==================================

            .addCase(createSubscription.pending, (state) => {
                state.isSubmitting = true;
                state.error = null;
            })

            .addCase(createSubscription.fulfilled, (state, action) => {
                state.isSubmitting = false;

                const subscription =
                    action.payload?.subscription || action.payload;

                if (subscription?._id) {
                    state.subscriptions.unshift(subscription);
                }

                state.message = "Subscription created successfully.";
            })

            .addCase(createSubscription.rejected, (state, action) => {
                state.isSubmitting = false;
                state.error = action.payload;
            })

            // ==================================
            // CANCEL SUBSCRIPTION
            // ==================================

            .addCase(cancelSubscription.fulfilled, (state, action) => {
                const subscription =
                    action.payload.data?.subscription ||
                    action.payload.data;

                const index = state.subscriptions.findIndex(
                    (item) => item._id === action.payload.id
                );

                if (index !== -1 && subscription?._id) {
                    state.subscriptions[index] = subscription;
                } else if (index !== -1) {
                    state.subscriptions[index].status = "Cancelled";
                }

                if (
                    state.selectedSubscription?._id === action.payload.id
                ) {
                    state.selectedSubscription = subscription?._id
                        ? subscription
                        : {
                            ...state.selectedSubscription,
                            status: "Cancelled"
                        };
                }

                state.message = "Subscription cancelled successfully.";
            })

            .addCase(cancelSubscription.rejected, (state, action) => {
                state.error = action.payload;
            })

            // ==================================
            // UPDATE SUBSCRIPTION STATUS
            // ==================================

            .addCase(updateSubscriptionStatus.fulfilled, (state, action) => {
                const subscription =
                    action.payload.data?.subscription ||
                    action.payload.data;

                const index = state.subscriptions.findIndex(
                    (item) => item._id === action.payload.id
                );

                if (index !== -1 && subscription?._id) {
                    state.subscriptions[index] = subscription;
                } else if (index !== -1) {
                    state.subscriptions[index].status =
                        action.meta.arg.status;
                }

                if (
                    state.selectedSubscription?._id === action.payload.id
                ) {
                    state.selectedSubscription = subscription?._id
                        ? subscription
                        : {
                            ...state.selectedSubscription,
                            status: action.meta.arg.status
                        };
                }

                state.message =
                    "Subscription status updated successfully.";
            })

            .addCase(updateSubscriptionStatus.rejected, (state, action) => {
                state.error = action.payload;
            })

            // ==================================
            // FETCH OWNER PAYMENT HISTORY
            // ==================================

            .addCase(fetchMySubscriptionPayments.pending, (state) => {
                state.ownerPaymentLoading = true;
                state.ownerPaymentError = null;
            })

            .addCase(fetchMySubscriptionPayments.fulfilled, (state, action) => {
                state.ownerPaymentLoading = false;
                state.mySubscriptionPayments = action.payload;
            })

            .addCase(fetchMySubscriptionPayments.rejected, (state, action) => {
                state.ownerPaymentLoading = false;
                state.ownerPaymentError = action.payload;
            })

            // ==================================
            // SUBMIT OWNER SUBSCRIPTION PAYMENT
            // ==================================

            .addCase(
                submitRestaurantSubscriptionPayment.pending,
                (state) => {
                    state.ownerPaymentSubmitting = true;
                    state.ownerPaymentError = null;
                    state.message = null;
                }
            )

            .addCase(
                submitRestaurantSubscriptionPayment.fulfilled,
                (state, action) => {
                    state.ownerPaymentSubmitting = false;

                    if (action.payload?._id) {
                        state.mySubscriptionPayments.unshift(
                            action.payload
                        );
                    }

                    state.message =
                        "Payment submitted successfully. Waiting for verification.";
                }
            )

            .addCase(
                submitRestaurantSubscriptionPayment.rejected,
                (state, action) => {
                    state.ownerPaymentSubmitting = false;
                    state.ownerPaymentError = action.payload;
                }
            );
    }
});

// ==========================================
// EXPORTS
// ==========================================

export const {
    clearSubscriptionError,
    clearSubscriptionMessage,
    clearSelectedSubscription,
    clearOwnerPaymentError,
    clearOwnerPaymentState
} = subscriptionSlice.actions;

export default subscriptionSlice.reducer;
