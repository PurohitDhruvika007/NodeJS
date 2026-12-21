
import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import api from "../../services/api";

export const fetchRestaurants = createAsyncThunk(
    "restaurants/fetchAll",
    async (params = {}, thunkAPI) => {
        try {
            const response = await api.get("/super-admin/restaurants", {
                params
            });

            return response.data?.data || response.data;
        } catch (error) {
            return thunkAPI.rejectWithValue(
                error.response?.data?.message || "Failed to fetch restaurants."
            );
        }
    }
);

export const fetchRestaurantById = createAsyncThunk(
    "restaurants/fetchById",
    async (id, thunkAPI) => {
        try {
            const response = await api.get(`/super-admin/restaurants/${id}`);
            return response.data?.data || response.data;
        } catch (error) {
            return thunkAPI.rejectWithValue(
                error.response?.data?.message || "Failed to fetch restaurant details."
            );
        }
    }
);

export const createRestaurant = createAsyncThunk(
    "restaurants/create",
    async (restaurantData, thunkAPI) => {
        try {
            const response = await api.post(
                "/super-admin/restaurants",
                restaurantData
            );

            return response.data?.data || response.data;
        } catch (error) {
            return thunkAPI.rejectWithValue(
                error.response?.data?.message || "Failed to create restaurant."
            );
        }
    }
);

export const updateRestaurant = createAsyncThunk(
    "restaurants/update",
    async ({ id, restaurantData }, thunkAPI) => {
        try {
            const response = await api.put(
                `/super-admin/restaurants/${id}`,
                restaurantData
            );

            return response.data?.data || response.data;
        } catch (error) {
            return thunkAPI.rejectWithValue(
                error.response?.data?.message || "Failed to update restaurant."
            );
        }
    }
);

export const activateRestaurant = createAsyncThunk(
    "restaurants/activate",
    async (id, thunkAPI) => {
        try {
            const response = await api.patch(
                `/super-admin/restaurants/${id}/activate`
            );

            return { id, data: response.data?.data || response.data };
        } catch (error) {
            return thunkAPI.rejectWithValue(
                error.response?.data?.message || "Failed to activate restaurant."
            );
        }
    }
);

export const suspendRestaurant = createAsyncThunk(
    "restaurants/suspend",
    async (id, thunkAPI) => {
        try {
            const response = await api.patch(
                `/super-admin/restaurants/${id}/suspend`
            );

            return { id, data: response.data?.data || response.data };
        } catch (error) {
            return thunkAPI.rejectWithValue(
                error.response?.data?.message || "Failed to suspend restaurant."
            );
        }
    }
);

export const deleteRestaurant = createAsyncThunk(
    "restaurants/delete",
    async (id, thunkAPI) => {
        try {
            await api.delete(`/super-admin/restaurants/${id}`);
            return id;
        } catch (error) {
            return thunkAPI.rejectWithValue(
                error.response?.data?.message || "Failed to delete restaurant."
            );
        }
    }
);

const initialState = {
    restaurants: [],
    selectedRestaurant: null,
    pagination: null,
    isLoading: false,
    isSubmitting: false,
    error: null,
    message: null
};

