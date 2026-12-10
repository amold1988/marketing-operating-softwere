import { useState, useEffect } from 'react';
import { X, User, Building2, Phone, Mail, MapPin, Tag, Target, ChevronDown } from 'lucide-react';
import { SOURCE_LABELS, CHANNEL_LABELS, STATUS_LABELS } from '../../utils/format';

const Field = ({ label, children, required }) => (
  <div>
    <label style={{ display:'block', fontSize:11, fontWeight:500, color:'#5a7a94', marginBottom:4 }}>
      {label}{required && <span style={{ color:'#e74c3c' }}> *</span>}
    </label>
    {children}
  </div>
);

const Input = ({ icon: Icon, ...props }) => (
  <div style={{ position:'relative' }}>
    {Icon && <Icon size={13} style={{ position:'absolute', left:9, top:'50%', transform:'translateY(-50%)', color:'#9aabb8' }} />}
    <input {...props} style={{ width:'100%', border:'.5px solid #dde3ea', borderRadius:6, padding:`7px 10px 7px ${Icon?'28px':'10px'}`, fontSize:12, outline:'none', ...props.style }}
      onFocus={e => e.target.style.borderColor='#16A6A1'}
      onBlur={e => e.target.style.borderColor='#dde3ea'} />
  </div>
);

const Select = ({ children, ...props }) => (
  <select {...props} style={{ width:'100%', border:'.5px solid #dde3ea', borderRadius:6, padding:'7px 10px', fontSize:12, outline:'none', background:'#fff', ...props.style }}
    onFocus={e => e.target.style.borderColor='#16A6A1'}
    onBlur={e => e.target.style.borderColor='#dde3ea'}>
    {children}
  </select>
);

const INIT = {
  customerName:'', companyName:'', contactPerson:'', mobile:'', whatsapp:'', email:'',
  country:'India', state:'', city:'', website:'',
  productService:'', description:'', expectedBudget:'',
  source:'manual', marketingChannel:'', campaignName:'', adName:'',
  utmSource:'', utmMedium:'', utmCampaign:'', utmContent:'', utmTerm:'',
  landingPage:'', status:'new', priority:'medium', remarks:'',
};

