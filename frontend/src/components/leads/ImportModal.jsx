import { useState, useRef } from 'react';
import { X, Upload, FileSpreadsheet, CheckCircle, AlertCircle, Download } from 'lucide-react';
import { leadsAPI } from '../../services/api';

export default function ImportModal({ onClose, onSuccess }) {
  const [file, setFile]       = useState(null);
  const [status, setStatus]   = useState('idle'); // idle | uploading | done | error
  const [result, setResult]   = useState(null);
  const [drag, setDrag]       = useState(false);
  const fileRef               = useRef();

  const pick = (f) => {
    if (!f) return;
    const ext = f.name.split('.').pop().toLowerCase();
    if (!['csv','xlsx','xls'].includes(ext)) { alert('Only CSV or Excel files allowed'); return; }
    setFile(f); setStatus('idle'); setResult(null);
  };

  const handleImport = async () => {
    if (!file) return;
    setStatus('uploading');
    const form = new FormData();
    form.append('file', file);
    try {
      const { data } = await leadsAPI.import(form);
      setResult(data.data); setStatus('done');
      onSuccess?.();
    } catch (e) {
      setResult({ error: e.message || 'Import failed' }); setStatus('error');
    }
  };

  const downloadTemplate = () => {
    const csv = `Customer Name,Company Name,Mobile,WhatsApp,Email,Country,State,City,Product/Service,Source,Channel,Campaign Name,UTM Source,UTM Medium,UTM Campaign,Priority,Remarks
Priya Patel,ABC Corp,9876543210,9876543210,priya@abc.com,India,Maharashtra,Mumbai,Software License,google_ads,google_ads,Summer Sale,google,cpc,summer_sale_2025,high,Interested in annual plan
Amit Shah,XYZ Ltd,8765432109,,amit@xyz.com,India,Gujarat,Ahmedabad,Consulting,linkedin,linkedin_ads,,,,medium,`;
    const blob = new Blob([csv], { type: 'text/csv' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'MOS_Lead_Import_Template.csv';
    a.click();
  };

  return (
    <div style={{ position:'fixed', inset:0, background:'rgba(0,0,0,0.5)', zIndex:1100, display:'flex', alignItems:'center', justifyContent:'center', padding:16 }}>
      <div style={{ background:'#fff', borderRadius:12, width:'100%', maxWidth:480, boxShadow:'0 20px 60px rgba(0,0,0,0.2)' }}>
        {/* Header */}
        <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', padding:'14px 18px', borderBottom:'.5px solid #e3e8ef' }}>
          <div style={{ fontSize:14, fontWeight:700, color:'#142B45', display:'flex', alignItems:'center', gap:6 }}>
            <Upload size={16} style={{ color:'#16A6A1' }}/> Import Leads
          </div>
          <button onClick={onClose} style={{ background:'none', border:'none', cursor:'pointer', color:'#5a7a94' }}><X size={16}/></button>
        </div>

        <div style={{ padding:'18px' }}>
          {/* Template download */}
          <div style={{ background:'#f0fdfa', border:'.5px solid #16A6A1', borderRadius:8, padding:'10px 14px', display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:16 }}>
            <div style={{ fontSize:12, color:'#0F766E' }}>📋 Download our CSV template to get started</div>
            <button onClick={downloadTemplate}
              style={{ display:'flex', alignItems:'center', gap:4, background:'#16A6A1', border:'none', borderRadius:6, padding:'5px 10px', fontSize:11, color:'#fff', cursor:'pointer' }}>
              <Download size={11}/> Template
            </button>
          </div>

          {/* Drop zone */}
          {status !== 'done' && (
            <div
              onDragOver={e => { e.preventDefault(); setDrag(true); }}
              onDragLeave={() => setDrag(false)}
              onDrop={e => { e.preventDefault(); setDrag(false); pick(e.dataTransfer.files[0]); }}
              onClick={() => fileRef.current.click()}
              style={{ border:`2px dashed ${drag ? '#16A6A1' : '#dde3ea'}`, borderRadius:10, padding:'32px 20px', textAlign:'center', cursor:'pointer', background: drag ? '#f0fdfa' : '#fafbfc', transition:'all .2s', marginBottom:14 }}>
              <input ref={fileRef} type="file" accept=".csv,.xlsx,.xls" style={{ display:'none' }} onChange={e => pick(e.target.files[0])} />
              <FileSpreadsheet size={32} style={{ color: file ? '#16A6A1' : '#c8d6e5', margin:'0 auto 10px' }} />
              {file
                ? <div><div style={{ fontSize:13, fontWeight:600, color:'#142B45' }}>{file.name}</div>
                    <div style={{ fontSize:11, color:'#5a7a94', marginTop:3 }}>{(file.size/1024).toFixed(1)} KB · Click to change</div></div>
                : <div><div style={{ fontSize:13, fontWeight:500, color:'#283441' }}>Drop CSV / Excel file here</div>
                    <div style={{ fontSize:11, color:'#8aaccc', marginTop:3 }}>or click to browse · Max 10 MB</div></div>
              }
            </div>
          )}

          {/* Result */}
          {status === 'done' && result && (
            <div style={{ background:'#ECFDF5', border:'.5px solid #6EE7B7', borderRadius:10, padding:16, marginBottom:14 }}>
              <div style={{ display:'flex', alignItems:'center', gap:6, marginBottom:12 }}>
                <CheckCircle size={18} style={{ color:'#059669' }}/>
                <span style={{ fontSize:13, fontWeight:700, color:'#065F46' }}>Import Complete!</span>
              </div>
              <div style={{ display:'grid', gridTemplateColumns:'repeat(3,1fr)', gap:8 }}>
                {[['Total Rows', result.totalRows, '#283441'], ['Imported', result.imported, '#059669'], ['Duplicates', result.duplicates, '#D97706'], ['Skipped', result.skipped, '#DC2626']].map(([l,v,c]) => (
                  <div key={l} style={{ background:'#fff', borderRadius:6, padding:'8px 10px', textAlign:'center' }}>
                    <div style={{ fontSize:18, fontWeight:700, color:c }}>{v}</div>
                    <div style={{ fontSize:10, color:'#5a7a94' }}>{l}</div>
                  </div>
                ))}
              </div>
              {result.errors?.length > 0 && (
                <div style={{ marginTop:10 }}>
                  <div style={{ fontSize:11, fontWeight:600, color:'#DC2626', marginBottom:4 }}>⚠ Errors (first {result.errors.length}):</div>
                  <div style={{ maxHeight:80, overflowY:'auto' }}>
                    {result.errors.map((e,i) => <div key={i} style={{ fontSize:10, color:'#DC2626' }}>Row {e.row}: {e.message}</div>)}
                  </div>
                </div>
              )}
            </div>
          )}

          {status === 'error' && (
            <div style={{ background:'#FEF2F2', border:'.5px solid #FECACA', borderRadius:8, padding:'10px 14px', marginBottom:14, display:'flex', gap:6, alignItems:'center' }}>
              <AlertCircle size={14} style={{ color:'#DC2626', flexShrink:0 }}/>
              <span style={{ fontSize:12, color:'#DC2626' }}>{result?.error || 'Import failed'}</span>
            </div>
          )}

          {/* Info */}
          <div style={{ background:'#f9fafb', borderRadius:8, padding:'10px 14px', fontSize:11, color:'#5a7a94', marginBottom:16 }}>
            <div style={{ fontWeight:600, color:'#283441', marginBottom:4 }}>Supported columns:</div>
            Customer Name, Company, Mobile, Email, City, State, Country, Source, Channel, Campaign Name, UTM Source, UTM Medium, UTM Campaign, Priority, Remarks
          </div>

          {/* Footer */}
          <div style={{ display:'flex', gap:8, justifyContent:'flex-end' }}>
            <button onClick={onClose} style={{ border:'.5px solid #dde3ea', background:'#fff', borderRadius:6, padding:'8px 16px', fontSize:12, color:'#5a7a94', cursor:'pointer' }}>
              {status === 'done' ? 'Close' : 'Cancel'}
            </button>
            {status !== 'done' && (
              <button onClick={handleImport} disabled={!file || status === 'uploading'}
                style={{ background: !file || status==='uploading' ? '#8aaccc' : '#16A6A1', border:'none', borderRadius:6, padding:'8px 20px', fontSize:12, fontWeight:600, color:'#fff', cursor: !file || status==='uploading' ? 'not-allowed' : 'pointer' }}>
                {status === 'uploading' ? 'Importing…' : 'Import Leads'}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
