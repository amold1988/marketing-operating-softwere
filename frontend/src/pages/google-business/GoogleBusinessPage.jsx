import { useState, useEffect, useCallback } from 'react';
import { gbpAPI } from '../../services/api';
import { MapPin, Star, Phone, Globe, Eye, Navigation, Plus, Edit2, Trash2, X, TrendingUp } from 'lucide-react';
import toast from 'react-hot-toast';

const fmtNum = n => typeof n==='number' ? n.toLocaleString('en-IN') : '—';
const INIT = { businessName:'', location:'', profileUrl:'', category:'', phone:'', website:'', address:'', description:'', status:'active', profileViews:0, searchViews:0, mapsViews:0, websiteClicks:0, phoneCalls:0, directionRequests:0, totalReviews:0, avgRating:0 };

export default function GoogleBusinessPage() {
  const [profiles, setProfiles] = useState([]);
  const [summary,  setSummary]  = useState({});
  const [loading,  setLoading]  = useState(false);
  const [modal,    setModal]    = useState(false);
  const [editing,  setEditing]  = useState(null);
  const [form,     setForm]     = useState(INIT);
  const [saving,   setSaving]   = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [r, s] = await Promise.all([gbpAPI.getAll({ limit:50 }), gbpAPI.getSummary()]);
      setProfiles(r.data.data||[]); setSummary(s.data.data?.summary||{});
    } catch { toast.error('Failed to load'); }
    finally { setLoading(false); }
  }, []);

  useEffect(()=>{ load(); },[load]);

  const openCreate = () => { setEditing(null); setForm(INIT); setModal(true); };
  const openEdit   = p  => { setEditing(p); setForm({ ...INIT, ...p }); setModal(true); };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.businessName.trim()) { toast.error('Business name required'); return; }
    setSaving(true);
    try {
      if (editing) { await gbpAPI.update(editing._id, form); toast.success('Updated!'); }
      else         { await gbpAPI.create(form);               toast.success('Profile added!'); }
      setModal(false); load();
    } catch(e) { toast.error(e.message||'Failed'); }
    finally { setSaving(false); }
  };

  const handleDelete = async p => {
    if (!window.confirm(`Delete "${p.businessName}"?`)) return;
    try { await gbpAPI.delete(p._id); toast.success('Deleted'); load(); }
    catch { toast.error('Failed'); }
  };

  const inp = { width:'100%', border:'.5px solid #dde3ea', borderRadius:6, padding:'7px 10px', fontSize:12, outline:'none' };

  return (
    <div>
      <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', marginBottom:16 }}>
        <div>
          <h1 style={{ fontSize:20, fontWeight:700, color:'#142B45', margin:0, display:'flex', alignItems:'center', gap:8 }}><MapPin size={20} style={{ color:'#EA4335' }}/> Google Business Profile</h1>
          <p style={{ fontSize:12, color:'#5a7a94', marginTop:3 }}>Manage your Google Business listings and local performance</p>
        </div>
        <button onClick={openCreate} style={{ display:'flex', alignItems:'center', gap:5, background:'#EA4335', border:'none', borderRadius:6, padding:'8px 16px', fontSize:12, color:'#fff', cursor:'pointer', fontWeight:600 }}><Plus size={14}/> Add Profile</button>
      </div>

      {/* Summary */}
      <div style={{ display:'grid', gridTemplateColumns:'repeat(6,1fr)', gap:10, marginBottom:14 }}>
        {[['Profiles',summary.totalProfiles,'#EA4335',MapPin],['Views',summary.totalViews,'#4285F4',Eye],['Calls',summary.totalCalls,'#34A853',Phone],['Clicks',summary.totalClicks,'#FBBC04',Globe],['Directions',summary.totalDirections,'#EA4335',Navigation],['Avg Rating',summary.avgRating?.toFixed(1)||'—','#FBBC04',Star]].map(([l,v,c,Icon])=>(
          <div key={l} style={{ background:'#fff', border:`.5px solid ${c}22`, borderRadius:8, padding:'10px 12px' }}>
            <div style={{ display:'flex', alignItems:'center', gap:5, marginBottom:4 }}><Icon size={12} style={{ color:c }}/><span style={{ fontSize:10, color:'#5a7a94' }}>{l}</span></div>
            <div style={{ fontSize:19, fontWeight:700, color:'#142B45' }}>{typeof v==='number'?fmtNum(v):v}</div>
          </div>
        ))}
      </div>

      {/* API notice */}
      <div style={{ background:'#FFF7ED', border:'.5px solid #FDE68A', borderRadius:8, padding:'10px 14px', fontSize:11, color:'#92400E', marginBottom:14, display:'flex', gap:8, alignItems:'center' }}>
        <TrendingUp size={13}/>
        <span><strong>Manual entry:</strong> metrics are entered by your team (use ✏️ Edit each month). Automatic sync with the Google Business Profile API is not included in this version. <a href="https://developers.google.com/my-business" target="_blank" rel="noreferrer" style={{ color:'#EA4335' }}>API docs →</a></span>
      </div>

      {/* Profiles Grid */}
      {loading
        ? <div style={{ padding:40, textAlign:'center', color:'#8aaccc' }}>Loading…</div>
        : !profiles.length
          ? <div style={{ background:'#fff', borderRadius:10, border:'.5px solid #e3e8ef', padding:'50px 20px', textAlign:'center' }}><MapPin size={40} style={{ color:'#c8d6e5', marginBottom:12 }}/><div style={{ fontSize:14, fontWeight:600, color:'#142B45' }}>No business profiles added</div></div>
          : <div style={{ display:'grid', gridTemplateColumns:'repeat(2,1fr)', gap:12 }}>
              {profiles.map(p=>(
                <div key={p._id} style={{ background:'#fff', borderRadius:10, border:'.5px solid #e3e8ef', padding:16 }}>
                  <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', marginBottom:12 }}>
                    <div style={{ display:'flex', alignItems:'center', gap:8 }}>
                      <div style={{ width:34, height:34, background:'#EA4335', borderRadius:8, display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0 }}><MapPin size={16} style={{ color:'#fff' }}/></div>
                      <div>
                        <div style={{ fontSize:13, fontWeight:700, color:'#142B45' }}>{p.businessName}</div>
                        <div style={{ fontSize:11, color:'#5a7a94' }}>{p.category||'No category'}</div>
                        {p.location&&<div style={{ fontSize:10, color:'#8aaccc' }}>📍 {p.location}</div>}
                      </div>
                    </div>
                    <div style={{ display:'flex', gap:4, alignItems:'center' }}>
                      <span style={{ background:p.status==='active'?'#DCFCE7':'#F9FAFB', color:p.status==='active'?'#166534':'#4B5563', fontSize:10, fontWeight:600, padding:'2px 7px', borderRadius:99 }}>{p.status}</span>
                      <button onClick={()=>openEdit(p)} style={{ background:'none', border:'none', cursor:'pointer', color:'#16A6A1', padding:3 }}><Edit2 size={13}/></button>
                      <button onClick={()=>handleDelete(p)} style={{ background:'none', border:'none', cursor:'pointer', color:'#e74c3c', padding:3 }}><Trash2 size={13}/></button>
                    </div>
                  </div>
                  {p.avgRating>0&&(
                    <div style={{ display:'flex', alignItems:'center', gap:4, marginBottom:10 }}>
                      {[1,2,3,4,5].map(s=><Star key={s} size={13} fill={s<=Math.round(p.avgRating)?'#FBBC04':'#e3e8ef'} style={{ color:s<=Math.round(p.avgRating)?'#FBBC04':'#e3e8ef' }}/>)}
                      <span style={{ fontSize:12, fontWeight:600, color:'#142B45' }}>{p.avgRating?.toFixed(1)}</span>
                      <span style={{ fontSize:11, color:'#5a7a94' }}>({p.totalReviews})</span>
                    </div>
                  )}
                  <div style={{ display:'grid', gridTemplateColumns:'repeat(4,1fr)', gap:8, background:'#f9fafb', borderRadius:8, padding:'10px 8px' }}>
                    {[['Views',p.profileViews,'#4285F4'],['Calls',p.phoneCalls,'#34A853'],['Clicks',p.websiteClicks,'#FBBC04'],['Directions',p.directionRequests,'#EA4335']].map(([l,v,c])=>(
                      <div key={l} style={{ textAlign:'center' }}><div style={{ fontSize:16, fontWeight:700, color:c }}>{fmtNum(v)}</div><div style={{ fontSize:9, color:'#5a7a94' }}>{l}</div></div>
                    ))}
                  </div>
                  {p.profileUrl&&<a href={p.profileUrl} target="_blank" rel="noreferrer" style={{ display:'block', marginTop:10, fontSize:11, color:'#4285F4', textDecoration:'none' }}>🔗 View on Google</a>}
                </div>
              ))}
            </div>
      }

      {/* MODAL */}
      {modal&&(
        <div style={{ position:'fixed', inset:0, background:'rgba(0,0,0,0.5)', zIndex:1000, display:'flex', alignItems:'center', justifyContent:'center', padding:16 }}>
          <div style={{ background:'#fff', borderRadius:12, width:'100%', maxWidth:580, maxHeight:'92vh', display:'flex', flexDirection:'column' }}>
            <div style={{ display:'flex', justifyContent:'space-between', padding:'14px 20px', borderBottom:'.5px solid #e3e8ef' }}>
              <span style={{ fontSize:14, fontWeight:700, color:'#142B45' }}>{editing?'Edit Profile':'Add Google Business Profile'}</span>
              <button onClick={()=>setModal(false)} style={{ background:'none', border:'none', cursor:'pointer' }}><X size={16}/></button>
            </div>
            <form onSubmit={handleSubmit} style={{ flex:1, overflowY:'auto', padding:20 }}>
              <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:14 }}>
                <div style={{ gridColumn:'span 2' }}><label style={{ fontSize:11, color:'#5a7a94', display:'block', marginBottom:3 }}>Business Name *</label><input value={form.businessName} onChange={e=>setForm(p=>({...p,businessName:e.target.value}))} required style={inp}/></div>
                {[['category','Category',''],['phone','Phone',''],['website','Website URL',''],['profileUrl','Google Profile URL',''],['location','Location',''],['address','Full Address','']].map(([k,l,ph])=>(
                  <div key={k} style={{ gridColumn:['address'].includes(k)?'span 2':'span 1' }}>
                    <label style={{ fontSize:11, color:'#5a7a94', display:'block', marginBottom:3 }}>{l}</label>
                    <input value={form[k]||''} onChange={e=>setForm(p=>({...p,[k]:e.target.value}))} placeholder={ph} style={inp}/>
                  </div>
                ))}
                <div style={{ gridColumn:'span 2' }}>
                  <div style={{ fontSize:11, fontWeight:600, color:'#142B45', marginBottom:10, paddingTop:8, borderTop:'.5px solid #f3f5f7' }}>📊 Monthly Metrics</div>
                  <div style={{ display:'grid', gridTemplateColumns:'repeat(4,1fr)', gap:10 }}>
                    {[['profileViews','Views'],['phoneCalls','Calls'],['websiteClicks','Clicks'],['directionRequests','Directions'],['totalReviews','Reviews'],['avgRating','Avg Rating']].map(([k,l])=>(
                      <div key={k}><label style={{ fontSize:10, color:'#5a7a94', display:'block', marginBottom:2 }}>{l}</label><input type="number" min="0" max={k==='avgRating'?5:undefined} step={k==='avgRating'?0.1:1} value={form[k]||0} onChange={e=>setForm(p=>({...p,[k]:parseFloat(e.target.value)||0}))} style={{ ...inp, padding:'5px 8px' }}/></div>
                    ))}
                  </div>
                </div>
              </div>
            </form>
            <div style={{ display:'flex', justifyContent:'flex-end', gap:8, padding:'12px 20px', borderTop:'.5px solid #e3e8ef' }}>
              <button onClick={()=>setModal(false)} style={{ border:'.5px solid #dde3ea', background:'#fff', borderRadius:6, padding:'8px 20px', fontSize:12, color:'#5a7a94', cursor:'pointer' }}>Cancel</button>
              <button onClick={handleSubmit} disabled={saving} style={{ background:saving?'#8aaccc':'#EA4335', border:'none', borderRadius:6, padding:'8px 24px', fontSize:12, fontWeight:600, color:'#fff', cursor:saving?'not-allowed':'pointer' }}>{saving?'Saving…':(editing?'Update':'Add Profile')}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
