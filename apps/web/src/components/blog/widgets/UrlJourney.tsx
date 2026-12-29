'use client';

import { useEffect, useState } from 'react';
import { m } from 'motion/react';
import { Box, RequestMark, ResponseMark, Wire } from './DiagramParts';

type Step = {
  /** 아래 줄에서 누르는 이름 */
  name: string;
  to: 'dns' | 'server';
  /** 브라우저가 보내는 말. 앞 단계에서 이미 달라고 했으면 비운다 */
  ask?: string;
  reply: string;
};

const steps: Step[] = [
  {
    name: '주소 찾기',
    to: 'dns',
    ask: 'seominsu.dev 어디야?',
    reply: '76.76.21.21',
  },
  { name: '연결', to: 'server', ask: '연결할 수 있어?', reply: '연결됨' },
  { name: 'HTML', to: 'server', ask: '페이지 줘', reply: 'HTML' },
  { name: 'CSS', to: 'server', ask: 'CSS, JS, 사진도 줘', reply: 'CSS' },
  { name: 'JS, 사진', to: 'server', reply: 'JS, 사진' },
];

const [FIND, CONNECT, HTML, CSS, REST] = steps.keys();

/** 그림 좌표는 아래 svg의 viewBox(360×200) 기준이다 */
const LEFT = 124;
const RIGHT = 272;
const wireY = { dns: 48, server: 150 };

type Phase = 'ask' | 'reply' | 'done';

export const UrlJourney = () => {
  /** -1은 아직 엔터를 누르지 않은 상태 */
  const [cur, setCur] = useState(-1);
  const [phase, setPhase] = useState<Phase>('done');
  const [playing, setPlaying] = useState(false);

  const show = (next: number) => {
    const reduced = window.matchMedia(
      '(prefers-reduced-motion: reduce)',
    ).matches;
    setCur(next);
    if (reduced) setPhase('done');
    else setPhase(steps[next].ask ? 'ask' : 'reply');
  };

  const togglePlay = () => {
    setPlaying(!playing);
    if (!playing) show(cur === REST ? FIND : cur + 1);
  };

  useEffect(() => {
    if (!playing || phase !== 'done') return;
    const timer = setTimeout(() => {
      if (cur === REST) setPlaying(false);
      else show(cur + 1);
    }, 900);
    return () => clearTimeout(timer);
  }, [playing, phase, cur]);

  const step = steps[cur];
  const y = step ? wireY[step.to] : 0;
  const has = (index: number) =>
    cur > index || (cur === index && phase === 'done');

  let playLabel = '엔터';
  if (playing) playLabel = '멈춤';
  else if (cur === REST) playLabel = '다시';
  else if (cur >= 0) playLabel = '이어서';

  return (
    <div className="not-prose border-border mx-auto my-8 max-w-md overflow-hidden rounded-lg border font-sans select-none">
      <div className="border-border flex items-center gap-2 border-b p-2">
        <span className="border-border text-text-primary flex min-h-11 flex-1 items-center rounded-md border px-3 font-mono text-sm">
          seominsu.dev
        </span>
        <button
          type="button"
          onClick={togglePlay}
          className="bg-text-primary text-background focus-visible:outline-text-primary min-h-11 w-20 cursor-pointer rounded-md text-sm focus-visible:outline-2 focus-visible:outline-offset-2"
        >
          {playLabel}
        </button>
      </div>

      <svg
        viewBox="0 0 360 200"
        role="img"
        aria-label="왼쪽에 브라우저, 오른쪽에 DNS와 서버가 있다."
        className="block w-full px-2"
      >
        <Wire
          from={{ x: LEFT, y: wireY.dns }}
          to={{ x: RIGHT, y: wireY.dns }}
          on
        />
        <Wire
          from={{ x: LEFT, y: wireY.server }}
          to={{ x: RIGHT, y: wireY.server }}
          on={has(CONNECT)}
        />

        <rect
          x="4"
          y="16"
          width="120"
          height="168"
          rx="4"
          className="fill-background stroke-text-primary"
        />
        {has(CSS) ? <Page photo={has(REST)} /> : has(HTML) && <HtmlFile />}

        <Box x={272} y={26} width={84} name="DNS" detail="전화번호부" />
        <Box
          x={272}
          y={128}
          width={84}
          name="서버"
          detail={has(FIND) ? '76.76.21.21' : '?'}
        />

        {step && (
          <text
            x={(LEFT + RIGHT) / 2}
            y={y - 12}
            textAnchor="middle"
            className="fill-text-primary text-[12px]"
          >
            {phase === 'ask' ? step.ask : step.reply}
          </text>
        )}
        {step && phase !== 'done' && (
          <m.g
            key={`${cur}-${phase}`}
            initial={{ x: phase === 'ask' ? LEFT : RIGHT, y }}
            animate={{ x: phase === 'ask' ? RIGHT : LEFT, y }}
            transition={{ duration: 1.1, ease: 'easeInOut' }}
            onAnimationComplete={() =>
              setPhase(phase === 'ask' ? 'reply' : 'done')
            }
          >
            {phase === 'ask' ? <RequestMark /> : <ResponseMark />}
          </m.g>
        )}
      </svg>

      <div className="border-border grid grid-cols-5 border-t">
        {steps.map(({ name }, i) => (
          <button
            key={name}
            type="button"
            aria-current={i === cur ? 'step' : undefined}
            onClick={() => {
              setPlaying(false);
              show(i);
            }}
            className={`focus-visible:outline-text-primary min-h-11 cursor-pointer text-xs transition-colors focus-visible:outline-2 focus-visible:-outline-offset-2 ${
              i === cur
                ? 'text-text-primary font-semibold'
                : 'text-text-secondary hover:text-text-primary'
            }`}
          >
            {name}
          </button>
        ))}
      </div>

      <p aria-live="polite" className="sr-only">
        {step &&
          `${step.name}. ${step.ask ? `브라우저: ${step.ask} ` : ''}${step.to === 'dns' ? 'DNS' : '서버'}: ${step.reply}`}
      </p>
    </div>
  );
};

/** HTML만 받아서 아직 그리지 못한 상태 */
const HtmlFile = () => (
  <g transform="translate(24 38)">
    <ResponseMark />
    <text x="13" y="4" className="fill-text-secondary text-[12px]">
      HTML
    </text>
  </g>
);

const CELL = 12.5;

/** CSS를 받으면 글자부터 보이고, 사진 자리는 나중에 채워진다 */
const Page = ({ photo }: { photo: boolean }) => (
  <g>
    <text x="14" y="42" className="fill-text-primary text-[13px] font-semibold">
      내 블로그
    </text>
    <g transform="translate(14 56)">
      {photo &&
        Array.from({ length: 32 }, (_, i) => ({ col: i % 8, row: i >> 3 }))
          .filter(({ col, row }) => (col + row) % 2 === 0)
          .map(({ col, row }) => (
            <rect
              key={`${col}-${row}`}
              x={col * CELL}
              y={row * CELL}
              width={CELL}
              height={CELL}
              className="fill-text-primary"
            />
          ))}
      <rect
        width="100"
        height="50"
        strokeDasharray={photo ? undefined : '3 4'}
        className="stroke-text-secondary fill-none"
      />
    </g>
    <path
      d="M14 126H114M14 140H114M14 154H114M14 168H72"
      className="stroke-text-secondary"
    />
  </g>
);
