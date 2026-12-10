import { useState } from 'react';
import { Download, Plus, RefreshCw, TrendingUp, TrendingDown, Minus } from 'lucide-react';
import PeriodSelector from '../reports/PeriodSelector';
import ExportButtons  from '../reports/ExportButtons';

const fmtINR = (n) => typeof n === 'number' ? `₹${n.toLocaleString('en-IN')}` : '—';
const fmtNum = (n) => typeof n === 'number' ? n.toLocaleString('en-IN') : '—';
const fmtPct = (n) => typeof n === 'number' ? `${n}%` : 'N/A';

export const MetricCard = ({ label, value, type='num', sub, color }) => {
  const display = type==='inr' ? fmtINR(value) : type==='pct' ? fmtPct(value) : fmtNum(value);
  return (
    <div style={{ background:'#fff', border:'.5px solid #e3e8ef', borderRadius:8, padding:'12px 14px' }}>
      <div style={{ fontSize:10, color:'#5a7a94', marginBottom:5, textTransform:'uppercase', letterSpacing:'.4px' }}>{label}</div>
      <div style={{ fontSize:20, fontWeight:700, color: color||'#142B45', lineHeight:1 }}>
        {value === null || value === undefined || value === 'N/A' ? <span style={{ fontSize:14, color:'#aab8c8' }}>N/A</span> : display}
      </div>
      {sub && <div style={{ fontSize:10, color:'#8aaccc', marginTop:4 }}>{sub}</div>}
    </div>
  );
};

export default function ChannelLayout({ title, icon, color, children, onAdd, onRefresh, period, startDate, endDate, onPeriod, exportParams }) {
  return (
    <div>
      {/* Header */}
      <div style={{ background:`linear-gradient(135deg, ${color}22, ${color}08)`, border:`.5px solid ${color}44`, borderRadius:12, padding:'16px 20px', marginBottom:16, display:'flex', justifyContent:'space-between', alignItems:'flex-start', flexWrap:'wrap', gap:12 }}>
        <div style={{ display:'flex', alignItems:'center', gap:12 }}>
          <div style={{ width:44, height:44, background:color, borderRadius:10, display:'flex', alignItems:'center', justifyContent:'center', fontSize:22 }}>{icon}</div>
          <div>
            <h1 style={{ fontSize:18, fontWeight:700, color:'#142B45', margin:0 }}>{title}</h1>
            <p style={{ fontSize:11, color:'#5a7a94', margin:'2px 0 0' }}>Manage and track {title} performance</p>
          </div>
        </div>
        <div style={{ display:'flex', gap:8, alignItems:'center', flexWrap:'wrap' }}>
          <PeriodSelector period={period} startDate={startDate} endDate={endDate} onChange={onPeriod}/>
          {onRefresh && (
            <button onClick={onRefresh} style={{ display:'flex', alignItems:'center', gap:4, border:'.5px solid #dde3ea', background:'#fff', borderRadius:6, padding:'6px 10px', fontSize:12, color:'#5a7a94', cursor:'pointer' }}>
              <RefreshCw size={12}/> Refresh
            </button>
          )}
          <ExportButtons params={exportParams||{}}/>
          {onAdd && (
            <button onClick={onAdd} style={{ display:'flex', alignItems:'center', gap:4, background:color, border:'none', borderRadius:6, padding:'6px 14px', fontSize:12, color:'#fff', cursor:'pointer', fontWeight:500 }}>
              <Plus size={13}/> Add Report
            </button>
          )}
        </div>
      </div>
      {children}
    </div>
  );
}
