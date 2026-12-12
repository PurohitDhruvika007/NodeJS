
import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import tableService from "../../services/tableService";

const getError = (error) =>
    error.response?.data?.message || error.message || "Something went wrong";

const getTable = (response) =>
    response?.table || response?.data?.table || response?.data || response;

const getTables = (response) => {
    if (Array.isArray(response)) return response;
    if (Array.isArray(response?.tables)) return response.tables;
    if (Array.isArray(response?.data?.tables)) return response.data.tables;
    if (Array.isArray(response?.data)) return response.data;
    return [];
};

const fetchTables = createAsyncThunk(
    "tables/fetchTables",
    async (params = {}, thunkAPI) => {
        try {
            return await tableService.getTables(params);
        } catch (error) {
            return thunkAPI.rejectWithValue(getError(error));
        }
    }
);

const fetchTableById = createAsyncThunk(
    "tables/fetchTableById",
    async (id, thunkAPI) => {
        try {
            return await tableService.getTableById(id);
        } catch (error) {
            return thunkAPI.rejectWithValue(getError(error));
        }
    }
);

const createTable = createAsyncThunk(
    "tables/createTable",
    async (tableData, thunkAPI) => {
        try {
            return await tableService.createTable(tableData);
        } catch (error) {
            return thunkAPI.rejectWithValue(getError(error));
        }
    }
);

const updateTable = createAsyncThunk(
    "tables/updateTable",
    async ({ id, tableData }, thunkAPI) => {
        try {
            return await tableService.updateTable(id, tableData);
        } catch (error) {
            return thunkAPI.rejectWithValue(getError(error));
        }
    }
);

const updateTableStatus = createAsyncThunk(
    "tables/updateTableStatus",
    async ({ id, status }, thunkAPI) => {
        try {
            return await tableService.updateTableStatus(id, status);
        } catch (error) {
            return thunkAPI.rejectWithValue(getError(error));
        }
    }
);

const deleteTable = createAsyncThunk(
    "tables/deleteTable",
    async (id, thunkAPI) => {
        try {
            const response = await tableService.deleteTable(id);
            return { id, response };
        } catch (error) {
            return thunkAPI.rejectWithValue(getError(error));
        }
    }
);

const initialState = {
    tables: [],
    selectedTable: null,
    isLoading: false,
    isError: false,
    isSuccess: false,
    message: ""
};

const tableSlice = createSlice({
    name: "tables",
    initialState,
    reducers: {
        resetTableStatus: (state) => {
            state.isError = false;
            state.isSuccess = false;
            state.message = "";
        },
        clearSelectedTable: (state) => {
            state.selectedTable = null;
        }
    },
    extraReducers: (builder) => {
        builder
            .addCase(fetchTables.pending, (state) => {
                state.isLoading = true;
                state.isError = false;
                state.message = "";
            })
            .addCase(fetchTables.fulfilled, (state, action) => {
                state.isLoading = false;
                state.tables = getTables(action.payload);
            })
            .addCase(fetchTables.rejected, (state, action) => {
                state.isLoading = false;
                state.isError = true;
                state.message = action.payload;
            })

            .addCase(fetchTableById.pending, (state) => {
                state.isLoading = true;
                state.isError = false;
                state.selectedTable = null;
            })
            .addCase(fetchTableById.fulfilled, (state, action) => {
                state.isLoading = false;
                state.selectedTable = getTable(action.payload);
            })
            .addCase(fetchTableById.rejected, (state, action) => {
                state.isLoading = false;
                state.isError = true;
                state.message = action.payload;
            })

            .addCase(createTable.pending, (state) => {
                state.isLoading = true;
                state.isError = false;
                state.isSuccess = false;
            })
            .addCase(createTable.fulfilled, (state, action) => {
                state.isLoading = false;
                state.isSuccess = true;
                state.message = action.payload?.message || "Table created successfully";

                const table = getTable(action.payload);
                if (table?._id) state.tables.push(table);
            })
            .addCase(createTable.rejected, (state, action) => {
                state.isLoading = false;
                state.isError = true;
                state.message = action.payload;
            })

            .addCase(updateTable.pending, (state) => {
                state.isLoading = true;
                state.isError = false;
                state.isSuccess = false;
            })
            .addCase(updateTable.fulfilled, (state, action) => {
                state.isLoading = false;
                state.isSuccess = true;
                state.message = action.payload?.message || "Table updated successfully";

                const table = getTable(action.payload);
                if (!table?._id) return;

                state.tables = state.tables.map((item) =>
                    item._id === table._id ? table : item
                );

                if (state.selectedTable?._id === table._id) {
                    state.selectedTable = table;
                }
            })
            .addCase(updateTable.rejected, (state, action) => {
                state.isLoading = false;
                state.isError = true;
                state.message = action.payload;
            })

            .addCase(updateTableStatus.pending, (state) => {
                state.isLoading = true;
                state.isError = false;
                state.isSuccess = false;
            })
            .addCase(updateTableStatus.fulfilled, (state, action) => {
                state.isLoading = false;
                state.isSuccess = true;
                state.message = action.payload?.message || "Table status updated";

                const table = getTable(action.payload);
                if (!table?._id) return;

                state.tables = state.tables.map((item) =>
                    item._id === table._id ? table : item
                );

                if (state.selectedTable?._id === table._id) {
                    state.selectedTable = table;
                }
            })
            .addCase(updateTableStatus.rejected, (state, action) => {
                state.isLoading = false;
                state.isError = true;
                state.message = action.payload;
            })

            .addCase(deleteTable.pending, (state) => {
                state.isLoading = true;
                state.isError = false;
                state.isSuccess = false;
            })
            .addCase(deleteTable.fulfilled, (state, action) => {
                state.isLoading = false;
                state.isSuccess = true;
                state.message =
                    action.payload.response?.message || "Table deactivated successfully";

                state.tables = state.tables.filter(
                    (table) => table._id !== action.payload.id
                );

                if (state.selectedTable?._id === action.payload.id) {
                    state.selectedTable = null;
                }
            })
            .addCase(deleteTable.rejected, (state, action) => {
                state.isLoading = false;
                state.isError = true;
                state.message = action.payload;
            });
    }
});

export {
    fetchTables,
    fetchTableById,
    createTable,
    updateTable,
    updateTableStatus,
    deleteTable
};

export const { resetTableStatus, clearSelectedTable } = tableSlice.actions;

export default tableSlice.reducer;
