import { NavLink, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { logout } from '../../store/slices/authSlice';
import {
  LayoutDashboard, MessageSquare, Users, UserCircle, Megaphone, Share2,
  MapPin, Search, Image, BarChart2, UsersRound, CheckSquare, Folder,
  Bell, Plug, Settings, Shield, Crown, TrendingUp, ChevronRight, LogOut, PieChart,
} from 'lucide-react';

const NAV_ADMIN = [
  { label:'Dashboard',           icon:LayoutDashboard, to:'/' },
  { label:'Enquiry Management',  icon:MessageSquare,   to:'/enquiries', arrow:true },
  { label:'Lead Management',     icon:Users,           to:'/leads',     arrow:true },
  { label:'Customer Management', icon:UserCircle,      to:'/customers' },
  { label:'Campaign Management', icon:Megaphone,       to:'/campaigns' },
  { label:'Meta Ads',            icon:Share2,          to:'/meta-ads' },
  { label:'Google Ads',          icon:TrendingUp,      to:'/google-ads' },
  { label:'LinkedIn Ads',        icon:Users,           to:'/linkedin-ads' },
  { label:'Email Marketing',     icon:MessageSquare,   to:'/email' },
  { label:'Social Media',        icon:Share2,          to:'/social', arrow:true },
  { label:'Google Business',     icon:MapPin,          to:'/gbp' },
  { label:'SEO',                 icon:Search,          to:'/seo' },
  { label:'Creative Requests',   icon:Image,           to:'/creatives' },
  { label:'Reports & Analytics', icon:BarChart2,       to:'/reports', arrow:true },
  { label:'Marketing Team',      icon:UsersRound,      to:'/team' },
  { label:'Tasks',               icon:CheckSquare,     to:'/tasks' },
  { label:'File Management',     icon:Folder,          to:'/files' },
  { label:'Notifications',       icon:Bell,            to:'/notifications', notif:true },
  { label:'Integrations',        icon:Plug,            to:'/integrations', adminOnly:true },
  { label:'User Management',     icon:Users,           to:'/users', adminOnly:true },
  { label:'Roles & Permissions', icon:Shield,          to:'/roles', adminOnly:true },
  { label:'Settings',            icon:Settings,        to:'/settings', adminOnly:true },
];

// Designers only see what they actually work with
const DESIGNER_PATHS = ['/creatives','/tasks','/campaigns','/files','/notifications'];

const NAV_MANAGEMENT = [
  { label:'Executive Dashboard', icon:PieChart,  to:'/management' },
  { label:'Reports & Analytics', icon:BarChart2, to:'/reports' },
  { label:'Notifications',       icon:Bell,      to:'/notifications', notif:true },
];

export default function Sidebar() {
  const dispatch = useDispatch();
  const { user } = useSelector(s => s.auth);
  const isManagement = user?.role === 'management';
  const isAdmin = ['super_admin','admin'].includes(user?.role);
  const isDesigner = user?.role === 'designer';
  const NAV = isManagement ? NAV_MANAGEMENT
    : isDesigner ? NAV_ADMIN.filter(i => DESIGNER_PATHS.includes(i.to))
    : NAV_ADMIN;

  return (
    <aside style={{ width:210, background:'#142B45', display:'flex', flexDirection:'column', height:'100vh', flexShrink:0, overflowY:'auto' }}>
      {/* Brand */}
      <div style={{ padding:'16px 14px 14px', borderBottom:'1px solid #1e3d5a', display:'flex', alignItems:'center', gap:10 }}>
        <div style={{ width:34, height:34, background:'#16A6A1', borderRadius:8, display:'flex', alignItems:'center', justifyContent:'center', color:'#fff', fontWeight:800, fontSize:13, flexShrink:0 }}>MOS</div>
        <div>
          <div style={{ color:'#fff', fontWeight:700, fontSize:14, lineHeight:1.2 }}>MOS</div>
          <div style={{ color:'#7a9bb8', fontSize:9, textTransform:'uppercase', letterSpacing:'.5px' }}>
            {isManagement ? 'Executive View' : 'Marketing OS'}
          </div>
        </div>
      </div>

      {/* Nav */}
      <nav style={{ flex:1, padding:'8px 0' }}>
        {NAV.filter(item => !item.adminOnly || isAdmin).map(({ label, icon:Icon, to, arrow, notif, adminOnly }) => (
          <NavLink key={to} to={to} end={to==='/'||to==='/management'}
            style={({ isActive }) => ({
              display:'flex', alignItems:'center', gap:8, padding:'7px 14px',
              fontSize:11.5, cursor:'pointer', textDecoration:'none', transition:'background .15s',
              background: isActive ? '#16A6A1' : 'transparent',
              color: isActive ? '#fff' : '#8aaccc',
            })}>
            <Icon size={15} style={{ flexShrink:0 }}/>
            <span style={{ flex:1 }}>{label}</span>
            {notif && <span style={{ background:'#e74c3c', color:'#fff', fontSize:9, padding:'1px 5px', borderRadius:8, fontWeight:700 }}>!</span>}
            {arrow && !notif && <ChevronRight size={11}/>}
          </NavLink>
        ))}
      </nav>

      {/* Bottom */}
      <div style={{ borderTop:'1px solid #1e3d5a' }}>
        <div style={{ padding:'10px 14px', display:'flex', alignItems:'center', gap:6 }}>
          <Crown size={13} style={{ color:'#E9B44C' }}/>
          <span style={{ fontSize:10, color:'#8aaccc' }}>
            {isManagement ? 'Management' : 'Enterprise'}
          </span>
          <span style={{ background:'#E9B44C', color:'#142B45', fontSize:9, fontWeight:700, padding:'2px 6px', borderRadius:3 }}>
            {user?.role?.replace(/_/g,' ').replace(/\b\w/g,l=>l.toUpperCase())}
          </span>
          <span style={{ width:7, height:7, background:'#2ecc71', borderRadius:'50%', display:'inline-block', marginLeft:2 }}></span>
        </div>
        <button onClick={() => dispatch(logout())}
          style={{ width:'100%', display:'flex', alignItems:'center', gap:8, padding:'8px 14px', background:'none', border:'none', color:'#8aaccc', fontSize:11.5, cursor:'pointer' }}>
          <LogOut size={14}/> Log out
        </button>
      </div>
    </aside>
  );
}
