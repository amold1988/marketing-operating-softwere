import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { reportsAPI } from '../../services/api';

export const fetchSummary            = createAsyncThunk('reports/summary',   async (p, { rejectWithValue }) => { try { const { data } = await reportsAPI.getSummary(p);            return data.data; } catch(e) { return rejectWithValue(e.message); } });
export const fetchChannels           = createAsyncThunk('reports/channels',  async (p, { rejectWithValue }) => { try { const { data } = await reportsAPI.getChannelPerformance(p); return data.data; } catch(e) { return rejectWithValue(e.message); } });
export const fetchCampaigns          = createAsyncThunk('reports/campaigns', async (p, { rejectWithValue }) => { try { const { data } = await reportsAPI.getCampaignPerformance(p);return data.data; } catch(e) { return rejectWithValue(e.message); } });
export const fetchMonthlyTrend       = createAsyncThunk('reports/monthly',   async (p, { rejectWithValue }) => { try { const { data } = await reportsAPI.getMonthlyTrend(p);       return data.data; } catch(e) { return rejectWithValue(e.message); } });
export const fetchLeadSources        = createAsyncThunk('reports/sources',   async (p, { rejectWithValue }) => { try { const { data } = await reportsAPI.getLeadSources(p);        return data.data; } catch(e) { return rejectWithValue(e.message); } });
export const fetchEmployeePerf       = createAsyncThunk('reports/employees', async (p, { rejectWithValue }) => { try { const { data } = await reportsAPI.getEmployeePerformance(p); return data.data; } catch(e) { return rejectWithValue(e.message); } });
export const fetchDataQuality        = createAsyncThunk('reports/quality',   async (_, { rejectWithValue }) => { try { const { data } = await reportsAPI.getDataQuality();          return data.data; } catch(e) { return rejectWithValue(e.message); } });

const reportSlice = createSlice({
  name: 'reports',
  initialState: {
    summary: null, channels: [], campaigns: [], monthly: [], sources: [], employees: [], dataQuality: null,
    loading: false, exporting: false, error: null,
    period: 'last_30_days', startDate: '', endDate: '',
  },
  reducers: {
    setPeriod(state, { payload }) { state.period = payload.period; state.startDate = payload.startDate||''; state.endDate = payload.endDate||''; },
  },
  extraReducers: b => {
    const p = (s) => { s.loading = true; s.error = null; };
    const f = (s) => { s.loading = false; };
    b
    .addCase(fetchSummary.pending,      p).addCase(fetchSummary.fulfilled,      (s,a) => { s.loading=false; s.summary=a.payload.kpis; })   .addCase(fetchSummary.rejected,      (s,a)=>{ s.loading=false; s.error=a.payload; })
    .addCase(fetchChannels.pending,     p).addCase(fetchChannels.fulfilled,     (s,a) => { s.loading=false; s.channels=a.payload.breakdown; }).addCase(fetchChannels.rejected,     f)
    .addCase(fetchCampaigns.pending,    p).addCase(fetchCampaigns.fulfilled,    (s,a) => { s.loading=false; s.campaigns=a.payload.campaigns; }).addCase(fetchCampaigns.rejected,    f)
    .addCase(fetchMonthlyTrend.pending, p).addCase(fetchMonthlyTrend.fulfilled, (s,a) => { s.loading=false; s.monthly=a.payload.trend; })    .addCase(fetchMonthlyTrend.rejected,  f)
    .addCase(fetchLeadSources.pending,  p).addCase(fetchLeadSources.fulfilled,  (s,a) => { s.loading=false; s.sources=a.payload.sources; })  .addCase(fetchLeadSources.rejected,   f)
    .addCase(fetchEmployeePerf.pending, p).addCase(fetchEmployeePerf.fulfilled, (s,a) => { s.loading=false; s.employees=a.payload.employees; }).addCase(fetchEmployeePerf.rejected, f)
    .addCase(fetchDataQuality.fulfilled,(s,a) => { s.dataQuality=a.payload.report; });
  },
});
export const { setPeriod } = reportSlice.actions;
export default reportSlice.reducer;
