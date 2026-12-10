import { useState, useEffect, useCallback } from 'react';
import { useSelector } from 'react-redux';
import { tasksAPI, usersAPI } from '../../services/api';
import usePermissions from '../../hooks/usePermissions';
import { CheckSquare, Plus, Trophy, Clock, AlertCircle, CheckCircle, XCircle, MessageSquare, Send, RotateCcw, Play, X } from 'lucide-react';
import toast from 'react-hot-toast';
import { fmtDate, fmtRelative } from '../../utils/format';

const STATUS_CFG = {
  pending:              { bg:'#F9FAFB', color:'#4B5563',  label:'Pending' },
  in_progress:          { bg:'#EFF6FF', color:'#1D4ED8',  label:'In Progress' },
  pending_verification: { bg:'#FFF7ED', color:'#B45309',  label:'⏳ Awaiting Verification' },
  verified:             { bg:'#DCFCE7', color:'#166534',  label:'✅ Verified' },
  rejected:             { bg:'#FEF2F2', color:'#DC2626',  label:'❌ Rejected' },
  completed:            { bg:'#ECFDF5', color:'#065F46',  label:'Completed' },
  cancelled:            { bg:'#F3F4F6', color:'#6B7280',  label:'Cancelled' },
};
const PRI = { low:'#6B7280', medium:'#2563EB', high:'#D97706', urgent:'#DC2626' };
const fmtNum = n => typeof n==='number'?n.toLocaleString():'—';

