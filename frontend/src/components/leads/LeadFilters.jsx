import { useState } from 'react';
import { Search, Filter, X, Download, Upload, Plus } from 'lucide-react';
import { SOURCE_LABELS, CHANNEL_LABELS, STATUS_LABELS } from '../../utils/format';

const sel = (val, onChange, opts, placeholder) => (
  <select value={val} onChange={e => onChange(e.target.value)}
    style={{ border:'.5px solid #dde3ea', borderRadius:6, padding:'6px 10px', fontSize:12, color: val ? '#283441' : '#9aabb8', background:'#fff', outline:'none', cursor:'pointer' }}>
    <option value="">{placeholder}</option>
    {opts.map(([v,l]) => <option key={v} value={v}>{l}</option>)}
  </select>
);

export default function LeadFilters({ filters, onFilter, onAdd, onImport, onExport, total }) {
  const [showAdv, setShowAdv] = useState(false);

  return (
    <div className="mos-card" style={{ marginBottom:14 }}>
      {/* Row 1 */}
      <div style={{ display:'flex', gap:10, alignItems:'center', flexWrap:'wrap' }}>
        <div style={{ flex:1, minWidth:200, position:'relative' }}>
          <Search size={14} style={{ position:'absolute', left:10, top:'50%', transform:'translateY(-50%)', color:'#9aabb8' }} />
          <input placeholder="Search by name, email, mobile…"
            value={filters.search} onChange={e => onFilter({ search: e.target.value })}
            style={{ width:'100%', border:'.5px solid #dde3ea', borderRadius:6, padding:'7px 10px 7px 32px', fontSize:12, outline:'none' }} />
        </div>

        {sel(filters.status, v => onFilter({ status: v }),
          Object.entries(STATUS_LABELS), 'All Statuses')}
        {sel(filters.source, v => onFilter({ source: v }),
          Object.entries(SOURCE_LABELS), 'All Sources')}
        {sel(filters.channel, v => onFilter({ channel: v }),
          Object.entries(CHANNEL_LABELS), 'All Channels')}
        {sel(filters.priority, v => onFilter({ priority: v }),
          [['low','Low'],['medium','Medium'],['high','High'],['urgent','Urgent']], 'All Priorities')}

        <button onClick={() => setShowAdv(p => !p)}
          style={{ display:'flex', alignItems:'center', gap:4, border:`.5px solid ${showAdv?'#16A6A1':'#dde3ea'}`, background: showAdv?'#f0fdfa':'#fff', borderRadius:6, padding:'6px 12px', fontSize:12, color: showAdv?'#16A6A1':'#5a7a94', cursor:'pointer' }}>
          <Filter size={13} /> Filters
        </button>

        {(filters.status || filters.source || filters.channel || filters.priority || filters.search) && (
          <button onClick={() => onFilter({ status:'', source:'', channel:'', priority:'', search:'', startDate:'', endDate:'' })}
            style={{ display:'flex', alignItems:'center', gap:3, border:'none', background:'#FEF2F2', borderRadius:6, padding:'6px 10px', fontSize:12, color:'#DC2626', cursor:'pointer' }}>
            <X size={12} /> Clear
          </button>
        )}

        <div style={{ marginLeft:'auto', display:'flex', gap:8 }}>
          <button onClick={onExport} style={{ display:'flex', alignItems:'center', gap:4, border:'.5px solid #dde3ea', background:'#fff', borderRadius:6, padding:'6px 12px', fontSize:12, color:'#5a7a94', cursor:'pointer' }}>
            <Download size={13} /> Export
          </button>
          <button onClick={onImport} style={{ display:'flex', alignItems:'center', gap:4, border:'.5px solid #16A6A1', background:'#fff', borderRadius:6, padding:'6px 12px', fontSize:12, color:'#16A6A1', cursor:'pointer' }}>
            <Upload size={13} /> Import
          </button>
          <button onClick={onAdd} style={{ display:'flex', alignItems:'center', gap:4, background:'#16A6A1', border:'none', borderRadius:6, padding:'6px 14px', fontSize:12, color:'#fff', cursor:'pointer', fontWeight:500 }}>
            <Plus size={13} /> Add Lead
          </button>
        </div>
      </div>

      {/* Advanced filters row */}
      {showAdv && (
        <div style={{ display:'flex', gap:10, marginTop:12, paddingTop:12, borderTop:'.5px solid #f3f5f7', flexWrap:'wrap' }}>
          <div>
            <label style={{ fontSize:10, color:'#5a7a94', display:'block', marginBottom:3 }}>From Date</label>
            <input type="date" value={filters.startDate || ''} onChange={e => onFilter({ startDate: e.target.value })}
              style={{ border:'.5px solid #dde3ea', borderRadius:6, padding:'6px 10px', fontSize:12, outline:'none' }} />
          </div>
          <div>
            <label style={{ fontSize:10, color:'#5a7a94', display:'block', marginBottom:3 }}>To Date</label>
            <input type="date" value={filters.endDate || ''} onChange={e => onFilter({ endDate: e.target.value })}
              style={{ border:'.5px solid #dde3ea', borderRadius:6, padding:'6px 10px', fontSize:12, outline:'none' }} />
          </div>
          {sel(filters.sortBy || 'enquiryDate', v => onFilter({ sortBy: v }),
            [['enquiryDate','Enquiry Date'],['createdAt','Created At'],['customerName','Name'],['priority','Priority']], 'Sort By')}
          {sel(filters.sortOrder || 'desc', v => onFilter({ sortOrder: v }),
            [['desc','Newest First'],['asc','Oldest First']], 'Order')}
          <div style={{ display:'flex', alignItems:'flex-end', gap:4, fontSize:11, color:'#5a7a94' }}>
            Showing <strong style={{ color:'#142B45' }}>{total?.toLocaleString?.() || 0}</strong> leads
          </div>
        </div>
      )}
    </div>
  );
}
