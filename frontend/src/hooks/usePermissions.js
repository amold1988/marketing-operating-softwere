import { useEffect, useState } from 'react';
import { useSelector } from 'react-redux';
import { rolesAPI } from '../services/api';

// Loads the logged-in user's effective permissions (set on the Roles & Permissions page)
let cached = null; // { role, perms }

export default function usePermissions() {
  const { user } = useSelector(s => s.auth);
  const role = user?.role;
  const [perms, setPerms] = useState(cached && cached.role === role ? cached.perms : null);

  useEffect(() => {
    if (!role) return undefined;
    if (cached && cached.role === role) { setPerms(cached.perms); return undefined; }
    let alive = true;
    rolesAPI.getMyPermissions()
      .then(r => {
        const p = r.data.data?.permissions || {};
        cached = { role, perms: p };
        if (alive) setPerms(p);
      })
      .catch(() => { if (alive) setPerms({}); });
    return () => { alive = false; };
  }, [role]);

  const can = (key) => role === 'super_admin' || !!(perms && perms[key]);
  return { can, loaded: role === 'super_admin' || perms !== null };
}
