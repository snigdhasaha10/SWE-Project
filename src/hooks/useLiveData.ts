import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';

import { getErrorMessage } from '../lib/errors';
import { DataTopic, subscribeToDataChanges } from '../lib/events';

interface LiveData<T> {
  data: T | null;
  /** true only for the very first load (show a full-screen spinner) */
  loading: boolean;
  /** true while pull-to-refresh is running */
  refreshing: boolean;
  error: string | null;
  reload: () => Promise<void>;
  onRefresh: () => void;
}

/**
 * Loads data from SQLite and keeps it fresh:
 *  - when the screen comes into focus,
 *  - when another part of the app changes one of the given topics,
 *  - on pull-to-refresh.
 * `deps` works like the dependency list of useEffect (for example a filter value).
 */
export function useLiveData<T>(loader: () => Promise<T>, topics: DataTopic[], deps: unknown[] = []): LiveData<T> {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const loaderRef = useRef(loader);
  const mounted = useRef(true);

  useEffect(() => {
    loaderRef.current = loader;
  });

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const reload = useCallback(async () => {
    try {
      const result = await loaderRef.current();
      if (mounted.current) {
        setData(result);
        setError(null);
      }
    } catch (e) {
      if (mounted.current) setError(getErrorMessage(e));
    } finally {
      if (mounted.current) setLoading(false);
    }
  }, []);

  // Reload when the screen is focused.
  useFocusEffect(
    useCallback(() => {
      reload();
    }, [reload]),
  );

  // Reload when filters change.
  const depsKey = JSON.stringify(deps);
  const firstRun = useRef(true);
  useEffect(() => {
    if (firstRun.current) {
      firstRun.current = false;
      return;
    }
    reload();
  }, [depsKey, reload]);

  // Reload when the data changes somewhere else in the app.
  const topicsKey = topics.join(',');
  useEffect(
    () =>
      subscribeToDataChanges((topic) => {
        if (topicsKey.split(',').includes(topic)) reload();
      }),
    [topicsKey, reload],
  );

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    reload().finally(() => {
      if (mounted.current) setRefreshing(false);
    });
  }, [reload]);

  return { data, loading, refreshing, error, reload, onRefresh };
}
