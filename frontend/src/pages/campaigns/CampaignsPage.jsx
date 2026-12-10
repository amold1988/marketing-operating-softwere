import { useState, useEffect, useCallback } from 'react';
import { campaignsAPI } from '../../services/api';
import ChannelLayout, { MetricCard } from '../../components/channels/ChannelLayout';
import Pagination from '../../components/common/Pagination';
import toast from 'react-hot-toast';
import { X, Edit2, Trash2, Eye, TrendingUp } from 'lucide-react';

const fmtINR = (n) => typeof n==='number' ? `₹${n.toLocaleString('en-IN')}` : '—';
const fmtNum = (n) => typeof n==='number' ? n.toLocaleString('en-IN') : '—';

const CH_COLORS = { meta_ads:'#1877F2',google_ads:'#4285F4',linkedin_ads:'#0A66C2',email_marketing:'#F59E0B',social_media:'#8B5CF6',seo:'#10B981',other:'#6B7280' };
const STATUS_STYLES = { active:{bg:'#DCFCE7',color:'#166534'}, paused:{bg:'#FEF9C3',color:'#854D0E'}, draft:{bg:'#F9FAFB',color:'#4B5563'}, completed:{bg:'#EEF2FF',color:'#3730A3'}, cancelled:{bg:'#FEF2F2',color:'#DC2626'} };

const INIT = { name:'', channel:'meta_ads', objective:'', status:'draft', startDate:'', endDate:'', approvedBudget:0, targetLeads:0, utmCampaign:'', notes:'' };

