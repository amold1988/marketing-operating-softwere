import { useState } from 'react';
import { Edit2, Trash2, ChevronUp, ChevronDown } from 'lucide-react';

const fmtINR = (n) => typeof n==='number' ? `₹${n.toLocaleString('en-IN')}` : '—';
const fmtNum = (n) => typeof n==='number' ? n.toLocaleString('en-IN') : '—';
const fmtPct = (n) => typeof n==='number' ? `${n}%` : '—';
const fmtDate= (d) => d ? new Date(d).toLocaleDateString('en-IN',{day:'2-digit',month:'short',year:'numeric'}) : '—';

const fmt = (val, type) => {
  if (val===null||val===undefined||val==='') return <span style={{color:'#c8d6e5'}}>—</span>;
  if (type==='inr')  return fmtINR(val);
  if (type==='pct')  return fmtPct(val);
  if (type==='date') return fmtDate(val);
  if (type==='num')  return fmtNum(val);
  if (type==='status') {
    const c = { active:'#27ae60', paused:'#E9B44C', deleted:'#e74c3c', enabled:'#27ae60', removed:'#e74c3c', published:'#27ae60', draft:'#8aaccc', scheduled:'#3b82f6' };
    return <span style={{ background:`${c[val]||'#e3e8ef'}22`, color:c[val]||'#5a7a94', padding:'2px 8px', borderRadius:99, fontSize:11, fontWeight:500, textTransform:'capitalize' }}>{val}</span>;
  }
  return String(val);
};

export default function ChannelDataTable({ columns, data, loading, onEdit, onDelete }) {
  const [sortKey,  setSortKey]  = useState('');
  const [sortDir,  setSortDir]  = useState('desc');

  const sort = (key) => {
    if (sortKey===key) setSortDir(d=>d==='asc'?'desc':'asc');
    else { setSortKey(key); setSortDir('desc'); }
  };

  const sorted = [...(data||[])].sort((a,b) => {
    if (!sortKey) return 0;
    const va=a[sortKey], vb=b[sortKey];
    if (typeof va==='number') return sortDir==='asc'? va-vb : vb-va;
    return sortDir==='asc' ? String(va).localeCompare(String(vb)) : String(vb).localeCompare(String(va));
  });

  if (loading) return (
    <div style={{ background:'#fff', borderRadius:10, border:'.5px solid #e3e8ef', overflow:'hidden' }}>
      {[...Array(5)].map((_,i)=>(
        <div key={i} style={{ display:'flex', gap:16, padding:'14px 16px', borderBottom:'.5px solid #f3f5f7' }}>
          {[120,80,80,80,80,60].map((w,j)=>(
            <div key={j} style={{ width:w, height:12, background:'#f3f5f7', borderRadius:4, animation:'pulse 1.5s infinite' }}></div>
          ))}
        </div>
      ))}
      <style>{`@keyframes pulse{0%,100%{opacity:1}50%{opacity:.4}}`}</style>
    </div>
  );

  if (!sorted.length) return (
    <div style={{ background:'#fff', borderRadius:10, border:'.5px solid #e3e8ef', padding:'50px 20px', textAlign:'center' }}>
      <div style={{ fontSize:36, marginBottom:10 }}>📊</div>
      <div style={{ fontSize:14, fontWeight:600, color:'#142B45' }}>No data yet</div>
      <div style={{ fontSize:12, color:'#5a7a94', marginTop:4 }}>Add your first report using the button above</div>
    </div>
  );

  return (
    <div style={{ background:'#fff', borderRadius:10, border:'.5px solid #e3e8ef', overflow:'auto' }}>
      <table style={{ width:'100%', borderCollapse:'collapse', fontSize:12 }}>
        <thead>
          <tr style={{ background:'#f9fafb', borderBottom:'.5px solid #e3e8ef' }}>
            {columns.map(col => (
              <th key={col.key} onClick={()=>sort(col.key)}
                style={{ padding:'10px 12px', fontSize:11, fontWeight:600, color:'#5a7a94', textAlign:'left', cursor:'pointer', whiteSpace:'nowrap', userSelect:'none' }}>
                <span style={{ display:'flex', alignItems:'center', gap:3 }}>
                  {col.label}
                  {sortKey===col.key ? (sortDir==='asc'?<ChevronUp size={10}/>:<ChevronDown size={10}/>)
                    : <ChevronDown size={10} style={{opacity:.3}}/>}
                </span>
              </th>
            ))}
            <th style={{ padding:'10px 12px', fontSize:11, fontWeight:600, color:'#5a7a94', width:70 }}>Actions</th>
          </tr>
        </thead>
        <tbody>
          {sorted.map((row, i) => (
            <tr key={row._id||i}
              style={{ borderBottom:'.5px solid #f3f5f7', background:i%2===0?'#fff':'#fafbfc' }}
              onMouseEnter={e=>e.currentTarget.style.background='#f0fdfa'}
              onMouseLeave={e=>e.currentTarget.style.background=i%2===0?'#fff':'#fafbfc'}>
              {columns.map(col => (
                <td key={col.key} style={{ padding:'10px 12px', whiteSpace:'nowrap' }}>
                  {fmt(col.render ? col.render(row) : row[col.key], col.type||'text')}
                </td>
              ))}
              <td style={{ padding:'10px 12px' }}>
                <div style={{ display:'flex', gap:4 }}>
                  <button onClick={()=>onEdit(row)} style={{ background:'none', border:'none', cursor:'pointer', color:'#16A6A1', padding:3 }}><Edit2 size={13}/></button>
                  <button onClick={()=>onDelete(row)} style={{ background:'none', border:'none', cursor:'pointer', color:'#e74c3c', padding:3 }}><Trash2 size={13}/></button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
