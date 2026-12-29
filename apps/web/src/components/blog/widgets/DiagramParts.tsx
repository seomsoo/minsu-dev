/** 0단계 글의 브라우저·서버 그림에서 같이 쓰는 조각 */

export type Point = { x: number; y: number };

export const Box = ({
  x,
  y,
  width,
  name,
  detail,
  off = false,
}: Point & { width: number; name: string; detail: string; off?: boolean }) => (
  <g className={off ? 'opacity-60' : undefined}>
    <rect
      x={x}
      y={y}
      width={width}
      height="44"
      rx="4"
      strokeDasharray={off ? '4 4' : undefined}
      className="fill-background stroke-text-primary"
    />
    <text
      x={x + width / 2}
      y={y + 19}
      textAnchor="middle"
      className="fill-text-primary text-[13px]"
    >
      {name}
    </text>
    <text
      x={x + width / 2}
      y={y + 34}
      textAnchor="middle"
      className="fill-text-secondary text-[11.5px]"
    >
      {detail}
    </text>
  </g>
);

export const Wire = ({
  from,
  to,
  on,
}: {
  from: Point;
  to: Point;
  on: boolean;
}) => (
  <line
    x1={from.x}
    y1={from.y}
    x2={to.x}
    y2={to.y}
    strokeDasharray={on ? undefined : '3 5'}
    className="stroke-text-secondary"
  />
);

/** 요청은 동그라미, 응답은 종이 모양으로 구분한다 */
export const RequestMark = () => <circle r="5" className="fill-text-primary" />;

export const ResponseMark = () => (
  <g className="stroke-text-primary">
    <rect
      x="-5"
      y="-6.5"
      width="10"
      height="13"
      rx="1"
      className="fill-background"
    />
    <path d="M-2.5 -2.5h5M-2.5 0.5h5M-2.5 3.5h3" />
  </g>
);
