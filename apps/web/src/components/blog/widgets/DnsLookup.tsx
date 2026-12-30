'use client';

import { useEffect, useState } from 'react';
import { m, useReducedMotion } from 'motion/react';
import { PAWN } from '@/lib/piece-paths';

/** 그림 좌표는 아래 svg의 viewBox 기준이다 */
const GROUND = 156;

const places = [
  { x: 84, name: '루트 서버', role: '맨 처음 가는 곳', sign: '.dev 서버' },
  { x: 191, name: '.dev 서버', role: '.dev 이름 담당', sign: '클라우드플레어' },
  {
    x: 300,
    name: '클라우드플레어',
    role: '내가 값을 적은 곳',
    sign: '76.76.21.21',
  },
];

const START = -1;
const LAST = places.length - 1;
const HOP = 0.8;

export const DnsLookup = () => {
  /** 폰이 서 있는 곳. 처음에는 다 찾은 모습을 보여 준다 */
  const [at, setAt] = useState(LAST);
  const reduced = useReducedMotion();
  const playing = at < LAST;

  useEffect(() => {
    if (!playing) return;
    const timer = setTimeout(
      () => setAt(at + 1),
      at === START ? 500 : HOP * 1000 + 900,
    );
    return () => clearTimeout(timer);
  }, [playing, at]);

  const still = reduced || at === START;
  const pawnX = at === START ? 14 : places[at].x - 38;

  return (
    <figure className="not-prose mx-auto my-10 max-w-lg font-sans select-none">
      <svg
        viewBox="6 12 350 186"
        role="img"
        aria-label="KT가 루트 서버에 가면 .dev 서버로 가라는 이정표가 있고, .dev 서버에 가면 클라우드플레어로 가라는 이정표가 있다. 클라우드플레어에서 76.76.21.21을 찾는다."
        className="block w-full overflow-visible"
      >
        <path d={`M6 ${GROUND}H356`} className="stroke-text-primary" />

        {places.map(({ x, name, role, sign }, i) => (
          <g key={name} transform={`translate(${x} 0)`}>
            <m.g
              initial={false}
              animate={at >= i ? { opacity: 1, y: 0 } : { opacity: 0, y: 14 }}
              transition={
                still || !playing
                  ? { duration: 0 }
                  : { duration: 0.3, delay: at === i ? HOP : 0 }
              }
            >
              <Sign text={sign} found={i === LAST} />
            </m.g>
            <g className="fill-background stroke-text-primary">
              {i === 0 && <InfoBooth />}
              {i === 1 && <Office />}
              {i === 2 && <CloudHouse />}
            </g>
            <g textAnchor="middle">
              <text
                y={GROUND + 20}
                className="fill-text-primary text-[13.5px] font-semibold"
              >
                {name}
              </text>
              <text
                y={GROUND + 36}
                className="fill-text-secondary text-[11.5px]"
              >
                {role}
              </text>
            </g>
          </g>
        ))}

        <m.g
          initial={false}
          animate={{ x: pawnX, y: still ? 0 : [0, -12, 0, -12, 0] }}
          transition={{ duration: still ? 0 : HOP, ease: 'easeInOut' }}
        >
          <text
            y={GROUND - 33}
            textAnchor="middle"
            className="fill-text-primary text-[12px] font-semibold"
          >
            KT
          </text>
          <path
            d={PAWN}
            transform={`translate(-14.4 ${GROUND - 27.6}) scale(1.2)`}
            className="fill-text-primary"
          />
        </m.g>
      </svg>

      <button
        type="button"
        onClick={() => setAt(playing ? LAST : START)}
        className="text-text-secondary hover:text-text-primary focus-visible:outline-text-primary mx-auto mt-1 flex min-h-11 cursor-pointer items-center rounded px-3 text-sm underline underline-offset-4 transition-colors focus-visible:outline-2"
      >
        {playing ? '그만 보기' : 'KT 따라가 보기'}
      </button>
    </figure>
  );
};

/** 다음 갈 곳이 적힌 이정표. 찾은 주소는 검게 칠한다 */
const Sign = ({ text, found }: { text: string; found: boolean }) => (
  <g>
    <path d={`M0 42V${GROUND}`} className="stroke-text-primary" />
    <path
      d={found ? 'M-46 18H46V42H-46Z' : 'M-48 18H40L50 30L40 42H-48Z'}
      strokeLinejoin="round"
      className={`stroke-text-primary ${found ? 'fill-text-primary' : 'fill-background'}`}
    />
    <text
      x={found ? 0 : -3}
      y="34"
      textAnchor="middle"
      className={`text-[12.5px] font-semibold ${found ? 'fill-background' : 'fill-text-primary'}`}
    >
      {text}
    </text>
  </g>
);

/** 어디로 갈지 알려 주는 안내소 */
const InfoBooth = () => (
  <g strokeLinejoin="round">
    <path d={`M-19 112H19V${GROUND}H-19Z`} />
    <path d="M-25 112L-15 96H15L25 112Z" />
    <path d="M-12 120H12V136H-12ZM-23 136H23" />
    <path d="M0 126V133M0 122.6V123.4" strokeWidth="2" strokeLinecap="round" />
  </g>
);

/** 이름을 많이 맡고 있어서 창문이 많은 건물 */
const Office = () => (
  <g strokeLinejoin="round">
    <path d={`M-20 82H20V${GROUND}H-20Z`} />
    {[90, 104, 118].map((y) =>
      [-14, -4, 6].map((x) => (
        <rect key={`${x}-${y}`} x={x} y={y} width="8" height="8" />
      )),
    )}
    <path d={`M-5 ${GROUND}V136H5V${GROUND}`} />
  </g>
);

/** 지붕에 구름이 있는 집 */
const CloudHouse = () => (
  <g strokeLinejoin="round">
    <path d={`M-22 114H22V${GROUND}H-22Z`} />
    <path d="M-15 114a8 8 0 0 1 0 -16a11 11 0 0 1 20 -5a9 9 0 0 1 11 9a6.5 6.5 0 0 1 0 12Z" />
    <path d={`M-14 122H-4V132H-14ZM4 ${GROUND}V126H15V${GROUND}`} />
  </g>
);
