import { useState, useEffect } from 'react';
import { settingsAPI } from '../../services/api';
import { Settings, Database, Mail, Plug, Shield, Palette, Bell, Globe, CheckCircle, XCircle, RefreshCw, Link } from 'lucide-react';
import toast from 'react-hot-toast';

const TAB_ICONS = { company:Globe, reporting:Database, notifications:Bell, security:Shield, appearance:Palette };

const STATUS_BADGE = ({ status }) => {
  const cfg = {
    connected:    { bg:'#DCFCE7', color:'#166534', label:'Connected' },
    disconnected: { bg:'#F9FAFB', color:'#4B5563', label:'Not Connected' },
    error:        { bg:'#FEF2F2', color:'#DC2626', label:'Error' },
    pending:      { bg:'#FFF7ED', color:'#B45309', label:'Pending' },
  }[status] || { bg:'#F9FAFB', color:'#6B7280', label: status };
  return <span style={{ background:cfg.bg, color:cfg.color, fontSize:10, fontWeight:600, padding:'2px 8px', borderRadius:99 }}>{cfg.label}</span>;
};

export default function SettingsPage() {
  const [tab,          setTab]    = useState('company');
  const [settings,     setSettings]=useState({});
  const [integrations, setIntgs]  = useState([]);
  const [sysInfo,      setSysInfo] = useState(null);
  const [loading,      setLoading] = useState(false);
  const [saving,       setSaving]  = useState(false);
  const [changes,      setChanges] = useState({});
  const [webhookInfo,  setWebhook] = useState(null);

  const load = async () => {
    setLoading(true);
    try {
      const [s, i, sys] = await Promise.all([settingsAPI.getAll(), settingsAPI.getIntegrations(), settingsAPI.getSystemInfo()]);
      setSettings(s.data.data?.settings || {});
      setIntgs(i.data.data?.integrations || []);
      setSysInfo(sys.data.data);
    } catch { toast.error('Failed to load settings'); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  const getVal = (key) => changes[key] !== undefined ? changes[key] : (Object.values(settings).flat().find(s=>s?.key===key)?.value ?? '');
  const setVal = (key, val) => setChanges(p => ({ ...p, [key]: val }));

  const save = async () => {
    if (!Object.keys(changes).length) { toast('No changes to save'); return; }
    setSaving(true);
    try {
      const payload = Object.entries(changes).map(([key, value]) => ({ key, value }));
      await settingsAPI.update({ settings: payload });
      toast.success('Settings saved!');
      setChanges({});
      load();
    } catch { toast.error('Save failed'); }
    finally { setSaving(false); }
  };

  const testIntegration = async (id, name) => {
    try {
      await settingsAPI.testIntegration(id);
      toast.success(`${name} connection test initiated`);
    } catch { toast.error('Test failed'); }
  };

  const disconnect = async (id, name) => {
    if (!window.confirm(`Disconnect ${name}?`)) return;
    try {
      await settingsAPI.disconnectIntegration(id);
      toast.success(`${name} disconnected`);
      load();
    } catch { toast.error('Failed'); }
  };

  const loadWebhook = async () => {
    if (webhookInfo) return;
    try {
      const { data } = await settingsAPI.getWebhookInfo();
      setWebhook(data.data);
    } catch {}
  };

  const TABS = ['company','reporting','notifications','security','appearance'];

  const Field = ({ label, keyName, type='text', options, placeholder }) => {
    const val = getVal(keyName);
    return (
      <div style={{ marginBottom:14 }}>
        <label style={{ fontSize:11, fontWeight:500, color:'#5a7a94', display:'block', marginBottom:4 }}>{label}</label>
        {type === 'boolean' ? (
          <label style={{ display:'flex', alignItems:'center', gap:8, cursor:'pointer' }}>
            <div onClick={() => setVal(keyName, !val)}
              style={{ width:40, height:22, borderRadius:11, background: val?'#16A6A1':'#dde3ea', position:'relative', transition:'background .2s', cursor:'pointer' }}>
              <div style={{ position:'absolute', top:3, left: val?19:3, width:16, height:16, borderRadius:'50%', background:'#fff', transition:'left .2s' }}></div>
            </div>
            <span style={{ fontSize:12, color: val?'#16A6A1':'#5a7a94' }}>{val ? 'Enabled' : 'Disabled'}</span>
          </label>
        ) : type === 'select' ? (
          <select value={val} onChange={e=>setVal(keyName, e.target.value)}
            style={{ width:'100%', maxWidth:400, border:'.5px solid #dde3ea', borderRadius:6, padding:'8px 10px', fontSize:12, outline:'none', background:'#fff' }}>
            {options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
        ) : type === 'color' ? (
          <div style={{ display:'flex', alignItems:'center', gap:8 }}>
            <input type="color" value={val||'#142B45'} onChange={e=>setVal(keyName, e.target.value)}
              style={{ width:40, height:34, border:'.5px solid #dde3ea', borderRadius:4, padding:2, cursor:'pointer' }}/>
            <input type="text" value={val||''} onChange={e=>setVal(keyName, e.target.value)}
              style={{ border:'.5px solid #dde3ea', borderRadius:6, padding:'8px 10px', fontSize:12, outline:'none', width:120 }}/>
          </div>
        ) : (
          <input type={type} value={val||''} onChange={e=>setVal(keyName, e.target.value)} placeholder={placeholder}
            style={{ width:'100%', maxWidth:400, border:`.5px solid ${changes[keyName]!==undefined?'#16A6A1':'#dde3ea'}`, borderRadius:6, padding:'8px 10px', fontSize:12, outline:'none' }}/>
        )}
      </div>
    );
  };

  return (
    <div>
      {/* Header */}
      <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:16 }}>
        <div>
          <h1 style={{ fontSize:20, fontWeight:700, color:'#142B45', margin:0, display:'flex', alignItems:'center', gap:8 }}>
            <Settings size={20} style={{ color:'#16A6A1' }}/> Settings
          </h1>
          <p style={{ fontSize:12, color:'#5a7a94', marginTop:3 }}>Configure MOS system settings and integrations</p>
        </div>
        {Object.keys(changes).length > 0 && (
          <button onClick={save} disabled={saving}
            style={{ background:saving?'#8aaccc':'#16A6A1', border:'none', borderRadius:6, padding:'8px 20px', fontSize:12, fontWeight:600, color:'#fff', cursor:saving?'not-allowed':'pointer' }}>
            {saving ? 'Saving…' : `Save Changes (${Object.keys(changes).length})`}
          </button>
        )}
      </div>

      <div style={{ display:'grid', gridTemplateColumns:'200px 1fr', gap:14 }}>
        {/* Sidebar tabs */}
        <div className="mos-card" style={{ padding:8, alignSelf:'start' }}>
          {[...TABS, 'integrations', 'system'].map(t => {
            const Icon = TAB_ICONS[t] || Plug;
            return (
              <button key={t} onClick={() => { setTab(t); if(t==='integrations') loadWebhook(); }}
                style={{ width:'100%', display:'flex', alignItems:'center', gap:8, padding:'8px 10px', borderRadius:7, border:'none', background: tab===t?'#16A6A1':'transparent', color: tab===t?'#fff':'#5a7a94', fontSize:12, cursor:'pointer', textTransform:'capitalize', fontWeight: tab===t?600:400, marginBottom:2 }}>
                <Icon size={14}/> {t === 'integrations' ? 'Integrations' : t === 'system' ? 'System Info' : t}
              </button>
            );
          })}
        </div>

        {/* Content */}
        <div className="mos-card">
          {loading && <div style={{ padding:40, textAlign:'center', color:'#8aaccc' }}>Loading…</div>}

          {!loading && tab === 'company' && (
            <div>
              <h3 style={{ fontSize:14, fontWeight:700, color:'#142B45', marginBottom:16 }}>Company Information</h3>
              <Field label="Company Name"    keyName="company_name"    placeholder="Your Company Name"/>
              <Field label="Company Email"   keyName="company_email"   type="email" placeholder="contact@company.com"/>
              <Field label="Company Phone"   keyName="company_phone"   placeholder="+91 98765 43210"/>
              <Field label="Company Website" keyName="company_website" placeholder="https://www.yourcompany.com"/>
              <Field label="Company Address" keyName="company_address" placeholder="Full address"/>
              <Field label="Company Logo URL" keyName="company_logo_url" placeholder="https://cdn.company.com/logo.png"/>
            </div>
          )}

          {!loading && tab === 'reporting' && (
            <div>
              <h3 style={{ fontSize:14, fontWeight:700, color:'#142B45', marginBottom:16 }}>Reporting Configuration</h3>
              <Field label="Timezone" keyName="timezone" type="select" options={[{value:'Asia/Kolkata',label:'IST (India)'},{value:'Asia/Dubai',label:'GST (Dubai)'},{value:'UTC',label:'UTC'},{value:'America/New_York',label:'EST (New York)'}]}/>
              <Field label="Currency" keyName="currency" type="select" options={[{value:'INR',label:'INR (₹)'},{value:'USD',label:'USD ($)'},{value:'EUR',label:'EUR (€)'},{value:'AED',label:'AED (د.إ)'}]}/>
              <Field label="Default Report Period" keyName="default_report_period" type="select" options={[{value:'last_7_days',label:'Last 7 Days'},{value:'last_30_days',label:'Last 30 Days'},{value:'current_month',label:'Current Month'},{value:'current_quarter',label:'Current Quarter'}]}/>
              <Field label="Attribution Model" keyName="attribution_model" type="select" options={[{value:'lead_created',label:'Lead Created (First Touch)'},{value:'last_touch',label:'Last Touch'},{value:'linear',label:'Linear Distribution'}]}/>
              <Field label="Fiscal Year Start Month" keyName="fiscal_year_start" type="select" options={[{value:'01',label:'January'},{value:'04',label:'April (India)'},{value:'07',label:'July'}]}/>
            </div>
          )}

          {!loading && tab === 'notifications' && (
            <div>
              <h3 style={{ fontSize:14, fontWeight:700, color:'#142B45', marginBottom:16 }}>Notification Preferences</h3>
              <Field label="Notify on New Enquiry"    keyName="notify_new_enquiry"  type="boolean"/>
              <Field label="Notify on Lead Assigned"  keyName="notify_lead_assigned" type="boolean"/>
              <Field label="Notify on Follow-up Due"  keyName="notify_follow_up"    type="boolean"/>
              <Field label="Notify when Report Ready" keyName="notify_report_ready" type="boolean"/>
            </div>
          )}

          {!loading && tab === 'security' && (
            <div>
              <h3 style={{ fontSize:14, fontWeight:700, color:'#142B45', marginBottom:16 }}>Security Settings</h3>
              <Field label="Session Timeout (hours)" keyName="session_timeout_hours" type="number" placeholder="24"/>
              <Field label="Max Login Attempts"      keyName="max_login_attempts"    type="number" placeholder="10"/>
              <div style={{ background:'#FFF7ED', border:'.5px solid #FDE68A', borderRadius:8, padding:'12px 14px', fontSize:11, color:'#92400E', marginTop:12 }}>
                ⚠️ Changing security settings takes effect on next login. Active sessions are not affected immediately.
              </div>
            </div>
          )}

          {!loading && tab === 'appearance' && (
            <div>
              <h3 style={{ fontSize:14, fontWeight:700, color:'#142B45', marginBottom:16 }}>Appearance</h3>
              <Field label="Primary Color"  keyName="primary_color"  type="color"/>
              <Field label="Accent Color"   keyName="accent_color"   type="color"/>
              <div style={{ marginTop:16, background:'#f9fafb', borderRadius:8, padding:14 }}>
                <div style={{ fontSize:11, color:'#5a7a94', marginBottom:8 }}>Preview</div>
                <div style={{ display:'flex', gap:8 }}>
                  <div style={{ background: getVal('primary_color')||'#142B45', color:'#fff', padding:'6px 14px', borderRadius:6, fontSize:12, fontWeight:600 }}>Primary</div>
                  <div style={{ background: getVal('accent_color') ||'#16A6A1', color:'#fff', padding:'6px 14px', borderRadius:6, fontSize:12, fontWeight:600 }}>Accent</div>
                </div>
              </div>
            </div>
          )}

          {!loading && tab === 'integrations' && (
            <div>
              <h3 style={{ fontSize:14, fontWeight:700, color:'#142B45', marginBottom:4 }}>Platform Integrations</h3>
              <p style={{ fontSize:12, color:'#5a7a94', marginBottom:16 }}>Connect external platforms for automatic data sync</p>

              {/* Webhook info */}
              {webhookInfo && (
                <div style={{ background:'#f0fdfa', border:'.5px solid #6EE7B7', borderRadius:8, padding:12, marginBottom:16, fontSize:11 }}>
                  <div style={{ fontWeight:600, color:'#065F46', marginBottom:6, display:'flex', alignItems:'center', gap:4 }}><Link size={12}/> Your Webhook URLs</div>
                  {Object.entries(webhookInfo.webhookUrls || {}).map(([k,v]) => (
                    <div key={k} style={{ display:'flex', justifyContent:'space-between', marginBottom:4 }}>
                      <span style={{ color:'#5a7a94', textTransform:'capitalize' }}>{k}:</span>
                      <code style={{ background:'#fff', padding:'1px 6px', borderRadius:3, fontSize:10, color:'#142B45', border:'.5px solid #dde3ea' }}>{v}</code>
                    </div>
                  ))}
                </div>
              )}

              <div style={{ display:'flex', flexDirection:'column', gap:10 }}>
                {integrations.map(intg => (
                  <div key={intg.type} style={{ background:'#f9fafb', border:'.5px solid #e3e8ef', borderRadius:10, padding:'14px 16px' }}>
                    <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start' }}>
                      <div style={{ flex:1 }}>
                        <div style={{ display:'flex', alignItems:'center', gap:8, marginBottom:4 }}>
                          <span style={{ fontSize:13, fontWeight:600, color:'#142B45' }}>{intg.name}</span>
                          <Status_Badge status={intg.status}/>
                          <span style={{ fontSize:10, background:'#EEF2FF', color:'#3730A3', padding:'1px 6px', borderRadius:3, fontWeight:500 }}>{intg.category}</span>
                        </div>
                        <div style={{ fontSize:11, color:'#5a7a94', marginBottom:4 }}>{intg.description}</div>
                        {intg.lastSync && <div style={{ fontSize:10, color:'#aab8c8' }}>Last sync: {new Date(intg.lastSync).toLocaleString('en-IN')}</div>}
                        {intg.lastError && <div style={{ fontSize:10, color:'#e74c3c', marginTop:2 }}>⚠ {intg.lastError}</div>}
                      </div>
                      <div style={{ display:'flex', gap:6, flexShrink:0, marginLeft:12 }}>
                        {intg.docs && (
                          <a href={intg.docs} target="_blank" rel="noreferrer"
                            style={{ fontSize:11, color:'#16A6A1', textDecoration:'none', display:'flex', alignItems:'center', gap:3, border:'.5px solid #16A6A1', borderRadius:5, padding:'4px 8px' }}>
                            Docs
                          </a>
                        )}
                        {intg.configured && intg.status === 'connected' ? (
                          <>
                            <button onClick={() => testIntegration(intg.integrationId, intg.name)}
                              style={{ fontSize:11, background:'#EFF6FF', border:'.5px solid #3b82f6', borderRadius:5, padding:'4px 8px', color:'#1D4ED8', cursor:'pointer', display:'flex', alignItems:'center', gap:3 }}>
                              <RefreshCw size={10}/> Test
                            </button>
                            <button onClick={() => disconnect(intg.integrationId, intg.name)}
                              style={{ fontSize:11, background:'#FEF2F2', border:'.5px solid #e74c3c', borderRadius:5, padding:'4px 8px', color:'#e74c3c', cursor:'pointer' }}>
                              Disconnect
                            </button>
                          </>
                        ) : (
                          <div style={{ fontSize:11, color:'#8aaccc', background:'#f9fafb', border:'.5px solid #e3e8ef', borderRadius:5, padding:'4px 10px' }}>
                            Configure in .env
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {!loading && tab === 'system' && sysInfo && (
            <div>
              <h3 style={{ fontSize:14, fontWeight:700, color:'#142B45', marginBottom:16 }}>System Information</h3>
              <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:10, marginBottom:16 }}>
                {[
                  ['Application',   sysInfo.app],
                  ['Version',       sysInfo.version],
                  ['Environment',   sysInfo.environment],
                  ['Node.js',       sysInfo.nodeVersion],
                  ['Uptime',        `${Math.floor(sysInfo.uptime/3600)}h ${Math.floor((sysInfo.uptime%3600)/60)}m`],
                  ['MongoDB Mode',  sysInfo.mongoMode?.toUpperCase()],
                  ['DB Status',     sysInfo.database?.status],
                  ['DB Host',       sysInfo.database?.host || 'N/A'],
                ].map(([k,v]) => (
                  <div key={k} style={{ background:'#f9fafb', borderRadius:7, padding:'10px 12px', display:'flex', justifyContent:'space-between', alignItems:'center' }}>
                    <span style={{ fontSize:11, color:'#5a7a94' }}>{k}</span>
                    <span style={{ fontSize:12, fontWeight:500, color:'#283441', textAlign:'right', maxWidth:'60%', overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{v}</span>
                  </div>
                ))}
              </div>
              <div style={{ background: sysInfo.database?.status==='connected'?'#ECFDF5':'#FEF2F2', border:`.5px solid ${sysInfo.database?.status==='connected'?'#6EE7B7':'#FECACA'}`, borderRadius:8, padding:'10px 14px', display:'flex', alignItems:'center', gap:8 }}>
                {sysInfo.database?.status==='connected'
                  ? <CheckCircle size={16} style={{ color:'#059669' }}/>
                  : <XCircle size={16} style={{ color:'#DC2626' }}/>}
                <span style={{ fontSize:12, fontWeight:600, color: sysInfo.database?.status==='connected'?'#065F46':'#DC2626' }}>
                  MongoDB {sysInfo.database?.status==='connected' ? `Connected (${sysInfo.mongoMode?.toUpperCase()})` : 'Disconnected'}
                </span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// Local component for status badge (avoids import issues)
const Status_Badge = ({ status }) => {
  const cfg = {
    connected:    { bg:'#DCFCE7', color:'#166534', label:'Connected' },
    disconnected: { bg:'#F9FAFB', color:'#4B5563', label:'Not Connected' },
    error:        { bg:'#FEF2F2', color:'#DC2626', label:'Error' },
    pending:      { bg:'#FFF7ED', color:'#B45309', label:'Pending' },
  }[status] || { bg:'#F9FAFB', color:'#6B7280', label: status };
  return <span style={{ background:cfg.bg, color:cfg.color, fontSize:10, fontWeight:600, padding:'2px 8px', borderRadius:99 }}>{cfg.label}</span>;
};
