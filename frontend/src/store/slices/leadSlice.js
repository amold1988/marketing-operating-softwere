import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { leadsAPI } from '../../services/api';

export const fetchLeads = createAsyncThunk('leads/fetchAll', async (params, { rejectWithValue }) => {
  try { const { data } = await leadsAPI.getAll(params); return data; }
  catch (e) { return rejectWithValue(e.message); }
});

export const fetchLead = createAsyncThunk('leads/fetchOne', async (id, { rejectWithValue }) => {
  try { const { data } = await leadsAPI.getById(id); return data.data; }
  catch (e) { return rejectWithValue(e.message); }
});

export const fetchLeadStats = createAsyncThunk('leads/stats', async (params, { rejectWithValue }) => {
  try { const { data } = await leadsAPI.getStats(params); return data.data; }
  catch (e) { return rejectWithValue(e.message); }
});

export const createLead = createAsyncThunk('leads/create', async (payload, { rejectWithValue }) => {
  try { const { data } = await leadsAPI.create(payload); return data; }
  catch (e) { return rejectWithValue(e.message); }
});

export const updateLead = createAsyncThunk('leads/update', async ({ id, data: payload }, { rejectWithValue }) => {
  try { const { data } = await leadsAPI.update(id, payload); return data.data.lead; }
  catch (e) { return rejectWithValue(e.message); }
});

export const deleteLead = createAsyncThunk('leads/delete', async (id, { rejectWithValue }) => {
  try { await leadsAPI.delete(id); return id; }
  catch (e) { return rejectWithValue(e.message); }
});

export const assignLead = createAsyncThunk('leads/assign', async ({ id, data: payload }, { rejectWithValue }) => {
  try { const { data } = await leadsAPI.assign(id, payload); return data.data.lead; }
  catch (e) { return rejectWithValue(e.message); }
});

export const convertLead = createAsyncThunk('leads/convert', async ({ id, data: payload }, { rejectWithValue }) => {
  try { const { data } = await leadsAPI.convert(id, payload); return data.data.lead; }
  catch (e) { return rejectWithValue(e.message); }
});

const leadSlice = createSlice({
  name: 'leads',
  initialState: {
    leads: [], total: 0, pages: 0, currentPage: 1,
    currentLead: null, stats: null,
    loading: false, saving: false, error: null,
    filters: { page: 1, limit: 25, status: '', source: '', channel: '', search: '', priority: '', sortBy: 'enquiryDate', sortOrder: 'desc' },
  },
  reducers: {
    setFilters(state, { payload }) { state.filters = { ...state.filters, ...payload, page: 1 }; },
    setPage(state, { payload })    { state.filters.page = payload; },
    clearCurrentLead(state)        { state.currentLead = null; },
    clearError(state)              { state.error = null; },
  },
  extraReducers: b => {
    b
    .addCase(fetchLeads.pending,    s => { s.loading = true; s.error = null; })
    .addCase(fetchLeads.fulfilled,  (s,a) => {
      s.loading = false;
      s.leads   = a.payload.data;
      s.total   = a.payload.pagination.total;
      s.pages   = a.payload.pagination.pages;
    })
    .addCase(fetchLeads.rejected,   (s,a) => { s.loading = false; s.error = a.payload; })

    .addCase(fetchLead.fulfilled,   (s,a) => { s.currentLead = a.payload; })
    .addCase(fetchLeadStats.fulfilled,(s,a)=> { s.stats = a.payload; })

    .addCase(createLead.pending,    s => { s.saving = true; })
    .addCase(createLead.fulfilled,  s => { s.saving = false; })
    .addCase(createLead.rejected,   (s,a) => { s.saving = false; s.error = a.payload; })

    .addCase(updateLead.fulfilled,  (s,a) => {
      s.saving = false;
      const idx = s.leads.findIndex(l => l._id === a.payload._id);
      if (idx !== -1) s.leads[idx] = a.payload;
      if (s.currentLead?.lead?._id === a.payload._id) s.currentLead.lead = a.payload;
    })
    .addCase(deleteLead.fulfilled,  (s,a) => { s.leads = s.leads.filter(l => l._id !== a.payload); s.total--; })
    .addCase(assignLead.fulfilled,  (s,a) => {
      const idx = s.leads.findIndex(l => l._id === a.payload._id);
      if (idx !== -1) s.leads[idx] = a.payload;
    })
    .addCase(convertLead.fulfilled, (s,a) => {
      const idx = s.leads.findIndex(l => l._id === a.payload._id);
      if (idx !== -1) s.leads[idx] = a.payload;
    });
  },
});

export const { setFilters, setPage, clearCurrentLead, clearError } = leadSlice.actions;
export default leadSlice.reducer;
