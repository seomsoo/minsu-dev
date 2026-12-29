'use client';

import { useEffect, useRef } from 'react';
import {
  ABOVE,
  BELOW,
  CELL,
  createSnowPile,
  headOffset,
  noise,
  type Ball,
  type Crumb,
  type SnowPile,
} from './snow-pile';

/** 눈이 요소의 양옆으로 튀어나온 폭(px) */
const OVERHANG = 5;
/**
 * 캔버스가 요소보다 양옆으로 넓은 폭. 본문 밖 여백이 있으면 그만큼 넓혀 큰 눈덩이도 옆으로 떨어지게 하고,
 * 좁은 화면에서는 페이지 좌우 여백(24px)을 넘지 않게 해 가로 스크롤을 막는다
 */
const SIDE = 'clamp(24px, (100vw - 52rem) / 2, 56px)';
/** 움직이는 것이 없을 때 다시 그리는 간격(ms). 쌓이는 것은 느려서 이걸로 충분하다 */
const IDLE_MS = 100;

type Look = {
  lit: string;
  shade: string;
  /** 날리는 눈가루. 내리는 눈과 같은 색이라 밝은 배경에서도 보인다 */
  crumb: string;
  /** 더미에 입히는 눈가루 결 */
  grain: HTMLCanvasElement;
  ball: HTMLCanvasElement;
};

const createCanvas = (width: number, height: number) => {
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(width);
  canvas.height = Math.round(height);
  return [canvas, canvas.getContext('2d')] as const;
};

/** 군데군데 연필로 문지른 듯한 결. 명암을 크게 주지 않고 이 결로 눈처럼 보이게 한다 */
const createGrain = (
  width: number,
  height: number,
  dpr: number,
  color: string,
) => {
  const [canvas, ctx] = createCanvas(width * dpr, height * dpr);
  if (!ctx || !canvas.width) return canvas;
  const image = ctx.createImageData(canvas.width, canvas.height);
  for (let py = 0; py < canvas.height; py++) {
    for (let px = 0; px < canvas.width; px++) {
      const x = px / dpr;
      const y = py / dpr;
      const patch = Math.min(Math.max(noise(x / 60, y / 34) + 0.35, 0), 1);
      const speck = noise(x / 0.9, y / 0.9) * 0.5 + 0.5;
      image.data[(py * canvas.width + px) * 4 + 3] = patch * speck * 160;
    }
  }
  ctx.putImageData(image, 0, 0);
  ctx.globalCompositeOperation = 'source-in';
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  return canvas;
};

const BALL_SPRITE = 96;
/** 눈덩이 그림. 결이 함께 돌아서 구르는 것이 보인다 */
const createBall = (lit: string, shade: string) => {
  const [canvas, ctx] = createCanvas(BALL_SPRITE, BALL_SPRITE);
  if (!ctx) return canvas;
  const c = BALL_SPRITE / 2;
  ctx.beginPath();
  for (let a = 0; a < 48; a++) {
    const angle = (a / 48) * Math.PI * 2;
    // 손으로 뭉친 것처럼 살짝 찌그러진 원
    const r =
      c *
      (0.95 + noise(Math.cos(angle) * 1.6 + 9, Math.sin(angle) * 1.6) * 0.05);
    ctx.lineTo(c + Math.cos(angle) * r, c + Math.sin(angle) * r);
  }
  ctx.closePath();
  ctx.fillStyle = lit;
  ctx.fill();
  ctx.globalCompositeOperation = 'source-atop';
  ctx.drawImage(createGrain(BALL_SPRITE / 3, BALL_SPRITE / 3, 3, shade), 0, 0);
  // 옆 눈덩이와 겹쳐도 구분되게 가장자리만 옅게
  ctx.globalAlpha = 0.35;
  ctx.strokeStyle = shade;
  ctx.lineWidth = 4;
  ctx.stroke();
  return canvas;
};