export default function CampaignsPage() {
  const [campaigns, setCampaigns] = useState([]);
  const [loading,   setLoading]   = useState(false);
  const [modal,     setModal]     = useState(false);
  const [editing,   setEditing]   = useState(null);
  const [saving,    setSaving]    = useState(false);
  const [form,      setForm]      = useState(INIT);
  const [page,      setPage]      = useState(1);
  const [total,     setTotal]     = useState(0);
  const [filter,    setFilter]    = useState({ channel:'', status:'' });
  const [viewStats, setViewStats] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await campaignsAPI.getAll({ page, limit:20, ...filter });
      setCampaigns(data.data||[]); setTotal(data.pagination?.total||0);
    } catch { toast.error('Failed to load campaigns'); }
    finally { setLoading(false); }
  }, [page, filter]);

  useEffect(() => { load(); }, [load]);

  const set = (k,v) => setForm(p => ({ ...p, [k]:v }));

  const handleOpen = (camp=null) => {
    setEditing(camp);
    setForm(camp ? { ...INIT, ...camp, startDate: camp.startDate?.slice(0,10)||'', endDate: camp.endDate?.slice(0,10)||'' } : INIT);
    setModal(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) { toast.error('Campaign name is required'); return; }
    setSaving(true);
    try {
      const payload = { ...form, approvedBudget: Number(form.approvedBudget)||0, targetLeads: Number(form.targetLeads)||0 };
      if (editing) { await campaignsAPI.update(editing._id, payload); toast.success('Campaign updated!'); }
      else         { await campaignsAPI.create(payload);              toast.success('Campaign created!'); }
      setModal(false); load();
    } catch(e) { toast.error(e.message||'Save failed'); }
    finally { setSaving(false); }
  };

  const handleDelete = async (c) => {
    if (!window.confirm(`Delete campaign "${c.name}"?`)) return;
    try { await campaignsAPI.delete(c._id); toast.success('Deleted'); load(); }
    catch { toast.error('Delete failed'); }
  };

  const totals = { campaigns: total, active: campaigns.filter(c=>c.status==='active').length, totalBudget: campaigns.reduce((s,c)=>s+(c.approvedBudget||0),0), totalLeads: campaigns.reduce((s,c)=>s+(c.actualLeads||0),0) };

  return (
    <ChannelLayout title="Campaign Management" icon="📣" color="#16A6A1"
      onAdd={() => handleOpen()} onRefresh={load}
      period="last_30_days" startDate="" endDate="" onPeriod={()=>{}}
      exportParams={{ type:'campaign' }}>

      {/* KPI Bar */}
      <div style={{ display:'grid', gridTemplateColumns:'repeat(4,1fr)', gap:10, marginBottom:14 }}>
        <MetricCard label="Total Campaigns" value={totals.campaigns}  type="num" color="#16A6A1"/>
        <MetricCard label="Active"          value={totals.active}     type="num" color="#27ae60"/>
        <MetricCard label="Total Budget"    value={totals.totalBudget} type="inr"/>
        <MetricCard label="Actual Leads"    value={totals.totalLeads} type="num"/>
      </div>

      {/* Filters */}
      <div style={{ display:'flex', gap:8, marginBottom:12, flexWrap:'wrap' }}>
        <select value={filter.channel} onChange={e=>setFilter(p=>({...p,channel:e.target.value}))}
          style={{ border:'.5px solid #dde3ea', borderRadius:6, padding:'6px 10px', fontSize:12, outline:'none', background:'#fff' }}>
          <option value="">All Channels</option>
          {Object.entries(CH_COLORS).map(([v]) => <option key={v} value={v}>{v.replace(/_/g,' ')}</option>)}
        </select>
        <select value={filter.status} onChange={e=>setFilter(p=>({...p,status:e.target.value}))}
          style={{ border:'.5px solid #dde3ea', borderRadius:6, padding:'6px 10px', fontSize:12, outline:'none', background:'#fff' }}>
          <option value="">All Statuses</option>
          {['draft','active','paused','completed','cancelled'].map(s=><option key={s} value={s}>{s}</option>)}
        </select>
      </div>

      {/* Campaign Cards */}
      {loading ? (
        <div style={{ display:'grid', gridTemplateColumns:'repeat(2,1fr)', gap:12 }}>
          {[...Array(4)].map((_,i)=>(<div key={i} style={{ background:'#fff', borderRadius:10, border:'.5px solid #e3e8ef', padding:16, height:140, animation:'pulse 1.5s infinite' }}></div>))}
          <style>{`@keyframes pulse{0%,100%{opacity:1}50%{opacity:.4}}`}</style>
        </div>
      ) : !campaigns.length ? (
        <div style={{ background:'#fff', borderRadius:10, border:'.5px solid #e3e8ef', padding:'50px 20px', textAlign:'center' }}>
          <div style={{ fontSize:40, marginBottom:10 }}>📣</div>
          <div style={{ fontSize:14, fontWeight:600, color:'#142B45' }}>No campaigns yet</div>
          <div style={{ fontSize:12, color:'#5a7a94', marginTop:4 }}>Create your first campaign to start tracking performance</div>
        </div>
      ) : (
        <div style={{ display:'grid', gridTemplateColumns:'repeat(2,1fr)', gap:12, marginBottom:14 }}>
          {campaigns.map(c => {
            const ss = STATUS_STYLES[c.status] || STATUS_STYLES.draft;
            const spendPct = c.approvedBudget > 0 ? Math.min(((c.actualSpend||0)/c.approvedBudget)*100,100) : 0;
            const leadPct  = c.targetLeads   > 0 ? Math.min(((c.actualLeads||0)/c.targetLeads)*100,100)   : 0;
            return (
              <div key={c._id} style={{ background:'#fff', borderRadius:10, border:`.5px solid ${CH_COLORS[c.channel]||'#e3e8ef'}44`, padding:16 }}>
                {/* Header */}
                <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', marginBottom:10 }}>
                  <div style={{ flex:1 }}>
                    <div style={{ display:'flex', alignItems:'center', gap:7, marginBottom:4 }}>
                      <span style={{ width:10, height:10, borderRadius:2, background:CH_COLORS[c.channel]||'#9ca3af', display:'inline-block' }}></span>
                      <span style={{ fontSize:10, color:'#5a7a94', textTransform:'capitalize' }}>{c.channel?.replace(/_/g,' ')}</span>
                      <span style={{ background:ss.bg, color:ss.color, fontSize:10, fontWeight:600, padding:'1px 7px', borderRadius:99 }}>{c.status}</span>
                    </div>
                    <div style={{ fontSize:13, fontWeight:700, color:'#142B45' }}>{c.name}</div>
                    {c.objective && <div style={{ fontSize:11, color:'#5a7a94', marginTop:2 }}>{c.objective}</div>}
                  </div>
                  <div style={{ display:'flex', gap:4 }}>
                    <button onClick={()=>handleOpen(c)} style={{ background:'none', border:'none', cursor:'pointer', color:'#16A6A1', padding:3 }}><Edit2 size={13}/></button>
                    <button onClick={()=>handleDelete(c)} style={{ background:'none', border:'none', cursor:'pointer', color:'#e74c3c', padding:3 }}><Trash2 size={13}/></button>
                  </div>
                </div>

                {/* Budget progress */}
                <div style={{ marginBottom:8 }}>
                  <div style={{ display:'flex', justifyContent:'space-between', fontSize:10, color:'#5a7a94', marginBottom:3 }}>
                    <span>Budget: {fmtINR(c.actualSpend||0)} / {fmtINR(c.approvedBudget)}</span>
                    <span style={{ fontWeight:600, color: spendPct>90?'#e74c3c':'#283441' }}>{spendPct.toFixed(0)}%</span>
                  </div>
                  <div style={{ height:5, background:'#f3f5f7', borderRadius:3 }}>
                    <div style={{ height:'100%', width:`${spendPct}%`, background: spendPct>90?'#e74c3c':'#16A6A1', borderRadius:3 }}></div>
                  </div>
                </div>

                {/* Lead progress */}
                <div style={{ marginBottom:10 }}>
                  <div style={{ display:'flex', justifyContent:'space-between', fontSize:10, color:'#5a7a94', marginBottom:3 }}>
                    <span>Leads: {fmtNum(c.actualLeads||0)} / {fmtNum(c.targetLeads)}</span>
                    <span style={{ fontWeight:600, color:'#283441' }}>{leadPct.toFixed(0)}%</span>
                  </div>
                  <div style={{ height:5, background:'#f3f5f7', borderRadius:3 }}>
                    <div style={{ height:'100%', width:`${leadPct}%`, background:'#3b82f6', borderRadius:3 }}></div>
                  </div>
                </div>

                {/* Metrics row */}
                <div style={{ display:'flex', gap:12, borderTop:'.5px solid #f3f5f7', paddingTop:8 }}>
                  {[
                    ['Leads',      c.actualLeads||0],
                    ['Qualified',  c.qualifiedLeads||0],
                    ['Converted',  c.conversions||0],
                    ['Impressions',c.impressions||0],
                  ].map(([l,v])=>(
                    <div key={l} style={{ flex:1, textAlign:'center' }}>
                      <div style={{ fontSize:13, fontWeight:700, color:'#142B45' }}>{fmtNum(v)}</div>
                      <div style={{ fontSize:9, color:'#8aaccc' }}>{l}</div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Pagination page={page} pages={Math.ceil(total/20)} total={total} limit={20} onPage={setPage}/>

      {/* Campaign Form Modal */}
      {modal && (
        <div style={{ position:'fixed', inset:0, background:'rgba(0,0,0,0.5)', zIndex:1000, display:'flex', alignItems:'center', justifyContent:'center', padding:16 }}>
          <div style={{ background:'#fff', borderRadius:12, width:'100%', maxWidth:620, maxHeight:'92vh', display:'flex', flexDirection:'column', boxShadow:'0 20px 60px rgba(0,0,0,0.2)' }}>
            <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', padding:'14px 20px', borderBottom:'.5px solid #e3e8ef' }}>
              <div style={{ fontSize:14, fontWeight:700, color:'#142B45' }}>{editing ? 'Edit Campaign' : 'New Campaign'}</div>
              <button onClick={()=>setModal(false)} style={{ background:'none', border:'none', cursor:'pointer', color:'#5a7a94' }}><X size={16}/></button>
            </div>
            <form onSubmit={handleSubmit} style={{ flex:1, overflowY:'auto', padding:20 }}>
              <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:14 }}>
                {/* Name */}
                <div style={{ gridColumn:'span 2' }}>
                  <label style={{ fontSize:11, color:'#5a7a94', display:'block', marginBottom:3 }}>Campaign Name *</label>
                  <input value={form.name} onChange={e=>set('name',e.target.value)} required placeholder="e.g. Summer Sale 2025"
                    style={{ width:'100%', border:'.5px solid #dde3ea', borderRadius:6, padding:'8px 10px', fontSize:13, outline:'none' }}/>
                </div>
                {/* Channel */}
                <div>
                  <label style={{ fontSize:11, color:'#5a7a94', display:'block', marginBottom:3 }}>Marketing Channel *</label>
                  <select value={form.channel} onChange={e=>set('channel',e.target.value)} style={{ width:'100%', border:'.5px solid #dde3ea', borderRadius:6, padding:'8px 10px', fontSize:12, outline:'none', background:'#fff' }}>
                    {Object.keys(CH_COLORS).map(v=><option key={v} value={v}>{v.replace(/_/g,' ')}</option>)}
                  </select>
                </div>
                {/* Status */}
                <div>
                  <label style={{ fontSize:11, color:'#5a7a94', display:'block', marginBottom:3 }}>Status</label>
                  <select value={form.status} onChange={e=>set('status',e.target.value)} style={{ width:'100%', border:'.5px solid #dde3ea', borderRadius:6, padding:'8px 10px', fontSize:12, outline:'none', background:'#fff' }}>
                    {['draft','active','paused','completed','cancelled'].map(s=><option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
                {/* Objective */}
                <div style={{ gridColumn:'span 2' }}>
                  <label style={{ fontSize:11, color:'#5a7a94', display:'block', marginBottom:3 }}>Campaign Objective</label>
                  <input value={form.objective} onChange={e=>set('objective',e.target.value)} placeholder="e.g. Lead Generation, Brand Awareness"
                    style={{ width:'100%', border:'.5px solid #dde3ea', borderRadius:6, padding:'8px 10px', fontSize:12, outline:'none' }}/>
                </div>
                {/* Dates */}
                <div>
                  <label style={{ fontSize:11, color:'#5a7a94', display:'block', marginBottom:3 }}>Start Date</label>
                  <input type="date" value={form.startDate} onChange={e=>set('startDate',e.target.value)} style={{ width:'100%', border:'.5px solid #dde3ea', borderRadius:6, padding:'8px 10px', fontSize:12, outline:'none' }}/>
                </div>
                <div>
                  <label style={{ fontSize:11, color:'#5a7a94', display:'block', marginBottom:3 }}>End Date</label>
                  <input type="date" value={form.endDate} onChange={e=>set('endDate',e.target.value)} style={{ width:'100%', border:'.5px solid #dde3ea', borderRadius:6, padding:'8px 10px', fontSize:12, outline:'none' }}/>
                </div>
                {/* Budget */}
                <div>
                  <label style={{ fontSize:11, color:'#5a7a94', display:'block', marginBottom:3 }}>Approved Budget (₹)</label>
                  <input type="number" value={form.approvedBudget} onChange={e=>set('approvedBudget',e.target.value)} min="0"
                    style={{ width:'100%', border:'.5px solid #dde3ea', borderRadius:6, padding:'8px 10px', fontSize:12, outline:'none' }}/>
                </div>
                {/* Target Leads */}
                <div>
                  <label style={{ fontSize:11, color:'#5a7a94', display:'block', marginBottom:3 }}>Target Leads</label>
                  <input type="number" value={form.targetLeads} onChange={e=>set('targetLeads',e.target.value)} min="0"
                    style={{ width:'100%', border:'.5px solid #dde3ea', borderRadius:6, padding:'8px 10px', fontSize:12, outline:'none' }}/>
                </div>
                {/* UTM */}
                <div style={{ gridColumn:'span 2' }}>
                  <label style={{ fontSize:11, color:'#5a7a94', display:'block', marginBottom:3 }}>UTM Campaign</label>
                  <input value={form.utmCampaign} onChange={e=>set('utmCampaign',e.target.value)} placeholder="utm_campaign value"
                    style={{ width:'100%', border:'.5px solid #dde3ea', borderRadius:6, padding:'8px 10px', fontSize:12, outline:'none' }}/>
                </div>
                {/* Notes */}
                <div style={{ gridColumn:'span 2' }}>
                  <label style={{ fontSize:11, color:'#5a7a94', display:'block', marginBottom:3 }}>Notes</label>
                  <textarea value={form.notes} onChange={e=>set('notes',e.target.value)} rows={2}
                    style={{ width:'100%', border:'.5px solid #dde3ea', borderRadius:6, padding:'8px 10px', fontSize:12, outline:'none', resize:'vertical' }}/>
                </div>
              </div>
            </form>
            <div style={{ display:'flex', justifyContent:'flex-end', gap:8, padding:'12px 20px', borderTop:'.5px solid #e3e8ef' }}>
              <button onClick={()=>setModal(false)} style={{ border:'.5px solid #dde3ea', background:'#fff', borderRadius:6, padding:'8px 20px', fontSize:12, color:'#5a7a94', cursor:'pointer' }}>Cancel</button>
              <button onClick={handleSubmit} disabled={saving}
                style={{ background:saving?'#8aaccc':'#16A6A1', border:'none', borderRadius:6, padding:'8px 24px', fontSize:12, fontWeight:600, color:'#fff', cursor:saving?'not-allowed':'pointer' }}>
                {saving ? 'Saving…' : (editing ? 'Update' : 'Create Campaign')}
              </button>
            </div>
          </div>
        </div>
      )}
    </ChannelLayout>
  );
}
