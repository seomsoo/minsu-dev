import type { SeriesId } from '@/lib/blog-series';

/**
 * 방문자가 시리즈마다 마지막으로 읽은 글. 로그인 없이 이 브라우저에만 기억한다.
 * 목차에서 그 시리즈의 말이 이 글 칸에 서 있다. 저장이 막힌 환경(시크릿 창 등)에서는 기억하지 않는다
 */
const keyOf = (series: SeriesId) => `why-series:last-read:${series}`;
const listeners = new Set<() => void>();

export function markSeriesRead(series: SeriesId, slug: string) {
  try {
    localStorage.setItem(keyOf(series), slug);
  } catch {
    return;
  }
  listeners.forEach((listener) => listener());
}

type LastReadStore = {
  subscribe: (listener: () => void) => () => void;
  getSnapshot: () => string | null;
  getServerSnapshot: () => string | null;
};

// useSyncExternalStore가 렌더마다 다시 구독하지 않도록 시리즈마다 같은 store를 돌려준다
const stores = new Map<SeriesId, LastReadStore>();

export function lastReadStore(series: SeriesId): LastReadStore {
  const cached = stores.get(series);
  if (cached) return cached;

  const key = keyOf(series);
  const store: LastReadStore = {
    subscribe(listener) {
      listeners.add(listener);
      const onStorage = (event: StorageEvent) => {
        if (event.key === key) listener();
      };
      window.addEventListener('storage', onStorage);
      return () => {
        listeners.delete(listener);
        window.removeEventListener('storage', onStorage);
      };
    },
    getSnapshot() {
      try {
        return localStorage.getItem(key);
      } catch {
        return null;
      }
    },
    getServerSnapshot: () => null,
  };
  stores.set(series, store);
  return store;
}
