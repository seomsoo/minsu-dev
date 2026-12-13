import Link from 'next/link';
import type { BlogSeries } from '@/lib/blog-series';
import { PieceFigure } from './PieceFigure';

/**
 * 카테고리를 골랐을 때 블로그 목록 위의 시리즈 입구: 체스판 귀퉁이 한 조각.
 * 판(SeriesRank)의 포스터 칸(4:5)은 세 칸이 나란할 때의 비율이라 가로로 긴 박스에 옮기면 어긋난다.
 * 그래서 체스판의 원래 단위인 정사각형 칸 2×2를 박스 높이에 맞춰 오른쪽 끝에 두고,
 * 말은 기울이지 않고 아래 칸에 세운다. 말 윗부분이 위의 검은 칸에 걸쳐 흰 말로 드러난다.
 * 왼쪽에는 크고 자간 좁은 제목만 둔다. 마우스를 올리면(키보드로 고르면) 말이 벌어진다.
 */
export function SeriesCard({ series }: { series: BlogSeries }) {
  return (
    <Link
      href={series.href}
      className="group text-text-primary border-text-primary relative mb-10 flex h-32 border md:h-50"
    >
      {/* 제목: 판의 칸 이름과 같은 글꼴을 한 단계 키운다 */}
      <div className="flex min-w-0 flex-1 items-end px-4 pb-4 md:px-7 md:pb-6">
        <h2 className="font-sans text-[1.4rem] leading-[1.05] font-extrabold tracking-[-0.05em] break-keep md:text-[2.5rem]">
          {series.title}
        </h2>
      </div>
      {/* 체스판 귀퉁이: 정사각형 칸 2×2. 오른쪽 위와 왼쪽 아래가 검은 칸이다.
          왼쪽 세로선이 없으면 왼쪽 위 흰 칸이 제목 쪽과 이어져 검은 칸 두 개가 떠 보인다 */}
      <div
        aria-hidden
        className="border-text-primary relative grid aspect-square h-full shrink-0 grid-cols-2 grid-rows-2 border-l"
      >
        <span />
        <span className="bg-text-primary" />
        <span className="bg-text-primary" />
        <span />
        {/* 말: 오른쪽 아래 흰 칸에 곧게 선다 */}
        <div className="absolute inset-y-0 right-0 flex w-1/2 justify-center">
          <PieceFigure piece={series.piece} className="h-full" />
        </div>
      </div>
    </Link>
  );
}
