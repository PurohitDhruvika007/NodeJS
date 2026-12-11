
import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";

import diningSessionService from "../../services/diningSessionService";

const getErrorMessage = (error) => {
    return (
        error.response?.data?.message ||
        error.message ||
        "Something went wrong."
    );
};

const getSession = (response) => {
    return (
        response?.session ||
        response?.diningSession ||
        response?.data?.session ||
        response?.data?.diningSession ||
        response?.data ||
        response
    );
};

const getSessions = (response) => {
    if (Array.isArray(response)) {
        return response;
    }

    if (Array.isArray(response?.sessions)) {
        return response.sessions;
    }

    if (Array.isArray(response?.diningSessions)) {
        return response.diningSessions;
    }

    if (Array.isArray(response?.data?.sessions)) {
        return response.data.sessions;
    }

    if (Array.isArray(response?.data?.diningSessions)) {
        return response.data.diningSessions;
    }

    if (Array.isArray(response?.data)) {
        return response.data;
    }

    return [];
};

export const openSession = createAsyncThunk(
    "diningSessions/openSession",
    async (sessionData, { rejectWithValue }) => {
        try {
            return await diningSessionService.openSession(sessionData);
        } catch (error) {
            return rejectWithValue(getErrorMessage(error));
        }
    }
);

export const fetchActiveSessions = createAsyncThunk(
    "diningSessions/fetchActiveSessions",
    async (_, { rejectWithValue }) => {
        try {
            return await diningSessionService.getActiveSessions();
        } catch (error) {
            return rejectWithValue(getErrorMessage(error));
        }
    }
);

export const fetchSessionById = createAsyncThunk(
    "diningSessions/fetchSessionById",
    async (id, { rejectWithValue }) => {
        try {
            return await diningSessionService.getSessionById(id);
        } catch (error) {
            return rejectWithValue(getErrorMessage(error));
        }
    }
);

export const closeSession = createAsyncThunk(
    "diningSessions/closeSession",
    async (id, { rejectWithValue }) => {
        try {
            const response = await diningSessionService.closeSession(id);

            return {
                id,
                response
            };
        } catch (error) {
            return rejectWithValue(getErrorMessage(error));
        }
    }
);

const initialState = {
    sessions: [],
    selectedSession: null,
    isLoading: false,
    isError: false,
    isSuccess: false,
    message: ""
};

const diningSessionSlice = createSlice({
    name: "diningSessions",
    initialState,
    reducers: {
        resetDiningSessionStatus: (state) => {
            state.isLoading = false;
            state.isError = false;
            state.isSuccess = false;
            state.message = "";
        },

        clearSelectedSession: (state) => {
            state.selectedSession = null;
        }
    },
    extraReducers: (builder) => {
        builder
            .addCase(openSession.pending, (state) => {
                state.isLoading = true;
                state.isError = false;
                state.isSuccess = false;
                state.message = "";
            })
            .addCase(openSession.fulfilled, (state, action) => {
                state.isLoading = false;
                state.isSuccess = true;

                const session = getSession(action.payload);

                if (session && session._id) {
                    state.sessions = [
                        session,
                        ...state.sessions.filter(
                            (item) => item._id !== session._id
                        )
                    ];

                    state.selectedSession = session;
                }

                state.message =
                    action.payload?.message ||
                    "Dining session opened successfully.";
            })
            .addCase(openSession.rejected, (state, action) => {
                state.isLoading = false;
                state.isError = true;
                state.message = action.payload;
            })

            .addCase(fetchActiveSessions.pending, (state) => {
                state.isLoading = true;
                state.isError = false;
                state.message = "";
            })
            .addCase(fetchActiveSessions.fulfilled, (state, action) => {
                state.isLoading = false;
                state.sessions = getSessions(action.payload);
            })
            .addCase(fetchActiveSessions.rejected, (state, action) => {
                state.isLoading = false;
                state.isError = true;
                state.message = action.payload;
            })

            .addCase(fetchSessionById.pending, (state) => {
                state.isLoading = true;
                state.isError = false;
                state.message = "";
            })
            .addCase(fetchSessionById.fulfilled, (state, action) => {
                state.isLoading = false;

                const session = getSession(action.payload);

                state.selectedSession = session;

                if (session && session._id) {
                    const index = state.sessions.findIndex(
                        (item) => item._id === session._id
                    );

                    if (index !== -1) {
                        state.sessions[index] = session;
                    }
                }
            })
            .addCase(fetchSessionById.rejected, (state, action) => {
                state.isLoading = false;
                state.isError = true;
                state.message = action.payload;
            })

            .addCase(closeSession.pending, (state) => {
                state.isLoading = true;
                state.isError = false;
                state.isSuccess = false;
                state.message = "";
            })
            .addCase(closeSession.fulfilled, (state, action) => {
                state.isLoading = false;
                state.isSuccess = true;

                const { id, response } = action.payload;
                const closedSession = getSession(response);

                state.sessions = state.sessions.filter(
                    (session) => session._id !== id
                );

                if (state.selectedSession?._id === id) {
                    state.selectedSession = closedSession?._id
                        ? closedSession
                        : null;
                }

                state.message =
                    response?.message ||
                    "Dining session closed successfully.";
            })
            .addCase(closeSession.rejected, (state, action) => {
                state.isLoading = false;
                state.isError = true;
                state.message = action.payload;
            });
    }
});

export const {
    resetDiningSessionStatus,
    clearSelectedSession
} = diningSessionSlice.actions;

export default diningSessionSlice.reducer;