const createLook = (
  canvas: HTMLCanvasElement,
  width: number,
  dpr: number,
): Look => {
  const style = getComputedStyle(canvas);
  const lit = style.getPropertyValue('--snow-lit');
  const shade = style.getPropertyValue('--snow-shade');
  return {
    lit,
    shade,
    crumb: style.getPropertyValue('--snow'),
    grain: createGrain(width, ABOVE + 16, dpr, shade),
    ball: createBall(lit, shade),
  };
};

/** 눈사람의 눈·팔과 당근 코. 밝은 배경과 어두운 배경에서 모두 보이는 색 */
const COAL = 'oklch(0.32 0.01 60)';
const TWIG = 'oklch(0.5 0.02 60)';
const CARROT = 'oklch(0.7 0.13 45)';

const drawSnowman = (
  ctx: CanvasRenderingContext2D,
  ball: Ball,
  look: Look,
  /** 커서가 있는 x. 얼굴이 이쪽을 본다 */
  gaze: number | null,
) => {
  const { r, head, face: shown } = ball;
  ctx.lineCap = 'round';
  ctx.strokeStyle = TWIG;
  ctx.lineWidth = Math.max(r * 0.08, 1.2);
  // 팔은 몸통에서 자라나듯 나온다
  const reach = 0.7 + 0.3 * shown;
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(side * r * 0.8 * reach, -r * 0.3 * reach);
    ctx.lineTo(side * r * 1.32 * reach, -r * 0.62 * reach);
    ctx.moveTo(side * r * 1.12 * reach, -r * 0.5 * reach);
    ctx.lineTo(side * r * 1.16 * reach, -r * 0.8 * reach);
    ctx.stroke();
  }
  ctx.drawImage(look.ball, -r, -r, r * 2, r * 2);
  ctx.translate(ball.headX, -headOffset(ball) - ball.headY);
  ctx.drawImage(look.ball, -head, -head, head * 2, head * 2);

  ctx.globalAlpha = shown;
  const turn =
    gaze === null ? -0.5 : Math.min(Math.max((gaze - ball.x) / 90, -1), 1);
  const face = turn * head * 0.28;
  ctx.fillStyle = COAL;
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.arc(face + side * head * 0.3, -head * 0.22, head * 0.1, 0, Math.PI * 2);
    ctx.fill();
  }
  // 코는 옆을 볼수록 길어 보인다
  ctx.fillStyle = CARROT;
  ctx.beginPath();
  ctx.moveTo(face - turn * head * 0.12, 0);
  ctx.lineTo(face + turn * head * 0.5, head * 0.13);
  ctx.lineTo(face - turn * head * 0.12, head * 0.2);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.arc(face, head * 0.1, head * 0.11, 0, Math.PI * 2);
  ctx.fill();
};

const drawBall = (
  ctx: CanvasRenderingContext2D,
  ball: Ball,
  look: Look,
  gaze: number | null,
) => {
  ctx.save();
  ctx.translate(ball.x, -ball.y);
  if (ball.head) {
    drawSnowman(ctx, ball, look, gaze);
  } else {
    ctx.rotate(ball.angle);
    ctx.drawImage(look.ball, -ball.r, -ball.r, ball.r * 2, ball.r * 2);
  }
  ctx.restore();
};

/** 눈가루와, 눈사람이 부서질 때 튀는 눈·코·팔 */
const drawCrumb = (ctx: CanvasRenderingContext2D, crumb: Crumb, look: Look) => {
  const { kind, r } = crumb;
  ctx.globalAlpha = Math.min(crumb.life * 3, 1);
  if (kind === 'snow' || kind === 'coal') {
    ctx.fillStyle = kind === 'coal' ? COAL : look.crumb;
    ctx.beginPath();
    ctx.arc(crumb.x, -crumb.y, r, 0, Math.PI * 2);
    ctx.fill();
    return;
  }
  ctx.strokeStyle = kind === 'carrot' ? CARROT : TWIG;
  ctx.lineCap = 'round';
  ctx.lineWidth = kind === 'carrot' ? 2.6 : 1.4;
  // 날아가는 동안 빙글 돌다가 누워서 멈춘다
  const angle = Math.min(Math.max(crumb.vy / 120, -1.2), 1.2);
  const dx = Math.cos(angle) * r;
  const dy = Math.sin(angle) * r;
  ctx.beginPath();
  ctx.moveTo(crumb.x - dx / 2, -crumb.y - dy / 2);
  ctx.lineTo(crumb.x + dx / 2, -crumb.y + dy / 2);
  ctx.stroke();
};

