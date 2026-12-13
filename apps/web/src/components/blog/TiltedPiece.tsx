import type { SeriesPiece } from '@/lib/blog-series';
import { PieceFigure } from './PieceFigure';

/**
 * 말 크기 배율. 높이를 똑같이 맞추면 가는 퀸이 가장 작아 보여서,
 * 실제 체스처럼 퀸을 가장 크게 둔다 (3D 모델 높이: 폰 1.11, 룩 1.15, 퀸 1.90을 줄여 씀)
 */
const PIECE_SCALE: Record<SeriesPiece, number> = {
  pawn: 1,
  rook: 1.04,
  queen: 1.35,
};

/** 세 말이 함께 쓰는 viewBox: 받침(y = 0)이 같은 높이에 오고, 가장 큰 퀸이 벌어져도 잘리지 않는다 */
const SHARED_VIEWBOX = '-33 -150 66 194';

/**
 * 블로그 목록의 시리즈 판 칸에 쓰는 기울어진 말.
 * 칸보다 크게 그려 받침을 축으로 -15° 기울이고, 밑동은 칸 아래로 잘린다 (칸에 overflow-hidden이 있어야 한다).
 * 마우스를 올리면(가장 가까운 group) 집어 든 듯 바로 서서 벌어진다. 이때의 높이는
 * 벌어진 퀸 꼭대기가 칸 안에 들어오게 정한다. 목차의 곧게 선 작은 말과 다르게 보이게 하려는 것.
 * 검은 칸이 되면 부품 채움을 글자색으로 뒤집는다. 위치와 크기는 className으로 정한다.
 */
export function TiltedPiece({
  piece,
  className = '',
  fillClassName = '',
  delay,
}: {
  piece: SeriesPiece;
  /** 칸 안의 위치와 크기 (right, h 등) */
  className?: string;
  /** 부품 채움에 덧붙일 클래스 (평소에도 검은 칸일 때 등) */
  fillClassName?: string;
  /** 조립 애니메이션 시작 지연(ms) */
  delay?: number;
}) {
  return (
    <div
      className={`absolute bottom-0 origin-[50%_85%] translate-y-[22%] -rotate-15 [transition:rotate_500ms_cubic-bezier(.22,1,.36,1),translate_500ms_cubic-bezier(.22,1,.36,1)] group-hover:translate-y-[12%] group-hover:rotate-0 group-focus-visible:translate-y-[12%] group-focus-visible:rotate-0 motion-reduce:transition-none ${className}`}
    >
      <PieceFigure
        piece={piece}
        fillClassName={`fill-background group-hover:fill-text-primary group-focus-visible:fill-text-primary transition-colors duration-300 ${fillClassName}`}
        delay={delay}
        scale={PIECE_SCALE[piece]}
        viewBox={SHARED_VIEWBOX}
        className="h-full"
      />
    </div>
  );
}
