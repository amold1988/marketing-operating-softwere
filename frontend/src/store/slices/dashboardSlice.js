
import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { dashboardAPI } from '../../services/api';

// ==================================================
// RESPONSE HELPER
// ==================================================

const getPayload = (response) => {
  return response?.data?.data ?? response?.data ?? {};
};

// ==================================================
// 1. FETCH DASHBOARD OVERVIEW
// ==================================================

export const fetchOverview = createAsyncThunk(
  'dashboard/overview',
  async (params, { rejectWithValue }) => {
    try {
      const response = await dashboardAPI.getOverview(params);
      return getPayload(response);
    } catch (err) {
      return rejectWithValue(
        err?.message || 'Unable to load dashboard overview'
      );
    }
  }
);

// ==================================================
// 2. FETCH LEAD TRENDS
// ==================================================

export const fetchLeadTrends = createAsyncThunk(
  'dashboard/trends',
  async (params, { rejectWithValue }) => {
    try {
      const response = await dashboardAPI.getLeadTrends(params);
      return getPayload(response);
    } catch (err) {
      return rejectWithValue(
        err?.message || 'Unable to load lead trends'
      );
    }
  }
);

// ==================================================
// 3. FETCH CHANNEL PERFORMANCE
// ==================================================

export const fetchChannelPerformance = createAsyncThunk(
  'dashboard/channels',
  async (params, { rejectWithValue }) => {
    try {
      const response = await dashboardAPI.getChannelPerformance(params);
      return getPayload(response);
    } catch (err) {
      return rejectWithValue(
        err?.message || 'Unable to load channel performance'
      );
    }
  }
);

// ==================================================
// 4. DASHBOARD SLICE
// ==================================================

const dashSlice = createSlice({
  name: 'dashboard',

  initialState: {
    kpis: null,
    trends: [],
    channels: [],
    loading: false,
    error: null,
    period: 'last_30_days'
  },

  reducers: {
    setPeriod(state, action) {
      state.period = action.payload;
    },

    clearDashboardError(state) {
      state.error = null;
    }
  },

  extraReducers: (builder) => {
    builder

      // Overview
      .addCase(fetchOverview.pending, (state) => {
        state.loading = true;
        state.error = null;
      })

      .addCase(fetchOverview.fulfilled, (state, action) => {
        state.loading = false;
        state.kpis = action.payload?.kpis ?? action.payload;
      })

      .addCase(fetchOverview.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || action.error.message;
      })

      // Lead Trends
      .addCase(fetchLeadTrends.pending, (state) => {
        state.error = null;
      })

      .addCase(fetchLeadTrends.fulfilled, (state, action) => {
        state.trends = action.payload?.trends ?? [];
      })

      .addCase(fetchLeadTrends.rejected, (state, action) => {
        state.error = action.payload || action.error.message;
      })

      // Channel Performance
      .addCase(fetchChannelPerformance.pending, (state) => {
        state.error = null;
      })

      .addCase(fetchChannelPerformance.fulfilled, (state, action) => {
        state.channels = action.payload?.breakdown ?? [];
      })

      .addCase(fetchChannelPerformance.rejected, (state, action) => {
        state.error = action.payload || action.error.message;
      });
  }
});

// ==================================================
// 5. EXPORTS
// ==================================================

export const {
  setPeriod,
  clearDashboardError
} = dashSlice.actions;

export default dashSlice.reducer;