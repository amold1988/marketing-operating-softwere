import { useState } from 'react';
import { FileText, FileSpreadsheet, Download } from 'lucide-react';
import { exportsAPI } from '../../services/api';
import toast from 'react-hot-toast';

const downloadBlob = (blob, filename) => {
  const url = URL.createObjectURL(blob);
  const a   = document.createElement('a');
  a.href = url; a.download = filename; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};

export default function ExportButtons({ params = {} }) {
  const [loading, setLoading] = useState('');

  const exportFile = async (type) => {
    setLoading(type);
    const toastId = toast.loading(`Generating ${type.toUpperCase()}…`);
    try {
      let res, filename;
      if (type === 'pdf') {
        res = await exportsAPI.pdf(params);
        filename = `MOS_Report_${new Date().toISOString().slice(0,10)}.pdf`;
      } else if (type === 'excel') {
        res = await exportsAPI.excel(params);
        filename = `MOS_Report_${new Date().toISOString().slice(0,10)}.xlsx`;
      } else {
        res = await exportsAPI.csv(params);
        filename = `MOS_Report_${new Date().toISOString().slice(0,10)}.csv`;
      }
      downloadBlob(res.data, filename);
      toast.success(`${type.toUpperCase()} downloaded!`, { id: toastId });
    } catch (e) {
      toast.error(`Export failed: ${e.message || 'Unknown error'}`, { id: toastId });
    } finally { setLoading(''); }
  };

  const btn = (type, label, Icon, color) => (
    <button key={type} onClick={() => exportFile(type)} disabled={!!loading}
      style={{ display:'flex', alignItems:'center', gap:5, border:`.5px solid ${color}44`, background:`${color}10`, borderRadius:6, padding:'6px 14px', fontSize:12, color, cursor: loading ? 'not-allowed' : 'pointer', fontWeight:500, opacity: loading && loading !== type ? .6 : 1 }}>
      {loading === type ? <span style={{ width:12, height:12, border:`2px solid ${color}`, borderTopColor:'transparent', borderRadius:'50%', animation:'spin .8s linear infinite', display:'inline-block' }}></span> : <Icon size={13}/>}
      {loading === type ? 'Exporting…' : label}
      <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
    </button>
  );

  return (
    <div style={{ display:'flex', gap:8, alignItems:'center' }}>
      {btn('pdf',   'Export PDF',   FileText,        '#e74c3c')}
      {btn('excel', 'Export Excel', FileSpreadsheet, '#27ae60')}
      {btn('csv',   'Export CSV',   Download,        '#5a7a94')}
    </div>
  );
}
