import Link from 'next/link';
import type { BlogCategory } from '@/lib/blog-categories';
import { stripSeriesPrefix } from '@/lib/blog-series';

interface PostCardProps {
  post: {
    slug: string;
    title: string;
    date: string;
    category: BlogCategory;
  };
}

export const PostCard = ({ post }: PostCardProps) => {
  const formattedDate = new Date(post.date).toLocaleDateString('ko-KR', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });

  return (
    <Link
      href={`/blog/${post.slug}`}
      // 검은 칸(PostList)이 놓이면 글자가 칸 안쪽으로 조금 들어간다
      className="group flex flex-col gap-1.5 py-4.5 outline-none sm:flex-row sm:items-baseline sm:justify-between sm:gap-14"
    >
      {/* 시리즈 번호([Why 0-0])는 시리즈 안(목차·글 머리)에서만 보이고, 목록에서는 뗀다 */}
      <h2 className="font-sans font-semibold tracking-[-0.02em] break-keep transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none sm:group-hover:translate-x-5 sm:group-focus-visible:translate-x-5 md:text-lg">
        {stripSeriesPrefix(post.title)}
      </h2>
      <time className="text-text-secondary group-hover:text-text-primary group-focus-visible:text-text-primary shrink-0 text-xs transition-[color,transform] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none sm:group-hover:-translate-x-5 sm:group-focus-visible:-translate-x-5">
        {formattedDate}
      </time>
    </Link>
  );
};
