'use client';

import { m } from 'motion/react';
import { useEffect, useRef } from 'react';
import { useSnowSeason } from '@/hooks/useSnowSeason';

/** 화면 이 넓이(px²)마다 한 송이 */
const AREA_PER_FLAKE = 5500;
const MIN_FLAKES = 80;
const MAX_FLAKES = 280;

/** 보는 사람과 눈송이 사이의 거리. 크기와 빠르기는 거리에 반비례한다 */
const NEAR = 1;
const FAR = 4.5;
/** 홈의 체스판이 놓인 거리. 이보다 가까운 눈은 판 앞으로, 먼 눈은 판 뒤로 지나간다 */
const BOARD = 2.5;
/** 이보다 가까우면 카메라 초점이 안 맞듯 흐려진다 */
const FOCUS = 2.6;
/** 거리가 1일 때의 지름(px), 떨어지는 빠르기(px/s), 흐려져 번지는 폭(px) */
const SIZE = 28;
const FALL = 130;
const BLUR = 40;
/** 화면 밖으로 이만큼(px) 나가야 반대쪽에서 다시 들어온다. 가장 큰 눈송이보다 넉넉하게 */
const MARGIN = 40;

/** 스크롤한 만큼 눈이 밀리는 비율(거리가 1일 때). 화면에 붙은 얼룩처럼 보이지 않게 한다 */
const SCROLL = 0.35;

/** 눈을 까는 자리. density는 홈을 1로 본 개수 비율 */
const LAYERS = {
  /** 홈: 판 뒤 */
  back: {
    near: BOARD,
    far: FAR,
    density: 1,
    opacity: 1,
    className: 'absolute',
  },
  /** 홈: 판 앞 */
  front: {
    near: NEAR,
    far: BOARD,
    density: 1,
    opacity: 1,
    className: 'absolute',
  },
  /** 글이 있는 페이지: 읽는 데 방해되지 않게 글 뒤에 적고 옅게. 부모에 isolate가 있어야 배경 위로 보인다 */
  page: {
    near: 1.4,
    far: FAR,
    density: 0.45,
    opacity: 0.75,
    // 본문 폭(48rem) 안에서는 더 옅게. 글자 사이에 낀 눈이 획이나 문장부호처럼 보이지 않게 한다
    className:
      'fixed -z-10 [mask-image:linear-gradient(90deg,#000_calc(50%-30rem),rgb(0_0_0/0.4)_calc(50%-24rem),rgb(0_0_0/0.4)_calc(50%+24rem),#000_calc(50%+30rem))]',
  },
} as const;

/** 흐린 정도별 그림. 작게 그려질 또렷한 눈송이는 원본도 작아야 줄일 때 자글거리지 않는다 */
const LEVELS = [
  { size: 32, blobs: 10, spread: 0.27, radius: [0.12, 0.23], alpha: 0.8 },
  { size: 48, blobs: 12, spread: 0.2, radius: [0.18, 0.28], alpha: 0.35 },
  { size: 64, blobs: 12, spread: 0.13, radius: [0.28, 0.36], alpha: 0.2 },
] as const;
/** 흐린 정도마다 만들어 두는 모양 수 */
const SHAPES = 6;

const random = (min: number, max: number) => min + Math.random() * (max - min);

/** 결정이 엉겨 붙은 함박눈처럼, 가장자리가 부드러운 덩어리 여러 개를 겹쳐 울퉁불퉁한 모양을 만든다 */
const createSprite = (level: (typeof LEVELS)[number]) => {
  const sprite = document.createElement('canvas');
  sprite.width = sprite.height = level.size;
  const ctx = sprite.getContext('2d');
  if (!ctx) return sprite;
  for (let i = 0; i < level.blobs; i++) {
    const angle = Math.random() * Math.PI * 2;
    const distance = Math.random() * level.spread * level.size;
    const x = level.size / 2 + Math.cos(angle) * distance;
    const y = level.size / 2 + Math.sin(angle) * distance;
    const radius = random(level.radius[0], level.radius[1]) * level.size;
    const gradient = ctx.createRadialGradient(x, y, 0, x, y, radius);
    gradient.addColorStop(0, `rgb(0 0 0 / ${level.alpha})`);
    gradient.addColorStop(0.5, `rgb(0 0 0 / ${level.alpha * 0.6})`);
    gradient.addColorStop(1, 'rgb(0 0 0 / 0)');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, level.size, level.size);
  }
  return sprite;
};

type Flake = {
  /** 화면에서의 비율(0~1). 창 크기가 바뀌어도 고르게 퍼져 있다 */
  x: number;
  y: number;
  distance: number;
  /** 그려지는 지름(px, 번진 폭 포함)과 진하기 */
  size: number;
  alpha: number;
  fall: number;
  level: number;
  shape: number;
  /** 팔랑거리는 빠르기(rad/s)와 시작 위치 */
  flutter: number;
  phase: number;
  /** 도는 빠르기(rad/s) */
  spin: number;
};

const createFlake = (near: number, far: number): Flake => {
  // 멀수록 시야에 들어오는 공간이 넓어 눈송이도 많다 (부피는 거리의 세제곱)
  const distance = Math.cbrt(random(near ** 3, far ** 3));
  const body = (SIZE / distance) * random(0.65, 1.35);
  const blur = Math.max(0, 1 / distance - 1 / FOCUS) * BLUR;
  const size = body + blur;
  const softness = blur / size;
  return {
    x: Math.random(),
    y: Math.random(),
    distance,
    size,
    // 멀면 공기에 묻혀 옅어지고, 흐려지면 넓게 번진 만큼 옅어진다
    alpha: (1.15 - distance * 0.13) * (1 - softness),
    fall: (FALL / distance) * random(0.75, 1.25),
    level: softness < 0.12 ? 0 : softness < 0.32 ? 1 : 2,
    shape: Math.floor(Math.random() * SHAPES),
    flutter: random(0.6, 1.6),
    phase: Math.random() * Math.PI * 2,
    spin: random(-1.2, 1.2),
  };
};

