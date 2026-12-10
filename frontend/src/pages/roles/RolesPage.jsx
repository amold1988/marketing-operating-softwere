import { useState, useEffect } from 'react';
import { useSelector } from 'react-redux';
import { rolesAPI } from '../../services/api';
import { Shield, Save, Users, CheckCircle, XCircle } from 'lucide-react';
import toast from 'react-hot-toast';

const PERMISSION_GROUPS = [
  { label:'Leads', keys:['leads_view','leads_create','leads_edit','leads_delete','leads_assign','leads_import','leads_export'] },
  { label:'Campaigns', keys:['campaigns_view','campaigns_create','campaigns_edit','campaigns_delete'] },
  { label:'Reports', keys:['reports_view','reports_export','management_dashboard'] },
  { label:'Channels', keys:['channels_view','channels_edit'] },
  { label:'Users', keys:['users_view','users_create','users_edit'] },
  { label:'Tasks', keys:['tasks_view','tasks_create','tasks_assign','tasks_verify'] },
  { label:'Creatives', keys:['creatives_view','creatives_create','creatives_design','creatives_approve'] },
  { label:'Settings', keys:['settings_view','settings_edit'] },
];

const PERM_LABELS = {
  leads_view:'View Leads', leads_create:'Create', leads_edit:'Edit', leads_delete:'Delete', leads_assign:'Assign', leads_import:'Import CSV', leads_export:'Export',
  campaigns_view:'View', campaigns_create:'Create', campaigns_edit:'Edit', campaigns_delete:'Delete',
  reports_view:'View Reports', reports_export:'Export PDF/Excel', management_dashboard:'Management Dashboard',
  channels_view:'View Channels', channels_edit:'Edit Channel Data',
  users_view:'View Users', users_create:'Create Users', users_edit:'Edit Users',
  tasks_view:'View Tasks', tasks_create:'Create Tasks', tasks_assign:'Assign Tasks', tasks_verify:'Verify Tasks',
  creatives_view:'View Creatives', creatives_create:'Request Creatives', creatives_design:'Design/Submit', creatives_approve:'Approve Creatives',
  settings_view:'View Settings', settings_edit:'Edit Settings',
};

const ROLE_META = {
  super_admin:         { label:'Super Admin',         color:'#DC2626', locked:true },
  admin:               { label:'Admin / Manager',      color:'#1D4ED8' },
  marketing_executive: { label:'Marketing Executive',  color:'#065F46' },
  designer:            { label:'Designer',             color:'#5B21B6' },
  management:          { label:'Management / Boss',    color:'#92400E' },
};

