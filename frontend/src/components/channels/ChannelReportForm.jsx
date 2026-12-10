import { useState, useEffect } from 'react';
import { X } from 'lucide-react';

const Field = ({ label, children, span=1 }) => (
  <div style={{ gridColumn:`span ${span}` }}>
    <label style={{ display:'block', fontSize:11, fontWeight:500, color:'#5a7a94', marginBottom:3 }}>{label}</label>
    {children}
  </div>
);

const Inp = (props) => (
  <input {...props} style={{ width:'100%', border:'.5px solid #dde3ea', borderRadius:6, padding:'7px 10px', fontSize:12, outline:'none', ...props.style }}
    onFocus={e=>e.target.style.borderColor='#16A6A1'}
    onBlur={e=>e.target.style.borderColor='#dde3ea'}/>
);

export default function ChannelReportForm({ config, initialData, onSubmit, onClose, saving }) {
  const [form, setForm] = useState({});

  useEffect(() => {
    const defaults = {};
    config.fields.forEach(f => { defaults[f.key] = f.default ?? (f.type==='number' ? 0 : ''); });
    setForm({ ...defaults, ...(initialData||{}) });
  }, [initialData]);

  const set = (k,v) => setForm(p => ({ ...p, [k]:v }));

  const handleSubmit = (e) => {
    e.preventDefault();
    const payload = { ...form };
    config.fields.forEach(f => { if (f.type==='number' && payload[f.key] !== '') payload[f.key] = Number(payload[f.key]); });
    onSubmit(payload);
  };

  const groups = [...new Set(config.fields.map(f => f.group||'General'))];

  return (
    <div style={{ position:'fixed', inset:0, background:'rgba(0,0,0,0.5)', zIndex:1000, display:'flex', alignItems:'center', justifyContent:'center', padding:16 }}>
      <div style={{ background:'#fff', borderRadius:12, width:'100%', maxWidth:680, maxHeight:'90vh', display:'flex', flexDirection:'column', boxShadow:'0 20px 60px rgba(0,0,0,0.2)' }}>
        <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', padding:'14px 20px', borderBottom:'.5px solid #e3e8ef' }}>
          <div style={{ fontSize:14, fontWeight:700, color:'#142B45' }}>{initialData ? `Edit ${config.title}` : `Add ${config.title} Report`}</div>
          <button onClick={onClose} style={{ background:'none', border:'none', cursor:'pointer', color:'#5a7a94' }}><X size={16}/></button>
        </div>
        <form onSubmit={handleSubmit} style={{ flex:1, overflowY:'auto', padding:20 }}>
          {groups.map(group => (
            <div key={group} style={{ marginBottom:20 }}>
              <div style={{ fontSize:11, fontWeight:600, color:'#142B45', textTransform:'uppercase', letterSpacing:'.5px', marginBottom:12, paddingBottom:6, borderBottom:'.5px solid #f3f5f7' }}>{group}</div>
              <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:12 }}>
                {config.fields.filter(f=>(f.group||'General')===group).map(f => (
                  <Field key={f.key} label={f.label} span={f.span||1}>
                    {f.type === 'select' ? (
                      <select value={form[f.key]||''} onChange={e=>set(f.key, e.target.value)}
                        style={{ width:'100%', border:'.5px solid #dde3ea', borderRadius:6, padding:'7px 10px', fontSize:12, outline:'none', background:'#fff' }}>
                        {f.options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
                      </select>
                    ) : f.type === 'date' ? (
                      <Inp type="date" value={form[f.key]?.slice?.(0,10)||''} onChange={e=>set(f.key, e.target.value)}/>
                    ) : f.type === 'textarea' ? (
                      <textarea value={form[f.key]||''} onChange={e=>set(f.key, e.target.value)} rows={2}
                        style={{ width:'100%', border:'.5px solid #dde3ea', borderRadius:6, padding:'7px 10px', fontSize:12, outline:'none', resize:'vertical' }}/>
                    ) : (
                      <Inp type={f.type||'text'} value={form[f.key]??''} onChange={e=>set(f.key, e.target.value)} placeholder={f.placeholder||''}/>
                    )}
                  </Field>
                ))}
              </div>
            </div>
          ))}
        </form>
        <div style={{ display:'flex', justifyContent:'flex-end', gap:8, padding:'12px 20px', borderTop:'.5px solid #e3e8ef' }}>
          <button type="button" onClick={onClose} style={{ border:'.5px solid #dde3ea', background:'#fff', borderRadius:6, padding:'7px 20px', fontSize:12, color:'#5a7a94', cursor:'pointer' }}>Cancel</button>
          <button onClick={handleSubmit} disabled={saving}
            style={{ background:saving?'#8aaccc':'#16A6A1', border:'none', borderRadius:6, padding:'7px 24px', fontSize:12, fontWeight:600, color:'#fff', cursor:saving?'not-allowed':'pointer' }}>
            {saving ? 'Saving…' : (initialData ? 'Update' : 'Save Report')}
          </button>
        </div>
      </div>
    </div>
  );
}
