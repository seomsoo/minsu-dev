/**
 * 네모난 요소의 윗변에 쌓이는 눈 더미. 자리(칸)마다 눈 높이를 저장해 두고,
 * 눈이 조금씩 쌓이고, 커서로 밀면 눈덩이 하나가 앞의 눈을 먹으며 커지고 지나간 자리에 눈길이 남는다.
 * 눈덩이는 집어서 옮길 수 있고, 다른 눈덩이 위에 올리면 눈사람이 된다.
 * 좌표는 px이고 x는 더미의 왼쪽 끝, y는 윗변에서 위로 잰다. 화면에 그리는 일은 SnowCap이 한다.
 */

/** 높이를 저장하는 칸의 폭 */
export const CELL = 2;
/** 처음에 쌓여 있는 양(다 쌓였을 때를 1로) */
const START = 0.18;
/** 쌓이는 데 걸리는 시간(초). 이만큼 지나면 남은 양의 63%가 찬다 */
const FILL_SECONDS = 40;
/** 이보다 가파르면 무너져 내린다 (높이/폭) */
const REPOSE = 0.9;
/** 뾰족한 곳이 둥글어지는 빠르기(px²/s) */
const SOFTEN = 14;
/** 커서가 눈을 파는 반지름 */
const BRUSH = 10;
/** 밀 때 커서와 눈덩이 가장자리 사이의 틈. 거의 붙어 있어야 손으로 미는 것처럼 보인다 */
const GAP = 2;
/** 지나간 자리에 남는 눈의 두께와, 그 위에 군데군데 남는 덩어리의 높이 */
const TRAIL = 2.5;
const TRAIL_BUMP = 5;

/** 눈사람을 처음부터 놓아 두는 더미의 최소 폭 */
const WIDE = 700;

const MAX_BALLS = 5;
const MIN_RADIUS = 5;
/** 다 큰 눈덩이의 반지름 */
const MAX_RADIUS = 21;
/** 파낸 눈이 눈덩이에 붙는 비율(뭉치면서 부피가 준다)과, 앞으로 밀려 쌓이는 비율 */
const PACK = 0.4;
const PLOW = 0.45;
/** 멈춘 눈덩이가 더미에 녹아들기 시작하는 시간(초) */
const REST_SECONDS = 60;
const GRAVITY = 1100;
/** 구를 때 느려지는 정도. 일정하게 줄어드는 몫(px/s²)이 있어야 스르르 멈춘다 */
const ROLL_FRICTION = 130;
const ROLL_DRAG = 0.9;
/** 던질 때의 최고 속도(px/s) */
const MAX_THROW = 1100;
/** 눈사람이 부서지는 충격(px/s). 80px쯤 위에서 떨어뜨리거나, 눈덩이를 던져 맞히면 부서진다 */
const BREAK_FALL = 420;
const BREAK_HIT = 170;
/** 윗변 위로, 아래로 더미 캔버스가 차지하는 높이 */
export const ABOVE = 150;
export const BELOW = 44;
/** 눈사람 머리의 크기(몸통을 1로)와, 몸통 가운데에서 머리 가운데까지의 높이 */
const HEAD = 0.76;
export const headOffset = (ball: Ball) => ball.r * 0.86 + ball.head * 0.78;

const clamp01 = (v: number) => Math.min(Math.max(v, 0), 1);
const smooth = (v: number) => v * v * (3 - 2 * v);
/** 1초에 rate번꼴로 다가갈 때 dt초 동안 좁힐 비율. 화면 주사율과 상관없이 같은 빠르기다 */
const ease = (rate: number, dt: number) => 1 - Math.exp(-rate * dt);
const random = (min: number, max: number) => min + Math.random() * (max - min);

