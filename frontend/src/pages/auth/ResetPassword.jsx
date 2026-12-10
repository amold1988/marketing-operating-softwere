import { useState } from 'react';
import { useSearchParams, useNavigate, Link } from 'react-router-dom';
import { authAPI } from '../../services/api';
import { Lock, Eye, EyeOff, CheckCircle } from 'lucide-react';

export default function ResetPassword() {
  const [params]    = useSearchParams();
  const navigate    = useNavigate();
  const [form, setForm] = useState({ newPassword:'', confirm:'' });
  const [showP, setShowP] = useState(false);
  const [loading,setLoading] = useState(false);
  const [done,   setDone]   = useState(false);
  const [error,  setError]  = useState('');

  const token = params.get('token');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (form.newPassword !== form.confirm) { setError('Passwords do not match'); return; }
    if (form.newPassword.length < 8)       { setError('Password must be at least 8 characters'); return; }
    setLoading(true); setError('');
    try {
      await authAPI.resetPassword({ token, newPassword: form.newPassword });
      setDone(true);
      setTimeout(() => navigate('/login'), 3000);
    } catch(e) { setError(e.message || 'Invalid or expired reset link'); }
    finally { setLoading(false); }
  };

  const inp = { width:'100%', border:'.5px solid #dde3ea', borderRadius:6, padding:'9px 12px', fontSize:13, outline:'none' };

  if (!token) return (
    <div style={{ minHeight:'100vh', background:'linear-gradient(135deg,#142B45,#16A6A1)', display:'flex', alignItems:'center', justifyContent:'center' }}>
      <div style={{ background:'#fff', borderRadius:16, padding:36, maxWidth:380, textAlign:'center' }}>
        <div style={{ fontSize:16, fontWeight:700, color:'#e74c3c', marginBottom:10 }}>Invalid Reset Link</div>
        <Link to="/forgot-password" style={{ color:'#16A6A1' }}>Request a new reset link</Link>
      </div>
    </div>
  );

  return (
    <div style={{ minHeight:'100vh', background:'linear-gradient(135deg,#142B45,#16A6A1)', display:'flex', alignItems:'center', justifyContent:'center', padding:20 }}>
      <div style={{ background:'#fff', borderRadius:16, padding:'40px 36px', width:'100%', maxWidth:400, boxShadow:'0 20px 60px rgba(0,0,0,0.25)' }}>
        {!done ? (
          <>
            <div style={{ fontSize:20, fontWeight:700, color:'#142B45', marginBottom:6 }}>Set New Password</div>
            <div style={{ fontSize:12, color:'#5a7a94', marginBottom:24 }}>Choose a strong password with at least 8 characters.</div>
            {error && <div style={{ background:'#FEF2F2', color:'#DC2626', padding:'10px 14px', borderRadius:8, fontSize:13, marginBottom:16 }}>{error}</div>}
            <form onSubmit={handleSubmit}>
              <div style={{ marginBottom:14 }}>
                <label style={{ fontSize:11, color:'#5a7a94', display:'block', marginBottom:4 }}>New Password</label>
                <div style={{ position:'relative' }}>
                  <Lock size={14} style={{ position:'absolute', left:10, top:'50%', transform:'translateY(-50%)', color:'#9aabb8' }}/>
                  <input type={showP?'text':'password'} required value={form.newPassword}
                    onChange={e=>setForm(p=>({...p,newPassword:e.target.value}))} placeholder="Min 8 characters"
                    style={{ ...inp, paddingLeft:32, paddingRight:36 }}/>
                  <button type="button" onClick={()=>setShowP(p=>!p)}
                    style={{ position:'absolute', right:10, top:'50%', transform:'translateY(-50%)', background:'none', border:'none', cursor:'pointer', color:'#9aabb8' }}>
                    {showP?<EyeOff size={14}/>:<Eye size={14}/>}
                  </button>
                </div>
              </div>
              <div style={{ marginBottom:20 }}>
                <label style={{ fontSize:11, color:'#5a7a94', display:'block', marginBottom:4 }}>Confirm Password</label>
                <input type="password" required value={form.confirm}
                  onChange={e=>setForm(p=>({...p,confirm:e.target.value}))} placeholder="Repeat password"
                  style={inp}/>
              </div>
              {/* Password strength */}
              <div style={{ marginBottom:16 }}>
                {[
                  ['8+ characters',          form.newPassword.length >= 8],
                  ['Uppercase letter',        /[A-Z]/.test(form.newPassword)],
                  ['Number or special char',  /[0-9!@#$%^&*]/.test(form.newPassword)],
                ].map(([label,met])=>(
                  <div key={label} style={{ display:'flex', alignItems:'center', gap:6, fontSize:11, color:met?'#27ae60':'#aab8c8', marginBottom:3 }}>
                    <span>{met?'✓':'○'}</span> {label}
                  </div>
                ))}
              </div>
              <button type="submit" disabled={loading}
                style={{ width:'100%', background:loading?'#8aaccc':'#16A6A1', border:'none', borderRadius:8, padding:11, fontSize:14, fontWeight:600, color:'#fff', cursor:loading?'not-allowed':'pointer' }}>
                {loading ? 'Resetting…' : 'Reset Password'}
              </button>
            </form>
          </>
        ) : (
          <div style={{ textAlign:'center' }}>
            <CheckCircle size={52} style={{ color:'#16A6A1', marginBottom:14 }}/>
            <div style={{ fontSize:18, fontWeight:700, color:'#142B45', marginBottom:8 }}>Password Reset!</div>
            <div style={{ fontSize:13, color:'#5a7a94', marginBottom:16 }}>Redirecting to login in 3 seconds…</div>
            <Link to="/login" style={{ color:'#16A6A1', fontSize:13 }}>Go to Login →</Link>
          </div>
        )}
      </div>
    </div>
  );
}
