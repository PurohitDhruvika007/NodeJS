
import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import userService from "../../services/userService";

const getErrorMessage = (error) =>
    error.response?.data?.message ||
    error.message ||
    "Something went wrong.";

const getUserData = (response) =>
    response?.user ||
    response?.data?.user ||
    response?.data ||
    response;

const getUsersData = (response) =>
    response?.users ||
    response?.data?.users ||
    response?.data ||
    [];

export const fetchUsers = createAsyncThunk(
    "users/fetchUsers",
    async (params = {}, thunkAPI) => {
        try {
            const response = await userService.getUsers(params);
            return getUsersData(response);
        } catch (error) {
            return thunkAPI.rejectWithValue(getErrorMessage(error));
        }
    }
);

export const fetchUserById = createAsyncThunk(
    "users/fetchUserById",
    async (id, thunkAPI) => {
        try {
            const response = await userService.getUserById(id);
            return getUserData(response);
        } catch (error) {
            return thunkAPI.rejectWithValue(getErrorMessage(error));
        }
    }
);

export const createUser = createAsyncThunk(
    "users/createUser",
    async (userData, thunkAPI) => {
        try {
            const response = await userService.createUser(userData);
            return getUserData(response);
        } catch (error) {
            return thunkAPI.rejectWithValue(getErrorMessage(error));
        }
    }
);

export const updateUser = createAsyncThunk(
    "users/updateUser",
    async ({ id, userData }, thunkAPI) => {
        try {
            const response = await userService.updateUser(id, userData);
            return getUserData(response);
        } catch (error) {
            return thunkAPI.rejectWithValue(getErrorMessage(error));
        }
    }
);

export const deleteUser = createAsyncThunk(
    "users/deleteUser",
    async (id, thunkAPI) => {
        try {
            await userService.deleteUser(id);
            return id;
        } catch (error) {
            return thunkAPI.rejectWithValue(getErrorMessage(error));
        }
    }
);

const initialState = {
    users: [],
    selectedUser: null,
    isLoading: false,
    isCreating: false,
    isUpdating: false,
    isDeleting: false,
    isError: false,
    isSuccess: false,
    message: ""
};

const userSlice = createSlice({
    name: "users",
    initialState,
    reducers: {
        resetUserStatus: (state) => {
            state.isLoading = false;
            state.isCreating = false;
            state.isUpdating = false;
            state.isDeleting = false;
            state.isError = false;
            state.isSuccess = false;
            state.message = "";
        },
        clearSelectedUser: (state) => {
            state.selectedUser = null;
        }
    },
    extraReducers: (builder) => {
        builder
            .addCase(fetchUsers.pending, (state) => {
                state.isLoading = true;
                state.isError = false;
                state.message = "";
            })
            .addCase(fetchUsers.fulfilled, (state, action) => {
                state.isLoading = false;
                state.users = Array.isArray(action.payload)
                    ? action.payload
                    : [];
            })
            .addCase(fetchUsers.rejected, (state, action) => {
                state.isLoading = false;
                state.isError = true;
                state.message = action.payload;
            })

            .addCase(fetchUserById.pending, (state) => {
                state.isLoading = true;
                state.isError = false;
                state.selectedUser = null;
                state.message = "";
            })
            .addCase(fetchUserById.fulfilled, (state, action) => {
                state.isLoading = false;
                state.selectedUser = action.payload;
            })
            .addCase(fetchUserById.rejected, (state, action) => {
                state.isLoading = false;
                state.isError = true;
                state.message = action.payload;
            })

            .addCase(createUser.pending, (state) => {
                state.isCreating = true;
                state.isError = false;
                state.isSuccess = false;
                state.message = "";
            })
            .addCase(createUser.fulfilled, (state, action) => {
                state.isCreating = false;
                state.isSuccess = true;

                if (action.payload) {
                    state.users.unshift(action.payload);
                }

                state.message = "Employee created successfully.";
            })
            .addCase(createUser.rejected, (state, action) => {
                state.isCreating = false;
                state.isError = true;
                state.message = action.payload;
            })

            .addCase(updateUser.pending, (state) => {
                state.isUpdating = true;
                state.isError = false;
                state.isSuccess = false;
                state.message = "";
            })
            .addCase(updateUser.fulfilled, (state, action) => {
                state.isUpdating = false;
                state.isSuccess = true;

                const updatedUser = action.payload;

                if (updatedUser?._id) {
                    const index = state.users.findIndex(
                        (user) => user._id === updatedUser._id
                    );

                    if (index !== -1) {
                        state.users[index] = updatedUser;
                    }

                    state.selectedUser = updatedUser;
                }

                state.message = "Employee updated successfully.";
            })
            .addCase(updateUser.rejected, (state, action) => {
                state.isUpdating = false;
                state.isError = true;
                state.message = action.payload;
            })

            .addCase(deleteUser.pending, (state) => {
                state.isDeleting = true;
                state.isError = false;
                state.message = "";
            })
            .addCase(deleteUser.fulfilled, (state, action) => {
                state.isDeleting = false;
                state.isSuccess = true;
                state.users = state.users.filter(
                    (user) => user._id !== action.payload
                );
                state.message = "Employee deleted successfully.";
            })
            .addCase(deleteUser.rejected, (state, action) => {
                state.isDeleting = false;
                state.isError = true;
                state.message = action.payload;
            });
    }
});

export const {
    resetUserStatus,
    clearSelectedUser
} = userSlice.actions;

export default userSlice.reducer;
