
import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import dishService from "../../services/dishService";

const initialState = {
    dishes: [],
    selectedDish: null,
    isLoading: false,
    isError: false,
    isSuccess: false,
    message: ""
};

const extractDish = (response) => {
    return (
        response?.dish ||
        response?.data?.dish ||
        response?.data?.data?.dish ||
        response?.data ||
        response
    );
};

const extractDishes = (response) => {
    if (Array.isArray(response)) return response;
    if (Array.isArray(response?.dishes)) return response.dishes;
    if (Array.isArray(response?.data?.dishes)) return response.data.dishes;
    if (Array.isArray(response?.data?.data?.dishes)) {
        return response.data.data.dishes;
    }
    if (Array.isArray(response?.data)) return response.data;

    return [];
};

const getErrorMessage = (error, fallback) =>
    error.response?.data?.message ||
    error.message ||
    fallback;

export const fetchDishes = createAsyncThunk(
    "dish/fetchAll",
    async (filters = {}, thunkAPI) => {
        try {
            return await dishService.getDishes(filters);
        } catch (error) {
            return thunkAPI.rejectWithValue(
                getErrorMessage(error, "Failed to fetch dishes")
            );
        }
    }
);

export const fetchDishById = createAsyncThunk(
    "dish/fetchById",
    async (dishId, thunkAPI) => {
        try {
            return await dishService.getDishById(dishId);
        } catch (error) {
            return thunkAPI.rejectWithValue(
                getErrorMessage(error, "Failed to fetch dish")
            );
        }
    }
);

export const createDish = createAsyncThunk(
    "dish/create",
    async (dishData, thunkAPI) => {
        try {
            return await dishService.createDish(dishData);
        } catch (error) {
            return thunkAPI.rejectWithValue(
                getErrorMessage(error, "Failed to create dish")
            );
        }
    }
);

export const updateDish = createAsyncThunk(
    "dish/update",
    async ({ dishId, dishData }, thunkAPI) => {
        try {
            return await dishService.updateDish(dishId, dishData);
        } catch (error) {
            return thunkAPI.rejectWithValue(
                getErrorMessage(error, "Failed to update dish")
            );
        }
    }
);

export const updateDishAvailability = createAsyncThunk(
    "dish/updateAvailability",
    async ({ dishId, isAvailable }, thunkAPI) => {
        try {
            return await dishService.updateDishAvailability(
                dishId,
                isAvailable
            );
        } catch (error) {
            return thunkAPI.rejectWithValue(
                getErrorMessage(error, "Failed to update dish availability")
            );
        }
    }
);

export const deleteDish = createAsyncThunk(
    "dish/delete",
    async (dishId, thunkAPI) => {
        try {
            await dishService.deleteDish(dishId);
            return dishId;
        } catch (error) {
            return thunkAPI.rejectWithValue(
                getErrorMessage(error, "Failed to delete dish")
            );
        }
    }
);

const dishSlice = createSlice({
    name: "dish",
    initialState,
    reducers: {
        resetDishStatus: (state) => {
            state.isLoading = false;
            state.isError = false;
            state.isSuccess = false;
            state.message = "";
        },
        clearSelectedDish: (state) => {
            state.selectedDish = null;
        }
    },
    extraReducers: (builder) => {
        builder
            .addCase(fetchDishes.pending, (state) => {
                state.isLoading = true;
                state.isError = false;
                state.message = "";
            })
            .addCase(fetchDishes.fulfilled, (state, action) => {
                state.isLoading = false;
                state.isError = false;
                state.dishes = extractDishes(action.payload);
            })
            .addCase(fetchDishes.rejected, (state, action) => {
                state.isLoading = false;
                state.isError = true;
                state.message = action.payload;
            })

            .addCase(fetchDishById.pending, (state) => {
                state.isLoading = true;
                state.isError = false;
                state.selectedDish = null;
                state.message = "";
            })
            .addCase(fetchDishById.fulfilled, (state, action) => {
                state.isLoading = false;
                state.isError = false;
                state.selectedDish = extractDish(action.payload);
            })
            .addCase(fetchDishById.rejected, (state, action) => {
                state.isLoading = false;
                state.isError = true;
                state.message = action.payload;
            })

            .addCase(createDish.pending, (state) => {
                state.isLoading = true;
                state.isError = false;
                state.isSuccess = false;
                state.message = "";
            })
            .addCase(createDish.fulfilled, (state, action) => {
                state.isLoading = false;
                state.isSuccess = true;
                state.message =
                    action.payload?.message || "Dish created successfully";

                const dish = extractDish(action.payload);

                if (dish?._id) {
                    state.dishes.unshift(dish);
                }
            })
            .addCase(createDish.rejected, (state, action) => {
                state.isLoading = false;
                state.isError = true;
                state.isSuccess = false;
                state.message = action.payload;
            })

            .addCase(updateDish.pending, (state) => {
                state.isLoading = true;
                state.isError = false;
                state.isSuccess = false;
                state.message = "";
            })
            .addCase(updateDish.fulfilled, (state, action) => {
                state.isLoading = false;
                state.isSuccess = true;
                state.message =
                    action.payload?.message || "Dish updated successfully";

                const updatedDish = extractDish(action.payload);

                if (!updatedDish?._id) return;

                state.dishes = state.dishes.map((dish) =>
                    dish._id === updatedDish._id ? updatedDish : dish
                );

                if (state.selectedDish?._id === updatedDish._id) {
                    state.selectedDish = updatedDish;
                }
            })
            .addCase(updateDish.rejected, (state, action) => {
                state.isLoading = false;
                state.isError = true;
                state.isSuccess = false;
                state.message = action.payload;
            })

            .addCase(updateDishAvailability.pending, (state) => {
                state.isLoading = true;
                state.isError = false;
                state.message = "";
            })
            .addCase(updateDishAvailability.fulfilled, (state, action) => {
                state.isLoading = false;
                state.isSuccess = true;
                state.message =
                    action.payload?.message ||
                    "Dish availability updated successfully";

                const updatedDish = extractDish(action.payload);

                if (!updatedDish?._id) return;

                state.dishes = state.dishes.map((dish) =>
                    dish._id === updatedDish._id ? updatedDish : dish
                );

                if (state.selectedDish?._id === updatedDish._id) {
                    state.selectedDish = updatedDish;
                }
            })
            .addCase(updateDishAvailability.rejected, (state, action) => {
                state.isLoading = false;
                state.isError = true;
                state.message = action.payload;
            })

            .addCase(deleteDish.pending, (state) => {
                state.isLoading = true;
                state.isError = false;
                state.isSuccess = false;
                state.message = "";
            })
            .addCase(deleteDish.fulfilled, (state, action) => {
                state.isLoading = false;
                state.isSuccess = true;
                state.message = "Dish deleted successfully";

                state.dishes = state.dishes.filter(
                    (dish) => dish._id !== action.payload
                );

                if (state.selectedDish?._id === action.payload) {
                    state.selectedDish = null;
                }
            })
            .addCase(deleteDish.rejected, (state, action) => {
                state.isLoading = false;
                state.isError = true;
                state.isSuccess = false;
                state.message = action.payload;
            });
    }
});

export const {
    resetDishStatus,
    clearSelectedDish
} = dishSlice.actions;

export default dishSlice.reducer;