const draw = (
  ctx: CanvasRenderingContext2D,
  dpr: number,
  side: number,
  pile: SnowPile,
  look: Look,
  gaze: number | null,
  /** 이 캔버스에 그릴 눈덩이 */
  balls: readonly Ball[],
) => {
  const { surface, width } = pile;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  // 여기부터 x는 더미의 왼쪽 끝, y는 윗변이 0이고 아래로 커진다
  ctx.setTransform(dpr, 0, 0, dpr, side * dpr, ABOVE * dpr);

  const last = surface.length - 1;
  const bottom = new Path2D();
  const body = new Path2D();
  body.moveTo(0, 0);
  // 칸과 칸의 가운데를 곡선으로 이어 각지지 않게 한다
  for (let i = 0; i < last; i++) {
    const y = -(surface[i] + surface[i + 1]) / 2;
    body.quadraticCurveTo(i * CELL, -surface[i], (i + 0.5) * CELL, y);
  }
  body.lineTo(last * CELL, 0);
  bottom.moveTo(last * CELL, 0);
  for (let i = last; i > 0; i--) {
    const own = pile.dripAt(i);
    const y = (own + pile.dripAt(i - 1)) / 2;
    bottom.quadraticCurveTo(i * CELL, own, (i - 0.5) * CELL, y);
    body.quadraticCurveTo(i * CELL, own, (i - 0.5) * CELL, y);
  }
  bottom.lineTo(0, 0);
  body.closePath();

  ctx.fillStyle = look.lit;
  ctx.fill(body);
  // 결과 그늘은 이미 그린 더미 위에만 묻는다
  ctx.globalCompositeOperation = 'source-atop';
  ctx.drawImage(look.grain, 0, -ABOVE, width, ABOVE + 16);
  ctx.strokeStyle = look.shade;
  // 아래쪽 그늘은 굵기가 다른 선을 옅게 겹쳐 번지듯 보이게 한다
  ctx.lineJoin = 'round';
  ctx.globalAlpha = 0.1;
  for (let lineWidth = 2; lineWidth <= 14; lineWidth += 2) {
    ctx.lineWidth = lineWidth;
    ctx.stroke(bottom);
  }

  // 더미와 같은 색이라 앞에 그려도 밑이 파묻힌 것처럼 이어져 보인다
  ctx.globalCompositeOperation = 'source-over';
  ctx.globalAlpha = 1;
  for (const ball of balls) drawBall(ctx, ball, look, gaze);

  // 눈가루는 뒤에 그린다. 눈덩이 위에 겹치면 얼룩처럼 보인다. 눈사람 조각은 잘 보이게 앞에 그린다
  ctx.globalCompositeOperation = 'destination-over';
  for (const crumb of pile.crumbs) {
    if (crumb.kind === 'snow') drawCrumb(ctx, crumb, look);
  }
  ctx.globalCompositeOperation = 'source-over';
  for (const crumb of pile.crumbs) {
    if (crumb.kind !== 'snow') drawCrumb(ctx, crumb, look);
  }
  ctx.globalAlpha = 1;
};

/**
 * 더미 캔버스 밖으로 나간 눈덩이를 그리는 화면 크기의 캔버스.
 * 들고 다니거나, 던지거나, 판 옆으로 떨어질 때만 만들고 다 떨어지면 치운다
 */
