import { useState, useEffect } from 'react';
import { useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { Bell, Search } from 'lucide-react';
import { notificationsAPI } from '../../services/api';

export default function Topbar() {
  const { user } = useSelector(s => s.auth);
  const navigate = useNavigate();
  const [q,       setQ]       = useState('');
  const [unread,  setUnread]  = useState(0);

  useEffect(() => {
    notificationsAPI.getUnreadCount()
      .then(r => setUnread(r.data.data?.count || 0))
      .catch(() => {});
    const interval = setInterval(() => {
      notificationsAPI.getUnreadCount()
        .then(r => setUnread(r.data.data?.count || 0))
        .catch(() => {});
    }, 60000); // Poll every 60s
    return () => clearInterval(interval);
  }, []);

  return (
    <header style={{ background:'#fff', height:52, display:'flex', alignItems:'center', padding:'0 20px', gap:12, borderBottom:'.5px solid #dde3ea', flexShrink:0 }}>
      <div style={{ flex:1, maxWidth:380, background:'#f3f5f7', border:'.5px solid #dde3ea', borderRadius:6, padding:'7px 12px', display:'flex', alignItems:'center', gap:6 }}>
        <Search size={14} style={{ color:'#9aabb8', flexShrink:0 }}/>
        <input value={q} onChange={e=>setQ(e.target.value)}
          placeholder="Search leads, campaigns, reports…"
          style={{ border:'none', background:'transparent', outline:'none', fontSize:12, color:'#283441', width:'100%' }}/>
      </div>
      <div style={{ marginLeft:'auto', display:'flex', alignItems:'center', gap:14 }}>
        <div onClick={() => navigate('/notifications')}
          style={{ position:'relative', cursor:'pointer', color:'#5a7a94' }}>
          <Bell size={20}/>
          {unread > 0 && (
            <span style={{ position:'absolute', top:-5, right:-5, background:'#e74c3c', color:'#fff', fontSize:9, width:16, height:16, borderRadius:'50%', display:'flex', alignItems:'center', justifyContent:'center', fontWeight:700 }}>
              {unread > 99 ? '99+' : unread}
            </span>
          )}
        </div>
        <div style={{ width:'.5px', height:24, background:'#dde3ea' }}/>
        <div style={{ display:'flex', alignItems:'center', gap:8, cursor:'pointer' }} onClick={() => navigate('/account')}>
          <div style={{ width:30, height:30, borderRadius:'50%', background:'#16A6A1', display:'flex', alignItems:'center', justifyContent:'center', color:'#fff', fontSize:12, fontWeight:600 }}>
            {user?.name?.charAt(0) || 'A'}
          </div>
          <div>
            <div style={{ fontSize:12, fontWeight:500, color:'#283441' }}>{user?.name || 'Admin'}</div>
            <div style={{ fontSize:10, color:'#8aaccc', textTransform:'capitalize' }}>{user?.role?.replace(/_/g,' ') || 'Super Admin'}</div>
          </div>
        </div>
      </div>
    </header>
  );
}
