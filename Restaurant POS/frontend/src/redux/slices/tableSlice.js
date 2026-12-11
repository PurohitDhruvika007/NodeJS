
import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import tableService from "../../services/tableService";

const initialState = {
    tables: [],
    selectedTable: null,
    isLoading: false,
    isError: false,
    isSuccess: false,
    message: ""
};

// Fetch all active tables
export const fetchTables = createAsyncThunk(
    "tables/fetchTables",
    async (params = {}, thunkAPI) => {
        try {
            return await tableService.getTables(params);
        } catch (error) {
            return thunkAPI.rejectWithValue(
                error.response?.data?.message || error.message
            );
        }
    }
);

// Fetch one table
export const fetchTableById = createAsyncThunk(
    "tables/fetchTableById",
    async (id, thunkAPI) => {
        try {
            return await tableService.getTableById(id);
        } catch (error) {
            return thunkAPI.rejectWithValue(
                error.response?.data?.message || error.message
            );
        }
    }
);

// Create table
export const createTable = createAsyncThunk(
    "tables/createTable",
    async (tableData, thunkAPI) => {
        try {
            return await tableService.createTable(tableData);
        } catch (error) {
            return thunkAPI.rejectWithValue(
                error.response?.data?.message || error.message
            );
        }
    }
);

// Update table details
export const updateTable = createAsyncThunk(
    "tables/updateTable",
    async ({ id, tableData }, thunkAPI) => {
        try {
            return await tableService.updateTable(id, tableData);
        } catch (error) {
            return thunkAPI.rejectWithValue(
                error.response?.data?.message || error.message
            );
        }
    }
);

// Update table status
export const updateTableStatus = createAsyncThunk(
    "tables/updateTableStatus",
    async ({ id, status }, thunkAPI) => {
        try {
            return await tableService.updateTableStatus(id, status);
        } catch (error) {
            return thunkAPI.rejectWithValue(
                error.response?.data?.message || error.message
            );
        }
    }
);

// Delete (deactivate) table
export const deleteTable = createAsyncThunk(
    "tables/deleteTable",
    async (id, thunkAPI) => {
        try {
            const response = await tableService.deleteTable(id);
            return { id, ...response };
        } catch (error) {
            return thunkAPI.rejectWithValue(
                error.response?.data?.message || error.message
            );
        }
    }
);

const tableSlice = createSlice({
    name: "tables",
    initialState,
    reducers: {
        resetTableStatus: (state) => {
            state.isLoading = false;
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

            // Fetch tables
            .addCase(fetchTables.pending, (state) => {
                state.isLoading = true;
                state.isError = false;
                state.message = "";
            })
            .addCase(fetchTables.fulfilled, (state, action) => {
                state.isLoading = false;
                state.tables = action.payload.tables || [];
            })
            .addCase(fetchTables.rejected, (state, action) => {
                state.isLoading = false;
                state.isError = true;
                state.message = action.payload;
            })

            // Fetch table by ID
            .addCase(fetchTableById.pending, (state) => {
                state.isLoading = true;
                state.isError = false;
                state.selectedTable = null;
            })
            .addCase(fetchTableById.fulfilled, (state, action) => {
                state.isLoading = false;
                state.selectedTable = action.payload.table;
            })
            .addCase(fetchTableById.rejected, (state, action) => {
                state.isLoading = false;
                state.isError = true;
                state.message = action.payload;
            })

            // Create table
            .addCase(createTable.pending, (state) => {
                state.isLoading = true;
                state.isError = false;
                state.isSuccess = false;
                state.message = "";
            })
            .addCase(createTable.fulfilled, (state, action) => {
                state.isLoading = false;
                state.isSuccess = true;
                state.message = action.payload.message;
                state.tables.push(action.payload.table);
            })
            .addCase(createTable.rejected, (state, action) => {
                state.isLoading = false;
                state.isError = true;
                state.message = action.payload;
            })

            // Update table
            .addCase(updateTable.pending, (state) => {
                state.isLoading = true;
                state.isError = false;
                state.isSuccess = false;
                state.message = "";
            })
            .addCase(updateTable.fulfilled, (state, action) => {
                state.isLoading = false;
                state.isSuccess = true;
                state.message = action.payload.message;

                const updatedTable = action.payload.table;

                state.tables = state.tables.map((table) =>
                    table._id === updatedTable._id ? updatedTable : table
                );

                if (state.selectedTable?._id === updatedTable._id) {
                    state.selectedTable = updatedTable;
                }
            })
            .addCase(updateTable.rejected, (state, action) => {
                state.isLoading = false;
                state.isError = true;
                state.message = action.payload;
            })

            // Update table status
            .addCase(updateTableStatus.pending, (state) => {
                state.isLoading = true;
                state.isError = false;
                state.isSuccess = false;
                state.message = "";
            })
            .addCase(updateTableStatus.fulfilled, (state, action) => {
                state.isLoading = false;
                state.isSuccess = true;
                state.message = action.payload.message;

                const updatedTable = action.payload.table;

                state.tables = state.tables.map((table) =>
                    table._id === updatedTable._id ? updatedTable : table
                );

                if (state.selectedTable?._id === updatedTable._id) {
                    state.selectedTable = updatedTable;
                }
            })
            .addCase(updateTableStatus.rejected, (state, action) => {
                state.isLoading = false;
                state.isError = true;
                state.message = action.payload;
            })

            // Delete table
            .addCase(deleteTable.pending, (state) => {
                state.isLoading = true;
                state.isError = false;
                state.isSuccess = false;
                state.message = "";
            })
            .addCase(deleteTable.fulfilled, (state, action) => {
                state.isLoading = false;
                state.isSuccess = true;
                state.message = action.payload.message;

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

export const { resetTableStatus, clearSelectedTable } = tableSlice.actions;

export default tableSlice.reducer;
