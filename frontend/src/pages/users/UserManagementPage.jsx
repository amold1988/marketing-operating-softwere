import { useState, useEffect, useCallback } from 'react';
import { userMgmtAPI } from '../../services/api';
import { Users, Plus, Edit2, Shield, ToggleLeft, ToggleRight, Key, Eye, Search, Filter } from 'lucide-react';
import toast from 'react-hot-toast';
import { fmtDate, fmtRelative } from '../../utils/format';

const ROLE_COLORS = { super_admin:{ bg:'#FEF2F2',color:'#DC2626' }, admin:{ bg:'#EFF6FF',color:'#1D4ED8' }, marketing_executive:{ bg:'#ECFDF5',color:'#065F46' }, designer:{ bg:'#F5F3FF',color:'#5B21B6' }, management:{ bg:'#FFF7ED',color:'#92400E' } };

const INIT_FORM = { name:'', email:'', password:'', role:'marketing_executive', phone:'', department:'' };

export default function UserManagementPage() {
  const [users,   setUsers]   = useState([]);
  const [roles,   setRoles]   = useState([]);
  const [loading, setLoading] = useState(false);
  const [modal,   setModal]   = useState(null); // null | 'create' | 'edit' | 'detail'
  const [selUser, setSelUser] = useState(null);
  const [form,    setForm]    = useState(INIT_FORM);
  const [saving,  setSaving]  = useState(false);
  const [search,  setSearch]  = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [total,   setTotal]   = useState(0);
  const [logs,    setLogs]    = useState([]);
  const [pwModal, setPwModal] = useState(null);
  const [newPw,   setNewPw]   = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await userMgmtAPI.getAll({ search, role: roleFilter, limit:50, isActive:'all' });
      setUsers(data.data || []); setTotal(data.pagination?.total || 0);
    } catch { toast.error('Failed to load users'); }
    finally { setLoading(false); }
  }, [search, roleFilter]);

  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    userMgmtAPI.getRoles().then(r => setRoles(r.data.data?.roles || [])).catch(()=>{});
  }, []);

  const set = (k,v) => setForm(p => ({ ...p, [k]:v }));

  const openCreate = () => { setForm(INIT_FORM); setSelUser(null); setModal('create'); };
  const openEdit   = (u)  => { setSelUser(u); setForm({ name:u.name, email:u.email, password:'', role:u.role, phone:u.phone||'', department:u.department||'' }); setModal('edit'); };

  const openDetail = async (u) => {
    setSelUser(u); setModal('detail');
    try {
      const { data } = await userMgmtAPI.getById(u._id);
      setSelUser(data.data?.user);
      setLogs(data.data?.recentActivity || []);
    } catch {}
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name.trim() || !form.email.trim()) { toast.error('Name and email required'); return; }
    if (modal === 'create' && !form.password) { toast.error('Password required'); return; }
    setSaving(true);
    try {
      const payload = { ...form };
      if (!payload.password) delete payload.password;
      if (modal === 'create') { await userMgmtAPI.create(payload);             toast.success('User created!'); }
      else                    { await userMgmtAPI.update(selUser._id, payload); toast.success('User updated!'); }
      setModal(null); load();
    } catch(e) { toast.error(e.message || 'Save failed'); }
    finally { setSaving(false); }
  };

  const toggleStatus = async (u) => {
    try {
      await userMgmtAPI.toggleStatus(u._id);
      toast.success(`User ${u.isActive ? 'deactivated' : 'activated'}`);
      load();
    } catch(e) { toast.error(e.message || 'Failed'); }
  };

  const resetPassword = async () => {
    if (!newPw || newPw.length < 8) { toast.error('Min 8 characters'); return; }
    try {
      await userMgmtAPI.resetPassword(pwModal._id, { newPassword: newPw });
      toast.success('Password reset!'); setPwModal(null); setNewPw('');
    } catch(e) { toast.error(e.message || 'Failed'); }
  };

  const fmtNum = (n) => typeof n==='number' ? n.toLocaleString('en-IN') : '—';

  return (
    <div>
      {/* Header */}
      <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', marginBottom:16 }}>
        <div>
          <h1 style={{ fontSize:20, fontWeight:700, color:'#142B45', margin:0, display:'flex', alignItems:'center', gap:8 }}>
            <Users size={20} style={{ color:'#16A6A1' }}/> User Management
          </h1>
          <p style={{ fontSize:12, color:'#5a7a94', marginTop:3 }}>{total} users · Manage roles, permissions and access</p>
        </div>
        <button onClick={openCreate}
          style={{ display:'flex', alignItems:'center', gap:5, background:'#16A6A1', border:'none', borderRadius:6, padding:'8px 16px', fontSize:12, color:'#fff', cursor:'pointer', fontWeight:600 }}>
          <Plus size={14}/> Add User
        </button>
      </div>

      {/* Filters */}
      <div className="mos-card" style={{ marginBottom:14, display:'flex', gap:10, alignItems:'center', flexWrap:'wrap' }}>
        <div style={{ position:'relative', flex:1, minWidth:200 }}>
          <Search size={13} style={{ position:'absolute', left:9, top:'50%', transform:'translateY(-50%)', color:'#9aabb8' }}/>
          <input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search by name or email…"
            style={{ width:'100%', border:'.5px solid #dde3ea', borderRadius:6, padding:'7px 10px 7px 28px', fontSize:12, outline:'none' }}/>
        </div>
        <select value={roleFilter} onChange={e=>setRoleFilter(e.target.value)}
          style={{ border:'.5px solid #dde3ea', borderRadius:6, padding:'7px 10px', fontSize:12, outline:'none', background:'#fff' }}>
          <option value="">All Roles</option>
          {roles.map(r => <option key={r.value} value={r.value}>{r.label}</option>)}
        </select>
      </div>

      {/* Role summary cards */}
      <div style={{ display:'grid', gridTemplateColumns:'repeat(5,1fr)', gap:10, marginBottom:14 }}>
        {roles.map(r => {
          const count = users.filter(u => u.role === r.value).length;
          const rc    = ROLE_COLORS[r.value] || { bg:'#f9fafb', color:'#4B5563' };
          return (
            <div key={r.value} onClick={() => setRoleFilter(roleFilter===r.value?'':r.value)}
              style={{ background: rc.bg, border:`.5px solid ${rc.color}33`, borderRadius:8, padding:'10px 12px', cursor:'pointer', opacity: roleFilter && roleFilter!==r.value ? .5 : 1 }}>
              <div style={{ fontSize:20, fontWeight:700, color: rc.color }}>{count}</div>
              <div style={{ fontSize:10, color: rc.color, fontWeight:500 }}>{r.label}</div>
            </div>
          );
        })}
      </div>

      {/* Users Table */}
      <div style={{ background:'#fff', borderRadius:10, border:'.5px solid #e3e8ef', overflow:'hidden' }}>
        {loading ? (
          <div style={{ padding:40, textAlign:'center', color:'#8aaccc' }}>Loading…</div>
        ) : !users.length ? (
          <div style={{ padding:'50px 20px', textAlign:'center' }}>
            <Users size={36} style={{ color:'#c8d6e5', marginBottom:10 }}/>
            <div style={{ fontSize:14, fontWeight:600, color:'#142B45' }}>No users found</div>
          </div>
        ) : (
          <table style={{ width:'100%', borderCollapse:'collapse', fontSize:12 }}>
            <thead>
              <tr style={{ background:'#f9fafb', borderBottom:'.5px solid #e3e8ef' }}>
                {['User','Role','Leads Assigned','Converted','Status','Last Login','Actions'].map(h => (
                  <th key={h} style={{ padding:'10px 14px', fontSize:11, fontWeight:600, color:'#5a7a94', textAlign:'left' }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {users.map((u, i) => {
                const rc = ROLE_COLORS[u.role] || { bg:'#f9fafb', color:'#4B5563' };
                return (
                  <tr key={u._id} style={{ borderBottom:'.5px solid #f3f5f7', background:i%2===0?'#fff':'#fafbfc' }}
                    onMouseEnter={e=>e.currentTarget.style.background='#f0fdfa'}
                    onMouseLeave={e=>e.currentTarget.style.background=i%2===0?'#fff':'#fafbfc'}>
                    <td style={{ padding:'12px 14px' }}>
                      <div style={{ display:'flex', alignItems:'center', gap:9 }}>
                        <div style={{ width:34, height:34, borderRadius:'50%', background: u.isActive?'#16A6A1':'#c8d6e5', color:'#fff', fontSize:13, fontWeight:600, display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0 }}>
                          {u.name.charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <div style={{ fontSize:12, fontWeight:600, color:'#283441' }}>{u.name}</div>
                          <div style={{ fontSize:11, color:'#8aaccc' }}>{u.email}</div>
                          {u.phone && <div style={{ fontSize:10, color:'#aab8c8' }}>{u.phone}</div>}
                        </div>
                      </div>
                    </td>
                    <td style={{ padding:'12px 14px' }}>
                      <span style={{ background:rc.bg, color:rc.color, fontSize:11, fontWeight:500, padding:'2px 8px', borderRadius:99 }}>
                        {u.role?.replace(/_/g,' ')}
                      </span>
                    </td>
                    <td style={{ padding:'12px 14px', color:'#283441', fontWeight:500 }}>{fmtNum(u.stats?.assigned)}</td>
                    <td style={{ padding:'12px 14px', color:'#27ae60', fontWeight:600 }}>{fmtNum(u.stats?.converted)}</td>
                    <td style={{ padding:'12px 14px' }}>
                      <span style={{ background:u.isActive?'#DCFCE7':'#F9FAFB', color:u.isActive?'#166534':'#6B7280', fontSize:11, fontWeight:600, padding:'2px 8px', borderRadius:99 }}>
                        {u.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td style={{ padding:'12px 14px', color:'#5a7a94', fontSize:11 }}>
                      {u.lastLogin ? fmtRelative(u.lastLogin) : 'Never'}
                    </td>
                    <td style={{ padding:'12px 14px' }}>
                      <div style={{ display:'flex', gap:4 }}>
                        <button onClick={()=>openDetail(u)} title="View" style={{ background:'none', border:'none', cursor:'pointer', color:'#16A6A1', padding:3 }}><Eye size={13}/></button>
                        <button onClick={()=>openEdit(u)} title="Edit" style={{ background:'none', border:'none', cursor:'pointer', color:'#5a7a94', padding:3 }}><Edit2 size={13}/></button>
                        <button onClick={()=>toggleStatus(u)} title={u.isActive?'Deactivate':'Activate'}
                          style={{ background:'none', border:'none', cursor:'pointer', color:u.isActive?'#e74c3c':'#27ae60', padding:3 }}>
                          {u.isActive ? <ToggleRight size={15}/> : <ToggleLeft size={15}/>}
                        </button>
                        <button onClick={()=>{setPwModal(u);setNewPw('');}} title="Reset Password"
                          style={{ background:'none', border:'none', cursor:'pointer', color:'#E9B44C', padding:3 }}><Key size={13}/></button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {/* Create / Edit Modal */}
      {(modal === 'create' || modal === 'edit') && (
        <div style={{ position:'fixed', inset:0, background:'rgba(0,0,0,0.5)', zIndex:1000, display:'flex', alignItems:'center', justifyContent:'center', padding:16 }}>
          <div style={{ background:'#fff', borderRadius:12, width:'100%', maxWidth:480, boxShadow:'0 20px 60px rgba(0,0,0,0.2)' }}>
            <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', padding:'14px 20px', borderBottom:'.5px solid #e3e8ef' }}>
              <div style={{ fontSize:14, fontWeight:700, color:'#142B45', display:'flex', alignItems:'center', gap:6 }}>
                <Users size={15} style={{ color:'#16A6A1' }}/> {modal==='create'?'Add New User':'Edit User'}
              </div>
              <button onClick={()=>setModal(null)} style={{ background:'none', border:'none', cursor:'pointer', color:'#5a7a94', fontSize:18 }}>×</button>
            </div>
            <form onSubmit={handleSubmit} style={{ padding:20 }}>
              <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:14 }}>
                {[
                  { k:'name',       l:'Full Name *',    t:'text',     span:1, ph:'Enter full name' },
                  { k:'email',      l:'Email Address *',t:'email',    span:1, ph:'email@company.com' },
                  { k:'phone',      l:'Phone',          t:'tel',      span:1, ph:'+91 98765 43210' },
                  { k:'department', l:'Department',     t:'text',     span:1, ph:'Marketing, Sales…' },
                ].map(f => (
                  <div key={f.k} style={{ gridColumn:`span ${f.span}` }}>
                    <label style={{ fontSize:11, color:'#5a7a94', display:'block', marginBottom:3 }}>{f.l}</label>
                    <input type={f.t} value={form[f.k]} onChange={e=>set(f.k,e.target.value)} placeholder={f.ph}
                      style={{ width:'100%', border:'.5px solid #dde3ea', borderRadius:6, padding:'7px 10px', fontSize:12, outline:'none' }}/>
                  </div>
                ))}
                <div>
                  <label style={{ fontSize:11, color:'#5a7a94', display:'block', marginBottom:3 }}>Role *</label>
                  <select value={form.role} onChange={e=>set('role',e.target.value)}
                    style={{ width:'100%', border:'.5px solid #dde3ea', borderRadius:6, padding:'7px 10px', fontSize:12, outline:'none', background:'#fff' }}>
                    {roles.map(r => <option key={r.value} value={r.value}>{r.label}</option>)}
                  </select>
                </div>
                <div>
                  <label style={{ fontSize:11, color:'#5a7a94', display:'block', marginBottom:3 }}>{modal==='create'?'Password *':'New Password (optional)'}</label>
                  <input type="password" value={form.password} onChange={e=>set('password',e.target.value)}
                    placeholder={modal==='create'?'Min 8 characters':'Leave blank to keep current'}
                    style={{ width:'100%', border:'.5px solid #dde3ea', borderRadius:6, padding:'7px 10px', fontSize:12, outline:'none' }}/>
                </div>
              </div>
              {/* Role description */}
              {form.role && (
                <div style={{ marginTop:12, background:'#f0fdfa', borderRadius:6, padding:'8px 12px', fontSize:11, color:'#0F766E', border:'.5px solid #6EE7B7' }}>
                  {roles.find(r=>r.value===form.role)?.description}
                </div>
              )}
              <div style={{ display:'flex', justifyContent:'flex-end', gap:8, marginTop:16 }}>
                <button type="button" onClick={()=>setModal(null)} style={{ border:'.5px solid #dde3ea', background:'#fff', borderRadius:6, padding:'8px 20px', fontSize:12, color:'#5a7a94', cursor:'pointer' }}>Cancel</button>
                <button type="submit" disabled={saving}
                  style={{ background:saving?'#8aaccc':'#16A6A1', border:'none', borderRadius:6, padding:'8px 24px', fontSize:12, fontWeight:600, color:'#fff', cursor:saving?'not-allowed':'pointer' }}>
                  {saving ? 'Saving…' : (modal==='create'?'Create User':'Update User')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Detail Panel */}
      {modal === 'detail' && selUser && (
        <div style={{ position:'fixed', inset:0, background:'rgba(0,0,0,0.5)', zIndex:1000, display:'flex', alignItems:'flex-start', justifyContent:'flex-end' }}>
          <div style={{ background:'#fff', width:420, height:'100vh', display:'flex', flexDirection:'column', boxShadow:'-10px 0 40px rgba(0,0,0,0.15)' }}>
            <div style={{ background:'#142B45', padding:'18px 20px', color:'#fff' }}>
              <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center' }}>
                <div style={{ display:'flex', alignItems:'center', gap:10 }}>
                  <div style={{ width:42, height:42, borderRadius:'50%', background:'#16A6A1', color:'#fff', fontSize:17, fontWeight:700, display:'flex', alignItems:'center', justifyContent:'center' }}>
                    {selUser.name?.charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <div style={{ fontSize:15, fontWeight:700 }}>{selUser.name}</div>
                    <div style={{ fontSize:11, opacity:.7 }}>{selUser.email}</div>
                  </div>
                </div>
                <button onClick={()=>setModal(null)} style={{ background:'rgba(255,255,255,.1)', border:'none', borderRadius:6, padding:5, cursor:'pointer', color:'#fff', fontSize:16 }}>×</button>
              </div>
              <div style={{ display:'flex', gap:8, marginTop:12 }}>
                <span style={{ background:'rgba(255,255,255,.15)', color:'#fff', fontSize:10, padding:'2px 8px', borderRadius:99, textTransform:'capitalize' }}>{selUser.role?.replace(/_/g,' ')}</span>
                <span style={{ background: selUser.isActive?'#16A6A1':'rgba(255,255,255,.15)', color:'#fff', fontSize:10, padding:'2px 8px', borderRadius:99 }}>{selUser.isActive?'Active':'Inactive'}</span>
              </div>
            </div>
            <div style={{ flex:1, overflowY:'auto', padding:20 }}>
              <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:10, marginBottom:16 }}>
                {[['Leads Assigned', selUser.stats?.assigned||0],['Converted', selUser.stats?.converted||0]].map(([l,v])=>(
                  <div key={l} style={{ background:'#f9fafb', borderRadius:8, padding:'10px 12px', textAlign:'center' }}>
                    <div style={{ fontSize:20, fontWeight:700, color:'#142B45' }}>{v}</div>
                    <div style={{ fontSize:10, color:'#5a7a94' }}>{l}</div>
                  </div>
                ))}
              </div>
              <div style={{ fontSize:11, fontWeight:600, color:'#142B45', marginBottom:8, textTransform:'uppercase', letterSpacing:'.5px' }}>Recent Activity</div>
              {logs.length === 0
                ? <div style={{ color:'#aab8c8', fontSize:12 }}>No recent activity</div>
                : logs.map((log,i) => (
                    <div key={i} style={{ display:'flex', gap:8, marginBottom:8, padding:'8px 10px', background:'#f9fafb', borderRadius:7 }}>
                      <div style={{ fontSize:10, flex:1, color:'#283441' }}>{log.action}</div>
                      <div style={{ fontSize:10, color:'#aab8c8', whiteSpace:'nowrap' }}>{fmtRelative(log.createdAt)}</div>
                    </div>
                  ))
              }
            </div>
            <div style={{ padding:'12px 20px', borderTop:'.5px solid #e3e8ef', display:'flex', gap:8 }}>
              <button onClick={()=>{setModal(null);openEdit(selUser);}}
                style={{ flex:1, background:'#16A6A1', border:'none', borderRadius:6, padding:'8px', fontSize:12, fontWeight:600, color:'#fff', cursor:'pointer' }}>Edit User</button>
              <button onClick={()=>{setModal(null);toggleStatus(selUser);}}
                style={{ border:`.5px solid ${selUser.isActive?'#e74c3c':'#27ae60'}`, background:'#fff', borderRadius:6, padding:'8px 14px', fontSize:12, color:selUser.isActive?'#e74c3c':'#27ae60', cursor:'pointer' }}>
                {selUser.isActive?'Deactivate':'Activate'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Reset Password Modal */}
      {pwModal && (
        <div style={{ position:'fixed', inset:0, background:'rgba(0,0,0,0.5)', zIndex:1100, display:'flex', alignItems:'center', justifyContent:'center' }}>
          <div style={{ background:'#fff', borderRadius:12, width:380, padding:24, boxShadow:'0 20px 60px rgba(0,0,0,0.2)' }}>
            <div style={{ fontSize:14, fontWeight:700, color:'#142B45', marginBottom:4, display:'flex', alignItems:'center', gap:6 }}>
              <Key size={15} style={{ color:'#E9B44C' }}/> Reset Password
            </div>
            <div style={{ fontSize:12, color:'#5a7a94', marginBottom:16 }}>Resetting password for: <strong>{pwModal.name}</strong></div>
            <input type="password" value={newPw} onChange={e=>setNewPw(e.target.value)}
              placeholder="New password (min 8 characters)" autoFocus
              style={{ width:'100%', border:'.5px solid #dde3ea', borderRadius:6, padding:'9px 12px', fontSize:13, outline:'none', marginBottom:14 }}/>
            <div style={{ display:'flex', gap:8, justifyContent:'flex-end' }}>
              <button onClick={()=>{setPwModal(null);setNewPw('');}} style={{ border:'.5px solid #dde3ea', background:'#fff', borderRadius:6, padding:'8px 16px', fontSize:12, color:'#5a7a94', cursor:'pointer' }}>Cancel</button>
              <button onClick={resetPassword} style={{ background:'#E9B44C', border:'none', borderRadius:6, padding:'8px 20px', fontSize:12, fontWeight:600, color:'#142B45', cursor:'pointer' }}>Reset Password</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
