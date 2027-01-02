import type { Metadata } from 'next';
import { isBlogCategory } from '@/lib/blog-categories';
import { getPostsByMaybeCategory } from '@/lib/blog';
import { BLOG_SERIES } from '@/lib/blog-series';
import { PostCard } from '@/components/blog/PostCard';
import { PostList } from '@/components/blog/PostList';
import { SeriesCard } from '@/components/blog/SeriesCard';
import { SeriesRank } from '@/components/blog/SeriesRank';

export const metadata: Metadata = {
  title: 'Blog',
  description: '서민수 프론트엔드 기술 블로그',
};

interface BlogPageProps {
  searchParams: Promise<{ category?: string }>;
}

export default async function BlogPage({ searchParams }: BlogPageProps) {
  const { category } = await searchParams;
  const posts = getPostsByMaybeCategory(category);

  // 시리즈는 글이 아직 없어도 늘 보인다 (all 탭은 세 칸 판, 카테고리 탭은 그 시리즈의 박스).
  // 글이 없는 시리즈의 목차에 들어가면 아직 글이 없다고 알린다
  const series = BLOG_SERIES.filter(
    (item) =>
      !category || !isBlogCategory(category) || item.category === category,
  );

  return (
    <div className="flex flex-col">
      {series.length === 1 && <SeriesCard series={series[0]} />}
      {series.length > 1 && <SeriesRank series={series} />}
      {posts.length === 0 ? (
        <p className="text-text-secondary">아직 작성된 글이 없습니다.</p>
      ) : (
        <PostList>
          {posts.map((post) => (
            <PostCard key={post.slug} post={post} />
          ))}
        </PostList>
      )}
    </div>
  );
}
