import { defineConfig, defineCollection, s } from 'velite';
import rehypePrettyCode from 'rehype-pretty-code';
import rehypeSlug from 'rehype-slug';
import { BLOG_CATEGORY_VALUES } from './src/lib/blog-categories';
import { SERIES_IDS, getSeries, isSeriesStage } from './src/lib/blog-series';

const posts = defineCollection({
  name: 'Post',
  pattern: 'blog/**/*.mdx',
  schema: s
    .object({
      title: s.string().max(120),
      slug: s.slug('posts'),
      date: s.isodate(),
      /** 발행 뒤 내용을 고친 날. 화면에는 보이지 않고 검색엔진용 메타데이터와 sitemap에만 쓴다 */
      updated: s.isodate().optional(),
      description: s.string().max(300),
      category: s.enum(BLOG_CATEGORY_VALUES),
      tags: s.array(s.string()).default([]),
      series: s.enum(SERIES_IDS).optional(),
      seriesStage: s.number().int().optional(),
      seriesOrder: s.number().int().min(0).max(999).optional(),
      published: s.boolean().default(true),
      body: s.mdx(),
    })
    // 시리즈 필드 검사. fatal로 남겨야 빌드가 멈춘다 (아니면 velite가 info로만 알리고 글을 그대로 넣는다)
    .superRefine((post, ctx) => {
      const fail = (message: string, path: string) =>
        ctx.addIssue({ code: 'custom', message, path: [path], fatal: true });

      const fields = [post.series, post.seriesStage, post.seriesOrder];
      const someSet = fields.some((value) => value !== undefined);
      const allSet = fields.every((value) => value !== undefined);
      if (someSet && !allSet) {
        fail(
          'series, seriesStage, seriesOrder는 함께 지정해야 합니다.',
          'series',
        );
      }
      if (post.series === undefined) return;

      const series = getSeries(post.series);
      if (
        post.seriesStage !== undefined &&
        !isSeriesStage(post.series, post.seriesStage)
      ) {
        fail(
          `blog-series.ts의 ${series.title} stages에 없는 단계입니다. 단계를 시작할 때 제목을 추가하세요.`,
          'seriesStage',
        );
      }
      if (series.category !== post.category) {
        fail(
          `${series.title} 글의 category는 ${series.category}여야 합니다.`,
          'category',
        );
      }
    }),
});

export default defineConfig({
  root: '../../content',
  output: {
    data: '.velite',
    assets: 'public/static',
    base: '/static/',
    name: '[name]-[hash:6].[ext]',
    clean: true,
  },
  collections: { posts },
  mdx: {
    rehypePlugins: [
      rehypeSlug,
      [
        rehypePrettyCode,
        {
          theme: {
            light: 'min-light',
            dark: 'github-dark',
          },

          keepBackground: false,
        },
      ],
    ],
  },
});
