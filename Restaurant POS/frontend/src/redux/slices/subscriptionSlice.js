
import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import api from "../../services/api";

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
                error.response?.data?.message || "Failed to fetch subscription plans."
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
                error.response?.data?.message || "Failed to create subscription plan."
            );
        }
    }
);

export const updateSubscriptionPlan = createAsyncThunk(
    "subscriptions/updatePlan",
    async ({ id, planData }, thunkAPI) => {
        try {
            const response = await api.put(
                `/super-admin/subscriptions/plans/${id}`,
                planData
            );

            return response.data?.data || response.data;
        } catch (error) {
            return thunkAPI.rejectWithValue(
                error.response?.data?.message || "Failed to update subscription plan."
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
                error.response?.data?.message || "Failed to delete subscription plan."
            );
        }
    }
);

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
                error.response?.data?.message || "Failed to fetch subscriptions."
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
                error.response?.data?.message || "Failed to fetch subscription details."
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
                error.response?.data?.message || "Failed to create subscription."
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

            return { id, data: response.data?.data || response.data };
        } catch (error) {
            return thunkAPI.rejectWithValue(
                error.response?.data?.message || "Failed to cancel subscription."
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

            return { id, data: response.data?.data || response.data };
        } catch (error) {
            return thunkAPI.rejectWithValue(
                error.response?.data?.message || "Failed to update subscription status."
            );
        }
    }
);

const initialState = {
    plans: [],
    subscriptions: [],
    selectedSubscription: null,
    pagination: null,
    isLoading: false,
    isSubmitting: false,
    error: null,
    message: null
};

const subscriptionSlice = createSlice({
    name: "subscriptions",
    initialState,
    reducers: {
        clearSubscriptionError: (state) => {
            state.error = null;
        },
        clearSubscriptionMessage: (state) => {
            state.message = null;
        },
        clearSelectedSubscription: (state) => {
            state.selectedSubscription = null;
        }
    },
    extraReducers: (builder) => {
        builder
            // Plans
            .addCase(fetchSubscriptionPlans.pending, (state) => {
                state.isLoading = true;
                state.error = null;
            })
            .addCase(fetchSubscriptionPlans.fulfilled, (state, action) => {
                state.isLoading = false;
                const result = action.payload;
                state.plans = Array.isArray(result)
                    ? result
                    : result.plans || [];
            })
            .addCase(fetchSubscriptionPlans.rejected, (state, action) => {
                state.isLoading = false;
                state.error = action.payload;
            })

            .addCase(createSubscriptionPlan.pending, (state) => {
                state.isSubmitting = true;
                state.error = null;
            })
            .addCase(createSubscriptionPlan.fulfilled, (state, action) => {
                state.isSubmitting = false;
                const plan = action.payload.plan || action.payload;
                if (plan?._id) state.plans.unshift(plan);
                state.message = "Subscription plan created successfully.";
            })
            .addCase(createSubscriptionPlan.rejected, (state, action) => {
                state.isSubmitting = false;
                state.error = action.payload;
            })

            .addCase(updateSubscriptionPlan.pending, (state) => {
                state.isSubmitting = true;
                state.error = null;
            })
            .addCase(updateSubscriptionPlan.fulfilled, (state, action) => {
                state.isSubmitting = false;
                const plan = action.payload.plan || action.payload;
                const index = state.plans.findIndex(
                    (item) => item._id === plan?._id
                );
                if (index !== -1) state.plans[index] = plan;
                state.message = "Subscription plan updated successfully.";
            })
            .addCase(updateSubscriptionPlan.rejected, (state, action) => {
                state.isSubmitting = false;
                state.error = action.payload;
            })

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

            // Subscriptions
            .addCase(fetchSubscriptions.pending, (state) => {
                state.isLoading = true;
                state.error = null;
            })
            .addCase(fetchSubscriptions.fulfilled, (state, action) => {
                state.isLoading = false;
                const result = action.payload;
                state.subscriptions = Array.isArray(result)
                    ? result
                    : result.subscriptions || [];
                state.pagination = result.pagination || null;
            })
            .addCase(fetchSubscriptions.rejected, (state, action) => {
                state.isLoading = false;
                state.error = action.payload;
            })

            .addCase(fetchSubscriptionById.pending, (state) => {
                state.isLoading = true;
                state.error = null;
            })
            .addCase(fetchSubscriptionById.fulfilled, (state, action) => {
                state.isLoading = false;
                state.selectedSubscription =
                    action.payload.subscription || action.payload;
            })
            .addCase(fetchSubscriptionById.rejected, (state, action) => {
                state.isLoading = false;
                state.error = action.payload;
            })

            .addCase(createSubscription.pending, (state) => {
                state.isSubmitting = true;
                state.error = null;
            })
            .addCase(createSubscription.fulfilled, (state, action) => {
                state.isSubmitting = false;
                const subscription =
                    action.payload.subscription || action.payload;
                if (subscription?._id) {
                    state.subscriptions.unshift(subscription);
                }
                state.message = "Subscription created successfully.";
            })
            .addCase(createSubscription.rejected, (state, action) => {
                state.isSubmitting = false;
                state.error = action.payload;
            })

            .addCase(cancelSubscription.fulfilled, (state, action) => {
                const subscription =
                    action.payload.data.subscription ||
                    action.payload.data;
                const index = state.subscriptions.findIndex(
                    (item) => item._id === action.payload.id
                );
                if (index !== -1 && subscription?._id) {
                    state.subscriptions[index] = subscription;
                } else if (index !== -1) {
                    state.subscriptions[index].status = "Cancelled";
                }
                if (state.selectedSubscription?._id === action.payload.id) {
                    state.selectedSubscription = subscription?._id
                        ? subscription
                        : { ...state.selectedSubscription, status: "Cancelled" };
                }
                state.message = "Subscription cancelled successfully.";
            })
            .addCase(cancelSubscription.rejected, (state, action) => {
                state.error = action.payload;
            })

            .addCase(updateSubscriptionStatus.fulfilled, (state, action) => {
                const subscription =
                    action.payload.data.subscription ||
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
                if (state.selectedSubscription?._id === action.payload.id) {
                    state.selectedSubscription = subscription?._id
                        ? subscription
                        : {
                            ...state.selectedSubscription,
                            status: action.meta.arg.status
                        };
                }
                state.message = "Subscription status updated successfully.";
            })
            .addCase(updateSubscriptionStatus.rejected, (state, action) => {
                state.error = action.payload;
            });
    }
});

export const {
    clearSubscriptionError,
    clearSubscriptionMessage,
    clearSelectedSubscription
} = subscriptionSlice.actions;

export default subscriptionSlice.reducer;
