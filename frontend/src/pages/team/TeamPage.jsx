import { useState, useEffect, useCallback } from 'react';
import { useSelector } from 'react-redux';
import { teamAPI, usersAPI } from '../../services/api';
import { Users, Trophy, Plus, X } from 'lucide-react';
import toast from 'react-hot-toast';

const fmtNum = n => typeof n==='number' ? n.toLocaleString('en-IN') : '—';
const DEPT_COLORS = { marketing:'#16A6A1',sales:'#3b82f6',design:'#8B5CF6',seo:'#10B981',content:'#F59E0B',social_media:'#EC4899',management:'#142B45',other:'#6B7280' };

export default function TeamPage() {
  const { user } = useSelector(s => s.auth);
  const isManager = ['super_admin','admin'].includes(user?.role);
  const [members, setMembers]  = useState([]);
  const [perfData,setPerfData] = useState([]);
  const [board,   setBoard]    = useState([]);
  const [allUsers,setAllUsers] = useState([]);
  const [loading, setLoading]  = useState(false);
  const [tab,     setTab]      = useState('members');
  const [modal,   setModal]    = useState(false);
  const [period,  setPeriod]   = useState('all');
  const [saving,  setSaving]   = useState(false);
  const [form,    setForm]     = useState({ userId:'', designation:'', department:'marketing', joiningDate:'', skills:'', targets:{ monthlyLeads:0, monthlyConversions:0, monthlyRevenue:0 } });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [m, p, b] = await Promise.all([ teamAPI.getAll(), teamAPI.getPerformance(), teamAPI.getLeaderboard({ period }) ]);
      setMembers(m.data.data?.members || []);
      setPerfData(p.data.data?.summary || []);
      setBoard(b.data.data?.leaderboard || []);
    } catch { toast.error('Failed to load'); }
    finally { setLoading(false); }
  }, [period]);

  useEffect(() => { load(); }, [load]);
  useEffect(() => {
    if (isManager) usersAPI.getAll({ limit:50 }).then(r => setAllUsers(r.data.data||[])).catch(()=>{});
  }, [isManager]);

  const handleAdd = async (e) => {
    e.preventDefault();
    if (!form.userId) { toast.error('Select a user'); return; }
    setSaving(true);
    try {
      await teamAPI.create({ ...form, skills: form.skills.split(',').map(s=>s.trim()).filter(Boolean) });
      toast.success('Member added!'); setModal(false); load();
    } catch(e) { toast.error(e.message||'Failed'); }
    finally { setSaving(false); }
  };

  const inp = { width:'100%', border:'.5px solid #dde3ea', borderRadius:6, padding:'8px 10px', fontSize:12, outline:'none' };

  return (
    <div>
      <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', marginBottom:16 }}>
        <div>
          <h1 style={{ fontSize:20, fontWeight:700, color:'#142B45', margin:0, display:'flex', alignItems:'center', gap:8 }}>
            <Users size={20} style={{ color:'#16A6A1' }}/> Marketing Team
          </h1>
          <p style={{ fontSize:12, color:'#5a7a94', marginTop:3 }}>{members.length} members · Performance & Leaderboard</p>
        </div>
        {isManager && (
          <button onClick={()=>setModal(true)} style={{ display:'flex', alignItems:'center', gap:5, background:'#16A6A1', border:'none', borderRadius:6, padding:'8px 16px', fontSize:12, color:'#fff', cursor:'pointer', fontWeight:600 }}>
            <Plus size={14}/> Add Member
          </button>
        )}
      </div>

      {/* Tabs */}
      <div style={{ display:'flex', gap:0, marginBottom:16, borderBottom:'.5px solid #e3e8ef' }}>
        {[['members','👥 Members'],['performance','📊 Performance'],['leaderboard','🏆 Leaderboard']].map(([k,l])=>(
          <button key={k} onClick={()=>setTab(k)} style={{ padding:'10px 20px', fontSize:12, border:'none', background:'none', cursor:'pointer', color:tab===k?'#16A6A1':'#5a7a94', fontWeight:tab===k?700:400, borderBottom:tab===k?'2px solid #16A6A1':'2px solid transparent' }}>{l}</button>
        ))}
      </div>

      {loading && <div style={{ padding:40, textAlign:'center', color:'#8aaccc' }}>Loading…</div>}

      {/* Members */}
      {!loading && tab==='members' && (
        <div style={{ display:'grid', gridTemplateColumns:'repeat(3,1fr)', gap:12 }}>
          {!members.length
            ? <div style={{ gridColumn:'span 3', textAlign:'center', padding:'50px 20px', background:'#fff', borderRadius:10, border:'.5px solid #e3e8ef' }}>
                <Users size={40} style={{ color:'#c8d6e5', marginBottom:12 }}/><div style={{ fontSize:14, fontWeight:600, color:'#142B45' }}>No team members added</div>
              </div>
            : members.map(m => {
                const c = DEPT_COLORS[m.department]||'#6B7280';
                return (
                  <div key={m._id} style={{ background:'#fff', borderRadius:10, border:'.5px solid #e3e8ef', padding:16 }}>
                    <div style={{ display:'flex', alignItems:'center', gap:10, marginBottom:12 }}>
                      <div style={{ width:46, height:46, borderRadius:'50%', background:c, color:'#fff', fontSize:17, fontWeight:700, display:'flex', alignItems:'center', justifyContent:'center' }}>{m.user?.name?.charAt(0)}</div>
                      <div>
                        <div style={{ fontSize:13, fontWeight:700, color:'#142B45' }}>{m.user?.name}</div>
                        <div style={{ fontSize:11, color:'#5a7a94' }}>{m.designation||m.user?.role?.replace(/_/g,' ')}</div>
                        <span style={{ background:`${c}22`, color:c, fontSize:9, fontWeight:600, padding:'1px 7px', borderRadius:3 }}>{m.department}</span>
                      </div>
                    </div>
                    <div style={{ display:'grid', gridTemplateColumns:'repeat(3,1fr)', gap:8, marginBottom:10 }}>
                      {[['Leads',m.performance?.totalLeadsAssigned||0,'#3b82f6'],['Converted',m.performance?.totalConverted||0,'#16A6A1'],['Score',m.performance?.score||0,'#E9B44C']].map(([l,v,cc])=>(
                        <div key={l} style={{ background:'#f9fafb', borderRadius:7, padding:'7px 8px', textAlign:'center' }}>
                          <div style={{ fontSize:16, fontWeight:700, color:cc }}>{fmtNum(v)}</div>
                          <div style={{ fontSize:9, color:'#5a7a94' }}>{l}</div>
                        </div>
                      ))}
                    </div>
                    <div>
                      <div style={{ display:'flex', justifyContent:'space-between', fontSize:10, color:'#5a7a94', marginBottom:3 }}>
                        <span>Task Completion</span><span style={{ fontWeight:600 }}>{m.performance?.taskCompletionRate||0}%</span>
                      </div>
                      <div style={{ height:5, background:'#f3f5f7', borderRadius:3 }}>
                        <div style={{ height:'100%', width:`${m.performance?.taskCompletionRate||0}%`, background:(m.performance?.taskCompletionRate||0)>=70?'#16A6A1':'#E9B44C', borderRadius:3 }}></div>
                      </div>
                    </div>
                    {m.skills?.length>0 && (
                      <div style={{ marginTop:10, display:'flex', flexWrap:'wrap', gap:4 }}>
                        {m.skills.slice(0,4).map(s=><span key={s} style={{ background:'#f0fdfa', color:'#16A6A1', fontSize:9, padding:'2px 7px', borderRadius:3, border:'.5px solid #6EE7B7' }}>{s}</span>)}
                      </div>
                    )}
                  </div>
                );
              })
          }
        </div>
      )}

      {/* Performance */}
      {!loading && tab==='performance' && (
        <div style={{ background:'#fff', borderRadius:10, border:'.5px solid #e3e8ef', overflow:'hidden' }}>
          {!perfData.length
            ? <div style={{ padding:'40px 20px', textAlign:'center', color:'#8aaccc' }}>No performance data</div>
            : <table style={{ width:'100%', borderCollapse:'collapse', fontSize:12 }}>
                <thead><tr style={{ background:'#f9fafb', borderBottom:'.5px solid #e3e8ef' }}>
                  {['Rank','Member','Role','Leads','Converted','Conv%','Tasks Done','Task%','Score'].map(h=>(
                    <th key={h} style={{ padding:'10px 12px', fontSize:11, fontWeight:600, color:'#5a7a94', textAlign:'left' }}>{h}</th>
                  ))}
                </tr></thead>
                <tbody>
                  {perfData.map((m,i)=>(
                    <tr key={i} style={{ borderBottom:'.5px solid #f3f5f7', background:i%2===0?'#fff':'#fafbfc' }}>
                      <td style={{ padding:'11px 12px', fontWeight:700, color:i===0?'#E9B44C':i===1?'#9CA3AF':i===2?'#CD7F32':'#5a7a94' }}>{i===0?'🥇':i===1?'🥈':i===2?'🥉':`#${i+1}`}</td>
                      <td style={{ padding:'11px 12px' }}>
                        <div style={{ display:'flex', alignItems:'center', gap:8 }}>
                          <div style={{ width:28, height:28, borderRadius:'50%', background:'#16A6A1', color:'#fff', fontSize:11, fontWeight:600, display:'flex', alignItems:'center', justifyContent:'center' }}>{m.name?.charAt(0)}</div>
                          <span style={{ fontWeight:500, color:'#283441' }}>{m.name}</span>
                        </div>
                      </td>
                      <td style={{ padding:'11px 12px', color:'#5a7a94', textTransform:'capitalize' }}>{m.role?.replace(/_/g,' ')}</td>
                      <td style={{ padding:'11px 12px' }}>{fmtNum(m.leadsAssigned)}</td>
                      <td style={{ padding:'11px 12px', color:'#27ae60', fontWeight:600 }}>{fmtNum(m.leadsConverted)}</td>
                      <td style={{ padding:'11px 12px' }}>{m.convRate}%</td>
                      <td style={{ padding:'11px 12px' }}>{fmtNum(m.tasksVerified)}</td>
                      <td style={{ padding:'11px 12px' }}>{m.taskRate}%</td>
                      <td style={{ padding:'11px 12px' }}><span style={{ background:'#FFF7ED', color:'#B45309', fontWeight:700, fontSize:13, padding:'3px 10px', borderRadius:99 }}>⭐ {fmtNum(m.score)}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
          }
        </div>
      )}

      {/* Leaderboard */}
      {!loading && tab==='leaderboard' && (
        <div>
          <div style={{ display:'flex', gap:8, marginBottom:14 }}>
            {[['all','All Time'],['month','This Month']].map(([k,l])=>(
              <button key={k} onClick={()=>setPeriod(k)} style={{ border:`.5px solid ${period===k?'#E9B44C':'#dde3ea'}`, background:period===k?'#FFF7ED':'#fff', borderRadius:6, padding:'6px 14px', fontSize:12, color:period===k?'#B45309':'#5a7a94', cursor:'pointer', fontWeight:period===k?600:400 }}>{l}</button>
            ))}
          </div>
          {!board.length
            ? <div style={{ background:'#fff', borderRadius:10, border:'.5px solid #e3e8ef', padding:'50px 20px', textAlign:'center', color:'#8aaccc' }}>Complete verified tasks to appear on the leaderboard!</div>
            : board.map((m,i)=>(
                <div key={i} style={{ background:i===0?'linear-gradient(135deg,#FFF7ED,#FEF9C3)':i===1?'#F9FAFB':i===2?'#F0FDF4':'#fff', border:`.5px solid ${i===0?'#FDE68A':i===1?'#e3e8ef':i===2?'#86EFAC':'#f3f5f7'}`, borderRadius:12, padding:'16px 20px', display:'flex', alignItems:'center', gap:16, marginBottom:10 }}>
                  <div style={{ fontSize:i<3?36:20, minWidth:50, textAlign:'center' }}>{i===0?'🥇':i===1?'🥈':i===2?'🥉':`#${i+1}`}</div>
                  <div style={{ width:48, height:48, borderRadius:'50%', background:i===0?'#E9B44C':i===1?'#9CA3AF':'#16A6A1', color:'#fff', fontSize:18, fontWeight:700, display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0 }}>{m.name?.charAt(0)}</div>
                  <div style={{ flex:1 }}>
                    <div style={{ fontSize:16, fontWeight:700, color:'#142B45' }}>{m.name}</div>
                    <div style={{ fontSize:12, color:'#5a7a94' }}>{m.totalCompleted} tasks · {m.onTimeRate?.toFixed(0)}% on time</div>
                  </div>
                  <div style={{ textAlign:'right' }}>
                    <div style={{ fontSize:28, fontWeight:800, color:i===0?'#B45309':'#142B45' }}>{fmtNum(m.totalScore)}</div>
                    <div style={{ fontSize:10, color:'#8aaccc' }}>POINTS</div>
                  </div>
                </div>
              ))
          }
        </div>
      )}

      {/* Add Modal */}
      {modal && (
        <div style={{ position:'fixed', inset:0, background:'rgba(0,0,0,0.5)', zIndex:1000, display:'flex', alignItems:'center', justifyContent:'center', padding:16 }}>
          <div style={{ background:'#fff', borderRadius:12, width:'100%', maxWidth:500, maxHeight:'90vh', display:'flex', flexDirection:'column' }}>
            <div style={{ display:'flex', justifyContent:'space-between', padding:'14px 20px', borderBottom:'.5px solid #e3e8ef' }}>
              <span style={{ fontSize:14, fontWeight:700, color:'#142B45' }}>Add Team Member</span>
              <button onClick={()=>setModal(false)} style={{ background:'none', border:'none', cursor:'pointer' }}><X size={16}/></button>
            </div>
            <form onSubmit={handleAdd} style={{ flex:1, overflowY:'auto', padding:20 }}>
              <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:14 }}>
                <div style={{ gridColumn:'span 2' }}>
                  <label style={{ fontSize:11, color:'#5a7a94', display:'block', marginBottom:3 }}>Select User *</label>
                  <select value={form.userId} onChange={e=>setForm(p=>({...p,userId:e.target.value}))} required style={{ ...inp, background:'#fff' }}>
                    <option value="">Choose user…</option>
                    {allUsers.filter(u=>!members.find(m=>m.user?._id===u._id)).map(u=><option key={u._id} value={u._id}>{u.name} ({u.email})</option>)}
                  </select>
                </div>
                {[['designation','Designation','Senior Executive'],['department','Department',null,['marketing','sales','design','seo','content','social_media','management','other']]].map(([k,l,ph,opts])=>(
                  <div key={k}>
                    <label style={{ fontSize:11, color:'#5a7a94', display:'block', marginBottom:3 }}>{l}</label>
                    {opts ? <select value={form[k]} onChange={e=>setForm(p=>({...p,[k]:e.target.value}))} style={{ ...inp, background:'#fff' }}>{opts.map(v=><option key={v} value={v}>{v.replace('_',' ')}</option>)}</select>
                           : <input value={form[k]} onChange={e=>setForm(p=>({...p,[k]:e.target.value}))} placeholder={ph} style={inp}/>}
                  </div>
                ))}
                <div>
                  <label style={{ fontSize:11, color:'#5a7a94', display:'block', marginBottom:3 }}>Joining Date</label>
                  <input type="date" value={form.joiningDate} onChange={e=>setForm(p=>({...p,joiningDate:e.target.value}))} style={inp}/>
                </div>
                <div style={{ gridColumn:'span 2' }}>
                  <label style={{ fontSize:11, color:'#5a7a94', display:'block', marginBottom:3 }}>Skills (comma-separated)</label>
                  <input value={form.skills} onChange={e=>setForm(p=>({...p,skills:e.target.value}))} placeholder="Meta Ads, SEO, Content Writing" style={inp}/>
                </div>
                <div style={{ gridColumn:'span 2' }}>
                  <label style={{ fontSize:11, fontWeight:600, color:'#142B45', display:'block', marginBottom:8 }}>🎯 Monthly Targets</label>
                  <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr 1fr', gap:10 }}>
                    {[['monthlyLeads','Leads'],['monthlyConversions','Conversions'],['monthlyRevenue','Revenue (₹)']].map(([k,l])=>(
                      <div key={k}>
                        <label style={{ fontSize:10, color:'#5a7a94', display:'block', marginBottom:2 }}>{l}</label>
                        <input type="number" min="0" value={form.targets[k]||0} onChange={e=>setForm(p=>({...p,targets:{...p.targets,[k]:Number(e.target.value)}}))} style={{ ...inp, padding:'5px 8px' }}/>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </form>
            <div style={{ display:'flex', justifyContent:'flex-end', gap:8, padding:'12px 20px', borderTop:'.5px solid #e3e8ef' }}>
              <button onClick={()=>setModal(false)} style={{ border:'.5px solid #dde3ea', background:'#fff', borderRadius:6, padding:'8px 20px', fontSize:12, color:'#5a7a94', cursor:'pointer' }}>Cancel</button>
              <button onClick={handleAdd} disabled={saving} style={{ background:saving?'#8aaccc':'#16A6A1', border:'none', borderRadius:6, padding:'8px 24px', fontSize:12, fontWeight:600, color:'#fff', cursor:saving?'not-allowed':'pointer' }}>
                {saving?'Adding…':'Add Member'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
