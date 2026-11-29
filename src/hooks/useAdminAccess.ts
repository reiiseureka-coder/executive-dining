import { useEffect, useState } from 'react';
import { useAuth } from '../contexts/auth';
import { supabase } from '../lib/supabase';

type Access = 'loading' | 'allowed' | 'denied' | 'failed';

export function useAdminAccess(): Access {
  const { user, loading } = useAuth();
  const id = user?.id;
  const [checkedId, setCheckedId] = useState(id);
  const [access, setAccess] = useState<Access>('loading');

  if (id !== checkedId) {
    setCheckedId(id);
    setAccess('loading');
  }

  useEffect(() => {
    const client = supabase;
    if (!client || !id) return;
    let active = true;
    const check = async () => {
      try {
        const { data, error } = await client.rpc('current_user_is_operator');
        if (active) setAccess(error ? 'failed' : data === true ? 'allowed' : 'denied');
      } catch {
        if (active) setAccess('failed');
      }
    };
    void check();
    return () => { active = false; };
  }, [id]);

  if (!supabase) return 'allowed';
  if (loading || checkedId !== id) return 'loading';
  return id ? access : 'denied';
}
