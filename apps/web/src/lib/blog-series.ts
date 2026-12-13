import type { BlogCategory } from './blog-categories';

/** 시리즈마다 체스 말 하나. 목록 카드의 분해도와 목차에서 움직이는 말로 쓴다 */
export type SeriesPiece = 'pawn' | 'rook' | 'queen';

export type BlogSeries = {
  id: string;
  title: string;
  /** 블로그 목록의 시리즈 가로줄 칸에 쓰는 짧은 이름 */
  shortTitle: string;
  /** 화면에는 보이지 않고, 검색 결과·공유 미리보기 설명(meta description)으로만 쓴다 */
  description: string;
  href: string;
  category: BlogCategory;
  piece: SeriesPiece;
  /**
   * 단계 제목은 그 단계를 시작할 때 추가한다.
   * 여기 없는 단계 번호를 쓴 글은 velite 빌드에서 막힌다.
   */
  stages: Record<number, string>;
};

/**
 * 순서는 블로그에 보이는 순서다 (목록의 시리즈 가로줄).
 * 말은 체스판 자리에 맞췄다: 맨 앞줄의 폰은 프론트엔드, 맨 뒷줄 모서리의 룩은 백엔드
 */
export const BLOG_SERIES = [
  {
    id: 'why-frontend',
    title: '프론트엔드 톺아보기',
    shortTitle: '프론트엔드',
    description: '쓸 줄 아는 기술을, 왜 쓰는지 설명할 수 있는 기술로.',
    href: '/blog/series/why-frontend',
    category: 'frontend',
    piece: 'pawn',
    stages: {
      0: '웹은 어떻게 동작하나',
    },
  },
  {
    id: 'why-backend',
    title: '백엔드 톺아보기',
    shortTitle: '백엔드',
    description:
      '화면 뒤에서 요청이 어떻게 처리되는지, 서버를 직접 만들며 설명할 수 있게.',
    href: '/blog/series/why-backend',
    category: 'backend',
    piece: 'rook',
    stages: {},
  },
  {
    id: 'why-ai',
    title: 'AI 톺아보기',
    shortTitle: 'AI',
    description: 'AI가 어떻게 답을 만들고 어디서 틀리는지 설명할 수 있게.',
    href: '/blog/series/why-ai',
    category: 'ai',
    piece: 'queen',
    stages: {},
  },
] as const satisfies readonly BlogSeries[];

export type SeriesId = (typeof BLOG_SERIES)[number]['id'];

export const SERIES_IDS = BLOG_SERIES.map((series) => series.id) as [
  SeriesId,
  ...SeriesId[],
];

export function isSeriesId(value: string): value is SeriesId {
  return SERIES_IDS.includes(value as SeriesId);
}

export function getSeries(id: SeriesId): BlogSeries {
  return BLOG_SERIES.find((series) => series.id === id)!;
}

export function getStageTitle(series: SeriesId, stage: number) {
  return getSeries(series).stages[stage];
}

export function isSeriesStage(series: SeriesId, stage: number) {
  return stage in getSeries(series).stages;
}

/** seriesOrder 규칙: 0~799 필수, 800~ 선택, 900 실험, 999 회고 */
export function formatSeriesNumber(stage: number, order: number) {
  if (order === 999) return `${stage}-회고`;
  if (order === 900) return `${stage}-실험`;
  if (order >= 800) return `${stage}-선택${order - 799}`;
  return `${stage}-${order}`;
}

/**
 * 제목 앞의 "[Why 0-1] ", "[Why 백엔드 2-1] " 같은 접두어를 뗀다.
 * 블로그 화면에서는 시리즈 이름과 번호를 따로 보여 준다.
 */
export function stripSeriesPrefix(title: string) {
  return title.replace(/^\[Why [^\]]+\]\s*/, '');
}
