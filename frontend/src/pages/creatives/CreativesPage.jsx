import { useState, useEffect, useCallback } from 'react';
import { useSelector } from 'react-redux';
import { creativesAPI, usersAPI } from '../../services/api';
import usePermissions from '../../hooks/usePermissions';
import { Image, Plus, X, CheckCircle, RotateCcw, Send } from 'lucide-react';
import toast from 'react-hot-toast';
import { fmtDate } from '../../utils/format';

const STATUS_CFG = {
  requested:         { bg:'#EFF6FF', color:'#1D4ED8', label:'Requested' },
  assigned:          { bg:'#F5F3FF', color:'#5B21B6', label:'Assigned' },
  in_progress:       { bg:'#FFF7ED', color:'#B45309', label:'In Progress' },
  draft_submitted:   { bg:'#FEF9C3', color:'#854D0E', label:'📋 Draft Submitted' },
  changes_requested: { bg:'#FEF2F2', color:'#DC2626', label:'🔁 Changes Needed' },
  approved:          { bg:'#DCFCE7', color:'#166534', label:'✅ Approved' },
  published:         { bg:'#F0FDF4', color:'#065F46', label:'🚀 Published' },
  rejected:          { bg:'#FEF2F2', color:'#DC2626', label:'❌ Rejected' },
};
const PLATFORMS = ['meta_ads','google_ads','linkedin_ads','website','social_media','instagram','facebook','email','brochure','other'];
const TYPES     = ['image','video','carousel','story','reel','banner','logo','brochure','flyer','other'];
const INIT = { title:'', platform:'meta_ads', type:'image', dimensions:'', aspectRatio:'', fileFormat:'JPG, PNG', quantity:1, contentCopy:'', deadline:'', priority:'medium' };

