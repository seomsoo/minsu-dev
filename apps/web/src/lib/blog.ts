import { posts } from '#site/content';
import {
  BLOG_CATEGORIES,
  isBlogCategory,
  type BlogCategory,
} from '@/lib/blog-categories';
import { BLOG_SERIES, type SeriesId } from '@/lib/blog-series';

export function getAllPosts() {
  return posts
    .filter((post) => post.published)
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
}

export function getPostBySlug(slug: string) {
  return posts.find((post) => post.slug === slug && post.published);
}

export function getPostsByCategory(category: BlogCategory) {
  return getAllPosts().filter((post) => post.category === category);
}

/**
 * 글 주소(slug)마다 그 글의 카테고리. 글 페이지에서 카테고리 줄의 지금 위치를 정한다.
 * 카테고리 줄은 클라이언트 컴포넌트라 글 목록 전체 대신 이 짝만 넘긴다
 */
export function getPostCategories(): Record<string, BlogCategory> {
  return Object.fromEntries(
    getAllPosts().map((post) => [post.slug, post.category]),
  );
}

export function getPostsByMaybeCategory(category: string | undefined) {
  return category && isBlogCategory(category)
    ? getPostsByCategory(category)
    : getAllPosts();
}

/**
 * 카테고리 줄에 보이는 카테고리: 공개 글이 있거나, 시리즈가 있는 카테고리.
 * 시리즈 카테고리(frontend·backend·ai)는 글이 아직 없어도 보인다. 블로그 판의 시리즈 칸처럼 늘 보이고,
 * 누르면 그 시리즈 박스와 "아직 작성된 글이 없습니다."가 보인다. 그 밖의 빈 카테고리는 글이 생길 때까지 숨긴다
 */
export function getVisibleCategories() {
  return BLOG_CATEGORIES.filter(
    (category) =>
      getPostsByCategory(category.value).length > 0 ||
      BLOG_SERIES.some((series) => series.category === category.value),
  );
}

export function getSeriesPosts(series: SeriesId) {
  return getAllPosts()
    .filter((post) => post.series === series)
    .sort(
      (a, b) =>
        (a.seriesStage ?? 0) - (b.seriesStage ?? 0) ||
        (a.seriesOrder ?? 0) - (b.seriesOrder ?? 0) ||
        a.slug.localeCompare(b.slug),
    );
}

export function getSeriesNavigation(slug: string) {
  const post = getPostBySlug(slug);
  if (!post?.series) return undefined;
  const seriesPosts = getSeriesPosts(post.series);
  const index = seriesPosts.findIndex((item) => item.slug === slug);
  return {
    series: post.series,
    position: index + 1,
    total: seriesPosts.length,
    previous: seriesPosts[index - 1],
    next: seriesPosts[index + 1],
  };
}

/** 공개 글이 하나라도 있는 시리즈. 블로그 목록의 시리즈 카드와 sitemap에 쓴다 */
export function getSeriesWithPosts() {
  return BLOG_SERIES.filter((series) => getSeriesPosts(series.id).length > 0);
}
