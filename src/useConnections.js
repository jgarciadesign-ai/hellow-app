import { useCallback, useEffect, useRef, useState } from 'react';

export function useConnections(client, onAcceptedChanged) {
  const [connections, setConnections] = useState([]);
  const acceptedIds = useRef(null);
  const request = useRef(0);
  const refreshProfile = useRef(onAcceptedChanged);
  useEffect(() => { refreshProfile.current = onAcceptedChanged; }, [onAcceptedChanged]);

  const refresh = useCallback(async () => {
    const sequence = ++request.current;
    const { data, error } = await client.rpc('list_hellow_connections');
    if (error) throw error;
    if (sequence !== request.current) return;
    const records = data || [];
    setConnections(records);
    const key = records.filter(record => record.accepted).map(record => record.id).sort().join(',');
    if (acceptedIds.current !== key) {
      await refreshProfile.current();
      acceptedIds.current = key;
    }
  }, [client]);

  useEffect(() => {
    const sync = () => {
      if (!document.hidden) void refresh().catch(() => {});
    };
    sync();
    const timer = setInterval(sync, 7000);
    document.addEventListener('visibilitychange', sync);
    return () => {
      request.current++;
      clearInterval(timer);
      document.removeEventListener('visibilitychange', sync);
    };
  }, [refresh]);

  return { connections, refresh };
}
