'use client';

import { useEffect } from 'react';
import type { SeriesId } from '@/lib/blog-series';
import { markSeriesRead } from '@/lib/series-progress';

/** 시리즈 글을 열면 그 글을 그 시리즈에서 "마지막으로 읽은 글"로 기억한다 */
export function MarkSeriesRead({
  series,
  slug,
}: {
  series: SeriesId;
  slug: string;
}) {
  useEffect(() => markSeriesRead(series, slug), [series, slug]);
  return null;
}
