import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import api from "../api/axios";

export const fetchContacts = createAsyncThunk(
  "contacts/fetchContacts",
  async (params = {}, { rejectWithValue }) => {
    try {
      const { data } = await api.get("/contacts", { params });
      return data;
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

export const fetchContact = createAsyncThunk(
  "contacts/fetchContact",
  async (id, { rejectWithValue }) => {
    try {
      const { data } = await api.get(`/contacts/${id}`);
      return data.contact;
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

export const saveContact = createAsyncThunk(
  "contacts/saveContact",
  async ({ id, ...payload }, { rejectWithValue }) => {
    try {
      const { data } = id
        ? await api.put(`/contacts/${id}`, payload)
        : await api.post("/contacts", payload);
      return data;
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

export const setContactArchived = createAsyncThunk(
  "contacts/setArchived",
  async ({ id, archived }, { rejectWithValue }) => {
    try {
      const { data } = await api.patch(`/contacts/${id}/${archived ? "archive" : "restore"}`);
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
  // Filters are kept in the store so they survive navigation to detail pages
  filters: { search: "", page: 1, limit: 10, sortBy: "createdAt", order: "desc", archived: "false" },
  loading: false,
  error: null,
};

const contactsSlice = createSlice({
  name: "contacts",
  initialState,
  reducers: {
    setContactFilters(state, action) {
      state.filters = { ...state.filters, ...action.payload };
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchContacts.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchContacts.fulfilled, (state, action) => {
        state.loading = false;
        state.items = action.payload.items;
        state.total = action.payload.total;
        state.page = action.payload.page;
        state.pages = action.payload.pages;
      })
      .addCase(fetchContacts.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(fetchContact.fulfilled, (state, action) => {
        state.current = action.payload;
      });
  },
});

export const { setContactFilters } = contactsSlice.actions;
export default contactsSlice.reducer;