export default function RolesPage() {
  const { user } = useSelector(st => st.auth);
  const canEdit = user?.role === 'super_admin';
  const [roles,     setRoles]    = useState([]);
  const [loading,   setLoading]  = useState(false);
  const [selRole,   setSelRole]  = useState(null);
  const [perms,     setPerms]    = useState({});
  const [saving,    setSaving]   = useState(false);
  const [changed,   setChanged]  = useState(false);

  useEffect(() => {
    setLoading(true);
    rolesAPI.getAll()
      .then(r => { setRoles(r.data.data?.roles || []); })
      .catch(() => toast.error('Failed to load roles'))
      .finally(() => setLoading(false));
  }, []);

  const selectRole = (role) => {
    setSelRole(role);
    setPerms({ ...role.permissions });
    setChanged(false);
  };

  const togglePerm = (key) => {
    if (!canEdit || selRole?.role === 'super_admin') return;
    setPerms(p => ({ ...p, [key]: !p[key] }));
    setChanged(true);
  };

  const savePerms = async () => {
    if (!selRole || selRole.role === 'super_admin') return;
    setSaving(true);
    try {
      await rolesAPI.update(selRole.role, { permissions: perms });
      toast.success('Permissions saved!');
      // Refresh roles
      const r = await rolesAPI.getAll();
      setRoles(r.data.data?.roles || []);
      setChanged(false);
    } catch(e) { toast.error(e.message || 'Save failed'); }
    finally { setSaving(false); }
  };

  return (
    <div>
      <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', marginBottom:16 }}>
        <div>
          <h1 style={{ fontSize:20, fontWeight:700, color:'#142B45', margin:0, display:'flex', alignItems:'center', gap:8 }}>
            <Shield size={20} style={{ color:'#16A6A1' }}/> Roles & Permissions
          </h1>
          <p style={{ fontSize:12, color:'#5a7a94', marginTop:3 }}>{canEdit ? 'Configure access control for each role' : 'View-only — only Super Admin can change permissions'}</p>
        </div>
        {changed && canEdit && (
          <button onClick={savePerms} disabled={saving}
            style={{ display:'flex', alignItems:'center', gap:5, background:saving?'#8aaccc':'#16A6A1', border:'none', borderRadius:6, padding:'8px 18px', fontSize:12, color:'#fff', cursor:saving?'not-allowed':'pointer', fontWeight:600 }}>
            <Save size={13}/> {saving ? 'Saving…' : 'Save Changes'}
          </button>
        )}
      </div>

      <div style={{ display:'grid', gridTemplateColumns:'240px 1fr', gap:14 }}>
        {/* Role list */}
        <div>
          {roles.map(role => {
            const meta = ROLE_META[role.role] || { label:role.label, color:'#6B7280' };
            const isSelected = selRole?.role === role.role;
            return (
              <div key={role.role} onClick={() => selectRole(role)}
                style={{ background: isSelected ? meta.color : '#fff', borderRadius:10, border:`.5px solid ${isSelected ? meta.color : '#e3e8ef'}`, padding:'12px 14px', marginBottom:8, cursor:'pointer', transition:'all .15s' }}>
                <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:4 }}>
                  <div style={{ fontSize:12, fontWeight:600, color: isSelected ? '#fff' : '#142B45' }}>{meta.label || role.label}</div>
                  {meta.locked && <span style={{ fontSize:9, background:'rgba(255,255,255,.3)', color: isSelected?'#fff':'#5a7a94', padding:'1px 6px', borderRadius:3, fontWeight:600 }}>LOCKED</span>}
                </div>
                <div style={{ fontSize:11, color: isSelected ? 'rgba(255,255,255,.7)' : '#5a7a94' }}>{role.userCount} user{role.userCount!==1?'s':''}</div>
                <div style={{ display:'flex', gap:4, flexWrap:'wrap', marginTop:6 }}>
                  {Object.entries(role.permissions || {}).filter(([,v])=>v).slice(0,4).map(([k])=>(
                    <span key={k} style={{ fontSize:9, background: isSelected?'rgba(255,255,255,.2)':'#f0fdfa', color: isSelected?'#fff':'#16A6A1', padding:'1px 5px', borderRadius:3 }}>
                      {PERM_LABELS[k]?.split(' ')[0] || k}
                    </span>
                  ))}
                  {Object.values(role.permissions || {}).filter(Boolean).length > 4 && (
                    <span style={{ fontSize:9, color: isSelected?'rgba(255,255,255,.6)':'#8aaccc' }}>+{Object.values(role.permissions||{}).filter(Boolean).length - 4} more</span>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Permissions editor */}
        <div>
          {!selRole ? (
            <div style={{ background:'#fff', borderRadius:10, border:'.5px solid #e3e8ef', padding:'60px 20px', textAlign:'center', color:'#8aaccc' }}>
              <Shield size={40} style={{ marginBottom:12 }}/><div style={{ fontSize:14, fontWeight:600 }}>Select a role to edit permissions</div>
            </div>
          ) : (
            <div className="mos-card">
              <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:16 }}>
                <div>
                  <div style={{ fontSize:15, fontWeight:700, color:'#142B45', display:'flex', alignItems:'center', gap:8 }}>
                    <span style={{ width:12, height:12, borderRadius:'50%', background: ROLE_META[selRole.role]?.color||'#6B7280', display:'inline-block' }}></span>
                    {ROLE_META[selRole.role]?.label || selRole.label}
                  </div>
                  <div style={{ fontSize:12, color:'#5a7a94', marginTop:2 }}>{selRole.description}</div>
                </div>
                {selRole.role === 'super_admin' && (
                  <span style={{ background:'#FEF2F2', color:'#DC2626', fontSize:11, fontWeight:600, padding:'4px 12px', borderRadius:99 }}>🔒 Locked — Cannot be modified</span>
                )}
                {changed && selRole.role !== 'super_admin' && (
                  <span style={{ background:'#FFF7ED', color:'#B45309', fontSize:11, padding:'4px 12px', borderRadius:99 }}>Unsaved changes</span>
                )}
              </div>

              {PERMISSION_GROUPS.map(group => (
                <div key={group.label} style={{ marginBottom:20 }}>
                  <div style={{ fontSize:11, fontWeight:700, color:'#142B45', textTransform:'uppercase', letterSpacing:'.8px', marginBottom:10, paddingBottom:6, borderBottom:'.5px solid #f3f5f7' }}>
                    {group.label}
                  </div>
                  <div style={{ display:'grid', gridTemplateColumns:'repeat(4,1fr)', gap:8 }}>
                    {group.keys.map(key => {
                      const hasPermission = perms[key] || false;
                      const isLocked = !canEdit || selRole.role === 'super_admin';
                      return (
                        <div key={key} onClick={() => togglePerm(key)}
                          style={{ display:'flex', alignItems:'center', gap:8, padding:'10px 12px', borderRadius:8,
                            border:`.5px solid ${hasPermission ? '#16A6A1' : '#e3e8ef'}`,
                            background: hasPermission ? '#f0fdfa' : '#fafbfc',
                            cursor: isLocked ? 'not-allowed' : 'pointer',
                            opacity: isLocked ? .8 : 1, transition:'all .15s' }}>
                          {hasPermission
                            ? <CheckCircle size={14} style={{ color:'#16A6A1', flexShrink:0 }}/>
                            : <XCircle    size={14} style={{ color:'#c8d6e5', flexShrink:0 }}/>}
                          <span style={{ fontSize:11, color: hasPermission ? '#065F46' : '#5a7a94', fontWeight: hasPermission ? 500 : 400, lineHeight:1.3 }}>
                            {PERM_LABELS[key] || key}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}

              {selRole.role !== 'super_admin' && (
                <div style={{ background:'#FFF7ED', border:'.5px solid #FDE68A', borderRadius:8, padding:'10px 14px', fontSize:11, color:'#92400E' }}>
                  ⚠️ Changing permissions affects all users with this role immediately. Super Admin permissions cannot be changed.
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
