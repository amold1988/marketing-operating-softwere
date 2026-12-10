import { ChevronLeft, ChevronRight } from 'lucide-react';

export default function Pagination({ page, pages, total, limit, onPage }) {
  if (pages <= 1) return null;
  const start = (page - 1) * limit + 1;
  const end   = Math.min(page * limit, total);

  const getPages = () => {
    const arr = [];
    const delta = 2;
    for (let i = Math.max(1, page - delta); i <= Math.min(pages, page + delta); i++) arr.push(i);
    if (arr[0] > 1)      { if (arr[0] > 2) arr.unshift('…'); arr.unshift(1); }
    if (arr[arr.length - 1] < pages) { if (arr[arr.length - 1] < pages - 1) arr.push('…'); arr.push(pages); }
    return arr;
  };

  const btn = (content, onClick, active = false, disabled = false) => (
    <button key={content} onClick={onClick} disabled={disabled}
      style={{ minWidth:32, height:32, display:'flex', alignItems:'center', justifyContent:'center', border:`.5px solid ${active ? '#16A6A1' : '#dde3ea'}`, borderRadius:6, fontSize:12, cursor: disabled ? 'not-allowed' : 'pointer', background: active ? '#16A6A1' : '#fff', color: active ? '#fff' : disabled ? '#c8d6e5' : '#283441', fontWeight: active ? 600 : 400 }}>
      {content}
    </button>
  );

  return (
    <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', padding:'14px 0', flexWrap:'wrap', gap:10 }}>
      <div style={{ fontSize:12, color:'#5a7a94' }}>
        Showing <strong style={{ color:'#283441' }}>{start}–{end}</strong> of <strong style={{ color:'#283441' }}>{total?.toLocaleString()}</strong> leads
      </div>
      <div style={{ display:'flex', gap:4 }}>
        {btn(<ChevronLeft size={14}/>, () => onPage(page - 1), false, page <= 1)}
        {getPages().map((p, i) => p === '…'
          ? <span key={`ellipsis-${i}`} style={{ minWidth:32, height:32, display:'flex', alignItems:'center', justifyContent:'center', fontSize:12, color:'#8aaccc' }}>…</span>
          : btn(p, () => onPage(p), p === page)
        )}
        {btn(<ChevronRight size={14}/>, () => onPage(page + 1), false, page >= pages)}
      </div>
    </div>
  );
}
