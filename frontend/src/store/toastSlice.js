import { createSlice } from "@reduxjs/toolkit";

let nextId = 1;

const toastSlice = createSlice({
  name: "toast",
  initialState: { toasts: [] },
  reducers: {
    pushToast(state, action) {
      const { type = "success", message } = action.payload;
      state.toasts.push({ id: nextId++, type, message });
    },
    dismissToast(state, action) {
      state.toasts = state.toasts.filter((t) => t.id !== action.payload);
    },
  },
});

export const { pushToast, dismissToast } = toastSlice.actions;

// Helper: show a toast (auto-dismiss handled by the Toasts component)
export const showToast = (message, type = "success") =>
  pushToast({ message, type });

export default toastSlice.reducer;
