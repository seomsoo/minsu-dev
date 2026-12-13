import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getSeriesPosts } from '@/lib/blog';
import {
  SERIES_IDS,
  formatSeriesNumber,
  getSeries,
  getStageTitle,
  isSeriesId,
  stripSeriesPrefix,
} from '@/lib/blog-series';
import { SITE_URL } from '@/lib/constants';
import { SeriesLog, type SeriesLogRow } from '@/components/blog/SeriesLog';

interface SeriesPageProps {
  params: Promise<{ series: string }>;
}

// 시리즈는 blog-series.ts에 적은 것뿐이다. 그 밖의 주소는 404
export const dynamicParams = false;

export function generateStaticParams() {
  return SERIES_IDS.map((series) => ({ series }));
}

export async function generateMetadata({
  params,
}: SeriesPageProps): Promise<Metadata> {
  const { series: id } = await params;
  if (!isSeriesId(id)) return {};
  const series = getSeries(id);

  return {
    title: series.title,
    description: series.description,
    alternates: { canonical: `${SITE_URL}${series.href}` },
    // 글이 없는 목차는 블로그 판에서 링크되지만 검색 결과에는 올리지 않는다 (sitemap에서도 빠진다)
    ...(getSeriesPosts(id).length === 0 && { robots: { index: false } }),
  };
}

const formatDate = (date: string) => date.slice(0, 10).replaceAll('-', '.');

export default async function SeriesPage({ params }: SeriesPageProps) {
  const { series: id } = await params;
  if (!isSeriesId(id)) notFound();
  const series = getSeries(id);

  const posts = getSeriesPosts(id);
  // 읽는 순서대로 위에서 아래로. 단계 제목이 자기 글들 위에 온다
  const stages = [...new Set(posts.map((post) => post.seriesStage ?? 0))].sort(
    (a, b) => a - b,
  );

  const rows: SeriesLogRow[] = stages.flatMap((stage) => [
    {
      type: 'stage' as const,
      stage,
      title: getStageTitle(id, stage),
    },
    ...posts
      .filter((post) => post.seriesStage === stage)
      .map((post) => ({
        type: 'post' as const,
        slug: post.slug,
        number: formatSeriesNumber(stage, post.seriesOrder ?? 0),
        title: stripSeriesPrefix(post.title),
        date: formatDate(post.date),
      })),
  ]);

  return (
    <div className="pb-8">
      <header className="mb-10">
        {/* 블로그 목록의 입구(시리즈 판·박스)와 같은 글꼴: 누르고 들어와도 같은 곳으로 읽히게 */}
        <h1 className="font-sans text-[1.75rem] leading-[1.05] font-extrabold tracking-[-0.05em] break-keep md:text-[2.5rem]">
          {series.title}
        </h1>
      </header>

      {posts.length === 0 ? (
        <p className="text-text-secondary">아직 작성된 글이 없습니다.</p>
      ) : (
        <SeriesLog rows={rows} series={id} piece={series.piece} />
      )}
    </div>
  );
}