const createSky = (dpr: number) => {
  let sky: HTMLCanvasElement | null = null;
  const clear = () => {
    sky?.remove();
    sky = null;
  };
  const show = (
    balls: readonly Ball[],
    /** 더미 좌표의 원점이 화면에서 있는 자리 */
    originX: number,
    originY: number,
    look: Look,
    gaze: number | null,
  ) => {
    if (balls.length === 0) return clear();
    if (!sky) {
      sky = document.createElement('canvas');
      sky.setAttribute('aria-hidden', 'true');
      sky.style.cssText =
        'position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;z-index:40';
      document.body.append(sky);
    }
    const width = Math.round(sky.clientWidth * dpr);
    const height = Math.round(sky.clientHeight * dpr);
    if (sky.width !== width || sky.height !== height) {
      sky.width = width;
      sky.height = height;
    }
    const ctx = sky.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, width, height);
    ctx.setTransform(dpr, 0, 0, dpr, originX * dpr, originY * dpr);
    for (const ball of balls) drawBall(ctx, ball, look, gaze);
  };
  return { show, clear };
};

/** SnowCap이 겨울에만 불러오는 본체. 쌓인 눈을 그리고 커서 입력을 잇는다 */
export const SnowCapCanvas = () => {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    // 움직임 줄이기를 켠 사람에게는 다 쌓인 모습만 보인다
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    // 손가락으로는 눈덩이를 집을 수 없어서 눈사람만 보인다
    const canGrab =
      !still && window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    const dpr = Math.min(window.devicePixelRatio, 2);

    let pile: SnowPile | null = null;
    let look: Look | null = null;
    /** 캔버스 왼쪽 끝에서 더미까지의 폭 */
    let side = 0;
    /** 커서가 마지막으로 있던 자리(더미 좌표) */
    let pointer: { x: number; y: number; time: number } | null = null;
    const sky = createSky(dpr);
    /** 더미 캔버스 밖에 있어 화면 캔버스에 그려야 하는 눈덩이인지 */
    const isAway = (ball: Ball) => {
      if (!pile) return false;
      const reach = ball.r * (ball.head ? 1.4 : 1.05);
      const top = ball.head ? headOffset(ball) + ball.head : ball.r;
      return (
        ball === pile.held ||
        ball.lost ||
        ball.x - reach < -side ||
        ball.x + reach > pile.width + side ||
        ball.y + top > ABOVE ||
        ball.y - reach < -BELOW
      );
    };
    const redraw = () => {
      if (!pile || !look) return;
      const gaze = pointer?.x ?? null;
      const away = pile.balls.filter(isAway);
      const near = pile.balls.filter((ball) => !away.includes(ball));
      draw(ctx, dpr, side, pile, look, gaze, near);
      const rect = canvas.getBoundingClientRect();
      sky.show(away, rect.left + side, rect.top + ABOVE, look, gaze);
    };
    const resizeObserver = new ResizeObserver(() => {
      const host = canvas.parentElement?.clientWidth ?? 0;
      side = (canvas.clientWidth - host) / 2 - OVERHANG;
      const width = host + OVERHANG * 2;
      if (host <= 0) return;
      canvas.width = Math.round(canvas.clientWidth * dpr);
      canvas.height = Math.round(canvas.clientHeight * dpr);
      if (pile?.width !== width) {
        pile = createSnowPile(width, { full: still, loose: canGrab });
        look = createLook(canvas, width, dpr);
      }
      redraw();
    });
    resizeObserver.observe(canvas);
    // 테마가 바뀌면 html의 class가 바뀐다
    const themeObserver = new MutationObserver(() => {
      if (pile) look = createLook(canvas, pile.width, dpr);
      redraw();
    });
    themeObserver.observe(document.documentElement, {
      attributeFilter: ['class'],
    });
    const stopObserving = () => {
      resizeObserver.disconnect();
      themeObserver.disconnect();
    };
    if (still) return stopObserving;

    let onScreen = true;
    const screenObserver = new IntersectionObserver(([entry]) => {
      onScreen = entry.isIntersecting;
    });
    screenObserver.observe(canvas);

    let active = false;
    const locate = (event: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      return {
        x: event.clientX - rect.left - side,
        y: rect.top + ABOVE - event.clientY,
        time: event.timeStamp,
      };
    };
    // 캔버스는 밑의 링크를 막지 않게 평소에는 pointer-events가 없다. 그래서 창에서 듣고,
    // 집을 수 있는 눈덩이 위에 있을 때만 캔버스가 직접 받는다
    const updateCursor = (event: PointerEvent) => {
      // 눈덩이가 판 위쪽 메뉴에 겹치면 메뉴를 누르는 것이 먼저다
      const overLink = () =>
        document
          .elementsFromPoint(event.clientX, event.clientY)
          .some(
            (element) =>
              element.closest('a, button') &&
              !canvas.parentElement?.contains(element),
          );
      const grabbable =
        pile &&
        pointer &&
        (pile.held !== null ||
          (pile.ballAt(pointer.x, pointer.y) !== undefined && !overLink()));
      canvas.style.pointerEvents = grabbable ? 'auto' : 'none';
      canvas.style.cursor = pile?.held ? 'grabbing' : 'grab';
    };
    const onMove = (event: PointerEvent) => {
      // 손가락은 스크롤하는 것이라 밀지 않는다
      if (!pile || event.pointerType === 'touch') return;
      const to = locate(event);
      const near =
        to.x > -80 && to.x < pile.width + 80 && to.y > -40 && to.y < ABOVE;
      if (!near && !pile.held) {
        pointer = null;
        updateCursor(event);
        return;
      }
      const from = pointer && to.time - pointer.time < 200 ? pointer : null;
      const seconds = from ? (to.time - from.time) / 1000 : 1;
      if (pile.held) {
        pile.drag(to.x, to.y);
      } else {
        pile.brush(from?.x ?? to.x, from?.y ?? to.y, to.x, to.y, seconds);
      }
      pointer = to;
      active = true;
      updateCursor(event);
    };
    const onDown = (event: PointerEvent) => {
      if (event.button !== 0 || !pile) return;
      const at = locate(event);
      if (!pile.grab(at.x, at.y)) return;
      // 글자가 선택되지 않게 하고, 캔버스 밖으로 나가도 계속 따라오게 한다
      event.preventDefault();
      canvas.setPointerCapture(event.pointerId);
      pointer = at;
      active = true;
      updateCursor(event);
    };
    const onUp = (event: PointerEvent) => {
      pile?.release();
      active = true;
      updateCursor(event);
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    canvas.addEventListener('pointerdown', onDown);
    canvas.addEventListener('pointerup', onUp);
    canvas.addEventListener('pointercancel', onUp);

    let last = performance.now();
    let frame = 0;
    const tick = (now: number) => {
      frame = requestAnimationFrame(tick);
      // 판이 화면 밖이어도 떨어지고 있는 눈덩이는 끝까지 움직인다
      if (!pile || (!onScreen && !active) || (!active && now - last < IDLE_MS))
        return;
      // 탭이 가려졌다 돌아왔을 때 한 번에 크게 뛰지 않게 막는다
      let rest = Math.min(Math.max(now - last, 0) / 1000, 0.15);
      last = now;
      active = false;
      const bottom =
        canvas.getBoundingClientRect().top + ABOVE - window.innerHeight;
      // 눈덩이가 튀지 않게 잘게 나눠 계산한다
      while (rest > 0) {
        active = pile.step(Math.min(rest, 1 / 60), bottom) || active;
        rest -= 1 / 60;
      }
      redraw();
    };
    frame = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(frame);
      sky.clear();
      window.removeEventListener('pointermove', onMove);
      canvas.removeEventListener('pointerdown', onDown);
      canvas.removeEventListener('pointerup', onUp);
      canvas.removeEventListener('pointercancel', onUp);
      screenObserver.disconnect();
      stopObserving();
    };
  }, []);

  return (
    <canvas
      ref={ref}
      aria-hidden
      style={{
        top: -ABOVE,
        left: `calc(-1 * ${SIDE})`,
        width: `calc(100% + 2 * ${SIDE})`,
        height: ABOVE + BELOW,
      }}
      className="pointer-events-none absolute max-w-none select-none"
    />
  );
};