export default function TasksPage() {
  const { user } = useSelector(s => s.auth);
  const { can } = usePermissions();
  const canCreate = can('tasks_create');
  const canVerify = can('tasks_verify');

  const [tasks,      setTasks]      = useState([]);
  const [stats,      setStats]      = useState(null);
  const [board,      setBoard]      = useState([]);
  const [users,      setUsers]      = useState([]);
  const [loading,    setLoading]    = useState(false);
  const [modal,      setModal]      = useState(null);
  const [selTask,    setSelTask]    = useState(null);
  const [tab,        setTab]        = useState('all');
  const [filters,    setFilters]    = useState({ status:'', priority:'', category:'' });
  const [form,       setForm]       = useState({ title:'', description:'', category:'other', priority:'medium', assignedTo:'', dueDate:'', maxScore:10, verificationRequired:true });
  const [submitNote, setSubmitNote] = useState('');
  const [verifyData, setVerifyData] = useState({ approved:true, verificationNote:'', score:10 });
  const [comment,    setComment]    = useState('');
  const [saving,     setSaving]     = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = { ...filters };
      if (tab==='my') params.myTasks='true';
      if (tab==='pending_verification') params.status='pending_verification';
      const [t,s] = await Promise.all([tasksAPI.getAll(params), tasksAPI.getStats()]);
      setTasks(t.data.data||[]); setStats(s.data.data);
    } catch { toast.error('Failed to load tasks'); }
    finally { setLoading(false); }
  }, [filters, tab]);

  useEffect(()=>{ load(); },[load]);
  useEffect(()=>{
    if (canCreate) usersAPI.getAll({ limit:50 }).then(r=>setUsers(r.data.data||[])).catch(()=>{});
    tasksAPI.getLeaderboard().then(r=>setBoard(r.data.data?.leaderboard||[])).catch(()=>{});
  },[canCreate]);

  const openDetail = async (task) => {
    const { data } = await tasksAPI.getOne(task._id);
    setSelTask(data.data?.task); setModal('detail');
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!form.title.trim()||!form.assignedTo||!form.dueDate) { toast.error('Title, assignee and due date required'); return; }
    setSaving(true);
    try { await tasksAPI.create(form); toast.success('Task created!'); setModal(null); load(); }
    catch(e) { toast.error(e.message||'Failed'); }
    finally { setSaving(false); }
  };

  const handleStart = async () => {
    try { await tasksAPI.start(selTask._id); toast.success('Task started!'); load(); setModal(null); }
    catch(e) { toast.error(e.message||'Failed'); }
  };

  const handleSubmit = async () => {
    if (!submitNote.trim()) { toast.error('Completion note required'); return; }
    setSaving(true);
    try { await tasksAPI.submit(selTask._id,{completionNote:submitNote}); toast.success('Submitted for verification!'); setModal(null); setSubmitNote(''); load(); }
    catch(e) { toast.error(e.message||'Failed'); }
    finally { setSaving(false); }
  };

  const handleVerify = async () => {
    if (!verifyData.verificationNote.trim()) { toast.error('Verification message is required'); return; }
    setSaving(true);
    try { await tasksAPI.verify(selTask._id,verifyData); toast.success(verifyData.approved?'✅ Verified!':'❌ Rejected'); setModal(null); load();
      tasksAPI.getLeaderboard().then(r=>setBoard(r.data.data?.leaderboard||[])).catch(()=>{}); }
    catch(e) { toast.error(e.message||'Failed'); }
    finally { setSaving(false); }
  };

  const handleResubmit = async () => {
    if (!submitNote.trim()) { toast.error('Note required'); return; }
    setSaving(true);
    try { await tasksAPI.resubmit(selTask._id,{completionNote:submitNote}); toast.success('Resubmitted!'); setModal(null); setSubmitNote(''); load(); }
    catch(e) { toast.error(e.message||'Failed'); }
    finally { setSaving(false); }
  };

  const handleComment = async () => {
    if (!comment.trim()) return;
    try { const { data } = await tasksAPI.comment(selTask._id,{text:comment}); setSelTask(data.data?.task); setComment(''); }
    catch { toast.error('Comment failed'); }
  };

  const getCount = s => stats?.byStatus?.find(x=>x._id===s)?.count||0;
  const inp = { width:'100%', border:'.5px solid #dde3ea', borderRadius:6, padding:'8px 10px', fontSize:12, outline:'none' };

  return (
    <div>
      {/* Header */}
      <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', marginBottom:16 }}>
        <div>
          <h1 style={{ fontSize:20, fontWeight:700, color:'#142B45', margin:0, display:'flex', alignItems:'center', gap:8 }}><CheckSquare size={20} style={{ color:'#16A6A1' }}/> Task Management</h1>
          <p style={{ fontSize:12, color:'#5a7a94', marginTop:3 }}>Assign, verify and score tasks — with leaderboard</p>
        </div>
        <div style={{ display:'flex', gap:8 }}>
          <button onClick={()=>setModal('leaderboard')} style={{ display:'flex', alignItems:'center', gap:4, border:'.5px solid #E9B44C', background:'#FFF7ED', borderRadius:6, padding:'7px 14px', fontSize:12, color:'#B45309', cursor:'pointer', fontWeight:500 }}><Trophy size={13}/> Leaderboard</button>
          {canCreate && <button onClick={()=>setModal('create')} style={{ display:'flex', alignItems:'center', gap:4, background:'#16A6A1', border:'none', borderRadius:6, padding:'7px 16px', fontSize:12, color:'#fff', cursor:'pointer', fontWeight:600 }}><Plus size={13}/> New Task</button>}
        </div>
      </div>

      {/* Stats */}
      <div style={{ display:'grid', gridTemplateColumns:'repeat(6,1fr)', gap:10, marginBottom:14 }}>
        {[['Total',tasks.length,'#142B45'],['Pending',getCount('pending'),'#6B7280'],['In Progress',getCount('in_progress'),'#2563EB'],['Awaiting',getCount('pending_verification'),'#B45309'],['Verified',getCount('verified'),'#16A6A1'],['Overdue',stats?.overdue||0,'#DC2626']].map(([l,v,c])=>(
          <div key={l} style={{ background:'#fff', border:`.5px solid ${c}22`, borderRadius:8, padding:'10px 12px' }}>
            <div style={{ fontSize:10, color:'#5a7a94', marginBottom:4 }}>{l}</div>
            <div style={{ fontSize:20, fontWeight:700, color:c }}>{fmtNum(v)}</div>
          </div>
        ))}
      </div>

      {/* Tabs + Filters */}
      <div className="mos-card" style={{ marginBottom:12, display:'flex', gap:12, alignItems:'center', flexWrap:'wrap' }}>
        <div style={{ display:'flex' }}>
          {[['all','All'],['my','My Tasks'],...(canVerify?[['pending_verification',`⏳ Awaiting (${getCount('pending_verification')})`]]:[])]
            .map(([k,l])=>(
              <button key={k} onClick={()=>setTab(k)} style={{ padding:'7px 14px', fontSize:12, border:'none', background:'none', cursor:'pointer', color:tab===k?'#16A6A1':'#5a7a94', fontWeight:tab===k?700:400, borderBottom:tab===k?'2px solid #16A6A1':'2px solid transparent' }}>{l}</button>
            ))}
        </div>
        <div style={{ marginLeft:'auto', display:'flex', gap:8 }}>
          {[
            {k:'status',   ph:'All Status',   opts:[['pending','Pending'],['in_progress','In Progress'],['pending_verification','Awaiting'],['verified','Verified'],['rejected','Rejected']]},
            {k:'priority', ph:'All Priority', opts:[['low','Low'],['medium','Medium'],['high','High'],['urgent','Urgent']]},
          ].map(f=>(
            <select key={f.k} value={filters[f.k]} onChange={e=>setFilters(p=>({...p,[f.k]:e.target.value}))}
              style={{ border:'.5px solid #dde3ea', borderRadius:6, padding:'6px 10px', fontSize:12, outline:'none', background:'#fff' }}>
              <option value="">{f.ph}</option>
              {f.opts.map(([v,l])=><option key={v} value={v}>{l}</option>)}
            </select>
          ))}
        </div>
      </div>

      {/* Task list */}
      {loading
        ? <div style={{ padding:40, textAlign:'center', color:'#8aaccc' }}>Loading…</div>
        : !tasks.length
          ? <div style={{ background:'#fff', borderRadius:10, border:'.5px solid #e3e8ef', padding:'50px 20px', textAlign:'center' }}><CheckSquare size={40} style={{ color:'#c8d6e5', marginBottom:12 }}/><div style={{ fontSize:14, fontWeight:600, color:'#142B45' }}>No tasks found</div></div>
          : tasks.map(task=>{
              const sc = STATUS_CFG[task.status]||STATUS_CFG.pending;
              const overdue = new Date(task.dueDate)<new Date()&&!['verified','cancelled','completed'].includes(task.status);
              return (
                <div key={task._id} onClick={()=>openDetail(task)}
                  style={{ background:'#fff', borderRadius:10, border:`.5px solid ${overdue?'#FECACA':task.status==='pending_verification'?'#FDE68A':'#e3e8ef'}`, padding:'13px 16px', cursor:'pointer', display:'flex', gap:12, alignItems:'flex-start', marginBottom:8 }}
                  onMouseEnter={e=>e.currentTarget.style.background='#f9fafb'}
                  onMouseLeave={e=>e.currentTarget.style.background='#fff'}>
                  <div style={{ width:4, height:40, background:PRI[task.priority]||'#6B7280', borderRadius:2, flexShrink:0, marginTop:2 }}></div>
                  <div style={{ flex:1 }}>
                    <div style={{ display:'flex', alignItems:'center', gap:8, marginBottom:3 }}>
                      <span style={{ fontSize:13, fontWeight:600, color:'#142B45', flex:1 }}>{task.title}</span>
                      <span style={{ background:sc.bg, color:sc.color, fontSize:10, fontWeight:500, padding:'2px 8px', borderRadius:99, whiteSpace:'nowrap' }}>{sc.label}</span>
                    </div>
                    <div style={{ display:'flex', gap:12, fontSize:11, color:'#5a7a94', flexWrap:'wrap' }}>
                      <span>👤 {task.assignedTo?.name||'—'}</span>
                      <span style={{ color:overdue?'#DC2626':'#5a7a94' }}>📅 {overdue?'⚠️ Overdue: ':''}{fmtDate(task.dueDate)}</span>
                      <span>📂 {task.category?.replace('_',' ')}</span>
                      <span>🏆 {task.maxScore} pts</span>
                      {task.scoreAwarded>0&&<span style={{ color:'#27ae60', fontWeight:600 }}>✨ {task.scoreAwarded} pts earned</span>}
                      {task.comments?.length>0&&<span><MessageSquare size={10}/> {task.comments.length}</span>}
                    </div>
                  </div>
                </div>
              );
            })
      }

      {/* CREATE MODAL */}
      {modal==='create'&&(
        <div style={{ position:'fixed', inset:0, background:'rgba(0,0,0,0.5)', zIndex:1000, display:'flex', alignItems:'center', justifyContent:'center', padding:16 }}>
          <div style={{ background:'#fff', borderRadius:12, width:'100%', maxWidth:540, maxHeight:'90vh', display:'flex', flexDirection:'column' }}>
            <div style={{ display:'flex', justifyContent:'space-between', padding:'14px 20px', borderBottom:'.5px solid #e3e8ef' }}>
              <span style={{ fontSize:14, fontWeight:700, color:'#142B45' }}>Create New Task</span>
              <button onClick={()=>setModal(null)} style={{ background:'none', border:'none', cursor:'pointer' }}><X size={16}/></button>
            </div>
            <div style={{ flex:1, overflowY:'auto', padding:20 }}>
              <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:14 }}>
                <div style={{ gridColumn:'span 2' }}>
                  <label style={{ fontSize:11, color:'#5a7a94', display:'block', marginBottom:3 }}>Task Title *</label>
                  <input value={form.title} onChange={e=>setForm(p=>({...p,title:e.target.value}))} required placeholder="What needs to be done?" style={inp}/>
                </div>
                <div style={{ gridColumn:'span 2' }}>
                  <label style={{ fontSize:11, color:'#5a7a94', display:'block', marginBottom:3 }}>Description</label>
                  <textarea value={form.description} onChange={e=>setForm(p=>({...p,description:e.target.value}))} rows={3} placeholder="Detailed instructions…" style={{ ...inp, resize:'vertical' }}/>
                </div>
                <div>
                  <label style={{ fontSize:11, color:'#5a7a94', display:'block', marginBottom:3 }}>Assign To *</label>
                  <select value={form.assignedTo} onChange={e=>setForm(p=>({...p,assignedTo:e.target.value}))} required style={{ ...inp, background:'#fff' }}>
                    <option value="">Select member…</option>
                    {users.map(u=><option key={u._id} value={u._id}>{u.name}</option>)}
                  </select>
                </div>
                <div>
                  <label style={{ fontSize:11, color:'#5a7a94', display:'block', marginBottom:3 }}>Due Date *</label>
                  <input type="date" value={form.dueDate} onChange={e=>setForm(p=>({...p,dueDate:e.target.value}))} required style={inp}/>
                </div>
                <div>
                  <label style={{ fontSize:11, color:'#5a7a94', display:'block', marginBottom:3 }}>Priority</label>
                  <select value={form.priority} onChange={e=>setForm(p=>({...p,priority:e.target.value}))} style={{ ...inp, background:'#fff' }}>
                    {['low','medium','high','urgent'].map(v=><option key={v} value={v}>{v}</option>)}
                  </select>
                </div>
                <div>
                  <label style={{ fontSize:11, color:'#5a7a94', display:'block', marginBottom:3 }}>Category</label>
                  <select value={form.category} onChange={e=>setForm(p=>({...p,category:e.target.value}))} style={{ ...inp, background:'#fff' }}>
                    {['lead_followup','campaign','content','design','seo','reporting','meeting','admin','other'].map(v=><option key={v} value={v}>{v.replace('_',' ')}</option>)}
                  </select>
                </div>
                <div>
                  <label style={{ fontSize:11, color:'#5a7a94', display:'block', marginBottom:3 }}>Max Score (Points)</label>
                  <input type="number" min="1" max="100" value={form.maxScore} onChange={e=>setForm(p=>({...p,maxScore:Number(e.target.value)}))} style={inp}/>
                </div>
                <div style={{ gridColumn:'span 2', display:'flex', alignItems:'center', gap:8 }}>
                  <input type="checkbox" checked={form.verificationRequired} onChange={e=>setForm(p=>({...p,verificationRequired:e.target.checked}))} style={{ accentColor:'#16A6A1' }}/>
                  <label style={{ fontSize:12, color:'#283441', cursor:'pointer' }}>Require manager verification (points are awarded only after verification)</label>
                </div>
              </div>
            </div>
            <div style={{ display:'flex', justifyContent:'flex-end', gap:8, padding:'12px 20px', borderTop:'.5px solid #e3e8ef' }}>
              <button onClick={()=>setModal(null)} style={{ border:'.5px solid #dde3ea', background:'#fff', borderRadius:6, padding:'8px 20px', fontSize:12, color:'#5a7a94', cursor:'pointer' }}>Cancel</button>
              <button onClick={handleCreate} disabled={saving} style={{ background:saving?'#8aaccc':'#16A6A1', border:'none', borderRadius:6, padding:'8px 24px', fontSize:12, fontWeight:600, color:'#fff', cursor:saving?'not-allowed':'pointer' }}>{saving?'Creating…':'Create Task'}</button>
            </div>
          </div>
        </div>
      )}

      {/* DETAIL PANEL */}
      {modal==='detail'&&selTask&&(
        <div style={{ position:'fixed', inset:0, background:'rgba(0,0,0,0.5)', zIndex:1000, display:'flex', alignItems:'flex-start', justifyContent:'flex-end' }}>
          <div style={{ background:'#fff', width:500, height:'100vh', display:'flex', flexDirection:'column', boxShadow:'-10px 0 40px rgba(0,0,0,0.15)' }}>
            <div style={{ background:selTask.status==='verified'?'#065F46':selTask.status==='rejected'?'#DC2626':selTask.status==='pending_verification'?'#B45309':'#142B45', padding:'16px 20px', color:'#fff' }}>
              <div style={{ display:'flex', justifyContent:'space-between' }}>
                <div>
                  <div style={{ fontSize:11, opacity:.7, marginBottom:4 }}>{selTask.taskId} · {selTask.category?.replace(/_/g,' ')}</div>
                  <div style={{ fontSize:15, fontWeight:700 }}>{selTask.title}</div>
                </div>
                <button onClick={()=>setModal(null)} style={{ background:'rgba(255,255,255,.1)', border:'none', borderRadius:6, padding:5, cursor:'pointer', color:'#fff' }}><X size={16}/></button>
              </div>
              <div style={{ display:'flex', gap:8, marginTop:10, flexWrap:'wrap' }}>
                <span style={{ background:'rgba(255,255,255,.2)', fontSize:10, padding:'2px 8px', borderRadius:99 }}>{STATUS_CFG[selTask.status]?.label}</span>
                <span style={{ background:'rgba(255,255,255,.2)', fontSize:10, padding:'2px 8px', borderRadius:99 }}>{selTask.priority} priority</span>
                {selTask.scoreAwarded>0&&<span style={{ background:'#E9B44C', color:'#142B45', fontSize:10, padding:'2px 8px', borderRadius:99, fontWeight:700 }}>⭐ {selTask.scoreAwarded}/{selTask.maxScore} pts</span>}
              </div>
            </div>
            <div style={{ flex:1, overflowY:'auto', padding:20 }}>
              <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:8, marginBottom:14 }}>
                {[['Assigned To',selTask.assignedTo?.name],['Due Date',fmtDate(selTask.dueDate)],['Max Score',`${selTask.maxScore} pts`],['Assigned By',selTask.assignedBy?.name]].map(([l,v])=>(
                  <div key={l} style={{ background:'#f9fafb', borderRadius:7, padding:'8px 10px' }}>
                    <div style={{ fontSize:10, color:'#5a7a94', marginBottom:2 }}>{l}</div>
                    <div style={{ fontSize:12, fontWeight:500, color:'#283441' }}>{v||'—'}</div>
                  </div>
                ))}
              </div>
              {selTask.description&&<div style={{ background:'#f9fafb', borderRadius:8, padding:'10px 12px', fontSize:12, color:'#283441', marginBottom:12 }}>{selTask.description}</div>}
              {selTask.completionNote&&<div style={{ background:'#EFF6FF', border:'.5px solid #93C5FD', borderRadius:8, padding:'10px 12px', marginBottom:12 }}><div style={{ fontSize:10, fontWeight:600, color:'#1D4ED8', marginBottom:4 }}>📝 Completion Note</div><div style={{ fontSize:12 }}>{selTask.completionNote}</div></div>}
              {selTask.verificationNote&&<div style={{ background:selTask.status==='verified'?'#DCFCE7':'#FEF2F2', border:`.5px solid ${selTask.status==='verified'?'#86EFAC':'#FECACA'}`, borderRadius:8, padding:'10px 12px', marginBottom:12 }}><div style={{ fontSize:10, fontWeight:600, color:selTask.status==='verified'?'#166534':'#DC2626', marginBottom:4 }}>{selTask.status==='verified'?'✅ Manager Note':'❌ Rejection'}</div><div style={{ fontSize:12 }}>{selTask.verificationNote||selTask.rejectionReason}</div></div>}

              {/* Actions */}
              <div style={{ display:'flex', gap:8, flexWrap:'wrap', marginBottom:14 }}>
                {selTask.assignedTo?._id===user?._id&&selTask.status==='pending'&&<button onClick={handleStart} style={{ display:'flex', alignItems:'center', gap:4, background:'#3b82f6', border:'none', borderRadius:6, padding:'7px 14px', fontSize:12, color:'#fff', cursor:'pointer' }}><Play size={12}/> Start</button>}
                {selTask.assignedTo?._id===user?._id&&selTask.status==='in_progress'&&<button onClick={()=>setModal('submit')} style={{ display:'flex', alignItems:'center', gap:4, background:'#16A6A1', border:'none', borderRadius:6, padding:'7px 14px', fontSize:12, color:'#fff', cursor:'pointer' }}><Send size={12}/> Submit</button>}
                {selTask.assignedTo?._id===user?._id&&selTask.status==='rejected'&&<button onClick={()=>setModal('submit')} style={{ display:'flex', alignItems:'center', gap:4, background:'#E9B44C', border:'none', borderRadius:6, padding:'7px 14px', fontSize:12, color:'#142B45', cursor:'pointer' }}><RotateCcw size={12}/> Resubmit</button>}
                {canVerify&&selTask.assignedTo?._id!==user?._id&&selTask.status==='pending_verification'&&<button onClick={()=>{setVerifyData({approved:true,verificationNote:'',score:selTask.maxScore});setModal('verify');}} style={{ display:'flex', alignItems:'center', gap:4, background:'#16A6A1', border:'none', borderRadius:6, padding:'7px 14px', fontSize:12, color:'#fff', cursor:'pointer', fontWeight:600 }}><CheckCircle size={12}/> Verify Task</button>}
              </div>

              {/* Comments */}
              <div style={{ fontSize:11, fontWeight:600, color:'#142B45', marginBottom:8, textTransform:'uppercase', letterSpacing:'.5px' }}>Comments ({selTask.comments?.length||0})</div>
              <div style={{ maxHeight:160, overflowY:'auto', marginBottom:10 }}>
                {!(selTask.comments||[]).length
                  ? <div style={{ fontSize:12, color:'#aab8c8', textAlign:'center', padding:12 }}>No comments yet</div>
                  : (selTask.comments||[]).map((c,i)=>(
                      <div key={i} style={{ display:'flex', gap:7, marginBottom:8 }}>
                        <div style={{ width:26, height:26, borderRadius:'50%', background:c.isSystem?'#f3f5f7':'#16A6A1', color:c.isSystem?'#8aaccc':'#fff', fontSize:11, fontWeight:600, display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0 }}>{c.isSystem?'🤖':c.by?.name?.charAt(0)||'?'}</div>
                        <div style={{ flex:1 }}>
                          <div style={{ display:'flex', gap:6, alignItems:'center', marginBottom:2 }}>
                            <span style={{ fontSize:11, fontWeight:500, color:'#283441' }}>{c.isSystem?'System':c.by?.name}</span>
                            <span style={{ fontSize:10, color:'#aab8c8' }}>{fmtRelative(c.at)}</span>
                          </div>
                          <div style={{ fontSize:12, color:'#5a7a94', background:'#f9fafb', borderRadius:7, padding:'6px 10px' }}>{c.text}</div>
                        </div>
                      </div>
                    ))
                }
              </div>
              <div style={{ display:'flex', gap:8 }}>
                <input value={comment} onChange={e=>setComment(e.target.value)} placeholder="Add a comment…" onKeyDown={e=>e.key==='Enter'&&handleComment()}
                  style={{ flex:1, border:'.5px solid #dde3ea', borderRadius:6, padding:'7px 10px', fontSize:12, outline:'none' }}/>
                <button onClick={handleComment} style={{ background:'#16A6A1', border:'none', borderRadius:6, padding:'7px 12px', cursor:'pointer', color:'#fff' }}><Send size={13}/></button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SUBMIT MODAL */}
      {modal==='submit'&&selTask&&(
        <div style={{ position:'fixed', inset:0, background:'rgba(0,0,0,0.5)', zIndex:1100, display:'flex', alignItems:'center', justifyContent:'center', padding:16 }}>
          <div style={{ background:'#fff', borderRadius:12, width:'100%', maxWidth:460, padding:24 }}>
            <div style={{ fontSize:14, fontWeight:700, color:'#142B45', marginBottom:4 }}>{selTask.status==='rejected'?'🔄 Resubmit':'✅ Submit for Verification'}</div>
            <div style={{ fontSize:12, color:'#5a7a94', marginBottom:12 }}>Task: <strong>{selTask.title}</strong></div>
            <div style={{ background:'#FFF7ED', border:'.5px solid #FDE68A', borderRadius:8, padding:'10px 14px', fontSize:11, color:'#92400E', marginBottom:12 }}>
              ℹ️ Manager will verify before this task closes. Add details, links or proof of work.
            </div>
            <label style={{ fontSize:11, color:'#5a7a94', display:'block', marginBottom:4 }}>Completion Note * <span style={{ color:'#e74c3c' }}>(required)</span></label>
            <textarea value={submitNote} onChange={e=>setSubmitNote(e.target.value)} rows={4} autoFocus placeholder="Describe what you completed…"
              style={{ width:'100%', border:'.5px solid #dde3ea', borderRadius:6, padding:'8px 10px', fontSize:12, outline:'none', resize:'vertical', marginBottom:14 }}/>
            <div style={{ display:'flex', gap:8, justifyContent:'flex-end' }}>
              <button onClick={()=>setModal('detail')} style={{ border:'.5px solid #dde3ea', background:'#fff', borderRadius:6, padding:'8px 16px', fontSize:12, color:'#5a7a94', cursor:'pointer' }}>Cancel</button>
              <button onClick={selTask.status==='rejected'?handleResubmit:handleSubmit} disabled={saving||!submitNote.trim()}
                style={{ background:saving?'#8aaccc':'#16A6A1', border:'none', borderRadius:6, padding:'8px 20px', fontSize:12, fontWeight:600, color:'#fff', cursor:saving||!submitNote.trim()?'not-allowed':'pointer' }}>
                {saving?'Submitting…':'Submit'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* VERIFY MODAL */}
      {modal==='verify'&&selTask&&(
        <div style={{ position:'fixed', inset:0, background:'rgba(0,0,0,0.5)', zIndex:1100, display:'flex', alignItems:'center', justifyContent:'center', padding:16 }}>
          <div style={{ background:'#fff', borderRadius:12, width:'100%', maxWidth:480, padding:24 }}>
            <div style={{ fontSize:14, fontWeight:700, color:'#142B45', marginBottom:4 }}>Manager Verification</div>
            <div style={{ fontSize:12, color:'#5a7a94', marginBottom:12 }}>Task: <strong>{selTask.title}</strong> by {selTask.assignedTo?.name}</div>
            {selTask.completionNote&&<div style={{ background:'#EFF6FF', border:'.5px solid #93C5FD', borderRadius:8, padding:'10px 12px', marginBottom:12 }}><div style={{ fontSize:10, fontWeight:600, color:'#1D4ED8', marginBottom:4 }}>📝 Member's Note</div><div style={{ fontSize:12 }}>{selTask.completionNote}</div></div>}
            <div style={{ display:'flex', gap:8, marginBottom:14 }}>
              <button onClick={()=>setVerifyData(p=>({...p,approved:true}))} style={{ flex:1, padding:'10px', borderRadius:8, border:`.5px solid ${verifyData.approved?'#16A6A1':'#dde3ea'}`, background:verifyData.approved?'#f0fdfa':'#fff', color:verifyData.approved?'#065F46':'#5a7a94', fontSize:13, fontWeight:600, cursor:'pointer', display:'flex', alignItems:'center', justifyContent:'center', gap:6 }}><CheckCircle size={16}/> Approve</button>
              <button onClick={()=>setVerifyData(p=>({...p,approved:false}))} style={{ flex:1, padding:'10px', borderRadius:8, border:`.5px solid ${!verifyData.approved?'#e74c3c':'#dde3ea'}`, background:!verifyData.approved?'#FEF2F2':'#fff', color:!verifyData.approved?'#DC2626':'#5a7a94', fontSize:13, fontWeight:600, cursor:'pointer', display:'flex', alignItems:'center', justifyContent:'center', gap:6 }}><XCircle size={16}/> Reject</button>
            </div>
            {verifyData.approved&&<div style={{ marginBottom:14 }}>
              <label style={{ fontSize:11, color:'#5a7a94', display:'block', marginBottom:4 }}>Score (Max: {selTask.maxScore})</label>
              <div style={{ display:'flex', gap:8, alignItems:'center' }}>
                <input type="range" min="0" max={selTask.maxScore} value={verifyData.score} onChange={e=>setVerifyData(p=>({...p,score:Number(e.target.value)}))} style={{ flex:1, accentColor:'#16A6A1' }}/>
                <span style={{ fontSize:18, fontWeight:700, color:'#16A6A1', minWidth:40 }}>{verifyData.score}</span>
              </div>
            </div>}
            <label style={{ fontSize:11, color:'#5a7a94', display:'block', marginBottom:4 }}>{verifyData.approved?'Verification Note':'Rejection Reason'} * <span style={{ color:'#e74c3c' }}>(required)</span></label>
            <textarea value={verifyData.verificationNote} onChange={e=>setVerifyData(p=>({...p,verificationNote:e.target.value}))} rows={3} autoFocus
              placeholder={verifyData.approved?"Great work! Add feedback…":"What needs to be corrected…"}
              style={{ width:'100%', border:'.5px solid #dde3ea', borderRadius:6, padding:'8px 10px', fontSize:12, outline:'none', resize:'vertical', marginBottom:14 }}/>
            <div style={{ display:'flex', gap:8, justifyContent:'flex-end' }}>
              <button onClick={()=>setModal('detail')} style={{ border:'.5px solid #dde3ea', background:'#fff', borderRadius:6, padding:'8px 16px', fontSize:12, color:'#5a7a94', cursor:'pointer' }}>Cancel</button>
              <button onClick={handleVerify} disabled={saving||!verifyData.verificationNote.trim()}
                style={{ background:saving?'#8aaccc':verifyData.approved?'#16A6A1':'#e74c3c', border:'none', borderRadius:6, padding:'8px 24px', fontSize:12, fontWeight:600, color:'#fff', cursor:saving||!verifyData.verificationNote.trim()?'not-allowed':'pointer' }}>
                {saving?'Saving…':verifyData.approved?'✅ Approve':'❌ Reject'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* LEADERBOARD */}
      {modal==='leaderboard'&&(
        <div style={{ position:'fixed', inset:0, background:'rgba(0,0,0,0.5)', zIndex:1000, display:'flex', alignItems:'center', justifyContent:'center', padding:16 }}>
          <div style={{ background:'#fff', borderRadius:12, width:'100%', maxWidth:480, maxHeight:'80vh', display:'flex', flexDirection:'column' }}>
            <div style={{ background:'linear-gradient(135deg,#142B45,#E9B44C)', padding:'18px 20px', borderRadius:'12px 12px 0 0', display:'flex', justifyContent:'space-between', alignItems:'center' }}>
              <div style={{ display:'flex', alignItems:'center', gap:8, color:'#fff' }}><Trophy size={20} style={{ color:'#E9B44C' }}/><span style={{ fontSize:16, fontWeight:700 }}>Task Leaderboard</span></div>
              <button onClick={()=>setModal(null)} style={{ background:'rgba(255,255,255,.1)', border:'none', borderRadius:6, padding:5, cursor:'pointer', color:'#fff' }}><X size={16}/></button>
            </div>
            <div style={{ flex:1, overflowY:'auto', padding:20 }}>
              {!board.length
                ? <div style={{ textAlign:'center', color:'#8aaccc', padding:30 }}>No data yet — complete verified tasks!</div>
                : board.map((m,i)=>(
                    <div key={i} style={{ background:i===0?'linear-gradient(135deg,#FFF7ED,#FEF9C3)':i===1?'#F9FAFB':i===2?'#F0FDF4':'#fff', border:`.5px solid ${i===0?'#FDE68A':i===1?'#e3e8ef':i===2?'#86EFAC':'#f3f5f7'}`, borderRadius:10, padding:'14px 18px', display:'flex', alignItems:'center', gap:14, marginBottom:8 }}>
                      <div style={{ fontSize:i<3?34:18, minWidth:44, textAlign:'center' }}>{i===0?'🥇':i===1?'🥈':i===2?'🥉':`#${i+1}`}</div>
                      <div style={{ width:42, height:42, borderRadius:'50%', background:i===0?'#E9B44C':i===1?'#9CA3AF':'#16A6A1', color:'#fff', fontSize:17, fontWeight:700, display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0 }}>{m.name?.charAt(0)}</div>
                      <div style={{ flex:1 }}>
                        <div style={{ fontSize:14, fontWeight:700, color:'#142B45' }}>{m.name}</div>
                        <div style={{ fontSize:11, color:'#5a7a94' }}>{m.totalCompleted} tasks · {m.onTimeRate?.toFixed(0)}% on time</div>
                      </div>
                      <div style={{ textAlign:'right' }}>
                        <div style={{ fontSize:26, fontWeight:800, color:i===0?'#B45309':'#142B45' }}>{m.totalScore}</div>
                        <div style={{ fontSize:9, color:'#8aaccc' }}>POINTS</div>
                      </div>
                    </div>
                  ))
              }
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
