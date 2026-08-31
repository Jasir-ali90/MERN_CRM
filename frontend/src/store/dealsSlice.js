import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import api from "../api/axios";

export const fetchDeals = createAsyncThunk(
  "deals/fetchDeals",
  async (params = {}, { rejectWithValue }) => {
    try {
      const { data } = await api.get("/deals", { params });
      return data;
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

export const fetchDeal = createAsyncThunk(
  "deals/fetchDeal",
  async (id, { rejectWithValue }) => {
    try {
      const { data } = await api.get(`/deals/${id}`);
      return data.deal;
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

export const saveDeal = createAsyncThunk(
  "deals/saveDeal",
  async ({ id, ...payload }, { rejectWithValue }) => {
    try {
      const { data } = id
        ? await api.put(`/deals/${id}`, payload)
        : await api.post("/deals", payload);
      return data;
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

export const changeDealStage = createAsyncThunk(
  "deals/changeStage",
  async ({ id, stage, lostReason, actualCloseDate }, { rejectWithValue }) => {
    try {
      const { data } = await api.patch(`/deals/${id}/stage`, {
        stage, lostReason, actualCloseDate,
      });
      return data;
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

export const STAGES = [
  "New Opportunity",
  "Qualified",
  "Proposal Sent",
  "Negotiation",
  "Won",
  "Lost",
];

const initialState = {
  items: [],
  total: 0,
  page: 1,
  pages: 1,
  current: null,
  filters: {
    search: "", stage: "", owner: "", minValue: "", maxValue: "",
    closeFrom: "", closeTo: "", page: 1, limit: 10, sortBy: "createdAt", order: "desc",
  },
  loading: false,
  error: null,
};

const dealsSlice = createSlice({
  name: "deals",
  initialState,
  reducers: {
    setDealFilters(state, action) {
      state.filters = { ...state.filters, ...action.payload };
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchDeals.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchDeals.fulfilled, (state, action) => {
        state.loading = false;
        state.items = action.payload.items;
        state.total = action.payload.total;
        state.page = action.payload.page;
        state.pages = action.payload.pages;
      })
      .addCase(fetchDeals.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(fetchDeal.fulfilled, (state, action) => {
        state.current = action.payload;
      });
  },
});

export const { setDealFilters } = dealsSlice.actions;
export default dealsSlice.reducer;
