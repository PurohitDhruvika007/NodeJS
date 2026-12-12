
import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import categoryService from "../../services/categoryService";

const getErrorMessage = (error, fallback) =>
    error.response?.data?.message ||
    error.message ||
    fallback;

const extractCategory = (response) =>
    response?.category ||
    response?.data?.category ||
    response?.data?.data?.category ||
    response?.data ||
    response;

const extractCategories = (response) => {
    if (Array.isArray(response)) return response;
    if (Array.isArray(response?.categories)) return response.categories;
    if (Array.isArray(response?.data?.categories)) {
        return response.data.categories;
    }
    if (Array.isArray(response?.data?.data?.categories)) {
        return response.data.data.categories;
    }
    if (Array.isArray(response?.data)) return response.data;

    return [];
};

export const fetchCategories = createAsyncThunk(
    "category/fetchCategories",
    async (_, thunkAPI) => {
        try {
            return await categoryService.getCategories();
        } catch (error) {
            return thunkAPI.rejectWithValue(
                getErrorMessage(error, "Failed to fetch categories.")
            );
        }
    }
);

export const fetchCategoryById = createAsyncThunk(
    "category/fetchCategoryById",
    async (categoryId, thunkAPI) => {
        try {
            return await categoryService.getCategoryById(categoryId);
        } catch (error) {
            return thunkAPI.rejectWithValue(
                getErrorMessage(error, "Failed to fetch category.")
            );
        }
    }
);

export const createCategory = createAsyncThunk(
    "category/createCategory",
    async (categoryData, thunkAPI) => {
        try {
            return await categoryService.createCategory(categoryData);
        } catch (error) {
            return thunkAPI.rejectWithValue(
                getErrorMessage(error, "Failed to create category.")
            );
        }
    }
);

export const updateCategory = createAsyncThunk(
    "category/updateCategory",
    async ({ categoryId, categoryData }, thunkAPI) => {
        try {
            return await categoryService.updateCategory(
                categoryId,
                categoryData
            );
        } catch (error) {
            return thunkAPI.rejectWithValue(
                getErrorMessage(error, "Failed to update category.")
            );
        }
    }
);

export const deleteCategory = createAsyncThunk(
    "category/deleteCategory",
    async (categoryId, thunkAPI) => {
        try {
            await categoryService.deleteCategory(categoryId);
            return categoryId;
        } catch (error) {
            return thunkAPI.rejectWithValue(
                getErrorMessage(error, "Failed to delete category.")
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
            .addCase(fetchCategories.pending, (state) => {
                state.isLoading = true;
                state.isError = false;
                state.message = "";
            })
            .addCase(fetchCategories.fulfilled, (state, action) => {
                state.isLoading = false;
                state.isError = false;
                state.categories = extractCategories(action.payload);
            })
            .addCase(fetchCategories.rejected, (state, action) => {
                state.isLoading = false;
                state.isError = true;
                state.message = action.payload;
            })

            .addCase(fetchCategoryById.pending, (state) => {
                state.isLoading = true;
                state.isError = false;
                state.selectedCategory = null;
                state.message = "";
            })
            .addCase(fetchCategoryById.fulfilled, (state, action) => {
                state.isLoading = false;
                state.isError = false;
                state.selectedCategory = extractCategory(action.payload);
            })
            .addCase(fetchCategoryById.rejected, (state, action) => {
                state.isLoading = false;
                state.isError = true;
                state.message = action.payload;
            })

            .addCase(createCategory.pending, (state) => {
                state.isLoading = true;
                state.isError = false;
                state.isSuccess = false;
                state.message = "";
            })
            .addCase(createCategory.fulfilled, (state, action) => {
                state.isLoading = false;
                state.isSuccess = true;
                state.isError = false;
                state.message =
                    action.payload?.message || "Category created successfully.";

                const category = extractCategory(action.payload);

                if (category?._id) {
                    state.categories.push(category);
                }
            })
            .addCase(createCategory.rejected, (state, action) => {
                state.isLoading = false;
                state.isError = true;
                state.isSuccess = false;
                state.message = action.payload;
            })

            .addCase(updateCategory.pending, (state) => {
                state.isLoading = true;
                state.isError = false;
                state.isSuccess = false;
                state.message = "";
            })
            .addCase(updateCategory.fulfilled, (state, action) => {
                state.isLoading = false;
                state.isSuccess = true;
                state.isError = false;
                state.message =
                    action.payload?.message || "Category updated successfully.";

                const updatedCategory = extractCategory(action.payload);

                if (!updatedCategory?._id) return;

                state.categories = state.categories.map((category) =>
                    category._id === updatedCategory._id
                        ? updatedCategory
                        : category
                );

                if (state.selectedCategory?._id === updatedCategory._id) {
                    state.selectedCategory = updatedCategory;
                }
            })
            .addCase(updateCategory.rejected, (state, action) => {
                state.isLoading = false;
                state.isError = true;
                state.isSuccess = false;
                state.message = action.payload;
            })

            .addCase(deleteCategory.pending, (state) => {
                state.isLoading = true;
                state.isError = false;
                state.isSuccess = false;
                state.message = "";
            })
            .addCase(deleteCategory.fulfilled, (state, action) => {
                state.isLoading = false;
                state.isSuccess = true;
                state.isError = false;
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
                state.isSuccess = false;
                state.message = action.payload;
            });
    }
});

export const {
    resetCategoryStatus,
    clearSelectedCategory
} = categorySlice.actions;

export default categorySlice.reducer;
