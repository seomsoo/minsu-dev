import type { SeriesPiece } from '@/lib/blog-series';
import { PIECE_FIGURES } from './piece-figure';

/*
 * 체스 말 분해도 (Linear의 FIG 도면처럼 가는 선으로 그린 입체 도면)
 * - 처음 보일 때: 벌어져 있던 부품이 한 번 조립된다 (휴대폰에서도 보인다)
 * - 마우스를 올리면(가장 가까운 group): 축을 따라 벌어지고 가운데에 점선 중심축이 드러난다.
 *   "뜯어서 들여다본다"는 시리즈의 뜻
 * 각 부품은 칸 배경색으로 채워 그려서 위 부품이 뒤의 선을 가린다.
 */
export function PieceFigure({
  piece,
  className,
  fillClassName = 'fill-background',
  delay = 250,
  scale = 1,
  viewBox,
}: {
  piece: SeriesPiece;
  className?: string;
  /** 부품 채움 색. 칸 배경과 같아야 뒤의 선이 가려진다 */
  fillClassName?: string;
  /** 조립 애니메이션 시작 지연(ms). 시리즈 가로줄에서 칸마다 조금씩 늦춘다 */
  delay?: number;
  /** 말 크기 배율. 받침 가운데(0, 0)를 기준으로 키워서 바닥 높이는 그대로다 */
  scale?: number;
  /** 여러 말을 같은 바닥에 세울 때 함께 쓰는 viewBox. 없으면 말마다 정해진 값 */
  viewBox?: string;
}) {
  const figure = PIECE_FIGURES[piece];
  const { parts } = figure;
  const first = parts[0];
  const last = parts[parts.length - 1];

  return (
    <svg
      viewBox={viewBox ?? figure.viewBox}
      aria-hidden
      className={`w-auto shrink-0 ${className}`}
    >
      <g transform={scale === 1 ? undefined : `scale(${scale})`}>
        {parts.map((part, i) => (
          <g
            // 말이 바뀌면(카테고리 탭을 옮길 때) 부품을 새로 만들어 조립 애니메이션이 말마다 똑같이 다시 돈다.
            // 순서(i)만 key로 쓰면 부품 수가 같은 폰·룩 사이에서는 재사용되어 퀸만 움직였다
            key={`${piece}-${i}`}
            style={{
              ['--lift' as string]: `${-part.lift}px`,
              animationDelay: `${delay}ms`,
            }}
            className="translate-y-0 [animation:pawn-assemble_1000ms_cubic-bezier(.22,1,.36,1)_backwards] [transition:translate_500ms_cubic-bezier(.22,1,.36,1)] group-hover:translate-y-(--lift) group-focus-visible:translate-y-(--lift) motion-reduce:animate-none motion-reduce:transition-none"
          >
            <path d={part.fill} className={fillClassName} />
            {part.lines.map((d, j) => (
              <path
                key={j}
                d={d}
                fill="none"
                stroke="currentColor"
                strokeOpacity={0.6}
                strokeWidth={1}
                strokeLinejoin="round"
                vectorEffect="non-scaling-stroke"
              />
            ))}
          </g>
        ))}
        {/* 조립 축: 벌어졌을 때만 부품들을 꿰뚫는 점선 중심축 (도면의 중심선) */}
        <line
          x1={0}
          x2={0}
          y1={first.top.y - first.lift}
          y2={last.bottom.y - last.lift}
          stroke="currentColor"
          strokeOpacity={0.45}
          strokeDasharray="2 2.5"
          vectorEffect="non-scaling-stroke"
          className="opacity-0 transition-opacity duration-300 group-hover:opacity-100 group-hover:delay-150 group-focus-visible:opacity-100"
        />
      </g>
    </svg>
  );
}
