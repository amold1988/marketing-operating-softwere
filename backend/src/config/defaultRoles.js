// Single source of truth for the permission matrix.
// Used by: RolePermission model, permission middleware, role controller, seed.
const PERMISSION_KEYS = [
  'leads_view','leads_create','leads_edit','leads_delete','leads_assign','leads_import','leads_export',
  'campaigns_view','campaigns_create','campaigns_edit','campaigns_delete',
  'reports_view','reports_export','management_dashboard',
  'channels_view','channels_edit',
  'users_view','users_create','users_edit',
  'tasks_view','tasks_create','tasks_assign','tasks_verify',
  'creatives_view','creatives_create','creatives_design','creatives_approve',
  'settings_view','settings_edit',
];

const grant = (keys) => Object.fromEntries(PERMISSION_KEYS.map(k => [k, keys.includes(k)]));
const allExcept = (...ex) => PERMISSION_KEYS.filter(k => !ex.includes(k));

const DEFAULT_ROLES = [
  { role:'super_admin', label:'Super Admin', color:'#DC2626',
    description:'Full access to everything',
    permissions: grant(PERMISSION_KEYS) },
  { role:'admin', label:'Admin / Marketing Manager', color:'#1D4ED8',
    description:'Manage all marketing operations, assign and verify tasks, approve creatives',
    permissions: grant(allExcept('leads_delete','campaigns_delete','users_create','users_edit','settings_edit','creatives_design')) },
  { role:'marketing_executive', label:'Marketing Executive', color:'#065F46',
    description:'Works on assigned leads, own tasks and channel data',
    permissions: grant(['leads_view','leads_create','leads_edit','campaigns_view','reports_view','channels_view','channels_edit','tasks_view','creatives_view','creatives_create']) },
  { role:'designer', label:'Designer', color:'#5B21B6',
    description:'Works on assigned creative requests and own tasks',
    permissions: grant(['campaigns_view','tasks_view','creatives_view','creatives_design']) },
  { role:'management', label:'Management / Boss', color:'#92400E',
    description:'Read-only executive dashboard and reports',
    permissions: grant(['campaigns_view','reports_view','reports_export','management_dashboard','channels_view']) },
];

module.exports = { PERMISSION_KEYS, DEFAULT_ROLES };
