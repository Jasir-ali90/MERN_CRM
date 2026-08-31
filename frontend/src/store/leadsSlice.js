import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import api from "../api/axios";

export const fetchLeads = createAsyncThunk(
  "leads/fetchLeads",
  async (params = {}, { rejectWithValue }) => {
    try {
      const { data } = await api.get("/leads", { params });
      return data;
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

export const fetchLead = createAsyncThunk(
  "leads/fetchLead",
  async (id, { rejectWithValue }) => {
    try {
      const { data } = await api.get(`/leads/${id}`);
      return data.lead;
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

export const saveLead = createAsyncThunk(
  "leads/saveLead",
  async ({ id, ...payload }, { rejectWithValue }) => {
    try {
      const { data } = id
        ? await api.put(`/leads/${id}`, payload)
        : await api.post("/leads", payload);
      return data;
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

export const assignLead = createAsyncThunk(
  "leads/assignLead",
  async ({ id, assignedTo }, { rejectWithValue }) => {
    try {
      const { data } = await api.patch(`/leads/${id}/assign`, { assignedTo });
      return data;
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

export const convertLead = createAsyncThunk(
  "leads/convertLead",
  async (id, { rejectWithValue }) => {
    try {
      const { data } = await api.post(`/leads/${id}/convert`);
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
  current: null,
  filters: {
    search: "", status: "", source: "", priority: "", assignedTo: "",
    page: 1, limit: 10, sortBy: "createdAt", order: "desc",
  },
  loading: false,
  error: null,
};

const leadsSlice = createSlice({
  name: "leads",
  initialState,
  reducers: {
    setLeadFilters(state, action) {
      state.filters = { ...state.filters, ...action.payload };
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchLeads.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchLeads.fulfilled, (state, action) => {
        state.loading = false;
        state.items = action.payload.items;
        state.total = action.payload.total;
        state.page = action.payload.page;
        state.pages = action.payload.pages;
      })
      .addCase(fetchLeads.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(fetchLead.fulfilled, (state, action) => {
        state.current = action.payload;
      });
  },
});

export const { setLeadFilters } = leadsSlice.actions;
export default leadsSlice.reducer;
