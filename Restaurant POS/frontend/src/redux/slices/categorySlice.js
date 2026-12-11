
import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import categoryService from "../../services/categoryService";

// Fetch all categories
export const fetchCategories = createAsyncThunk(
    "category/fetchCategories",
    async (_, thunkAPI) => {
        try {
            const response = await categoryService.getCategories();
            return response.categories;
        } catch (error) {
            return thunkAPI.rejectWithValue(
                error.response?.data?.message || "Failed to fetch categories."
            );
        }
    }
);

// Fetch category by ID
export const fetchCategoryById = createAsyncThunk(
    "category/fetchCategoryById",
    async (categoryId, thunkAPI) => {
        try {
            const response = await categoryService.getCategoryById(categoryId);
            return response.category;
        } catch (error) {
            return thunkAPI.rejectWithValue(
                error.response?.data?.message || "Failed to fetch category."
            );
        }
    }
);

// Create category
export const createCategory = createAsyncThunk(
    "category/createCategory",
    async (categoryData, thunkAPI) => {
        try {
            const response = await categoryService.createCategory(categoryData);
            return response.category;
        } catch (error) {
            return thunkAPI.rejectWithValue(
                error.response?.data?.message || "Failed to create category."
            );
        }
    }
);

// Update category
export const updateCategory = createAsyncThunk(
    "category/updateCategory",
    async ({ categoryId, categoryData }, thunkAPI) => {
        try {
            const response = await categoryService.updateCategory(
                categoryId,
                categoryData
            );
            return response.category;
        } catch (error) {
            return thunkAPI.rejectWithValue(
                error.response?.data?.message || "Failed to update category."
            );
        }
    }
);

// Delete category
export const deleteCategory = createAsyncThunk(
    "category/deleteCategory",
    async (categoryId, thunkAPI) => {
        try {
            await categoryService.deleteCategory(categoryId);
            return categoryId;
        } catch (error) {
            return thunkAPI.rejectWithValue(
                error.response?.data?.message || "Failed to delete category."
            );
        }
    }
);

const initialState = {
    categories: [],
    selectedCategory: null,
    isLoading: false,
    isError: false,
    isSuccess: false,
    message: ""
};

const categorySlice = createSlice({
    name: "category",
    initialState,
    reducers: {
        resetCategoryStatus: (state) => {
            state.isLoading = false;
            state.isError = false;
            state.isSuccess = false;
            state.message = "";
        },
        clearSelectedCategory: (state) => {
            state.selectedCategory = null;
        }
    },
    extraReducers: (builder) => {
        builder
            // Fetch categories
            .addCase(fetchCategories.pending, (state) => {
                state.isLoading = true;
                state.isError = false;
                state.isSuccess = false;
                state.message = "";
            })
            .addCase(fetchCategories.fulfilled, (state, action) => {
                state.isLoading = false;
                state.categories = action.payload;
            })
            .addCase(fetchCategories.rejected, (state, action) => {
                state.isLoading = false;
                state.isError = true;
                state.message = action.payload;
            })

            // Fetch category by ID
            .addCase(fetchCategoryById.pending, (state) => {
                state.isLoading = true;
                state.isError = false;
                state.message = "";
            })
            .addCase(fetchCategoryById.fulfilled, (state, action) => {
                state.isLoading = false;
                state.selectedCategory = action.payload;
            })
            .addCase(fetchCategoryById.rejected, (state, action) => {
                state.isLoading = false;
                state.isError = true;
                state.message = action.payload;
            })

            // Create category
            .addCase(createCategory.pending, (state) => {
                state.isLoading = true;
                state.isError = false;
                state.isSuccess = false;
                state.message = "";
            })
            .addCase(createCategory.fulfilled, (state, action) => {
                state.isLoading = false;
                state.isSuccess = true;
                state.message = "Category created successfully.";
                state.categories.push(action.payload);
            })
            .addCase(createCategory.rejected, (state, action) => {
                state.isLoading = false;
                state.isError = true;
                state.message = action.payload;
            })

            // Update category
            .addCase(updateCategory.pending, (state) => {
                state.isLoading = true;
                state.isError = false;
                state.isSuccess = false;
                state.message = "";
            })
            .addCase(updateCategory.fulfilled, (state, action) => {
                state.isLoading = false;
                state.isSuccess = true;
                state.message = "Category updated successfully.";

                state.categories = state.categories.map((category) =>
                    category._id === action.payload._id
                        ? action.payload
                        : category
                );

                if (state.selectedCategory?._id === action.payload._id) {
                    state.selectedCategory = action.payload;
                }
            })
            .addCase(updateCategory.rejected, (state, action) => {
                state.isLoading = false;
                state.isError = true;
                state.message = action.payload;
            })

            // Delete category
            .addCase(deleteCategory.pending, (state) => {
                state.isLoading = true;
                state.isError = false;
                state.isSuccess = false;
                state.message = "";
            })
            .addCase(deleteCategory.fulfilled, (state, action) => {
                state.isLoading = false;
                state.isSuccess = true;
                state.message = "Category deleted successfully.";

                state.categories = state.categories.filter(
                    (category) => category._id !== action.payload
                );

                if (state.selectedCategory?._id === action.payload) {
                    state.selectedCategory = null;
                }
            })
            .addCase(deleteCategory.rejected, (state, action) => {
                state.isLoading = false;
                state.isError = true;
                state.message = action.payload;
            });
    }
});

export const {
    resetCategoryStatus,
    clearSelectedCategory
} = categorySlice.actions;

export default categorySlice.reducer;
