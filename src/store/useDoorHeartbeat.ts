import { useEffect } from 'react';
import { useDoorStore } from './useDoorStore';

export function useDoorHeartbeat() {
  const heartbeat = useDoorStore((s) => s._heartbeat);
  useEffect(() => {
    const t = setInterval(heartbeat, 1000);
    return () => clearInterval(t);
  }, [heartbeat]);
}