export default function LeadForm({ lead, onSubmit, onClose, saving }) {
  const [form, setForm] = useState(INIT);
  const [tab, setTab] = useState('basic');
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (lead) {
      setForm({ ...INIT, ...lead,
        expectedBudget: lead.expectedBudget || '',
        marketingChannel: lead.marketingChannel || '',
      });
    } else {
      setForm(INIT);
    }
  }, [lead]);

  const set = (k, v) => { setForm(p => ({ ...p, [k]: v })); if (errors[k]) setErrors(p => ({ ...p, [k]: '' })); };

  const validate = () => {
    const e = {};
    if (!form.customerName.trim()) e.customerName = 'Name is required';
    if (!form.mobile.trim() && !form.email.trim()) e.mobile = 'Mobile or Email is required';
    setErrors(e);
    return !Object.keys(e).length;
  };

  const handleSubmit = (ev) => {
    ev.preventDefault();
    if (!validate()) return;
    const payload = { ...form };
    if (payload.expectedBudget) payload.expectedBudget = Number(payload.expectedBudget);
    else delete payload.expectedBudget;
    Object.keys(payload).forEach(k => { if (payload[k] === '') delete payload[k]; });
    onSubmit(payload);
  };

  const TABS = [
    { id:'basic',      label:'Basic Info' },
    { id:'address',    label:'Address' },
    { id:'marketing',  label:'Marketing' },
    { id:'utm',        label:'UTM / Campaign' },
    { id:'pipeline',   label:'Pipeline' },
  ];

  return (
    <div style={{ position:'fixed', inset:0, background:'rgba(0,0,0,0.5)', zIndex:1000, display:'flex', alignItems:'center', justifyContent:'center', padding:16 }}>
      <div style={{ background:'#fff', borderRadius:12, width:'100%', maxWidth:700, maxHeight:'92vh', display:'flex', flexDirection:'column', boxShadow:'0 20px 60px rgba(0,0,0,0.2)' }}>
        {/* Header */}
        <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', padding:'16px 20px', borderBottom:'.5px solid #e3e8ef' }}>
          <div>
            <div style={{ fontSize:15, fontWeight:700, color:'#142B45' }}>{lead ? 'Edit Lead' : 'Add New Lead'}</div>
            <div style={{ fontSize:11, color:'#5a7a94', marginTop:2 }}>{lead ? `Editing: ${lead.leadId}` : 'Fill in the lead details below'}</div>
          </div>
          <button onClick={onClose} style={{ background:'#f3f5f7', border:'none', borderRadius:6, padding:6, cursor:'pointer', color:'#5a7a94' }}><X size={16}/></button>
        </div>

        {/* Tabs */}
        <div style={{ display:'flex', gap:0, padding:'0 20px', borderBottom:'.5px solid #e3e8ef', overflowX:'auto' }}>
          {TABS.map(t => (
            <button key={t.id} onClick={() => setTab(t.id)}
              style={{ padding:'10px 14px', fontSize:12, border:'none', background:'none', cursor:'pointer', whiteSpace:'nowrap',
                color: tab===t.id ? '#16A6A1' : '#5a7a94', fontWeight: tab===t.id ? 600 : 400,
                borderBottom: tab===t.id ? '2px solid #16A6A1' : '2px solid transparent', marginBottom:-1 }}>
              {t.label}
            </button>
          ))}
        </div>

        {/* Body */}
        <form onSubmit={handleSubmit} style={{ flex:1, overflowY:'auto', padding:20 }}>
          {/* Basic Info */}
          {tab === 'basic' && (
            <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:14 }}>
              <Field label="Customer Name" required>
                <Input icon={User} value={form.customerName} onChange={e => set('customerName', e.target.value)} placeholder="Full name" />
                {errors.customerName && <div style={{ fontSize:11, color:'#e74c3c', marginTop:3 }}>{errors.customerName}</div>}
              </Field>
              <Field label="Company Name">
                <Input icon={Building2} value={form.companyName} onChange={e => set('companyName', e.target.value)} placeholder="Company / Organisation" />
              </Field>
              <Field label="Contact Person">
                <Input icon={User} value={form.contactPerson} onChange={e => set('contactPerson', e.target.value)} placeholder="Contact person name" />
              </Field>
              <Field label="Mobile Number" required>
                <Input icon={Phone} type="tel" value={form.mobile} onChange={e => set('mobile', e.target.value)} placeholder="+91 98765 43210" />
                {errors.mobile && <div style={{ fontSize:11, color:'#e74c3c', marginTop:3 }}>{errors.mobile}</div>}
              </Field>
              <Field label="WhatsApp Number">
                <Input icon={Phone} type="tel" value={form.whatsapp} onChange={e => set('whatsapp', e.target.value)} placeholder="WhatsApp number" />
              </Field>
              <Field label="Email Address">
                <Input icon={Mail} type="email" value={form.email} onChange={e => set('email', e.target.value)} placeholder="email@company.com" />
              </Field>
              <Field label="Website">
                <Input value={form.website} onChange={e => set('website', e.target.value)} placeholder="https://..." />
              </Field>
              <Field label="Expected Budget (₹)">
                <Input type="number" value={form.expectedBudget} onChange={e => set('expectedBudget', e.target.value)} placeholder="0" />
              </Field>
              <div style={{ gridColumn:'span 2' }}>
                <Field label="Product / Service Interested In">
                  <Input icon={Tag} value={form.productService} onChange={e => set('productService', e.target.value)} placeholder="What are they interested in?" />
                </Field>
              </div>
              <div style={{ gridColumn:'span 2' }}>
                <Field label="Enquiry Description">
                  <textarea value={form.description} onChange={e => set('description', e.target.value)}
                    placeholder="Detailed description of the enquiry…" rows={3}
                    style={{ width:'100%', border:'.5px solid #dde3ea', borderRadius:6, padding:'8px 10px', fontSize:12, outline:'none', resize:'vertical' }}
                    onFocus={e => e.target.style.borderColor='#16A6A1'}
                    onBlur={e => e.target.style.borderColor='#dde3ea'} />
                </Field>
              </div>
            </div>
          )}

          {/* Address */}
          {tab === 'address' && (
            <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:14 }}>
              <Field label="Country">
                <Input icon={MapPin} value={form.country} onChange={e => set('country', e.target.value)} placeholder="Country" />
              </Field>
              <Field label="State">
                <Input value={form.state} onChange={e => set('state', e.target.value)} placeholder="State / Province" />
              </Field>
              <Field label="City">
                <Input value={form.city} onChange={e => set('city', e.target.value)} placeholder="City" />
              </Field>
            </div>
          )}

          {/* Marketing */}
          {tab === 'marketing' && (
            <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:14 }}>
              <Field label="Lead Source" required>
                <Select value={form.source} onChange={e => set('source', e.target.value)}>
                  {Object.entries(SOURCE_LABELS).map(([v,l]) => <option key={v} value={v}>{l}</option>)}
                </Select>
              </Field>
              <Field label="Marketing Channel">
                <Select value={form.marketingChannel} onChange={e => set('marketingChannel', e.target.value)}>
                  <option value="">— Select Channel —</option>
                  {Object.entries(CHANNEL_LABELS).map(([v,l]) => <option key={v} value={v}>{l}</option>)}
                </Select>
              </Field>
              <Field label="Campaign Name">
                <Input value={form.campaignName} onChange={e => set('campaignName', e.target.value)} placeholder="Campaign name" />
              </Field>
              <Field label="Ad Name">
                <Input value={form.adName} onChange={e => set('adName', e.target.value)} placeholder="Ad creative name" />
              </Field>
              <div style={{ gridColumn:'span 2' }}>
                <Field label="Landing Page URL">
                  <Input value={form.landingPage} onChange={e => set('landingPage', e.target.value)} placeholder="https://..." />
                </Field>
              </div>
            </div>
          )}

          {/* UTM */}
          {tab === 'utm' && (
            <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:14 }}>
              {[
                ['utmSource','UTM Source','e.g. google, facebook'],
                ['utmMedium','UTM Medium','e.g. cpc, email'],
                ['utmCampaign','UTM Campaign','Campaign identifier'],
                ['utmContent','UTM Content','Ad variation'],
                ['utmTerm','UTM Term','Keyword'],
              ].map(([k,l,p]) => (
                <Field key={k} label={l}>
                  <Input value={form[k]} onChange={e => set(k, e.target.value)} placeholder={p} />
                </Field>
              ))}
            </div>
          )}

          {/* Pipeline */}
          {tab === 'pipeline' && (
            <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:14 }}>
              <Field label="Lead Status">
                <Select value={form.status} onChange={e => set('status', e.target.value)}>
                  {Object.entries(STATUS_LABELS).map(([v,l]) => <option key={v} value={v}>{l}</option>)}
                </Select>
              </Field>
              <Field label="Priority">
                <Select value={form.priority} onChange={e => set('priority', e.target.value)}>
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                  <option value="urgent">Urgent</option>
                </Select>
              </Field>
              <Field label="Next Follow-up Date">
                <Input type="datetime-local" value={form.nextFollowUp?.slice(0,16)||''} onChange={e => set('nextFollowUp', e.target.value)} />
              </Field>
              <div style={{ gridColumn:'span 2' }}>
                <Field label="Remarks / Notes">
                  <textarea value={form.remarks} onChange={e => set('remarks', e.target.value)}
                    placeholder="Internal notes…" rows={4}
                    style={{ width:'100%', border:'.5px solid #dde3ea', borderRadius:6, padding:'8px 10px', fontSize:12, outline:'none', resize:'vertical' }}
                    onFocus={e => e.target.style.borderColor='#16A6A1'}
                    onBlur={e => e.target.style.borderColor='#dde3ea'} />
                </Field>
              </div>
            </div>
          )}
        </form>

        {/* Footer */}
        <div style={{ display:'flex', justifyContent:'flex-end', gap:10, padding:'14px 20px', borderTop:'.5px solid #e3e8ef' }}>
          <button type="button" onClick={onClose}
            style={{ border:'.5px solid #dde3ea', background:'#fff', borderRadius:6, padding:'8px 20px', fontSize:13, color:'#5a7a94', cursor:'pointer' }}>
            Cancel
          </button>
          <button onClick={handleSubmit} disabled={saving}
            style={{ background: saving ? '#8aaccc' : '#16A6A1', border:'none', borderRadius:6, padding:'8px 24px', fontSize:13, fontWeight:600, color:'#fff', cursor: saving ? 'not-allowed' : 'pointer' }}>
            {saving ? 'Saving…' : (lead ? 'Update Lead' : 'Create Lead')}
          </button>
        </div>
      </div>
    </div>
  );
}
