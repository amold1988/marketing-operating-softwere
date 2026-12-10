import { useState, useEffect, useCallback } from 'react';
import { notificationsAPI } from '../../services/api';
import { Bell, Check, CheckCheck, Trash2, AlertCircle, TrendingUp, FileText, UserCheck, Clock, Megaphone, Shield } from 'lucide-react';
import { fmtRelative, fmtDT } from '../../utils/format';
import toast from 'react-hot-toast';

const TYPE_CONFIG = {
  new_enquiry:         { icon: Bell,       color:'#3b82f6', bg:'#EFF6FF',  label:'New Enquiry' },
  lead_assigned:       { icon: UserCheck,  color:'#16A6A1', bg:'#f0fdfa',  label:'Lead Assigned' },
  lead_converted:      { icon: TrendingUp, color:'#27ae60', bg:'#ECFDF5',  label:'Lead Converted' },
  follow_up_due:       { icon: Clock,      color:'#E9B44C', bg:'#FFFBEB',  label:'Follow-up Due' },
  report_generated:    { icon: FileText,   color:'#6C5CE7', bg:'#F5F3FF',  label:'Report Ready' },
  campaign_report:     { icon: Megaphone,  color:'#f59e0b', bg:'#FFF7ED',  label:'Campaign Report' },
  api_sync_failure:    { icon: AlertCircle,color:'#e74c3c', bg:'#FEF2F2',  label:'API Sync Failed' },
  system_alert:        { icon: Shield,     color:'#e74c3c', bg:'#FEF2F2',  label:'System Alert' },
  task_assigned:       { icon: UserCheck,  color:'#16A6A1', bg:'#f0fdfa',  label:'Task Assigned' },
  task_submitted:      { icon: Clock,      color:'#B45309', bg:'#FFF7ED',  label:'Awaiting Verification' },
  task_verified:       { icon: TrendingUp, color:'#27ae60', bg:'#ECFDF5',  label:'Task Verified' },
  task_rejected:       { icon: AlertCircle,color:'#e74c3c', bg:'#FEF2F2',  label:'Task Rejected' },
  creative_approval:   { icon: Megaphone,  color:'#8B5CF6', bg:'#F5F3FF',  label:'Creative' },
  monthly_report_ready:{ icon: FileText,   color:'#142B45', bg:'#f9fafb',  label:'Monthly Report' },
};

const PRIORITY_BADGE = {
  urgent: { bg:'#FEF2F2', color:'#DC2626' },
  high:   { bg:'#FFF7ED', color:'#B45309' },
  medium: { bg:'#EFF6FF', color:'#1D4ED8' },
  low:    { bg:'#F9FAFB', color:'#4B5563' },
};