/** 자리마다 정해진 0~1 값. 다시 만들어도 눈 모양이 그대로다 */
const hash = (x: number, y: number) => {
  let h = Math.imul(x, 374761393) + Math.imul(y, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
};

/** 부드럽게 이어지는 노이즈(-1~1) */
export const noise = (x: number, y: number) => {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = smooth(x - ix);
  const fy = smooth(y - iy);
  const top = hash(ix, iy) * (1 - fx) + hash(ix + 1, iy) * fx;
  const bottom = hash(ix, iy + 1) * (1 - fx) + hash(ix + 1, iy + 1) * fx;
  return (top * (1 - fy) + bottom * fy) * 2 - 1;
};

export type Ball = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  /** 눈을 더 붙여도 이보다 커지지 않는다 */
  max: number;
  angle: number;
  /** 도는 빠르기(rad/s). 공중에서는 땅에서 돌던 대로 계속 돈다 */
  spin: number;
  /** 눈사람이면 머리의 반지름, 그냥 눈덩이면 0 */
  head: number;
  /** 머리가 제자리에서 벗어난 거리. 얹힌 자리에서 스르르 제자리로 간다 */
  headX: number;
  headY: number;
  /** 눈·코·팔이 나타난 정도(0~1) */
  face: number;
  /** 집었다가 놓아서 아직 땅에 닿지 않았다 */
  dropped: boolean;
  /** 판 밖으로 떨어져 받쳐 줄 것이 없다 */
  lost: boolean;
  /** 멈춰 있은 시간(초) */
  rest: number;
  /** 처음부터 놓여 있던 것. 건드리기 전까지는 녹지 않는다 */
  placed: boolean;
};

const isMelting = (ball: Ball) =>
  ball.rest > REST_SECONDS && !ball.head && !ball.placed;

export type Crumb = {
  kind: 'snow' | 'coal' | 'carrot' | 'twig';
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  /** 남은 시간(초) */
  life: number;
};

export type SnowPile = ReturnType<typeof createSnowPile>;

const createBall = (
  ball: Pick<Ball, 'x' | 'y' | 'r' | 'max'> & Partial<Ball>,
): Ball => ({
  vx: 0,
  vy: 0,
  angle: random(0, Math.PI * 2),
  spin: 0,
  head: 0,
  headX: 0,
  headY: 0,
  face: 0,
  dropped: false,
  lost: false,
  rest: 0,
  placed: false,
  ...ball,
});

type PileOptions = {
  /** 처음부터 다 쌓인 모습으로 만든다 */
  full: boolean;
  /** 눈사람 옆에 눈덩이 두 개를 놓아, 쌓으면 눈사람이 되는 것을 짐작하게 한다 */
  loose: boolean;
};

