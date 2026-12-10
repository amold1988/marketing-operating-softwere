import { useState } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { authAPI } from '../../services/api';
import { fetchMe } from '../../store/slices/authSlice';
import { UserCircle, Lock, ShieldCheck, ShieldOff, Eye, EyeOff } from 'lucide-react';
import toast from 'react-hot-toast';

const inp = { width:'100%', border:'.5px solid #dde3ea', borderRadius:6, padding:'9px 12px', fontSize:13, outline:'none' };

export default function AccountPage() {
  const dispatch = useDispatch();
  const { user } = useSelector(s => s.auth);

  const [pw, setPw]         = useState({ currentPassword:'', newPassword:'', confirm:'' });
  const [showPw, setShowPw] = useState(false);
  const [savingPw, setSavingPw] = useState(false);
  const [disablePw, setDisablePw] = useState('');
  const [busy2fa, setBusy2fa]   = useState(false);

  const rules = [
    ['At least 8 characters',        pw.newPassword.length >= 8],
    ['One uppercase letter',         /[A-Z]/.test(pw.newPassword)],
    ['One number or special character', /[0-9!@#$%^&*]/.test(pw.newPassword)],
  ];

  const changePassword = async (e) => {
    e.preventDefault();
    if (pw.newPassword !== pw.confirm) { toast.error('New passwords do not match'); return; }
    if (pw.newPassword.length < 8)     { toast.error('Password must be at least 8 characters'); return; }
    setSavingPw(true);
    try {
      const { data } = await authAPI.changePassword({ currentPassword: pw.currentPassword, newPassword: pw.newPassword });
      if (data.data?.token) localStorage.setItem('mos_token', data.data.token);   // old token is replaced
      toast.success('Password changed successfully');
      setPw({ currentPassword:'', newPassword:'', confirm:'' });
    } catch (err) { toast.error(err.message || 'Could not change password'); }
    finally { setSavingPw(false); }
  };

  const enable2FA = async () => {
    setBusy2fa(true);
    try { await authAPI.setup2FA(); await dispatch(fetchMe()); toast.success('Two-step verification enabled'); }
    catch (err) { toast.error(err.message || 'Failed'); }
    finally { setBusy2fa(false); }
  };

  const disable2FA = async () => {
    if (!disablePw) { toast.error('Enter your password to turn off two-step verification'); return; }
    setBusy2fa(true);
    try { await authAPI.disable2FA({ password: disablePw }); setDisablePw(''); await dispatch(fetchMe()); toast.success('Two-step verification disabled'); }
    catch (err) { toast.error(err.message || 'Failed'); }
    finally { setBusy2fa(false); }
  };

  return (
    <div style={{ maxWidth:720 }}>
      <h1 style={{ fontSize:20, fontWeight:700, color:'#142B45', margin:'0 0 4px', display:'flex', alignItems:'center', gap:8 }}>
        <UserCircle size={20} style={{ color:'#16A6A1' }}/> My Account
      </h1>
      <p style={{ fontSize:12, color:'#5a7a94', margin:'0 0 16px' }}>Manage your password and sign-in security</p>

      {/* Profile */}
      <div className="mos-card" style={{ marginBottom:14, display:'flex', alignItems:'center', gap:14 }}>
        <div style={{ width:52, height:52, borderRadius:'50%', background:'#16A6A1', color:'#fff', fontSize:20, fontWeight:700, display:'flex', alignItems:'center', justifyContent:'center' }}>
          {user?.name?.charAt(0)}
        </div>
        <div>
          <div style={{ fontSize:15, fontWeight:700, color:'#142B45' }}>{user?.name}</div>
          <div style={{ fontSize:12, color:'#5a7a94' }}>{user?.email}</div>
          <span style={{ display:'inline-block', marginTop:4, background:'#EFF6FF', color:'#1D4ED8', fontSize:10, fontWeight:600, padding:'2px 8px', borderRadius:99, textTransform:'capitalize' }}>
            {user?.role?.replace(/_/g,' ')}
          </span>
        </div>
      </div>

      {/* Two-step verification */}
      <div className="mos-card" style={{ marginBottom:14 }}>
        <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:8 }}>
          <div style={{ fontSize:14, fontWeight:700, color:'#142B45', display:'flex', alignItems:'center', gap:6 }}>
            {user?.twoFAEnabled ? <ShieldCheck size={16} style={{ color:'#16A6A1' }}/> : <ShieldOff size={16} style={{ color:'#8aaccc' }}/>}
            Two-Step Verification
          </div>
          <span style={{ background:user?.twoFAEnabled?'#DCFCE7':'#F3F4F6', color:user?.twoFAEnabled?'#166534':'#6B7280', fontSize:11, fontWeight:600, padding:'3px 10px', borderRadius:99 }}>
            {user?.twoFAEnabled ? 'ON' : 'OFF'}
          </span>
        </div>
        <p style={{ fontSize:12, color:'#5a7a94', margin:'0 0 12px', lineHeight:1.6 }}>
          When ON, after entering your password you must also enter a 6-digit code sent to <strong>{user?.email}</strong>. This protects your account even if your password is stolen.
        </p>
        {!user?.twoFAEnabled ? (
          <button onClick={enable2FA} disabled={busy2fa}
            style={{ background:busy2fa?'#8aaccc':'#16A6A1', border:'none', borderRadius:6, padding:'8px 18px', fontSize:12, fontWeight:600, color:'#fff', cursor:busy2fa?'not-allowed':'pointer' }}>
            {busy2fa ? 'Enabling…' : 'Turn ON two-step verification'}
          </button>
        ) : (
          <div style={{ display:'flex', gap:8, maxWidth:460 }}>
            <input type="password" value={disablePw} onChange={e=>setDisablePw(e.target.value)} placeholder="Enter your password to turn OFF" style={{ ...inp, flex:1 }}/>
            <button onClick={disable2FA} disabled={busy2fa}
              style={{ background:busy2fa?'#8aaccc':'#e74c3c', border:'none', borderRadius:6, padding:'8px 16px', fontSize:12, fontWeight:600, color:'#fff', cursor:busy2fa?'not-allowed':'pointer', whiteSpace:'nowrap' }}>
              Turn OFF
            </button>
          </div>
        )}
      </div>

      {/* Change password */}
      <div className="mos-card">
        <div style={{ fontSize:14, fontWeight:700, color:'#142B45', marginBottom:12, display:'flex', alignItems:'center', gap:6 }}>
          <Lock size={15} style={{ color:'#16A6A1' }}/> Change Password
        </div>
        <form onSubmit={changePassword} style={{ maxWidth:420 }}>
          <label style={{ fontSize:11, color:'#5a7a94', display:'block', marginBottom:4 }}>Current password</label>
          <input type="password" required value={pw.currentPassword} onChange={e=>setPw(p=>({...p,currentPassword:e.target.value}))} style={{ ...inp, marginBottom:12 }}/>

          <label style={{ fontSize:11, color:'#5a7a94', display:'block', marginBottom:4 }}>New password</label>
          <div style={{ position:'relative', marginBottom:12 }}>
            <input type={showPw?'text':'password'} required value={pw.newPassword} onChange={e=>setPw(p=>({...p,newPassword:e.target.value}))} style={{ ...inp, paddingRight:36 }}/>
            <button type="button" onClick={()=>setShowPw(v=>!v)} style={{ position:'absolute', right:10, top:'50%', transform:'translateY(-50%)', background:'none', border:'none', cursor:'pointer', color:'#9aabb8' }}>
              {showPw ? <EyeOff size={14}/> : <Eye size={14}/>}
            </button>
          </div>

          <label style={{ fontSize:11, color:'#5a7a94', display:'block', marginBottom:4 }}>Confirm new password</label>
          <input type="password" required value={pw.confirm} onChange={e=>setPw(p=>({...p,confirm:e.target.value}))} style={{ ...inp, marginBottom:10 }}/>

          <div style={{ marginBottom:14 }}>
            {rules.map(([label, met]) => (
              <div key={label} style={{ fontSize:11, color:met?'#27ae60':'#aab8c8', marginBottom:2 }}>{met ? '✓' : '○'} {label}</div>
            ))}
          </div>
          <button type="submit" disabled={savingPw}
            style={{ background:savingPw?'#8aaccc':'#16A6A1', border:'none', borderRadius:6, padding:'9px 22px', fontSize:12, fontWeight:600, color:'#fff', cursor:savingPw?'not-allowed':'pointer' }}>
            {savingPw ? 'Saving…' : 'Change Password'}
          </button>
        </form>
      </div>
    </div>
  );
}
