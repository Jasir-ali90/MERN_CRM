import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import api from "../api/axios";

export const fetchDashboard = createAsyncThunk(
  "dashboard/fetchDashboard",
  async (params = {}, { rejectWithValue }) => {
    try {
      const { data } = await api.get("/dashboard", { params });
      return data;
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

export const fetchReports = createAsyncThunk(
  "dashboard/fetchReports",
  async (params = {}, { rejectWithValue }) => {
    try {
      const { data } = await api.get("/reports", { params });
      return data;
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

const dashboardSlice = createSlice({
  name: "dashboard",
  initialState: {
    summary: null,
    leadsByStatus: [],
    leadsBySource: [],
    dealsByStage: [],
    monthlyWonRevenue: [],
    activityByUser: [],
    loading: false,
    error: null,
  },
  reducers: {},
  extraReducers: (builder) => {
    const onData = (state, action) => {
      state.loading = false;
      state.summary = action.payload.summary;
      state.leadsByStatus = action.payload.leadsByStatus;
      state.leadsBySource = action.payload.leadsBySource;
      state.dealsByStage = action.payload.dealsByStage;
      state.monthlyWonRevenue = action.payload.monthlyWonRevenue;
      state.activityByUser = action.payload.activityByUser;
    };
    builder
      .addCase(fetchDashboard.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchDashboard.fulfilled, onData)
      .addCase(fetchDashboard.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(fetchReports.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchReports.fulfilled, onData)
      .addCase(fetchReports.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });
  },
});

export default dashboardSlice.reducer;
