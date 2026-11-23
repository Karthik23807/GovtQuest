import { useCallback, useEffect, useState } from "react";
import { mockDashboardData } from "../data/dashboardData";

export default function useDashboardData() {
  const [data, setData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  const refetch = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      // TODO(backend): replace this mock resolution with the dashboard API client call.
      const nextData = await Promise.resolve(mockDashboardData);
      setData(nextData);
      return nextData;
    } catch (nextError) {
      setError(nextError);
      return null;
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    const loadTimer = window.setTimeout(refetch, 0);
    return () => window.clearTimeout(loadTimer);
  }, [refetch]);

  return { data, isLoading, error, refetch };
}
