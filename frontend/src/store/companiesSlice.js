import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import api from "../api/axios";

export const fetchCompanies = createAsyncThunk(
  "companies/fetchCompanies",
  async (params = {}, { rejectWithValue }) => {
    try {
      const { data } = await api.get("/companies", { params });
      return data;
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

export const saveCompany = createAsyncThunk(
  "companies/saveCompany",
  async ({ id, ...payload }, { rejectWithValue }) => {
    try {
      const { data } = id
        ? await api.put(`/companies/${id}`, payload)
        : await api.post("/companies", payload);
      return data;
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

export const setCompanyArchived = createAsyncThunk(
  "companies/setArchived",
  async ({ id, archived }, { rejectWithValue }) => {
    try {
      const { data } = await api.patch(`/companies/${id}/${archived ? "archive" : "restore"}`);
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
  filters: { search: "", page: 1, limit: 10, archived: "false" },
  loading: false,
  error: null,
};

const companiesSlice = createSlice({
  name: "companies",
  initialState,
  reducers: {
    setCompanyFilters(state, action) {
      state.filters = { ...state.filters, ...action.payload };
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchCompanies.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchCompanies.fulfilled, (state, action) => {
        state.loading = false;
        state.items = action.payload.items;
        state.total = action.payload.total;
        state.page = action.payload.page;
        state.pages = action.payload.pages;
      })
      .addCase(fetchCompanies.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });
  },
});

export const { setCompanyFilters } = companiesSlice.actions;
export default companiesSlice.reducer;