export default function NotificationsPage() {
  const [notifications, setNotifs] = useState([]);
  const [loading,       setLoading]= useState(false);
  const [total,         setTotal]  = useState(0);
  const [unread,        setUnread] = useState(0);
  const [page,          setPage]   = useState(1);
  const [filter,        setFilter] = useState('all'); // all | unread

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await notificationsAPI.getAll({
        page, limit:30, unreadOnly: filter === 'unread' ? 'true' : 'false'
      });
      setNotifs(data.data || []);
      setTotal(data.pagination?.total || 0);
      const { data: cnt } = await notificationsAPI.getUnreadCount();
      setUnread(cnt.data?.count || 0);
    } catch { toast.error('Failed to load notifications'); }
    finally { setLoading(false); }
  }, [page, filter]);

  useEffect(() => { load(); }, [load]);

  const markRead = async (id) => {
    try {
      await notificationsAPI.markRead(id);
      setNotifs(p => p.map(n => n._id === id ? { ...n, isRead:true } : n));
      setUnread(p => Math.max(0, p-1));
    } catch { toast.error('Failed'); }
  };

  const markAllRead = async () => {
    try {
      await notificationsAPI.markAllRead();
      setNotifs(p => p.map(n => ({ ...n, isRead:true })));
      setUnread(0);
      toast.success('All marked as read');
    } catch { toast.error('Failed'); }
  };

  const deleteNotif = async (id) => {
    try {
      await notificationsAPI.delete(id);
      setNotifs(p => p.filter(n => n._id !== id));
      setTotal(p => p - 1);
      toast.success('Deleted');
    } catch { toast.error('Delete failed'); }
  };

  return (
    <div>
      {/* Header */}
      <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', marginBottom:16 }}>
        <div>
          <h1 style={{ fontSize:20, fontWeight:700, color:'#142B45', margin:0, display:'flex', alignItems:'center', gap:8 }}>
            <Bell size={20} style={{ color:'#16A6A1' }}/> Notifications
            {unread > 0 && <span style={{ background:'#e74c3c', color:'#fff', fontSize:11, fontWeight:700, padding:'2px 8px', borderRadius:99 }}>{unread}</span>}
          </h1>
          <p style={{ fontSize:12, color:'#5a7a94', marginTop:3 }}>Stay updated with all system activities</p>
        </div>
        {unread > 0 && (
          <button onClick={markAllRead}
            style={{ display:'flex', alignItems:'center', gap:5, background:'#16A6A1', border:'none', borderRadius:6, padding:'7px 14px', fontSize:12, color:'#fff', cursor:'pointer', fontWeight:500 }}>
            <CheckCheck size={14}/> Mark All Read
          </button>
        )}
      </div>

      {/* Filter tabs */}
      <div style={{ display:'flex', gap:8, marginBottom:14 }}>
        {[
          { key:'all',    label:`All (${total})` },
          { key:'unread', label:`Unread (${unread})` },
        ].map(t => (
          <button key={t.key} onClick={() => { setFilter(t.key); setPage(1); }}
            style={{ border:`.5px solid ${filter===t.key?'#16A6A1':'#dde3ea'}`, background: filter===t.key?'#16A6A1':'#fff', borderRadius:6, padding:'6px 14px', fontSize:12, color: filter===t.key?'#fff':'#5a7a94', cursor:'pointer', fontWeight: filter===t.key?600:400 }}>
            {t.label}
          </button>
        ))}
      </div>

      {/* Notification list */}
      <div className="mos-card" style={{ padding:0, overflow:'hidden' }}>
        {loading ? (
          <div style={{ padding:40, textAlign:'center', color:'#8aaccc' }}>Loading…</div>
        ) : !notifications.length ? (
          <div style={{ padding:'60px 20px', textAlign:'center' }}>
            <Bell size={40} style={{ color:'#c8d6e5', marginBottom:12 }}/>
            <div style={{ fontSize:14, fontWeight:600, color:'#142B45' }}>
              {filter === 'unread' ? 'No unread notifications' : 'No notifications yet'}
            </div>
            <div style={{ fontSize:12, color:'#5a7a94', marginTop:4 }}>You're all caught up!</div>
          </div>
        ) : (
          notifications.map((n, i) => {
            const cfg  = TYPE_CONFIG[n.type] || TYPE_CONFIG.system_alert;
            const Icon = cfg.icon;
            const pb   = PRIORITY_BADGE[n.priority] || PRIORITY_BADGE.medium;
            return (
              <div key={n._id}
                style={{ display:'flex', gap:14, padding:'14px 16px', borderBottom: i < notifications.length-1 ? '.5px solid #f3f5f7' : 'none',
                  background: n.isRead ? '#fff' : '#f8fdff', cursor:'pointer', transition:'background .1s' }}
                onMouseEnter={e => e.currentTarget.style.background = n.isRead?'#fafbfc':'#f0fdfa'}
                onMouseLeave={e => e.currentTarget.style.background = n.isRead?'#fff':'#f8fdff'}>

                {/* Icon */}
                <div style={{ width:38, height:38, borderRadius:10, background:cfg.bg, display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0, border:`.5px solid ${cfg.color}22` }}>
                  <Icon size={18} style={{ color:cfg.color }}/>
                </div>

                {/* Content */}
                <div style={{ flex:1, minWidth:0 }}>
                  <div style={{ display:'flex', alignItems:'flex-start', justifyContent:'space-between', gap:8, marginBottom:3 }}>
                    <div style={{ fontSize:12, fontWeight: n.isRead ? 400 : 600, color:'#283441' }}>{n.title}</div>
                    <div style={{ display:'flex', gap:6, alignItems:'center', flexShrink:0 }}>
                      <span style={{ background:pb.bg, color:pb.color, fontSize:9, fontWeight:600, padding:'2px 6px', borderRadius:3, textTransform:'uppercase' }}>{n.priority}</span>
                      <span style={{ fontSize:10, color:'#aab8c8', whiteSpace:'nowrap' }}>{fmtRelative(n.createdAt)}</span>
                    </div>
                  </div>
                  <div style={{ fontSize:11, color:'#5a7a94', lineHeight:1.5 }}>{n.message}</div>
                  <div style={{ display:'flex', alignItems:'center', gap:3, marginTop:4 }}>
                    <span style={{ fontSize:10, background:cfg.bg, color:cfg.color, padding:'1px 6px', borderRadius:3, fontWeight:500 }}>{cfg.label}</span>
                    <span style={{ fontSize:10, color:'#c8d6e5' }}>·</span>
                    <span style={{ fontSize:10, color:'#aab8c8' }}>{fmtDT(n.createdAt)}</span>
                  </div>
                </div>

                {/* Actions */}
                <div style={{ display:'flex', gap:4, alignItems:'flex-start', flexShrink:0 }}>
                  {!n.isRead && (
                    <button onClick={() => markRead(n._id)} title="Mark as read"
                      style={{ background:'none', border:'.5px solid #16A6A1', borderRadius:4, padding:'3px 5px', cursor:'pointer', color:'#16A6A1' }}>
                      <Check size={11}/>
                    </button>
                  )}
                  <button onClick={() => deleteNotif(n._id)} title="Delete"
                    style={{ background:'none', border:'.5px solid #fca5a5', borderRadius:4, padding:'3px 5px', cursor:'pointer', color:'#e74c3c' }}>
                    <Trash2 size={11}/>
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Load more */}
      {notifications.length < total && (
        <div style={{ textAlign:'center', marginTop:12 }}>
          <button onClick={() => setPage(p => p+1)}
            style={{ border:'.5px solid #dde3ea', background:'#fff', borderRadius:6, padding:'7px 20px', fontSize:12, color:'#5a7a94', cursor:'pointer' }}>
            Load More
          </button>
        </div>
      )}
    </div>
  );
}
