import { configureStore } from '@reduxjs/toolkit';
import authReducer      from './slices/authSlice';
import dashboardReducer from './slices/dashboardSlice';
import leadReducer      from './slices/leadSlice';
import reportReducer    from './slices/reportSlice';

export const store = configureStore({
  reducer: { auth: authReducer, dashboard: dashboardReducer, leads: leadReducer, reports: reportReducer },
  devTools: import.meta.env.DEV,
});
