import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import api from "../api/axios";

export const fetchActivities = createAsyncThunk(
  "activities/fetchActivities",
  async (params = {}, { rejectWithValue }) => {
    try {
      const { data } = await api.get("/activities", { params });
      return data;
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

export const fetchFollowUps = createAsyncThunk(
  "activities/fetchFollowUps",
  async (_, { rejectWithValue }) => {
    try {
      const { data } = await api.get("/activities/follow-ups");
      return data;
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

export const fetchTimeline = createAsyncThunk(
  "activities/fetchTimeline",
  async ({ relatedModel, relatedId }, { rejectWithValue }) => {
    try {
      const { data } = await api.get("/activities/timeline", {
        params: { relatedModel, relatedId },
      });
      return data.activities;
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

export const createActivity = createAsyncThunk(
  "activities/createActivity",
  async (payload, { rejectWithValue }) => {
    try {
      const { data } = await api.post("/activities", payload);
      return data;
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

export const completeActivity = createAsyncThunk(
  "activities/completeActivity",
  async ({ id, ...payload }, { rejectWithValue }) => {
    try {
      const { data } = await api.patch(`/activities/${id}/complete`, payload);
      return data;
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

const initialState = {
  items: [],
  total: 0,
  page: 1,
  pages: 1,
  followUps: { overdue: [], dueToday: [], upcoming: [] },
  timeline: [],
  loading: false,
  error: null,
};

const activitiesSlice = createSlice({
  name: "activities",
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchActivities.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchActivities.fulfilled, (state, action) => {
        state.loading = false;
        state.items = action.payload.items;
        state.total = action.payload.total;
        state.page = action.payload.page;
        state.pages = action.payload.pages;
      })
      .addCase(fetchActivities.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(fetchFollowUps.fulfilled, (state, action) => {
        state.followUps = {
          overdue: action.payload.overdue,
          dueToday: action.payload.dueToday,
          upcoming: action.payload.upcoming,
        };
      })
      .addCase(fetchTimeline.fulfilled, (state, action) => {
        state.timeline = action.payload;
      });
  },
});

export default activitiesSlice.reducer;
