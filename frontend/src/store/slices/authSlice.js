import { createSlice } from '@reduxjs/toolkit';

const authSlice = createSlice({
  name: 'auth',
  initialState: {
    email: null,
  },
  reducers: {
    login: (state, action) => {
      state.email = action.payload?.email || null;
    },
    logout: (state) => {
      state.email = null;
    },
    loadFromStorage: () => {},
  },
});

export const { login, logout, loadFromStorage } = authSlice.actions;
export default authSlice.reducer;
