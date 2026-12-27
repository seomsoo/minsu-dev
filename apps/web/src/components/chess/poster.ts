import { IDLE_FIT, asset } from './constants';

/**
 * 3D가 준비되기 전에 같은 자리에 보여 주는 체스판 그림. 실제 3D 장면을 캡처한 것이다.
 * 체스판의 모양·조명이나 대기 카메라 각도를 바꾸면 다시 캡처한다 (scripts/chess/README.md)
 */
export const POSTER = {
  landscape: asset('poster-landscape.webp'),
  portrait: asset('poster-portrait.webp'),
};

/** 그림에 담는 범위(칸 한 변 = 1). 화면 가운데를 중심으로 판과 말이 다 들어온다 */
const BOX = { width: 11.6, height: 9.2 };
export const POSTER_RATIO = BOX.width / BOX.height;

/**
 * ChessHero의 fitDistance를 CSS로 옮긴 것. 화면 크기가 바뀌어도 3D 판과 같은 크기로 겹친다.
 * cqh·cqw는 화면(section)의 높이·너비의 1%
 */
const width = (share: number) => {
  const byHeight = (BOX.width * IDLE_FIT.height) / (2 * IDLE_FIT.depth);
  const byWidth = (BOX.width * share) / (2 * IDLE_FIT.halfWidth);
  return `min(${(byHeight * 100).toFixed(3)}cqh, ${(byWidth * 100).toFixed(3)}cqw)`;
};
export const POSTER_WIDTH = {
  landscape: width(IDLE_FIT.width),
  portrait: width(IDLE_FIT.portraitWidth),
};
