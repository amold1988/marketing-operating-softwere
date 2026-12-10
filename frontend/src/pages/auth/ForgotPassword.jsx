import { useState } from 'react';
import { Link } from 'react-router-dom';
import { authAPI } from '../../services/api';
import { Mail, ArrowLeft, CheckCircle } from 'lucide-react';

export default function ForgotPassword() {
  const [email,    setEmail]   = useState('');
  const [loading,  setLoading] = useState(false);
  const [sent,     setSent]    = useState(false);
  const [devUrl,   setDevUrl]  = useState('');
  const [error,    setError]   = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true); setError('');
    try {
      const { data } = await authAPI.forgotPassword({ email });
      setSent(true);
      if (data.data?.devResetUrl) setDevUrl(data.data.devResetUrl);
    } catch(e) { setError(e.message || 'Something went wrong'); }
    finally { setLoading(false); }
  };

  return (
    <div style={{ minHeight:'100vh', background:'linear-gradient(135deg,#142B45,#16A6A1)', display:'flex', alignItems:'center', justifyContent:'center', padding:20 }}>
      <div style={{ background:'#fff', borderRadius:16, padding:'40px 36px', width:'100%', maxWidth:400, boxShadow:'0 20px 60px rgba(0,0,0,0.25)' }}>
        <Link to="/login" style={{ display:'flex', alignItems:'center', gap:4, fontSize:12, color:'#5a7a94', textDecoration:'none', marginBottom:24 }}>
          <ArrowLeft size={13}/> Back to Login
        </Link>

        {!sent ? (
          <>
            <div style={{ fontSize:20, fontWeight:700, color:'#142B45', marginBottom:6 }}>Forgot Password?</div>
            <div style={{ fontSize:12, color:'#5a7a94', marginBottom:24 }}>Enter your registered email. We'll send reset instructions.</div>
            {error && <div style={{ background:'#FEF2F2', color:'#DC2626', padding:'10px 14px', borderRadius:8, fontSize:13, marginBottom:16 }}>{error}</div>}
            <form onSubmit={handleSubmit}>
              <div style={{ marginBottom:20 }}>
                <label style={{ fontSize:11, color:'#5a7a94', display:'block', marginBottom:4 }}>Email Address</label>
                <div style={{ position:'relative' }}>
                  <Mail size={14} style={{ position:'absolute', left:10, top:'50%', transform:'translateY(-50%)', color:'#9aabb8' }}/>
                  <input type="email" required value={email} onChange={e=>setEmail(e.target.value)} placeholder="your@email.com"
                    style={{ width:'100%', border:'.5px solid #dde3ea', borderRadius:6, padding:'9px 12px 9px 32px', fontSize:13, outline:'none' }}/>
                </div>
              </div>
              <button type="submit" disabled={loading}
                style={{ width:'100%', background:loading?'#8aaccc':'#16A6A1', border:'none', borderRadius:8, padding:11, fontSize:14, fontWeight:600, color:'#fff', cursor:loading?'not-allowed':'pointer' }}>
                {loading ? 'Sending…' : 'Send Reset Link'}
              </button>
            </form>
          </>
        ) : (
          <>
            <div style={{ textAlign:'center', marginBottom:20 }}>
              <CheckCircle size={48} style={{ color:'#16A6A1', marginBottom:12 }}/>
              <div style={{ fontSize:18, fontWeight:700, color:'#142B45', marginBottom:6 }}>Check Your Email</div>
              <div style={{ fontSize:13, color:'#5a7a94' }}>Reset instructions sent to <strong>{email}</strong>. Link expires in 30 minutes.</div>
            </div>
            {devUrl && (
              <div style={{ background:'#FFF7ED', border:'.5px solid #FDE68A', borderRadius:8, padding:'10px 14px', fontSize:11, color:'#92400E', marginBottom:16 }}>
                🛠 <strong>Dev mode reset link:</strong><br/>
                <a href={devUrl} style={{ color:'#16A6A1', wordBreak:'break-all', fontSize:10 }}>{devUrl}</a>
              </div>
            )}
            <Link to="/login" style={{ display:'block', textAlign:'center', background:'#16A6A1', color:'#fff', padding:'10px', borderRadius:8, fontSize:13, fontWeight:600, textDecoration:'none' }}>
              Back to Login
            </Link>
          </>
        )}
      </div>
    </div>
  );
}
