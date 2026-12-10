import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { authAPI } from '../../services/api';

export const loginUser = createAsyncThunk('auth/login', async (creds, { rejectWithValue }) => {
  try {
    const { data } = await authAPI.login(creds);
    if (data.data?.token) localStorage.setItem('mos_token', data.data.token);
    return data.data;
  } catch(e) { return rejectWithValue(e.message || 'Login failed'); }
});

export const verifyOTP = createAsyncThunk('auth/verifyOTP', async (payload, { rejectWithValue }) => {
  try {
    const { data } = await authAPI.verifyOTP(payload);
    if (data.data?.token) localStorage.setItem('mos_token', data.data.token);
    return data.data;
  } catch(e) { return rejectWithValue(e.message || 'OTP verification failed'); }
});

export const resendOTP = createAsyncThunk('auth/resendOTP', async (payload, { rejectWithValue }) => {
  try {
    const { data } = await authAPI.resendOTP(payload);
    return data.data;
  } catch(e) { return rejectWithValue(e.message || 'Resend failed'); }
});

export const fetchMe = createAsyncThunk('auth/me', async (_, { rejectWithValue }) => {
  try { const { data } = await authAPI.getMe(); return data.data; }
  catch(e) { return rejectWithValue(e.message); }
});

const authSlice = createSlice({
  name: 'auth',
  initialState: { user:null, token:localStorage.getItem('mos_token'), loading:false, error:null },
  reducers: {
    logout(state) {
      state.user = null; state.token = null;
      localStorage.removeItem('mos_token');
    },
    clearError(state) { state.error = null; },
  },
  extraReducers: b => {
    b
    .addCase(loginUser.pending,   s => { s.loading=true; s.error=null; })
    .addCase(loginUser.fulfilled, (s,a) => {
      s.loading = false;
      if (a.payload?.token) { s.user = a.payload.user; s.token = a.payload.token; }
      // requiresTwoFA case — no token yet
    })
    .addCase(loginUser.rejected,  (s,a) => { s.loading=false; s.error=a.payload; })

    .addCase(verifyOTP.pending,   s => { s.loading=true; s.error=null; })
    .addCase(verifyOTP.fulfilled, (s,a) => { s.loading=false; s.user=a.payload?.user; s.token=a.payload?.token; })
    .addCase(verifyOTP.rejected,  (s,a) => { s.loading=false; s.error=a.payload; })

    .addCase(resendOTP.fulfilled, s => { s.loading=false; })

    .addCase(fetchMe.fulfilled,   (s,a) => { s.user=a.payload?.user; })
    .addCase(fetchMe.rejected,    (s)   => { s.user=null; s.token=null; localStorage.removeItem('mos_token'); });
  },
});
export const { logout, clearError } = authSlice.actions;
export default authSlice.reducer;
