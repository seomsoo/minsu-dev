import { JsonLd } from '@/components/JsonLd';
import { Hero } from '@/components/sections/Hero';
import { AUTHOR, PROJECTS } from '@/content/resume';
import { getAllPosts } from '@/lib/blog';
import { BLOG_SERIES } from '@/lib/blog-series';

/** about·blog에 나오는 한글. 홈에 있는 동안 이 글자가 든 글꼴 조각을 미리 받는다 */
const NEXT_PAGE_LETTERS = [
  ...new Set(
    JSON.stringify([
      AUTHOR,
      PROJECTS,
      BLOG_SERIES.map((series) => series.title),
      getAllPosts().map((post) => [post.title, post.description]),
    ]).match(/[가-힣]/g),
  ),
].join('');

export default function Home() {
  return (
    <>
      <JsonLd />
      <Hero nextPageLetters={NEXT_PAGE_LETTERS} />
    </>
  );
}
