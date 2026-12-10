import { useState, useEffect } from 'react';
import { X, UserCheck, Search } from 'lucide-react';
import { usersAPI } from '../../services/api';

export default function AssignModal({ lead, onAssign, onClose }) {
  const [users, setUsers]     = useState([]);
  const [selected, setSelected] = useState('');
  const [note, setNote]       = useState('');
  const [search, setSearch]   = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    usersAPI.getAll({ role: 'marketing_executive,admin', limit: 50 })
      .then(r => setUsers(r.data.data || []))
      .catch(() => {});
    if (lead?.assignedTo) setSelected(lead.assignedTo._id || lead.assignedTo);
  }, [lead]);

  const filtered = users.filter(u => u.name.toLowerCase().includes(search.toLowerCase()));

  const handleSubmit = async () => {
    if (!selected) return;
    setLoading(true);
    await onAssign(lead._id, { assignedTo: selected, note });
    setLoading(false);
    onClose();
  };

  return (
    <div style={{ position:'fixed', inset:0, background:'rgba(0,0,0,0.5)', zIndex:1100, display:'flex', alignItems:'center', justifyContent:'center' }}>
      <div style={{ background:'#fff', borderRadius:12, width:420, maxHeight:'80vh', display:'flex', flexDirection:'column', boxShadow:'0 20px 60px rgba(0,0,0,0.2)' }}>
        <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', padding:'14px 18px', borderBottom:'.5px solid #e3e8ef' }}>
          <div style={{ fontSize:14, fontWeight:700, color:'#142B45', display:'flex', alignItems:'center', gap:6 }}>
            <UserCheck size={16} style={{ color:'#16A6A1' }}/> Assign Lead
          </div>
          <button onClick={onClose} style={{ background:'none', border:'none', cursor:'pointer', color:'#5a7a94' }}><X size={16}/></button>
        </div>
        <div style={{ padding:'14px 18px', borderBottom:'.5px solid #f3f5f7' }}>
          <div style={{ fontSize:12, color:'#5a7a94', marginBottom:8 }}>
            Assigning: <strong style={{ color:'#142B45' }}>{lead?.customerName}</strong>
          </div>
          <div style={{ position:'relative' }}>
            <Search size={13} style={{ position:'absolute', left:9, top:'50%', transform:'translateY(-50%)', color:'#9aabb8' }}/>
            <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search team member…"
              style={{ width:'100%', border:'.5px solid #dde3ea', borderRadius:6, padding:'7px 10px 7px 28px', fontSize:12, outline:'none' }}/>
          </div>
        </div>
        <div style={{ flex:1, overflowY:'auto', padding:'8px 10px' }}>
          {filtered.length === 0
            ? <div style={{ padding:20, textAlign:'center', color:'#8aaccc', fontSize:12 }}>No team members found</div>
            : filtered.map(u => (
                <div key={u._id} onClick={() => setSelected(u._id)}
                  style={{ display:'flex', alignItems:'center', gap:10, padding:'8px 10px', borderRadius:8, cursor:'pointer',
                    background: selected === u._id ? '#f0fdfa' : 'transparent',
                    border: selected === u._id ? '.5px solid #16A6A1' : '.5px solid transparent',
                    marginBottom:4 }}>
                  <div style={{ width:32, height:32, borderRadius:'50%', background: selected===u._id ? '#16A6A1' : '#e3e8ef', color: selected===u._id ? '#fff' : '#5a7a94', display:'flex', alignItems:'center', justifyContent:'center', fontSize:13, fontWeight:600 }}>
                    {u.name.charAt(0)}
                  </div>
                  <div>
                    <div style={{ fontSize:12, fontWeight:500, color:'#283441' }}>{u.name}</div>
                    <div style={{ fontSize:11, color:'#8aaccc', textTransform:'capitalize' }}>{u.role?.replace('_',' ')}</div>
                  </div>
                  {selected === u._id && <div style={{ marginLeft:'auto', color:'#16A6A1', fontSize:16 }}>✓</div>}
                </div>
              ))
          }
        </div>
        <div style={{ padding:'12px 18px', borderTop:'.5px solid #e3e8ef' }}>
          <textarea value={note} onChange={e => setNote(e.target.value)}
            placeholder="Assignment note (optional)…" rows={2}
            style={{ width:'100%', border:'.5px solid #dde3ea', borderRadius:6, padding:'7px 10px', fontSize:12, outline:'none', resize:'none', marginBottom:10 }}/>
          <div style={{ display:'flex', gap:8, justifyContent:'flex-end' }}>
            <button onClick={onClose} style={{ border:'.5px solid #dde3ea', background:'#fff', borderRadius:6, padding:'7px 16px', fontSize:12, color:'#5a7a94', cursor:'pointer' }}>Cancel</button>
            <button onClick={handleSubmit} disabled={!selected || loading}
              style={{ background: !selected || loading ? '#8aaccc' : '#16A6A1', border:'none', borderRadius:6, padding:'7px 20px', fontSize:12, fontWeight:600, color:'#fff', cursor: !selected || loading ? 'not-allowed' : 'pointer' }}>
              {loading ? 'Assigning…' : 'Assign Lead'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