export default function CreativesPage() {
  const { user } = useSelector(s => s.auth);
  const { can } = usePermissions();
  const canApprove = can('creatives_approve');
  const canCreate  = can('creatives_create');
  const canDesign  = can('creatives_design');

  const [items,     setItems]    = useState([]);
  const [stats,     setStats]    = useState({ stats:[], overdue:0 });
  const [designers, setDesigners]= useState([]);
  const [loading,   setLoading]  = useState(false);
  const [modal,     setModal]    = useState(null);
  const [selItem,   setSelItem]  = useState(null);
  const [form,      setForm]     = useState(INIT);
  const [saving,    setSaving]   = useState(false);
  const [filters,   setFilters]  = useState({ status:'', platform:'' });
  const [note,      setNote]     = useState('');
  const [assignId,  setAssignId] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [r, s] = await Promise.all([creativesAPI.getAll({ ...filters, limit:50 }), creativesAPI.getStats()]);
      setItems(r.data.data||[]); setStats(s.data.data||{});
    } catch { toast.error('Failed to load'); }
    finally { setLoading(false); }
  }, [filters]);

  useEffect(()=>{ load(); },[load]);
  useEffect(()=>{ usersAPI.getAll({ role:'designer', limit:20 }).then(r=>setDesigners(r.data.data||[])).catch(()=>{}); },[]);

  const openDetail = async (item) => {
    const { data } = await creativesAPI.getOne(item._id);
    setSelItem(data.data?.creative); setModal('detail'); setNote(''); setAssignId('');
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!form.title.trim()||!form.deadline) { toast.error('Title and deadline required'); return; }
    setSaving(true);
    try { await creativesAPI.create(form); toast.success('Request created!'); setModal(null); load(); }
    catch(e) { toast.error(e.message||'Failed'); }
    finally { setSaving(false); }
  };

  const handleAssign = async () => {
    if (!assignId) { toast.error('Select a designer'); return; }
    setSaving(true);
    try { await creativesAPI.assign(selItem._id,{ designerId:assignId, note }); toast.success('Assigned!'); setModal(null); load(); }
    catch(e) { toast.error(e.message||'Failed'); }
    finally { setSaving(false); }
  };

  const handleStart = async () => {
    try { await creativesAPI.start(selItem._id); toast.success('Work started'); setModal(null); load(); }
    catch(e) { toast.error(e.message||'Failed'); }
  };

  const handleSubmitDraft = async () => {
    if (!note.trim()) { toast.error('Note required when submitting'); return; }
    setSaving(true);
    try { await creativesAPI.submitDraft(selItem._id,{note}); toast.success('Draft submitted!'); setModal(null); setNote(''); load(); }
    catch(e) { toast.error(e.message||'Failed'); }
    finally { setSaving(false); }
  };

  const handleApprove = async () => {
    setSaving(true);
    try { await creativesAPI.approve(selItem._id,{note:note||'Approved'}); toast.success('Approved! ✅'); setModal(null); load(); }
    catch(e) { toast.error(e.message||'Failed'); }
    finally { setSaving(false); }
  };

  const handleRequestChanges = async () => {
    if (!note.trim()) { toast.error('Describe what changes are needed'); return; }
    setSaving(true);
    try { await creativesAPI.requestChanges(selItem._id,{note}); toast.success('Changes requested'); setModal(null); setNote(''); load(); }
    catch(e) { toast.error(e.message||'Failed'); }
    finally { setSaving(false); }
  };

  const getCount = s => stats.stats?.find(x=>x._id===s)?.count||0;
  const inp = { width:'100%', border:'.5px solid #dde3ea', borderRadius:6, padding:'7px 10px', fontSize:12, outline:'none' };

  return (
    <div>
      <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', marginBottom:16 }}>
        <div>
          <h1 style={{ fontSize:20, fontWeight:700, color:'#142B45', margin:0, display:'flex', alignItems:'center', gap:8 }}><Image size={20} style={{ color:'#8B5CF6' }}/> Creative Requests</h1>
          <p style={{ fontSize:12, color:'#5a7a94', marginTop:3 }}>Manage creative assets across all marketing channels</p>
        </div>
        {canCreate&&<button onClick={()=>{setForm(INIT);setModal('create');}} style={{ display:'flex', alignItems:'center', gap:5, background:'#8B5CF6', border:'none', borderRadius:6, padding:'8px 16px', fontSize:12, color:'#fff', cursor:'pointer', fontWeight:600 }}><Plus size={14}/> New Request</button>}
      </div>

      {/* Stats */}
      <div style={{ display:'grid', gridTemplateColumns:'repeat(6,1fr)', gap:10, marginBottom:14 }}>
        {[['Requested',getCount('requested'),'#1D4ED8'],['Assigned',getCount('assigned'),'#5B21B6'],['In Progress',getCount('in_progress'),'#B45309'],['Review',getCount('draft_submitted'),'#854D0E'],['Approved',getCount('approved'),'#16A6A1'],['Overdue',stats.overdue||0,'#DC2626']].map(([l,v,c])=>(
          <div key={l} style={{ background:'#fff', border:`.5px solid ${c}22`, borderRadius:8, padding:'10px 12px' }}>
            <div style={{ fontSize:10, color:'#5a7a94', marginBottom:4 }}>{l}</div>
            <div style={{ fontSize:20, fontWeight:700, color:c }}>{v}</div>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="mos-card" style={{ marginBottom:12, display:'flex', gap:10 }}>
        {[{k:'status',ph:'All Status',opts:Object.entries(STATUS_CFG).map(([v,c])=>[v,c.label])},{k:'platform',ph:'All Platforms',opts:PLATFORMS.map(p=>[p,p.replace(/_/g,' ')])}].map(f=>(
          <select key={f.k} value={filters[f.k]} onChange={e=>setFilters(p=>({...p,[f.k]:e.target.value}))} style={{ border:'.5px solid #dde3ea', borderRadius:6, padding:'6px 10px', fontSize:12, outline:'none', background:'#fff' }}>
            <option value="">{f.ph}</option>
            {f.opts.map(([v,l])=><option key={v} value={v}>{l}</option>)}
          </select>
        ))}
      </div>

      {/* Grid */}
      {loading
        ? <div style={{ padding:40, textAlign:'center', color:'#8aaccc' }}>Loading…</div>
        : !items.length
          ? <div style={{ background:'#fff', borderRadius:10, border:'.5px solid #e3e8ef', padding:'50px 20px', textAlign:'center' }}><Image size={40} style={{ color:'#c8d6e5', marginBottom:12 }}/><div style={{ fontSize:14, fontWeight:600, color:'#142B45' }}>No creative requests</div></div>
          : <div style={{ display:'grid', gridTemplateColumns:'repeat(3,1fr)', gap:12 }}>
              {items.map(item=>{
                const sc = STATUS_CFG[item.status]||STATUS_CFG.requested;
                const overdue = new Date(item.deadline)<new Date()&&!['approved','published','rejected'].includes(item.status);
                return (
                  <div key={item._id} onClick={()=>openDetail(item)}
                    style={{ background:'#fff', borderRadius:10, border:`.5px solid ${overdue?'#FECACA':'#e3e8ef'}`, padding:14, cursor:'pointer' }}
                    onMouseEnter={e=>e.currentTarget.style.background='#f9fafb'}
                    onMouseLeave={e=>e.currentTarget.style.background='#fff'}>
                    <div style={{ display:'flex', justifyContent:'space-between', marginBottom:7 }}>
                      <span style={{ background:sc.bg, color:sc.color, fontSize:10, fontWeight:500, padding:'2px 8px', borderRadius:99 }}>{sc.label}</span>
                      <span style={{ fontSize:10, color:item.priority==='urgent'?'#DC2626':item.priority==='high'?'#D97706':'#6B7280', fontWeight:600, textTransform:'capitalize' }}>{item.priority}</span>
                    </div>
                    <div style={{ fontSize:13, fontWeight:600, color:'#142B45', marginBottom:4 }}>{item.title}</div>
                    <div style={{ fontSize:11, color:'#5a7a94', marginBottom:8 }}>{item.platform?.replace(/_/g,' ')} · {item.type} · Qty: {item.quantity}</div>
                    {item.dimensions&&<div style={{ fontSize:10, color:'#8aaccc' }}>📐 {item.dimensions}</div>}
                    <div style={{ display:'flex', justifyContent:'space-between', marginTop:10, paddingTop:8, borderTop:'.5px solid #f3f5f7' }}>
                      <span style={{ fontSize:11, color:overdue?'#DC2626':'#5a7a94' }}>{overdue?'⚠️ ':'📅 '}{fmtDate(item.deadline)}</span>
                      {item.assignedDesigner&&<span style={{ fontSize:11 }}>👨‍🎨 {item.assignedDesigner.name}</span>}
                    </div>
                    {item.revisionCount>0&&<div style={{ fontSize:10, color:'#B45309', marginTop:4 }}>🔁 {item.revisionCount} revision(s)</div>}
                  </div>
                );
              })}
            </div>
      }

      {/* CREATE MODAL */}
      {modal==='create'&&(
        <div style={{ position:'fixed', inset:0, background:'rgba(0,0,0,0.5)', zIndex:1000, display:'flex', alignItems:'center', justifyContent:'center', padding:16 }}>
          <div style={{ background:'#fff', borderRadius:12, width:'100%', maxWidth:580, maxHeight:'92vh', display:'flex', flexDirection:'column' }}>
            <div style={{ display:'flex', justifyContent:'space-between', padding:'14px 20px', borderBottom:'.5px solid #e3e8ef' }}>
              <span style={{ fontSize:14, fontWeight:700, color:'#142B45' }}>New Creative Request</span>
              <button onClick={()=>setModal(null)} style={{ background:'none', border:'none', cursor:'pointer' }}><X size={16}/></button>
            </div>
            <form onSubmit={handleCreate} style={{ flex:1, overflowY:'auto', padding:20 }}>
              <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:14 }}>
                <div style={{ gridColumn:'span 2' }}>
                  <label style={{ fontSize:11, color:'#5a7a94', display:'block', marginBottom:3 }}>Title *</label>
                  <input value={form.title} onChange={e=>setForm(p=>({...p,title:e.target.value}))} required placeholder="e.g. Summer Sale Banner — 1080x1080" style={inp}/>
                </div>
                <div>
                  <label style={{ fontSize:11, color:'#5a7a94', display:'block', marginBottom:3 }}>Platform *</label>
                  <select value={form.platform} onChange={e=>setForm(p=>({...p,platform:e.target.value}))} style={{ ...inp, background:'#fff' }}>{PLATFORMS.map(v=><option key={v} value={v}>{v.replace(/_/g,' ')}</option>)}</select>
                </div>
                <div>
                  <label style={{ fontSize:11, color:'#5a7a94', display:'block', marginBottom:3 }}>Type *</label>
                  <select value={form.type} onChange={e=>setForm(p=>({...p,type:e.target.value}))} style={{ ...inp, background:'#fff' }}>{TYPES.map(v=><option key={v} value={v}>{v}</option>)}</select>
                </div>
                {[['dimensions','Dimensions','1080x1080 px'],['aspectRatio','Aspect Ratio','1:1 / 9:16'],['fileFormat','File Format','JPG, PNG, MP4']].map(([k,l,ph])=>(
                  <div key={k}><label style={{ fontSize:11, color:'#5a7a94', display:'block', marginBottom:3 }}>{l}</label><input value={form[k]} onChange={e=>setForm(p=>({...p,[k]:e.target.value}))} placeholder={ph} style={inp}/></div>
                ))}
                <div>
                  <label style={{ fontSize:11, color:'#5a7a94', display:'block', marginBottom:3 }}>Quantity</label>
                  <input type="number" min="1" value={form.quantity} onChange={e=>setForm(p=>({...p,quantity:Number(e.target.value)}))} style={inp}/>
                </div>
                <div>
                  <label style={{ fontSize:11, color:'#5a7a94', display:'block', marginBottom:3 }}>Deadline *</label>
                  <input type="date" value={form.deadline} onChange={e=>setForm(p=>({...p,deadline:e.target.value}))} required style={inp}/>
                </div>
                <div>
                  <label style={{ fontSize:11, color:'#5a7a94', display:'block', marginBottom:3 }}>Priority</label>
                  <select value={form.priority} onChange={e=>setForm(p=>({...p,priority:e.target.value}))} style={{ ...inp, background:'#fff' }}>{['low','medium','high','urgent'].map(v=><option key={v} value={v}>{v}</option>)}</select>
                </div>
                <div style={{ gridColumn:'span 2' }}>
                  <label style={{ fontSize:11, color:'#5a7a94', display:'block', marginBottom:3 }}>Content Copy / Brief</label>
                  <textarea value={form.contentCopy} onChange={e=>setForm(p=>({...p,contentCopy:e.target.value}))} rows={4} placeholder="Headline, tagline, CTA, colors, reference links…" style={{ ...inp, resize:'vertical' }}/>
                </div>
              </div>
            </form>
            <div style={{ display:'flex', justifyContent:'flex-end', gap:8, padding:'12px 20px', borderTop:'.5px solid #e3e8ef' }}>
              <button onClick={()=>setModal(null)} style={{ border:'.5px solid #dde3ea', background:'#fff', borderRadius:6, padding:'8px 20px', fontSize:12, color:'#5a7a94', cursor:'pointer' }}>Cancel</button>
              <button onClick={handleCreate} disabled={saving} style={{ background:saving?'#8aaccc':'#8B5CF6', border:'none', borderRadius:6, padding:'8px 24px', fontSize:12, fontWeight:600, color:'#fff', cursor:saving?'not-allowed':'pointer' }}>{saving?'Creating…':'Create Request'}</button>
            </div>
          </div>
        </div>
      )}

      {/* DETAIL PANEL */}
      {modal==='detail'&&selItem&&(
        <div style={{ position:'fixed', inset:0, background:'rgba(0,0,0,0.5)', zIndex:1000, display:'flex', alignItems:'flex-start', justifyContent:'flex-end' }}>
          <div style={{ background:'#fff', width:480, height:'100vh', display:'flex', flexDirection:'column', boxShadow:'-10px 0 40px rgba(0,0,0,0.15)' }}>
            <div style={{ background:'#8B5CF6', padding:'16px 20px', color:'#fff' }}>
              <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start' }}>
                <div><div style={{ fontSize:11, opacity:.7, marginBottom:4 }}>{selItem.creativeId} · {selItem.platform?.replace(/_/g,' ')} · {selItem.type}</div><div style={{ fontSize:15, fontWeight:700 }}>{selItem.title}</div></div>
                <button onClick={()=>setModal(null)} style={{ background:'rgba(255,255,255,.1)', border:'none', borderRadius:6, padding:5, cursor:'pointer', color:'#fff' }}><X size={16}/></button>
              </div>
              <div style={{ display:'flex', gap:8, marginTop:10 }}>
                <span style={{ background:'rgba(255,255,255,.2)', fontSize:10, padding:'2px 8px', borderRadius:99 }}>{STATUS_CFG[selItem.status]?.label}</span>
                <span style={{ background:'rgba(255,255,255,.2)', fontSize:10, padding:'2px 8px', borderRadius:99 }}>📅 {fmtDate(selItem.deadline)}</span>
              </div>
            </div>
            <div style={{ flex:1, overflowY:'auto', padding:20 }}>
              {/* Info */}
              {[['Dimensions',selItem.dimensions],['Aspect Ratio',selItem.aspectRatio],['Format',selItem.fileFormat],['Quantity',selItem.quantity],['Priority',selItem.priority],['Requested By',selItem.requestedBy?.name],['Designer',selItem.assignedDesigner?.name||'Unassigned'],['Revisions',selItem.revisionCount]].filter(([,v])=>v!=null&&v!=='').map(([l,v])=>(
                <div key={l} style={{ display:'flex', justifyContent:'space-between', fontSize:12, padding:'5px 0', borderBottom:'.5px solid #f3f5f7' }}>
                  <span style={{ color:'#5a7a94' }}>{l}</span><span style={{ color:'#283441', fontWeight:500 }}>{v}</span>
                </div>
              ))}
              {selItem.contentCopy&&<div style={{ marginTop:12, background:'#f9fafb', borderRadius:8, padding:'10px 12px' }}><div style={{ fontSize:10, fontWeight:600, color:'#5a7a94', marginBottom:4 }}>BRIEF</div><div style={{ fontSize:12, color:'#283441', lineHeight:1.6 }}>{selItem.contentCopy}</div></div>}
              {selItem.revisionNotes&&<div style={{ marginTop:10, background:'#FEF2F2', border:'.5px solid #FECACA', borderRadius:8, padding:'10px 12px' }}><div style={{ fontSize:10, fontWeight:600, color:'#DC2626', marginBottom:4 }}>REVISION REQUEST</div><div style={{ fontSize:12 }}>{selItem.revisionNotes}</div></div>}

              {/* History */}
              {(selItem.history||[]).length>0&&(
                <div style={{ marginTop:16 }}>
                  <div style={{ fontSize:11, fontWeight:600, color:'#142B45', marginBottom:8, textTransform:'uppercase', letterSpacing:'.5px' }}>Workflow History</div>
                  {[...selItem.history].reverse().slice(0,5).map((h,i)=>(
                    <div key={i} style={{ display:'flex', gap:8, marginBottom:8 }}>
                      <div style={{ width:8, height:8, borderRadius:'50%', background:'#8B5CF6', marginTop:4, flexShrink:0 }}></div>
                      <div><div style={{ fontSize:12, fontWeight:500, color:'#283441', textTransform:'capitalize' }}>{h.status?.replace(/_/g,' ')}</div>{h.note&&<div style={{ fontSize:11, color:'#5a7a94' }}>{h.note}</div>}</div>
                    </div>
                  ))}
                </div>
              )}

              {/* Actions */}
              <div style={{ marginTop:20, paddingTop:16, borderTop:'.5px solid #e3e8ef' }}>
                {/* Manager assign */}
                {canApprove&&['requested','assigned'].includes(selItem.status)&&(
                  <div>
                    <div style={{ fontSize:12, fontWeight:600, color:'#142B45', marginBottom:8 }}>Assign to Designer</div>
                    <select value={assignId} onChange={e=>setAssignId(e.target.value)} style={{ width:'100%', border:'.5px solid #dde3ea', borderRadius:6, padding:'8px 10px', fontSize:12, outline:'none', background:'#fff', marginBottom:8 }}>
                      <option value="">Select designer…</option>
                      {designers.map(d=><option key={d._id} value={d._id}>{d.name}</option>)}
                    </select>
                    <input value={note} onChange={e=>setNote(e.target.value)} placeholder="Note for designer (optional)" style={{ ...inp, marginBottom:8 }}/>
                    <button onClick={handleAssign} disabled={saving||!assignId} style={{ width:'100%', background:saving?'#8aaccc':'#8B5CF6', border:'none', borderRadius:6, padding:'8px', fontSize:12, fontWeight:600, color:'#fff', cursor:'pointer' }}>Assign Designer</button>
                  </div>
                )}
                {/* Designer submit */}
                {canDesign&&selItem.assignedDesigner?._id===user?._id&&['assigned','in_progress','changes_requested'].includes(selItem.status)&&(
                  <div>
                    {selItem.status==='assigned'&&<button onClick={handleStart} style={{ width:'100%', background:'#3b82f6', border:'none', borderRadius:6, padding:'8px', fontSize:12, fontWeight:600, color:'#fff', cursor:'pointer', marginBottom:10 }}>▶ Start Work</button>}
                    <div style={{ fontSize:12, fontWeight:600, color:'#142B45', marginBottom:8 }}>Submit Draft for Review</div>
                    <textarea value={note} onChange={e=>setNote(e.target.value)} rows={3} placeholder="Describe your design, add links or notes…" style={{ ...inp, resize:'vertical', marginBottom:8 }}/>
                    <button onClick={handleSubmitDraft} disabled={saving||!note.trim()} style={{ width:'100%', background:saving?'#8aaccc':'#16A6A1', border:'none', borderRadius:6, padding:'8px', fontSize:12, fontWeight:600, color:'#fff', cursor:'pointer', display:'flex', alignItems:'center', justifyContent:'center', gap:6 }}><Send size={12}/> Submit Draft</button>
                  </div>
                )}
                {/* Manager review */}
                {canApprove&&selItem.status==='draft_submitted'&&(
                  <div>
                    <div style={{ fontSize:12, fontWeight:600, color:'#142B45', marginBottom:8 }}>Review Draft</div>
                    <textarea value={note} onChange={e=>setNote(e.target.value)} rows={3} placeholder="Approval note or changes needed…" style={{ ...inp, resize:'vertical', marginBottom:8 }}/>
                    <div style={{ display:'flex', gap:8 }}>
                      <button onClick={handleApprove} disabled={saving} style={{ flex:1, background:'#16A6A1', border:'none', borderRadius:6, padding:'8px', fontSize:12, fontWeight:600, color:'#fff', cursor:'pointer', display:'flex', alignItems:'center', justifyContent:'center', gap:4 }}><CheckCircle size={13}/> Approve</button>
                      <button onClick={handleRequestChanges} disabled={saving||!note.trim()} style={{ flex:1, background:'#e74c3c', border:'none', borderRadius:6, padding:'8px', fontSize:12, fontWeight:600, color:'#fff', cursor:'pointer', display:'flex', alignItems:'center', justifyContent:'center', gap:4 }}><RotateCcw size={13}/> Request Changes</button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
