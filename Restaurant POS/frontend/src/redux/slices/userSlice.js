
import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import userService from "../../services/userService";

const normalizeRole = (role) => {
    if (typeof role !== "string") return role;

    const roles = {
        manager: "Manager",
        employee: "Employee",
        kitchen: "Kitchen"
    };

    return roles[role.trim().toLowerCase()] || role.trim();
};

const getErrorMessage = (error) => {
    const data = error.response?.data;

    console.error("USER API ERROR:", data || error);

    if (Array.isArray(data?.errors)) {
        return data.errors
            .map((item) => item.message || item.msg)
            .filter(Boolean)
            .join(", ");
    }

    if (data?.errors && typeof data.errors === "object") {
        return Object.values(data.errors)
            .map((item) =>
                typeof item === "string" ? item : item.message
            )
            .filter(Boolean)
            .join(", ");
    }

    return (
        data?.message ||
        data?.error ||
        error.message ||
        "Something went wrong."
    );
};

const getUsersData = (response) => {
    const data = response?.data || response;

    if (Array.isArray(data)) {
        return {
            users: data,
            totalUsers: data.length,
            currentPage: 1,
            totalPages: 1
        };
    }

    return {
        users: data?.users || data?.data || [],
        totalUsers: data?.totalUsers ?? data?.total ?? 0,
        currentPage: data?.currentPage || data?.page || 1,
        totalPages: data?.totalPages || 1
    };
};

const getUserData = (response) => {
    const data = response?.data || response;
    return data?.user || data?.data || data;
};

// Fetch all users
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

// Fetch single user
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

// Create user
export const createUser = createAsyncThunk(
    "users/createUser",
    async (userData, thunkAPI) => {
        try {
            const updatedData = {
                ...userData,
                role: normalizeRole(userData.role)
            };

            const response = await userService.createUser(updatedData);
            return getUserData(response);
        } catch (error) {
            return thunkAPI.rejectWithValue(getErrorMessage(error));
        }
    }
);

// Update user
export const updateUser = createAsyncThunk(
    "users/updateUser",
    async ({ id, userData }, thunkAPI) => {
        try {
            const updatedData = {
                ...userData,
                ...(userData.role && {
                    role: normalizeRole(userData.role)
                })
            };

            const response = await userService.updateUser(
                id,
                updatedData
            );

            return getUserData(response);
        } catch (error) {
            console.error(
                "UPDATE USER ERROR:",
                error.response?.data || error
            );

            return thunkAPI.rejectWithValue(getErrorMessage(error));
        }
    }
);

// Update user active status
export const updateUserStatus = createAsyncThunk(
    "users/updateUserStatus",
    async ({ id, isActive }, thunkAPI) => {
        try {
            const response = await userService.updateUserStatus(
                id,
                isActive
            );

            return {
                id,
                isActive,
                ...getUserData(response)
            };
        } catch (error) {
            return thunkAPI.rejectWithValue(getErrorMessage(error));
        }
    }
);

// Delete user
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

    totalUsers: 0,
    currentPage: 1,
    totalPages: 1,

    isLoading: false,
    isCreating: false,
    isUpdating: false,
    isDeleting: false,
    isStatusUpdating: false,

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
            state.isStatusUpdating = false;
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

            // Fetch users
            .addCase(fetchUsers.pending, (state) => {
                state.isLoading = true;
                state.isError = false;
                state.message = "";
            })
            .addCase(fetchUsers.fulfilled, (state, action) => {
                state.isLoading = false;
                state.users = action.payload.users;
                state.totalUsers = action.payload.totalUsers;
                state.currentPage = action.payload.currentPage;
                state.totalPages = action.payload.totalPages;
            })
            .addCase(fetchUsers.rejected, (state, action) => {
                state.isLoading = false;
                state.isError = true;
                state.message = action.payload;
            })

            // Fetch single user
            .addCase(fetchUserById.pending, (state) => {
                state.isLoading = true;
                state.isError = false;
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

            // Create user
            .addCase(createUser.pending, (state) => {
                state.isCreating = true;
                state.isError = false;
                state.isSuccess = false;
                state.message = "";
            })
            .addCase(createUser.fulfilled, (state, action) => {
                state.isCreating = false;
                state.isSuccess = true;
                state.message = "User created successfully.";

                if (action.payload) {
                    state.users.unshift(action.payload);
                    state.totalUsers += 1;
                }
            })
            .addCase(createUser.rejected, (state, action) => {
                state.isCreating = false;
                state.isError = true;
                state.message = action.payload;
            })

            // Update user
            .addCase(updateUser.pending, (state) => {
                state.isUpdating = true;
                state.isError = false;
                state.isSuccess = false;
                state.message = "";
            })
            .addCase(updateUser.fulfilled, (state, action) => {
                state.isUpdating = false;
                state.isSuccess = true;
                state.message = "User updated successfully.";

                const updatedUser = action.payload;

                if (updatedUser?._id) {
                    state.users = state.users.map((user) =>
                        user._id === updatedUser._id
                            ? { ...user, ...updatedUser }
                            : user
                    );

                    if (state.selectedUser?._id === updatedUser._id) {
                        state.selectedUser = {
                            ...state.selectedUser,
                            ...updatedUser
                        };
                    }
                }
            })
            .addCase(updateUser.rejected, (state, action) => {
                state.isUpdating = false;
                state.isError = true;
                state.message =
                    action.payload || "Unable to update user.";
            })

            // Update user status
            .addCase(updateUserStatus.pending, (state) => {
                state.isStatusUpdating = true;
                state.isError = false;
                state.message = "";
            })
            .addCase(updateUserStatus.fulfilled, (state, action) => {
                state.isStatusUpdating = false;

                const { id, isActive } = action.payload;

                state.users = state.users.map((user) =>
                    user._id === id
                        ? { ...user, isActive }
                        : user
                );

                if (state.selectedUser?._id === id) {
                    state.selectedUser = {
                        ...state.selectedUser,
                        isActive
                    };
                }

                state.isSuccess = true;
                state.message = "User status updated successfully.";
            })
            .addCase(updateUserStatus.rejected, (state, action) => {
                state.isStatusUpdating = false;
                state.isError = true;
                state.message = action.payload;
            })

            // Delete user
            .addCase(deleteUser.pending, (state) => {
                state.isDeleting = true;
                state.isError = false;
                state.message = "";
            })
            .addCase(deleteUser.fulfilled, (state, action) => {
                state.isDeleting = false;
                state.isSuccess = true;
                state.message = "User deleted successfully.";

                state.users = state.users.filter(
                    (user) => user._id !== action.payload
                );

                state.totalUsers = Math.max(
                    0,
                    state.totalUsers - 1
                );

                if (state.selectedUser?._id === action.payload) {
                    state.selectedUser = null;
                }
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
