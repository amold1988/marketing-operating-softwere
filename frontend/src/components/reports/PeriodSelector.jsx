import { Calendar } from 'lucide-react';

const PERIODS = [
  { value:'today',            label:'Today' },
  { value:'yesterday',        label:'Yesterday' },
  { value:'last_7_days',      label:'Last 7 Days' },
  { value:'last_30_days',     label:'Last 30 Days' },
  { value:'current_month',    label:'Current Month' },
  { value:'previous_month',   label:'Previous Month' },
  { value:'current_quarter',  label:'Current Quarter' },
  { value:'previous_quarter', label:'Previous Quarter' },
  { value:'current_year',     label:'Current Year' },
  { value:'previous_year',    label:'Previous Year' },
  { value:'custom',           label:'Custom Range' },
];

export default function PeriodSelector({ period, startDate, endDate, onChange }) {
  const isCustom = period === 'custom';
  return (
    <div style={{ display:'flex', alignItems:'center', gap:8, flexWrap:'wrap' }}>
      <Calendar size={14} style={{ color:'#5a7a94', flexShrink:0 }}/>
      <select value={period} onChange={e => onChange({ period: e.target.value })}
        style={{ border:'.5px solid #dde3ea', borderRadius:6, padding:'6px 10px', fontSize:12, outline:'none', background:'#fff', cursor:'pointer' }}>
        {PERIODS.map(p => <option key={p.value} value={p.value}>{p.label}</option>)}
      </select>
      {isCustom && <>
        <input type="date" value={startDate||''} onChange={e => onChange({ startDate: e.target.value })}
          style={{ border:'.5px solid #dde3ea', borderRadius:6, padding:'6px 8px', fontSize:12, outline:'none' }}/>
        <span style={{ fontSize:12, color:'#8aaccc' }}>to</span>
        <input type="date" value={endDate||''} onChange={e => onChange({ endDate: e.target.value })}
          style={{ border:'.5px solid #dde3ea', borderRadius:6, padding:'6px 8px', fontSize:12, outline:'none' }}/>
      </>}
    </div>
  );
}
