import { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate, Link } from 'react-router-dom';
import { loginUser, verifyOTP, resendOTP } from '../../store/slices/authSlice';
import { Mail, Lock, Eye, EyeOff, Shield, RefreshCw, ArrowLeft } from 'lucide-react';

const inp = { width:'100%', border:'.5px solid #dde3ea', borderRadius:6, padding:'9px 12px', fontSize:13, outline:'none', transition:'border .15s' };

export default function Login() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { loading, error } = useSelector(s => s.auth);

  const [step,     setStep]    = useState('login'); // login | otp
  const [userId,   setUserId]  = useState('');
  const [maskedEmail, setMaskedEmail] = useState('');
  const [devOtp,   setDevOtp]  = useState('');
  const [form,     setForm]    = useState({ email:'', password:'' });
  const [otp,      setOtp]     = useState('');
  const [showPass, setShowPass]= useState(false);
  const [resending,setResending]=useState(false);

  const handleLogin = async (e) => {
    e.preventDefault();
    const result = await dispatch(loginUser(form));
    if (result.payload?.requiresTwoFA) {
      setUserId(result.payload.userId);
      setMaskedEmail(result.payload.email);
      setDevOtp(result.payload.devOtp || '');
      setStep('otp');
    } else if (result.payload?.token) {
      navigate('/');
    }
  };

  const handleOTP = async (e) => {
    e.preventDefault();
    const result = await dispatch(verifyOTP({ userId, otp }));
    if (result.payload?.token) navigate('/');
  };

  const handleResend = async () => {
    setResending(true);
    const result = await dispatch(resendOTP({ userId }));
    if (result.payload?.devOtp) setDevOtp(result.payload.devOtp);
    setResending(false);
  };

  return (
    <div style={{ minHeight:'100vh', background:'linear-gradient(135deg,#142B45 0%,#1e3d5a 60%,#16A6A1 100%)', display:'flex', alignItems:'center', justifyContent:'center', padding:20 }}>
      <div style={{ background:'#fff', borderRadius:16, padding:'40px 36px', width:'100%', maxWidth:420, boxShadow:'0 20px 60px rgba(0,0,0,0.25)' }}>

        {/* Logo */}
        <div style={{ display:'flex', alignItems:'center', gap:10, marginBottom:28 }}>
          <div style={{ width:44, height:44, background:'linear-gradient(135deg,#142B45,#16A6A1)', borderRadius:12, display:'flex', alignItems:'center', justifyContent:'center', color:'#fff', fontWeight:800, fontSize:16 }}>MOS</div>
          <div>
            <div style={{ fontWeight:800, fontSize:18, color:'#142B45' }}>Marketing OS</div>
            <div style={{ fontSize:11, color:'#8aaccc' }}>{step==='login' ? 'Sign in to your account' : 'Two-Factor Authentication'}</div>
          </div>
        </div>

        {/* Error */}
        {error && <div style={{ background:'#FEF2F2', border:'.5px solid #FECACA', color:'#DC2626', padding:'10px 14px', borderRadius:8, fontSize:13, marginBottom:18 }}>{error}</div>}

        {/* ── STEP 1: Login ── */}
        {step === 'login' && (
          <form onSubmit={handleLogin}>
            <div style={{ marginBottom:14 }}>
              <label style={{ fontSize:11, fontWeight:500, color:'#5a7a94', display:'block', marginBottom:4 }}>Email Address</label>
              <div style={{ position:'relative' }}>
                <Mail size={14} style={{ position:'absolute', left:10, top:'50%', transform:'translateY(-50%)', color:'#9aabb8' }}/>
                <input type="email" required value={form.email} onChange={e=>setForm(p=>({...p,email:e.target.value}))}
                  placeholder="admin@mos.com"
                  style={{ ...inp, paddingLeft:32 }}
                  onFocus={e=>e.target.style.borderColor='#16A6A1'} onBlur={e=>e.target.style.borderColor='#dde3ea'}/>
              </div>
            </div>
            <div style={{ marginBottom:20 }}>
              <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:4 }}>
                <label style={{ fontSize:11, fontWeight:500, color:'#5a7a94' }}>Password</label>
                <Link to="/forgot-password" style={{ fontSize:11, color:'#16A6A1', textDecoration:'none' }}>Forgot password?</Link>
              </div>
              <div style={{ position:'relative' }}>
                <Lock size={14} style={{ position:'absolute', left:10, top:'50%', transform:'translateY(-50%)', color:'#9aabb8' }}/>
                <input type={showPass?'text':'password'} required value={form.password} onChange={e=>setForm(p=>({...p,password:e.target.value}))}
                  placeholder="••••••••"
                  style={{ ...inp, paddingLeft:32, paddingRight:36 }}
                  onFocus={e=>e.target.style.borderColor='#16A6A1'} onBlur={e=>e.target.style.borderColor='#dde3ea'}/>
                <button type="button" onClick={()=>setShowPass(p=>!p)}
                  style={{ position:'absolute', right:10, top:'50%', transform:'translateY(-50%)', background:'none', border:'none', cursor:'pointer', color:'#9aabb8' }}>
                  {showPass ? <EyeOff size={14}/> : <Eye size={14}/>}
                </button>
              </div>
            </div>
            <button type="submit" disabled={loading}
              style={{ width:'100%', background:loading?'#8aaccc':'linear-gradient(135deg,#142B45,#16A6A1)', border:'none', borderRadius:8, padding:11, fontSize:14, fontWeight:600, color:'#fff', cursor:loading?'not-allowed':'pointer' }}>
              {loading ? 'Signing in…' : 'Sign In'}
            </button>
          </form>
        )}

        {/* ── STEP 2: OTP ── */}
        {step === 'otp' && (
          <div>
            <div style={{ background:'#f0fdfa', border:'.5px solid #6EE7B7', borderRadius:10, padding:'14px 16px', marginBottom:20, display:'flex', gap:10, alignItems:'flex-start' }}>
              <Shield size={18} style={{ color:'#16A6A1', flexShrink:0, marginTop:1 }}/>
              <div>
                <div style={{ fontSize:13, fontWeight:600, color:'#065F46', marginBottom:3 }}>OTP Sent!</div>
                <div style={{ fontSize:12, color:'#5a7a94' }}>A 6-digit code was sent to <strong>{maskedEmail}</strong>. Valid for 10 minutes.</div>
                {devOtp && <div style={{ marginTop:8, background:'#FFF7ED', border:'.5px solid #FDE68A', borderRadius:6, padding:'6px 10px', fontSize:11, color:'#92400E' }}>🛠 Dev mode OTP: <strong style={{ letterSpacing:3, fontSize:14 }}>{devOtp}</strong></div>}
              </div>
            </div>

            <form onSubmit={handleOTP}>
              <label style={{ fontSize:11, fontWeight:500, color:'#5a7a94', display:'block', marginBottom:6 }}>Enter 6-Digit OTP</label>
              <input value={otp} onChange={e=>setOtp(e.target.value.replace(/\D/g,'').slice(0,6))}
                placeholder="000000" maxLength={6} autoFocus
                style={{ ...inp, textAlign:'center', fontSize:28, fontWeight:800, letterSpacing:12, padding:'14px', marginBottom:16 }}
                onFocus={e=>e.target.style.borderColor='#16A6A1'} onBlur={e=>e.target.style.borderColor='#dde3ea'}/>
              <button type="submit" disabled={loading||otp.length<6}
                style={{ width:'100%', background:loading||otp.length<6?'#8aaccc':'#16A6A1', border:'none', borderRadius:8, padding:11, fontSize:14, fontWeight:600, color:'#fff', cursor:loading||otp.length<6?'not-allowed':'pointer', marginBottom:12 }}>
                {loading ? 'Verifying…' : 'Verify OTP'}
              </button>
            </form>

            <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center' }}>
              <button onClick={()=>setStep('login')} style={{ background:'none', border:'none', cursor:'pointer', color:'#5a7a94', fontSize:12, display:'flex', alignItems:'center', gap:4 }}>
                <ArrowLeft size={12}/> Back to Login
              </button>
              <button onClick={handleResend} disabled={resending} style={{ background:'none', border:'none', cursor:'pointer', color:'#16A6A1', fontSize:12, display:'flex', alignItems:'center', gap:4 }}>
                <RefreshCw size={12} style={{ animation:resending?'spin .8s linear infinite':'' }}/> {resending?'Sending…':'Resend OTP'}
              </button>
            </div>
          </div>
        )}

        {/* Demo credentials — shown ONLY when running `npm run dev`, never in a production build */}
        {import.meta.env.DEV && (
        <div style={{ marginTop:24, padding:14, background:'#f9fafb', borderRadius:10, fontSize:11, color:'#5a7a94', border:'.5px solid #e3e8ef' }}>
          <div style={{ fontWeight:700, marginBottom:7, color:'#142B45', display:'flex', alignItems:'center', gap:4 }}>🔑 Demo Credentials</div>
          {[
            ['Super Admin','admin@mos.com','Admin@123'],
            ['Manager','manager@mos.com','Manager@123'],
            ['Boss/Director','boss@mos.com','Boss@123'],
            ['Executive','priya@mos.com','Exec@123'],
          ].map(([role,email,pass])=>(
            <div key={email} style={{ display:'flex', justifyContent:'space-between', marginBottom:4, cursor:'pointer' }}
              onClick={()=>setForm({ email, password:pass })}>
              <span style={{ color:'#8aaccc' }}>{role}:</span>
              <span style={{ fontFamily:'monospace', color:'#142B45', fontWeight:500 }}>{email}</span>
            </div>
          ))}
          <div style={{ fontSize:10, color:'#aab8c8', marginTop:6 }}>Click any row to auto-fill credentials</div>
        </div>
        )}
        <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
      </div>
    </div>
  );
}