/** 바람(거리가 1일 때 px/s). 주기가 다른 물결을 겹쳐 반복이 덜 보이고, 가끔 돌풍이 분다 */
const windAt = (t: number) =>
  14 +
  26 * Math.sin(t * 0.19) +
  14 * Math.sin(t * 0.47 + 1.7) +
  90 * Math.max(0, Math.sin(t * 0.16 + 4)) ** 8;

const SnowCanvas = ({ layer }: { layer: keyof typeof LAYERS }) => {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const { near, far, density } = LAYERS[layer];
    // 이 자리가 맡은 거리만큼만 (공간의 부피 비율)
    const share = (density * (far ** 3 - near ** 3)) / (FAR ** 3 - NEAR ** 3);

    let width = 0;
    let height = 0;
    let flakes: Flake[] = [];
    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio, 2);
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      ctx.scale(dpr, dpr);
      const total = Math.min(
        MAX_FLAKES,
        Math.max(MIN_FLAKES, Math.round((width * height) / AREA_PER_FLAKE)),
      );
      flakes = Array.from(
        { length: Math.round(total * share) },
        (_, i) => flakes[i] ?? createFlake(near, far),
      );
    };
    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(canvas);

    // 눈 색은 CSS 변수(--snow)를 따른다. 테마가 바뀌면 html의 class가 바뀐다
    const sprites = LEVELS.map((level) =>
      Array.from({ length: SHAPES }, () => createSprite(level)),
    );
    const tint = () => {
      const { color } = getComputedStyle(canvas);
      for (const sprite of sprites.flat()) {
        const spriteCtx = sprite.getContext('2d');
        if (!spriteCtx) continue;
        // 모양(투명도)은 그대로 두고 색만 바꾼다
        spriteCtx.globalCompositeOperation = 'source-in';
        spriteCtx.fillStyle = color;
        spriteCtx.fillRect(0, 0, sprite.width, sprite.height);
      }
    };
    tint();
    const themeObserver = new MutationObserver(tint);
    themeObserver.observe(document.documentElement, {
      attributeFilter: ['class'],
    });

    let lastScroll = window.scrollY;
    let last = performance.now();
    let frame = 0;
    const draw = (now: number) => {
      frame = requestAnimationFrame(draw);
      // 탭이 가려지면 멈췄다가 돌아온다. 그동안 흐른 시간만큼 건너뛰지 않게 막는다
      const delta = Math.min(Math.max(now - last, 0) / 1000, 0.1);
      last = now;
      if (!width || !height) return;
      const t = now / 1000;
      // 페이지를 옮기면 한 번에 크게 뛴다. 그때 눈이 통째로 휩쓸리지 않게 막는다
      const scrolled = Math.min(
        Math.max(window.scrollY - lastScroll, -200),
        200,
      );
      lastScroll = window.scrollY;
      ctx.clearRect(0, 0, width, height);
      for (const flake of flakes) {
        const swing = Math.sin(t * flake.flutter + flake.phase);
        // 위아래로 바람이 조금 늦게 닿아, 모든 눈송이가 한 몸처럼 움직이지 않는다
        const wind = windAt(t - flake.y * 1.5);
        flake.x += (((wind + swing * 34) / flake.distance) * delta) / width;
        // 옆으로 크게 미끄러질 때는 천천히, 방향을 바꿀 때는 빨리 떨어진다
        flake.y += (flake.fall * (1.15 - 0.3 * swing ** 2) * delta) / height;
        flake.y -= (scrolled * SCROLL) / flake.distance / height;

        const marginX = MARGIN / width;
        const marginY = MARGIN / height;
        if (flake.y > 1 + marginY) {
          flake.y = -marginY;
          flake.x = Math.random();
        } else if (flake.y < -marginY) {
          flake.y = 1 + marginY;
          flake.x = Math.random();
        }
        if (flake.x > 1 + marginX) flake.x = -marginX;
        else if (flake.x < -marginX) flake.x = 1 + marginX;

        // 돌면서 뒤집혀, 납작해졌다 넓어졌다 한다
        const angle = t * flake.spin + flake.phase;
        const squash = 0.75 + 0.25 * Math.abs(Math.cos(angle * 1.3));
        ctx.save();
        ctx.globalAlpha = flake.alpha;
        ctx.translate(flake.x * width, flake.y * height);
        ctx.rotate(angle);
        ctx.scale(1, squash);
        ctx.drawImage(
          sprites[flake.level][flake.shape],
          -flake.size / 2,
          -flake.size / 2,
          flake.size,
          flake.size,
        );
        ctx.restore();
      }
    };
    frame = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(frame);
      resizeObserver.disconnect();
      themeObserver.disconnect();
    };
  }, [layer]);

  return (
    <m.canvas
      ref={ref}
      aria-hidden
      initial={{ opacity: 0 }}
      animate={{ opacity: LAYERS[layer].opacity }}
      transition={{ duration: 2, ease: 'easeOut' }}
      className={`pointer-events-none inset-0 size-full text-(--snow) ${LAYERS[layer].className}`}
    />
  );
};

/** 겨울에만 눈을 내린다. 움직임 줄이기를 켠 사람에게는 그리지 않는다 */
export const Snow = ({ layer }: { layer: keyof typeof LAYERS }) =>
  useSnowSeason() ? <SnowCanvas layer={layer} /> : null;