export const createSnowPile = (width: number, { full, loose }: PileOptions) => {
  // 좁은 화면에서는 얇게 쌓이고 굴곡도 촘촘하다
  const scale = Math.min(Math.max(width / 730, 0.55), 1);
  const depth = 26 * scale;
  const maxRadius = MAX_RADIUS * Math.max(scale, 0.75);
  const count = Math.floor(width / CELL) + 1;

  /** 가까운 쪽 끝까지의 거리. 맨 끝 칸이 0이면 눈 끝이 뾰족해져서 조금 띄운다 */
  const sideAt = (x: number) => Math.max(Math.min(x, width - x), 0.8);

  /** 다 쌓였을 때의 높이. 양 끝은 둥글게 내려앉는다 */
  const limit = Float32Array.from({ length: count }, (_, i) => {
    const x = i * CELL;
    const edge = clamp01(sideAt(x) / (depth * 1.2));
    const bumps =
      noise(x / (130 * scale), 1) * 0.3 + noise(x / (47 * scale), 2) * 0.14;
    return depth * Math.sqrt(1 - (1 - edge) ** 2) * (1 + bumps);
  });
  /** 윗변 아래로 흘러내리는 길이. 양 끝은 모서리를 감싸며 더 내려온다 */
  const drip = Float32Array.from({ length: count }, (_, i) => {
    const x = i * CELL;
    const side = sideAt(x);
    const hang =
      5 +
      noise(x / (70 * scale), 4) * 3 +
      noise(x / (26 * scale), 5) * 1.2 +
      (1 - smooth(clamp01(side / (34 * scale)))) * 4 * scale;
    return Math.max(hang, 2) * Math.sqrt(1 - (1 - clamp01(side / 8)) ** 2);
  });
  /** 눈덩이가 지나간 자리에 남는 높이 */
  const trail = limit.map((h, i) =>
    Math.min(
      TRAIL + Math.max(noise((i * CELL) / 19, 7), 0) * TRAIL_BUMP * scale,
      h,
    ),
  );
  const height = limit.map((h) => h * (full ? 1 : START));
  /** 화면에 보이는 높이. 실제 높이를 조금 늦게 따라가서 파이고 쌓이는 것이 부드럽다 */
  const surface = height.slice();
  /** 원래 모양과의 차이. 둥글게 다듬을 때 쓴다 */
  const offset = new Float32Array(count);

  let balls: Ball[] = [];
  let crumbs: Crumb[] = [];
  /** 커서로 밀고 있는 눈덩이 */
  let pushing: Ball | null = null;
  /** 위에서 다가온 커서가 올라가 있는 눈덩이 */
  let hovered: Ball | null = null;
  /** 집어 든 눈덩이와, 커서에서 눈덩이 가운데까지의 거리, 가야 할 자리 */
  let held: {
    ball: Ball;
    dx: number;
    dy: number;
    x: number;
    y: number;
  } | null = null;
  /** 밀었지만 아직 눈덩이가 되지 못한 눈의 양(px²) */
  let carried = 0;

  /** x를 가운데로 양옆 reach칸에 눈을 얹는다. 가운데가 가장 높고, 비율의 합은 1이다 */
  const deposit = (x: number, volume: number, reach = 8) => {
    const center = Math.round(x / CELL);
    for (let k = -reach; k <= reach; k++) {
      const i = center + k;
      if (i < 0 || i >= count) continue;
      const share = (reach + 1 - Math.abs(k)) / (reach + 1) ** 2;
      // 위쪽 글자를 가릴 만큼 높아지지는 않는다
      const roof = Math.max(limit[i] + 8 * scale, height[i]);
      height[i] = Math.min(height[i] + (volume * share) / CELL, roof);
    }
  };

  /**
   * 눈덩이가 놓일 높이. 밑에 깔린 눈의 평균에 얹혀 조금 파묻힌다.
   * 한쪽에 눈 벽이 있어도 벽 위로 튀어 오르지 않고 벽에 박힌 채 있다. 더미 밖이면 받쳐 주는 것이 없다
   */
  const groundAt = (x: number, r: number) => {
    if (x < 0 || x > width) return -Infinity;
    const from = Math.max(Math.ceil((x - r * 0.6) / CELL), 0);
    const to = Math.min(Math.floor((x + r * 0.6) / CELL), count - 1);
    let sum = 0;
    for (let i = from; i <= to; i++) sum += surface[i];
    return sum / Math.max(to - from + 1, 1) + r * 0.82;
  };

  /** 처음에 놓여 있는 것. 크기는 다 큰 눈덩이를 1로 잰다 */
  const place = (x: number, size: number, head = 0) => {
    const r = maxRadius * size;
    balls.push(
      createBall({
        x,
        y: groundAt(x, r),
        r,
        max: maxRadius,
        head: r * head,
        face: head && 1,
        rest: 1,
        placed: true,
      }),
    );
  };
  // 블로그 제목과 메뉴 사이의 빈 곳이다. 좁은 화면은 메뉴가 바로 위에 있어 가리게 되므로 놓지 않는다
  if (width >= WIDE) {
    place(150, 0.8, 0.72);
    if (loose) {
      place(216, 0.66);
      place(251, 0.42);
    }
  }

  /** from~to 사이의 눈을 floorAt 높이까지 파내고, 파낸 양(px²)을 돌려준다 */
  const carve = (
    from: number,
    to: number,
    floorAt: (i: number, x: number) => number,
  ) => {
    let removed = 0;
    const first = Math.max(Math.ceil(from / CELL), 0);
    const last = Math.min(Math.floor(to / CELL), count - 1);
    for (let i = first; i <= last; i++) {
      const floor = Math.max(floorAt(i, i * CELL), trail[i]);
      if (height[i] <= floor) continue;
      removed += (height[i] - floor) * CELL;
      height[i] = floor;
    }
    return removed;
  };

  const addCrumb = (crumb: Omit<Crumb, 'kind'>, kind: Crumb['kind'] = 'snow') =>
    crumbs.push({ kind, ...crumb });

  /** 커서가 (fromX, fromY)에서 (toX, toY)로 seconds초 동안 지나갔다 */
  const brush = (
    fromX: number,
    fromY: number,
    toX: number,
    toY: number,
    seconds: number,
  ) => {
    const dx = toX - fromX;
    const steps = Math.max(Math.ceil(Math.hypot(dx, toY - fromY) / 3), 1);
    const speed = Math.min(Math.abs(dx) / Math.max(seconds, 0.008), 420);
    const sideways = Math.abs(dx) > 0.5;

    for (let s = 1; s <= steps; s++) {
      const x = fromX + (dx * s) / steps;
      const y = fromY + ((toY - fromY) * s) / steps;
      // 윗변보다 한참 아래면 링크를 보러 들어온 것이다
      if (y < -8) continue;
      // 위아래로만 움직이면 양쪽으로 번갈아 밀린다
      const side = sideways ? Math.sign(dx) : Math.random() < 0.5 ? -1 : 1;

      let pushed: Ball | null = null;
      for (const ball of balls) {
        const contact = ball.r + GAP;
        const bx = ball.x - x;
        // 눈 위에 올라앉은 눈덩이도 밑의 눈 속에서 밀면 따라오게 높이 차이는 덜 친다
        const by = Math.min(ball.y - y, contact * 0.6);
        const distance = Math.hypot(bx, by) || 1;
        const overlap = contact - distance;
        if (overlap <= 0) {
          // 조금 앞서간 것은 아직 밀던 것으로 친다
          if (pushing === ball && overlap < -30) pushing = null;
          if (hovered === ball) hovered = null;
          continue;
        }
        // 위에서 다가온 커서는 집으려는 것이라, 벗어날 때까지 밀지 않는다
        if (pushing !== ball && by < -ball.r * 0.4) hovered = ball;
        // 눈사람은 밀리지 않는다
        if (ball.head || ball.lost || hovered === ball) continue;
        ball.rest = 0;
        ball.placed = false;
        if (sideways && bx * side > -ball.r * 0.5) {
          // 옆으로 밀 때는 커서 바로 앞에 둔다. 위로도 밀면 커서가 눈덩이 밑으로 빠져나간다
          const next = x + side * Math.sqrt(contact ** 2 - by * by);
          ball.angle += (next - ball.x) / ball.r;
          ball.x = next;
          // 손을 멈추면 눈에 박혀 거의 그 자리에 선다
          ball.vx = side * Math.min(speed * 0.12, 32);
          if (!pushed || ball.r < pushed.r) pushed = ball;
          pushing = ball;
        } else {
          ball.x += (bx / distance) * overlap;
        }
      }

      if (pushed) {
        // 커서가 눈 속에 있을 때만 치운다. 눈보다 위에서 밀면 눈 위로 굴러가기만 한다
        const front = Math.min(
          Math.max(Math.round((pushed.x + side * pushed.r) / CELL), 0),
          count - 1,
        );
        const dig = smooth(clamp01((height[front] - y + 5) / 8));
        if (dig > 0) {
          const removed = carve(
            Math.min(x - side * BRUSH, pushed.x),
            Math.max(x - side * BRUSH, pushed.x),
            (i) => height[i] + (trail[i] - height[i]) * dig,
          );
          pushed.r = Math.min(
            Math.sqrt(pushed.r ** 2 + (removed * PACK + carried) / Math.PI),
            pushed.max,
          );
          // 나머지는 앞으로 밀려 넓게 쌓인다
          deposit(pushed.x + side * (pushed.r + 60), removed * PLOW, 26);
        }
        carried = 0;
        continue;
      }

      const removed = carve(
        x - BRUSH,
        x + BRUSH,
        (_, cx) => y - Math.sqrt(Math.max(BRUSH ** 2 - (cx - x) ** 2, 0)),
      );
      if (removed === 0) continue;
      carried = Math.min(carried + removed * PACK, 150);
      deposit(x + side * 50, removed * PLOW, 18);
      // 바로 앞에 구르는 눈덩이가 있으면 새로 만들지 않고, 따라잡았을 때 붙인다
      const ahead = balls.some(
        (ball) =>
          !ball.head &&
          (ball.x - x) * side > 0 &&
          Math.abs(ball.x - x) < ball.r + 40,
      );
      if (sideways && !ahead && carried > Math.PI * MIN_RADIUS ** 2) {
        // 너무 많아지면 가장 오래 멈춰 있던 것부터 녹인다
        const loose = balls.filter((ball) => !ball.head);
        if (loose.length >= MAX_BALLS) {
          const oldest = loose.reduce((a, b) => (b.rest > a.rest ? b : a));
          oldest.rest = Math.max(oldest.rest, REST_SECONDS);
          oldest.placed = false;
        }
        const bx = x + side * (GAP + MIN_RADIUS);
        pushing = createBall({
          x: bx,
          y: Math.max(Math.min(groundAt(bx, MIN_RADIUS), y + MIN_RADIUS), 0),
          r: MIN_RADIUS,
          max: maxRadius * random(0.72, 1),
        });
        balls.push(pushing);
        carried = 0;
      }
      if (crumbs.length < 24 && Math.random() < 0.3) {
        addCrumb({
          x: x + side * BRUSH * Math.random(),
          y: y + random(-4, 6),
          vx: side * (speed * 0.2 + random(0, 50)),
          vy: random(40, 130),
          r: random(0.5, 1.3),
          life: random(0.4, 0.9),
        });
      }
    }
  };

  /** (x, y)에 있던 반지름 r의 눈이 부서져 조각이 튄다. vx는 부딪힌 쪽으로 쏠리는 속도다 */
  const burst = (x: number, y: number, r: number, vx: number) => {
    for (let i = 0; i < r * 2; i++) {
      const angle = random(0, Math.PI * 2);
      const distance = Math.sqrt(Math.random()) * r;
      addCrumb({
        x: x + Math.cos(angle) * distance,
        y: y + Math.sin(angle) * distance,
        vx: Math.cos(angle) * random(40, 190) + vx * random(0.2, 0.7),
        vy: random(20, 230),
        r: random(0.8, Math.max(r * 0.26, 1.2)),
        life: random(0.7, 1.3),
      });
    }
  };

  /** 눈덩이나 눈사람이 부서지고, 눈은 그 자리에 쌓인다 */
  const shatter = (ball: Ball, vx = 0) => {
    balls = balls.filter((other) => other !== ball);
    if (held?.ball === ball) held = null;
    deposit(ball.x, Math.PI * (ball.r ** 2 + ball.head ** 2) * 0.4, 14);
    burst(ball.x, ball.y, ball.r, vx);
    if (!ball.head) return;
    const top = ball.y + headOffset(ball);
    burst(ball.x, top, ball.head, vx);
    const parts: Crumb['kind'][] = ['coal', 'coal', 'carrot', 'twig', 'twig'];
    for (const kind of parts) {
      const low = kind === 'twig';
      addCrumb(
        {
          x: ball.x + random(-1, 1) * (low ? ball.r : ball.head * 0.4),
          y: low ? ball.y + ball.r * 0.4 : top,
          vx: random(-110, 110) + vx * 0.5,
          vy: random(120, 260),
          r: low ? ball.r * 0.5 : ball.head * (kind === 'coal' ? 0.12 : 0.4),
          life: random(1.6, 2.2),
        },
        kind,
      );
    }
  };

  /** 놓은 눈덩이가 다른 눈덩이 위에 닿으면 눈사람이 되고, 밑이 더 작으면 밑이 부서진다 */
  const stack = (top: Ball) => {
    if (top.head || Math.abs(top.vx) > 260) return;
    const under = balls.find(
      (ball) =>
        ball !== top &&
        !ball.lost &&
        ball !== held?.ball &&
        Math.abs(top.x - ball.x) < (ball.r + top.r) * 0.8 &&
        top.y > ball.y + ball.r * 0.3 &&
        top.y - ball.y <
          ball.r * 0.86 + top.r * 0.78 + (ball.head ? ball.head * 1.6 : 0),
    );
    if (!under) return;
    if (under.head) {
      // 살살 놓으면 얹은 것만, 세게 떨어지면 눈사람이 부서진다
      shatter(-top.vy > BREAK_HIT * 1.5 ? under : top);
    } else if (top.r > under.r * 1.02) {
      shatter(under);
      top.vy *= 0.4;
    } else {
      under.head = Math.min(top.r, under.r * HEAD);
      under.headX = top.x - under.x;
      under.headY = top.y - under.y - headOffset(under);
      under.face = 0;
      under.vx = 0;
      under.rest = 0;
      balls = balls.filter((ball) => ball !== top);
    }
  };

  /** 집을 수 있는 눈덩이. 밀고 있던 것은 커서가 조금 떨어져 있어도 바로 집힌다 */
  const ballAt = (x: number, y: number) =>
    balls.find(
      (ball) =>
        (y >= 0 || ball.lost) &&
        (Math.hypot(ball.x - x, ball.y - y) < ball.r + 6 ||
          (ball === pushing && Math.abs(ball.x - x) < ball.r + 10) ||
          (ball.head > 0 &&
            Math.hypot(ball.x - x, ball.y + headOffset(ball) - y) <
              ball.head + 4)),
    );

  const grab = (x: number, y: number) => {
    const ball = ballAt(x, y);
    if (!ball) return false;
    held = {
      ball,
      dx: ball.x - x,
      dy: ball.y - y,
      x: ball.x,
      y: ball.y,
    };
    ball.vx = ball.vy = ball.spin = 0;
    ball.lost = ball.dropped = ball.placed = false;
    pushing = hovered = null;
    // 집은 것은 맨 앞에 그린다
    balls = [...balls.filter((other) => other !== ball), ball];
    return true;
  };

  const drag = (x: number, y: number) => {
    if (!held) return;
    held.x = x + held.dx;
    held.y = y + held.dy;
  };

  /** 들고 있던 것을 놓는다. 움직이던 속도 그대로 날아간다 */
  const release = () => {
    if (!held) return;
    const { ball } = held;
    const speed = Math.hypot(ball.vx, ball.vy);
    // 살짝 흔들린 것은 던진 것이 아니다
    const power = speed < 60 ? 0 : Math.min(MAX_THROW / speed, 1);
    ball.vx *= power;
    ball.vy *= power;
    ball.spin = ball.head ? 0 : ball.vx / ball.r / 2;
    ball.rest = 0;
    ball.dropped = true;
    // 윗변보다 아래에서 놓으면 판 앞으로 떨어진다
    ball.lost = ball.y < 0;
    held = null;
  };

  /** 가파른 곳은 무너뜨리고 뾰족한 곳은 둥글린다. 원래 둥글게 만든 양 끝의 기울기는 남긴다 */
  const settle = (dt: number) => {
    const mix = (SOFTEN * dt) / CELL ** 2;
    for (let i = 0; i < count; i++) offset[i] = height[i] - limit[i];
    for (let i = 1; i < count - 1; i++) {
      height[i] += (offset[i - 1] + offset[i + 1] - 2 * offset[i]) * mix;
    }
    for (let pass = 0; pass < 3; pass++) {
      for (let i = 0; i < count - 1; i++) {
        const diff = height[i] - height[i + 1];
        const allowed = Math.max(
          REPOSE * CELL,
          Math.abs(limit[i] - limit[i + 1]) * 1.05,
        );
        const excess = Math.abs(diff) - allowed;
        if (excess <= 0) continue;
        const moved = (excess / 4) * Math.sign(diff);
        height[i] -= moved;
        height[i + 1] += moved;
      }
    }
  };

  /** 떨어진 눈덩이가 눈을 눌러 자국을 내고 눈가루를 튀긴다 */
  const land = (ball: Ball, impact: number) => {
    const power = clamp01(impact / 500);
    const removed = carve(
      ball.x - ball.r,
      ball.x + ball.r,
      (i, x) => height[i] - power * 8 * (1 - ((x - ball.x) / ball.r) ** 2),
    );
    deposit(ball.x - ball.r * 1.5, removed * 0.45);
    deposit(ball.x + ball.r * 1.5, removed * 0.45);
    for (let i = 0; i < power * 14; i++) {
      const side = Math.random() < 0.5 ? -1 : 1;
      addCrumb({
        x: ball.x + side * ball.r * random(0.4, 0.9),
        y: ball.y - ball.r * 0.6,
        vx: side * random(20, 130) + ball.vx * 0.3,
        vy: random(40, 60 + 150 * power),
        r: random(0.6, 1.7),
        life: random(0.4, 0.9),
      });
    }
  };

  /** 판의 모서리에 걸친 눈덩이는 모서리를 타고 돌아 떨어진다 */
  const fallOff = (ball: Ball, dt: number) => {
    const out = ball.x < 0 ? -1 : 1;
    const edge = ball.x < 0 ? 0 : width;
    const nx = ball.x - edge;
    const distance = Math.hypot(nx, ball.y) || 1;
    const contact = ball.r * 0.85;
    if (distance < contact) {
      const ux = nx / distance;
      const uy = ball.y / distance;
      ball.x = edge + ux * contact;
      ball.y = uy * contact;
      const into = ball.vx * ux + ball.vy * uy;
      if (into < 0) {
        ball.vx -= into * ux;
        ball.vy -= into * uy;
      }
      ball.vx += out * 40 * dt;
      ball.spin = (out * Math.hypot(ball.vx, ball.vy)) / ball.r;
    }
    if (ball.y < -2) ball.lost = true;
  };

  const moveBall = (ball: Ball, dt: number) => {
    ball.vy -= GRAVITY * dt;
    ball.x += ball.vx * dt;
    ball.y += ball.vy * dt;

    const ground = ball.lost ? -Infinity : groundAt(ball.x, ball.r);
    if (ground === -Infinity || ball.y > ground) {
      if (ground === -Infinity && !ball.lost) fallOff(ball, dt);
      ball.angle += ball.spin * dt;
      ball.rest = 0;
      return;
    }

    const impact = -ball.vy;
    if (ball.head && impact > BREAK_FALL) {
      shatter(ball, ball.vx);
      return;
    }
    if (impact > 90) land(ball, impact);
    // 세게 떨어지면 살짝 튀고, 눈에 파묻혔다가 스르르 떠오른다
    ball.vy = impact > 200 ? impact * 0.2 : 0;
    ball.dropped = false;
    ball.y += (ground - ball.y) * ease(20, dt);
    ball.y = Math.max(ball.y, ground - ball.r * 0.45);

    const slope =
      (groundAt(ball.x + 4, ball.r) - groundAt(ball.x - 4, ball.r)) / 8;
    // 멈춘 눈덩이는 눈에 달라붙어 웬만한 비탈에서는 미끄러지지 않는다
    const still = Math.abs(ball.vx) < 8;
    if (Number.isFinite(slope) && Math.abs(slope) > (still ? 1.1 : 0.05)) {
      ball.vx -= slope * GRAVITY * 0.22 * dt;
    }
    const friction = (ball.head ? 5 : 1) * ROLL_FRICTION * dt;
    ball.vx *= Math.exp(-ROLL_DRAG * dt);
    ball.vx -= Math.sign(ball.vx) * Math.min(friction, Math.abs(ball.vx));
    ball.spin = ball.vx / ball.r;
    ball.angle += ball.spin * dt;
    ball.rest = Math.abs(ball.vx) < 5 ? ball.rest + dt : 0;

    // 오래 멈춰 있으면 쌓이는 눈에 묻히듯 더미로 돌아간다
    if (isMelting(ball)) {
      const next = ball.r - 1.5 * dt;
      deposit(ball.x, Math.PI * (ball.r ** 2 - next ** 2));
      ball.r = next;
    }
  };

  /** 눈덩이가 눈사람의 몸통이나 머리를 세게 맞혔으면 눈사람을 부순다 */
  const smash = (ball: Ball, man: Ball) => {
    if (ball === pushing || ball.head || !man.head) return false;
    const speed = Math.hypot(ball.vx, ball.vy);
    // 들고 있는 것으로 치려면 더 빨라야 한다. 옆에 내려놓다가 부서지지 않게
    if (speed < (ball === held?.ball ? 380 : BREAK_HIT)) return false;
    const touches =
      Math.hypot(ball.x - man.x, ball.y - man.y) < ball.r + man.r ||
      Math.hypot(ball.x - man.x, ball.y - man.y - headOffset(man)) <
        ball.r + man.head;
    if (!touches) return false;
    shatter(man, ball.vx);
    ball.vx *= 0.45;
    ball.vy *= 0.5;
    return true;
  };

  const collide = () => {
    const all = balls;
    for (let a = 0; a < all.length; a++) {
      for (let b = a + 1; b < all.length; b++) {
        const p = all[a];
        const q = all[b];
        if (!balls.includes(p) || !balls.includes(q)) continue;
        if (p.lost || q.lost || smash(p, q) || smash(q, p)) continue;
        if (p === held?.ball || q === held?.ball) continue;
        const dx = q.x - p.x;
        const dy = q.y - p.y;
        const distance = Math.hypot(dx, dy) || 1;
        // 눈이라 조금은 서로 파고든다
        const overlap = (p.r + q.r) * 0.92 - distance;
        if (overlap <= 0) continue;
        const nx = dx / distance;
        const ny = dy / distance;
        // 큰 것이 덜 밀린다. 눈사람은 제자리에 있고 눈덩이만 밀려난다
        const mp = p.head ? Infinity : p.r ** 2;
        const mq = q.head ? Infinity : q.r ** 2;
        const share =
          mp === mq
            ? 0.5
            : mp === Infinity
              ? 0
              : mq === Infinity
                ? 1
                : mq / (mp + mq);
        // 한 번에 떼어 놓으면 튀어 보여서 몇 프레임에 나눠 민다
        const push = overlap * 0.35;
        p.x -= nx * push * share;
        p.y -= ny * push * share;
        q.x += nx * push * (1 - share);
        q.y += ny * push * (1 - share);
        const closing = (q.vx - p.vx) * nx + (q.vy - p.vy) * ny;
        if (closing >= 0) continue;
        const bounce = -closing * 1.15;
        p.vx -= nx * bounce * share;
        p.vy -= ny * bounce * share;
        q.vx += nx * bounce * (1 - share);
        q.vy += ny * bounce * (1 - share);
      }
    }
  };

  const moveCrumbs = (dt: number) => {
    for (const crumb of crumbs) {
      crumb.vy -= GRAVITY * 0.55 * dt;
      crumb.x += crumb.vx * dt;
      crumb.y += crumb.vy * dt;
      crumb.life -= dt;
      // 눈 위에 떨어지면 조금 튀다가 멈춘다
      const i = Math.round(crumb.x / CELL);
      if (i < 0 || i >= count || crumb.vy > 0) continue;
      const floor = surface[i] + crumb.r * 0.5;
      if (crumb.y > floor || crumb.y < floor - 14) continue;
      crumb.y = floor;
      crumb.vy *= -0.25;
      crumb.vx *= 0.55;
    }
    crumbs = crumbs.filter((crumb) => crumb.life > 0);
  };

  /**
   * dt초만큼 진행한다. 구르거나 날리는 것이 있으면 true.
   * bottom은 화면 아래 끝의 y이고, 이보다 떨어진 눈덩이는 없앤다
   */
  const step = (dt: number, bottom = -500) => {
    for (let i = 0; i < count; i++) {
      height[i] += (limit[i] - height[i]) * Math.min(dt / FILL_SECONDS, 1);
    }
    settle(dt);
    let moving = 0;
    const follow = ease(24, dt);
    for (let i = 0; i < count; i++) {
      const gap = height[i] - surface[i];
      surface[i] += gap * follow;
      moving = Math.max(moving, Math.abs(gap));
    }

    for (const ball of balls) {
      if (ball !== held?.ball) {
        moveBall(ball, dt);
      } else {
        // 커서를 살짝 늦게 따라가고, 이때의 속도가 던지는 속도가 된다
        const pull = ease(30, dt);
        const mx = (held.x - ball.x) * pull;
        const my = (held.y - ball.y) * pull;
        ball.x += mx;
        ball.y += my;
        const keep = ease(18, dt);
        ball.vx += (mx / dt - ball.vx) * keep;
        ball.vy += (my / dt - ball.vy) * keep;
      }
      if (ball.head) {
        const settleHead = 1 - ease(14, dt);
        ball.headX *= settleHead;
        ball.headY *= settleHead;
        ball.face = Math.min(ball.face + dt / 0.35, 1);
      }
    }
    const falling = balls.find((ball) => ball.dropped && !ball.lost);
    if (falling) stack(falling);
    collide();
    balls = balls.filter(
      (ball) => ball === held?.ball || (ball.r > 3 && ball.y > bottom - 60),
    );
    moveCrumbs(dt);
    return (
      held !== null ||
      moving > 0.15 ||
      crumbs.length > 0 ||
      balls.some((ball) => ball.rest < 0.5 || isMelting(ball))
    );
  };

  return {
    width,
    surface,
    brush,
    ballAt,
    grab,
    drag,
    release,
    step,
    /** 집어 든 눈덩이 */
    get held() {
      return held?.ball ?? null;
    },
    /** i번째 칸에서 윗변 아래로 내려온 길이. 눈이 얇으면 덜 흘러내린다 */
    dripAt: (i: number) =>
      Math.min(drip[i], 1.5) +
      Math.max(drip[i] - 1.5, 0) * smooth(clamp01(surface[i] / (depth * 0.7))),
    get balls() {
      return balls;
    },
    get crumbs() {
      return crumbs;
    },
  };
};
