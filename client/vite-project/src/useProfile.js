import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';

import { askSearch } from './preferenceRoutes';

export default function useProfile(askRequested = false) {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    const token = localStorage.getItem('token');
    function signOut() {
      localStorage.removeItem('user');
      localStorage.removeItem('token');
      navigate('/login' + (askRequested ? askSearch : ''), { replace: true });
    }
    async function load() {
      let id;
      try {
        id = JSON.parse(localStorage.getItem('user'))?._id;
      } catch {
        return signOut();
      }
      if (!token || !/^[a-f0-9]{24}$/.test(id)) return signOut();
      const api = import.meta.env.VITE_API_URL || 'http://localhost:5000';
      const response = await fetch(`${api}/api/user/${id}`, {
        headers: { Authorization: 'Bearer ' + token }, signal: controller.signal
      });
      if (controller.signal.aborted) return;
      if ([401, 403, 404].includes(response.status)) return signOut();
      if (!response.ok) throw new Error();
      const profile = await response.json();
      if (profile._id !== id) throw new Error();
      if (!controller.signal.aborted) setUser(profile);
    }
    load().catch(() => {
      if (!controller.signal.aborted) setFailed(true);
    });
    return () => controller.abort();
  }, [navigate, askRequested]);
  return { user, failed, setUser };
}
