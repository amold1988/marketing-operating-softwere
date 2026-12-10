import { Routes, Route, Navigate } from 'react-router-dom';
import { useEffect } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { fetchMe } from '../store/slices/authSlice';
import AppLayout           from '../components/layout/AppLayout';
import Login               from '../pages/auth/Login';
import ForgotPassword      from '../pages/auth/ForgotPassword';
import ResetPassword       from '../pages/auth/ResetPassword';
import Dashboard           from '../pages/dashboard/Dashboard';
import LeadsPage           from '../pages/leads/LeadsPage';
import ReportsPage         from '../pages/reports/ReportsPage';
import ManagementDashboard from '../pages/management/ManagementDashboard';
import CampaignsPage       from '../pages/campaigns/CampaignsPage';
import MetaAdsPage         from '../pages/meta-ads/MetaAdsPage';
import GoogleAdsPage       from '../pages/google-ads/GoogleAdsPage';
import LinkedInAdsPage     from '../pages/linkedin-ads/LinkedInAdsPage';
import EmailMarketingPage  from '../pages/email-marketing/EmailMarketingPage';
import SocialMediaPage     from '../pages/social-media/SocialMediaPage';
import SEOPage             from '../pages/seo/SEOPage';
import NotificationsPage   from '../pages/notifications/NotificationsPage';
import UserManagementPage  from '../pages/users/UserManagementPage';
import SettingsPage        from '../pages/settings/SettingsPage';
import GoogleBusinessPage  from '../pages/google-business/GoogleBusinessPage';
import CreativesPage       from '../pages/creatives/CreativesPage';
import TeamPage            from '../pages/team/TeamPage';
import TasksPage           from '../pages/tasks/TasksPage';
import RolesPage           from '../pages/roles/RolesPage';
import AccountPage         from '../pages/account/AccountPage';

const ProtectedRoute = ({ children, roles }) => {
  const dispatch = useDispatch();
  const { token, user } = useSelector(s => s.auth);
  // After a page refresh the token survives in localStorage but the user profile does not
  useEffect(() => { if (token && !user) dispatch(fetchMe()); }, [token, user, dispatch]);
  if (!token) return <Navigate to="/login" replace/>;
  if (!user) return <div style={{ display:'flex', alignItems:'center', justifyContent:'center', height:'100vh', color:'#5a7a94', fontSize:13 }}>Loading…</div>;
  if (roles && user && !roles.includes(user.role)) return <Navigate to="/" replace/>;
  return children;
};

const HomeRoute = () => {
  const { user } = useSelector(st => st.auth);
  if (user?.role === 'designer') return <Navigate to="/creatives" replace/>;
  if (user?.role === 'management') return <Navigate to="/management" replace/>;
  return <Dashboard/>;
};

const Soon = ({ title }) => (
  <div style={{ display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center', height:'50vh' }}>
    <div style={{ fontSize:40, marginBottom:12 }}>🚧</div>
    <h2 style={{ fontSize:16, fontWeight:600, color:'#142B45', margin:0 }}>{title}</h2>
    <p style={{ fontSize:12, marginTop:6, color:'#8aaccc' }}>Coming soon</p>
  </div>
);

export default function AppRoutes() {
  return (
    <Routes>
      {/* Public */}
      <Route path="/login"           element={<Login/>}/>
      <Route path="/forgot-password" element={<ForgotPassword/>}/>
      <Route path="/reset-password"  element={<ResetPassword/>}/>

      {/* Protected */}
      <Route path="/" element={<ProtectedRoute><AppLayout/></ProtectedRoute>}>
        <Route index             element={<HomeRoute/>}/>
        <Route path="leads"      element={<LeadsPage/>}/>
        <Route path="enquiries"  element={<LeadsPage/>}/>
        <Route path="reports"    element={<ReportsPage/>}/>
        <Route path="management" element={<ProtectedRoute roles={['management','super_admin','admin']}><ManagementDashboard/></ProtectedRoute>}/>

        <Route path="campaigns"     element={<CampaignsPage/>}/>
        <Route path="meta-ads"      element={<MetaAdsPage/>}/>
        <Route path="google-ads"    element={<GoogleAdsPage/>}/>
        <Route path="linkedin-ads"  element={<LinkedInAdsPage/>}/>
        <Route path="email"         element={<EmailMarketingPage/>}/>
        <Route path="social"        element={<SocialMediaPage/>}/>
        <Route path="seo"           element={<SEOPage/>}/>

        <Route path="account"       element={<AccountPage/>}/>
        <Route path="notifications" element={<NotificationsPage/>}/>
        <Route path="users"         element={<ProtectedRoute roles={['super_admin','admin']}><UserManagementPage/></ProtectedRoute>}/>
        <Route path="roles"         element={<ProtectedRoute roles={['super_admin','admin']}><RolesPage/></ProtectedRoute>}/>
        <Route path="settings"      element={<ProtectedRoute roles={['super_admin','admin']}><SettingsPage/></ProtectedRoute>}/>
        <Route path="integrations"  element={<ProtectedRoute roles={['super_admin','admin']}><SettingsPage/></ProtectedRoute>}/>

        <Route path="customers"  element={<Soon title="Customer Management"/>}/>
        <Route path="creatives"  element={<ProtectedRoute roles={['super_admin','admin','marketing_executive','designer']}><CreativesPage/></ProtectedRoute>}/>
        <Route path="team"       element={<ProtectedRoute roles={['super_admin','admin','marketing_executive']}><TeamPage/></ProtectedRoute>}/>
        <Route path="tasks"      element={<ProtectedRoute roles={['super_admin','admin','marketing_executive','designer']}><TasksPage/></ProtectedRoute>}/>
        <Route path="files"      element={<Soon title="File Management"/>}/>
        <Route path="gbp"        element={<ProtectedRoute roles={['super_admin','admin','marketing_executive','management']}><GoogleBusinessPage/></ProtectedRoute>}/>
        <Route path="*"          element={<Navigate to="/" replace/>}/>
      </Route>
    </Routes>
  );
}
