import { useState } from 'react';
import { X, UserCheck, Tag, Trash2 } from 'lucide-react';
import { leadsAPI, usersAPI } from '../../services/api';
import { STATUS_LABELS } from '../../utils/format';
import toast from 'react-hot-toast';

export default function BulkActionBar({ selected, onClear, onDone }) {
  const [action, setAction]   = useState('');
  const [users, setUsers]     = useState([]);
  const [loading, setLoading] = useState(false);

  const loadUsers = async () => {
    if (users.length) return;
    const { data } = await usersAPI.getAll({ limit: 50 });
    setUsers(data.data || []);
  };

  const apply = async (payload) => {
    setLoading(true);
    try {
      await leadsAPI.bulk({ action, ids: selected, payload });
      toast.success(`Bulk ${action} applied to ${selected.length} leads`);
      onDone(); onClear();
    } catch (e) {
      toast.error(e.message || 'Bulk action failed');
    } finally { setLoading(false); setAction(''); }
  };

  if (!selected.length) return null;

  return (
    <div style={{ position:'fixed', bottom:24, left:'50%', transform:'translateX(-50%)', background:'#142B45', borderRadius:10, padding:'10px 16px', display:'flex', alignItems:'center', gap:12, boxShadow:'0 8px 32px rgba(0,0,0,0.3)', zIndex:900, minWidth:420 }}>
      <div style={{ background:'#16A6A1', color:'#fff', fontSize:12, fontWeight:700, padding:'3px 10px', borderRadius:99 }}>{selected.length} selected</div>

      {!action && <>
        <button onClick={() => { setAction('assign'); loadUsers(); }}
          style={{ display:'flex', alignItems:'center', gap:4, background:'rgba(255,255,255,0.1)', border:'none', borderRadius:6, padding:'6px 12px', fontSize:12, color:'#fff', cursor:'pointer' }}>
          <UserCheck size={13}/> Assign
        </button>
        <button onClick={() => setAction('status')}
          style={{ display:'flex', alignItems:'center', gap:4, background:'rgba(255,255,255,0.1)', border:'none', borderRadius:6, padding:'6px 12px', fontSize:12, color:'#fff', cursor:'pointer' }}>
          <Tag size={13}/> Change Status
        </button>
        <button onClick={() => { if (window.confirm(`Delete ${selected.length} leads?`)) { setAction('delete'); apply({}); } }}
          style={{ display:'flex', alignItems:'center', gap:4, background:'rgba(220,38,38,0.3)', border:'none', borderRadius:6, padding:'6px 12px', fontSize:12, color:'#fca5a5', cursor:'pointer' }}>
          <Trash2 size={13}/> Delete
        </button>
      </>}

      {action === 'assign' && (
        <select onChange={e => apply({ assignedTo: e.target.value })} defaultValue=""
          style={{ border:'.5px solid rgba(255,255,255,0.2)', background:'rgba(255,255,255,0.1)', borderRadius:6, padding:'6px 10px', fontSize:12, color:'#fff', cursor:'pointer', outline:'none' }}>
          <option value="" disabled>Select team member…</option>
          {users.map(u => <option key={u._id} value={u._id} style={{ color:'#142B45' }}>{u.name}</option>)}
        </select>
      )}

      {action === 'status' && (
        <select onChange={e => apply({ status: e.target.value })} defaultValue=""
          style={{ border:'.5px solid rgba(255,255,255,0.2)', background:'rgba(255,255,255,0.1)', borderRadius:6, padding:'6px 10px', fontSize:12, color:'#fff', cursor:'pointer', outline:'none' }}>
          <option value="" disabled>Select status…</option>
          {Object.entries(STATUS_LABELS).map(([v,l]) => <option key={v} value={v} style={{ color:'#142B45' }}>{l}</option>)}
        </select>
      )}

      {action && (
        <button onClick={() => setAction('')} style={{ background:'none', border:'none', color:'rgba(255,255,255,0.5)', cursor:'pointer', fontSize:11 }}>Cancel</button>
      )}

      <button onClick={onClear} style={{ marginLeft:'auto', background:'none', border:'none', color:'rgba(255,255,255,0.5)', cursor:'pointer' }}><X size={16}/></button>
    </div>
  );
}