const restaurantSlice = createSlice({
    name: "restaurants",
    initialState,
    reducers: {
        clearRestaurantError: (state) => {
            state.error = null;
        },
        clearRestaurantMessage: (state) => {
            state.message = null;
        },
        clearSelectedRestaurant: (state) => {
            state.selectedRestaurant = null;
        }
    },
    extraReducers: (builder) => {
        builder
            .addCase(fetchRestaurants.pending, (state) => {
                state.isLoading = true;
                state.error = null;
            })
            .addCase(fetchRestaurants.fulfilled, (state, action) => {
                state.isLoading = false;

                const result = action.payload;

                state.restaurants = Array.isArray(result)
                    ? result
                    : result.restaurants || [];

                state.pagination = result.pagination || null;
            })
            .addCase(fetchRestaurants.rejected, (state, action) => {
                state.isLoading = false;
                state.error = action.payload;
            })

            .addCase(fetchRestaurantById.pending, (state) => {
                state.isLoading = true;
                state.error = null;
            })
            .addCase(fetchRestaurantById.fulfilled, (state, action) => {
                state.isLoading = false;
                state.selectedRestaurant =
                    action.payload.restaurant || action.payload;
            })
            .addCase(fetchRestaurantById.rejected, (state, action) => {
                state.isLoading = false;
                state.error = action.payload;
            })

            .addCase(createRestaurant.pending, (state) => {
                state.isSubmitting = true;
                state.error = null;
            })
            .addCase(createRestaurant.fulfilled, (state, action) => {
                state.isSubmitting = false;
                state.message = "Restaurant created successfully.";

                const restaurant =
                    action.payload.restaurant || action.payload;

                if (restaurant?._id) {
                    state.restaurants.unshift(restaurant);
                }
            })
            .addCase(createRestaurant.rejected, (state, action) => {
                state.isSubmitting = false;
                state.error = action.payload;
            })

            .addCase(updateRestaurant.pending, (state) => {
                state.isSubmitting = true;
                state.error = null;
            })
            .addCase(updateRestaurant.fulfilled, (state, action) => {
                state.isSubmitting = false;
                state.message = "Restaurant updated successfully.";

                const restaurant =
                    action.payload.restaurant || action.payload;

                const index = state.restaurants.findIndex(
                    (item) => item._id === restaurant?._id
                );

                if (index !== -1) {
                    state.restaurants[index] = restaurant;
                }

                if (
                    state.selectedRestaurant?._id === restaurant?._id
                ) {
                    state.selectedRestaurant = restaurant;
                }
            })
            .addCase(updateRestaurant.rejected, (state, action) => {
                state.isSubmitting = false;
                state.error = action.payload;
            })

            .addCase(activateRestaurant.fulfilled, (state, action) => {
                const restaurant =
                    action.payload.data.restaurant ||
                    action.payload.data;

                const index = state.restaurants.findIndex(
                    (item) => item._id === action.payload.id
                );

                if (index !== -1 && restaurant?._id) {
                    state.restaurants[index] = restaurant;
                } else if (index !== -1) {
                    state.restaurants[index].status = "Active";
                }

                if (state.selectedRestaurant?._id === action.payload.id) {
                    state.selectedRestaurant =
                        restaurant?._id
                            ? restaurant
                            : { ...state.selectedRestaurant, status: "Active" };
                }

                state.message = "Restaurant activated successfully.";
            })
            .addCase(activateRestaurant.rejected, (state, action) => {
                state.error = action.payload;
            })

            .addCase(suspendRestaurant.fulfilled, (state, action) => {
                const restaurant =
                    action.payload.data.restaurant ||
                    action.payload.data;

                const index = state.restaurants.findIndex(
                    (item) => item._id === action.payload.id
                );

                if (index !== -1 && restaurant?._id) {
                    state.restaurants[index] = restaurant;
                } else if (index !== -1) {
                    state.restaurants[index].status = "Suspended";
                }

                if (state.selectedRestaurant?._id === action.payload.id) {
                    state.selectedRestaurant =
                        restaurant?._id
                            ? restaurant
                            : {
                                ...state.selectedRestaurant,
                                status: "Suspended"
                            };
                }

                state.message = "Restaurant suspended successfully.";
            })
            .addCase(suspendRestaurant.rejected, (state, action) => {
                state.error = action.payload;
            })

            .addCase(deleteRestaurant.pending, (state) => {
                state.isSubmitting = true;
                state.error = null;
            })
            .addCase(deleteRestaurant.fulfilled, (state, action) => {
                state.isSubmitting = false;
                state.restaurants = state.restaurants.filter(
                    (item) => item._id !== action.payload
                );

                if (state.selectedRestaurant?._id === action.payload) {
                    state.selectedRestaurant = null;
                }

                state.message = "Restaurant deleted successfully.";
            })
            .addCase(deleteRestaurant.rejected, (state, action) => {
                state.isSubmitting = false;
                state.error = action.payload;
            });
    }
});

export const {
    clearRestaurantError,
    clearRestaurantMessage,
    clearSelectedRestaurant
} = restaurantSlice.actions;

export default restaurantSlice.reducer;
