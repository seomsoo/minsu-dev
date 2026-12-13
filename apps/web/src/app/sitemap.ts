import type { MetadataRoute } from 'next';
import { getAllPosts, getSeriesWithPosts } from '@/lib/blog';
import { SITE_URL } from '@/lib/constants';

export default function sitemap(): MetadataRoute.Sitemap {
  const posts = getAllPosts();

  const blogEntries = posts.map((post) => ({
    url: `${SITE_URL}/blog/${post.slug}`,
    lastModified: new Date(post.updated ?? post.date),
    changeFrequency: 'monthly' as const,
    priority: 0.7,
  }));

  return [
    {
      url: SITE_URL,
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 1,
    },
    {
      url: `${SITE_URL}/about`,
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 0.9,
    },
    {
      url: `${SITE_URL}/blog`,
      lastModified: new Date(),
      changeFrequency: 'weekly',
      priority: 0.8,
    },
    // 시리즈 목차는 공개 글이 있는 시리즈만 (빈 목차는 검색엔진에 알리지 않는다)
    ...getSeriesWithPosts().map((series) => ({
      url: `${SITE_URL}${series.href}`,
      changeFrequency: 'weekly' as const,
      priority: 0.7,
    })),
    ...blogEntries,
  ];
}
