import { useCallback, useEffect, useState } from 'react';
import type { HealthStatus } from '@fp-pweb/shared';
import { healthService } from '@/services/health.service';

export function useHealth(pollIntervalMs = 30_000) {
  const [data, setData] = useState<HealthStatus | undefined>(undefined);
  const [isLoading, setIsLoading] = useState(true);
  const [isError, setIsError] = useState(false);

  const fetchHealth = useCallback(async () => {
    try {
      const status = await healthService.getStatus();
      setData(status);
      setIsError(false);
    } catch {
      setIsError(true);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchHealth();
    const timer = window.setInterval(() => {
      void fetchHealth();
    }, pollIntervalMs);

    return () => window.clearInterval(timer);
  }, [fetchHealth, pollIntervalMs]);

  return { data, isLoading, isError, refetch: fetchHealth };
}
