import Link from 'next/link';
import type { BlogSeries } from '@/lib/blog-series';
import { SnowCap } from '../ui/SnowCap';
import { TiltedPiece } from './TiltedPiece';

/**
 * 시리즈가 둘 이상일 때 블로그 목록 위의 시리즈 입구: 체스판 한 가로줄.
 * 칸마다 한 장의 포스터처럼, 오른쪽 아래에 기울어져 칸 밖으로 잘린 말(TiltedPiece),
 * 왼쪽 아래에 홈 타이포를 줄인 큰 이름을 겹쳐 놓는다.
 * 평소에는 가운데 칸만 검은 칸이다. 마우스를 올린(키보드로 고른) 칸이 있으면 검은 칸이 그 칸으로 옮겨 가고
 * (검은 칸은 늘 하나), 그 칸의 말은 집어 든 듯 바로 서서 올라오며 벌어진다.
 */
export function SeriesRank({ series }: { series: readonly BlogSeries[] }) {
  // 평소 검은 칸: 가운데 (짝수 개면 가운데 오른쪽)
  const restIndex = Math.floor(series.length / 2);

  return (
    <nav
      aria-label="톺아보기 시리즈"
      style={{
        gridTemplateColumns: `repeat(${series.length}, minmax(0, 1fr))`,
      }}
      className="group/rank relative mb-10 grid"
    >
      {series.map((item, index) => (
        <Link
          key={item.id}
          href={item.href}
          aria-label={item.title}
          // 검은 칸이 되면 글자·선은 배경색, 부품 채움은 글자색으로 뒤집는다 (다크모드에서는 반대로 뒤집힌다).
          // 가운데 칸은 판 안에 마우스를 올린(키보드로 고른) 칸이 없을 때도 검은 칸이다
          className={`group text-text-primary hover:bg-text-primary hover:text-background focus-visible:bg-text-primary focus-visible:text-background relative block aspect-[4/5] min-w-0 overflow-hidden transition-colors duration-300 ${
            index === restIndex
              ? 'group-not-has-[a:hover,a:focus-visible]/rank:bg-text-primary group-not-has-[a:hover,a:focus-visible]/rank:text-background'
              : ''
          }`}
        >
          {/* 휴대폰은 칸이 좁아 이름과 덜 겹치게 조금 작게 */}
          <TiltedPiece
            piece={item.piece}
            delay={250 + index * 120}
            fillClassName={
              index === restIndex
                ? 'group-not-has-[a:hover,a:focus-visible]/rank:fill-text-primary'
                : ''
            }
            className="right-0 h-[92%] md:right-[3%] md:h-[115%]"
          />
          {/* 이름: 홈의 거대한 타이포(자간 좁은 extrabold)를 줄인 크기. 말 앞에 겹친다 */}
          <p className="absolute bottom-3 left-3 font-sans text-[1.1rem] leading-none font-extrabold tracking-[-0.05em] break-keep md:bottom-5 md:left-5 md:text-[2rem]">
            {item.shortTitle}
          </p>
        </Link>
      ))}
      {/* 판 테두리는 칸 위에 겹쳐 그린다. 칸 폭이 소수점으로 나뉘어 끝에 생기는 1px 틈을 테두리가 덮는다 */}
      <span
        aria-hidden
        className="border-text-primary pointer-events-none absolute inset-0 border"
      />
      <SnowCap />
    </nav>
  );
}
