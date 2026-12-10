import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { dashboardAPI } from '../../services/api';

export const fetchOverview = createAsyncThunk('dashboard/overview', async (params, { rejectWithValue }) => {
  try { const { data } = await dashboardAPI.getOverview(params); return data.data; }
  catch (err) { return rejectWithValue(err.message); }
});

export const fetchLeadTrends = createAsyncThunk('dashboard/trends', async (params, { rejectWithValue }) => {
  try { const { data } = await dashboardAPI.getLeadTrends(params); return data.data; }
  catch (err) { return rejectWithValue(err.message); }
});

export const fetchChannelPerformance = createAsyncThunk('dashboard/channels', async (params, { rejectWithValue }) => {
  try { const { data } = await dashboardAPI.getChannelPerformance(params); return data.data; }
  catch (err) { return rejectWithValue(err.message); }
});

const dashSlice = createSlice({
  name: 'dashboard',
  initialState: { kpis: null, trends: [], channels: [], loading: false, error: null, period: 'last_30_days' },
  reducers: { setPeriod(state, action) { state.period = action.payload; } },
  extraReducers: (b) => {
    b.addCase(fetchOverview.pending,   (s) => { s.loading = true; })
     .addCase(fetchOverview.fulfilled, (s,a)=> { s.loading = false; s.kpis = a.payload.kpis; })
     .addCase(fetchOverview.rejected,  (s,a)=> { s.loading = false; s.error = a.payload; })
     .addCase(fetchLeadTrends.fulfilled,       (s,a)=> { s.trends = a.payload.trends; })
     .addCase(fetchChannelPerformance.fulfilled,(s,a)=> { s.channels = a.payload.breakdown; });
  },
});
export const { setPeriod } = dashSlice.actions;
export default dashSlice.reducer;
