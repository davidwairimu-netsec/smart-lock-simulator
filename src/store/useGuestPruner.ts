import { useEffect } from 'react';
import { useUserStore } from './useUserStore';

export function useGuestPruner() {
  const prune = useUserStore((s) => s.pruneExpiredGuests);
  useEffect(() => {
    prune();
    const id = setInterval(prune, 60_000);
    return () => clearInterval(id);
  }, [prune]);
}
