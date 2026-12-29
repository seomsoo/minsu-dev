'use client';

import { useState } from 'react';
import { m } from 'motion/react';
import {
  Box,
  RequestMark,
  ResponseMark,
  Wire,
  type Point,
} from './DiagramParts';

type PageId = 'local' | 'blog';
type Switches = { wifi: boolean; server: boolean };

type Page = {
  address: string;
  /** 열렸을 때 브라우저 칸에 보이는 글자 */
  screen: string;
  from: Point;
  to: Point;
  /** 요청이 막히는 자리. 막히지 않으면 null */
  blockedAt: (on: Switches) => Point | null;
  result: (on: Switches) => string;
};

/** 그림 좌표는 아래 svg의 viewBox(360×200) 기준이다 */
const pages: Record<PageId, Page> = {
  local: {
    address: '127.0.0.1:8765',
    screen: 'hello',
    from: { x: 99, y: 80 },
    to: { x: 99, y: 132 },
    blockedAt: (on) => (on.server ? null : { x: 99, y: 132 }),
    result: (on) => {
      if (!on.server) return '안 열린다. 서버를 꺼서 답해 줄 데가 없다.';
      return on.wifi
        ? '열린다. 내 컴퓨터 안에서만 왔다 갔다 한다.'
        : '와이파이를 꺼도 열린다. 어차피 내 컴퓨터 안이라 밖으로 나갈 일이 없다.';
    },
  },
  blog: {
    address: 'seominsu.dev',
    screen: '내 블로그',
    from: { x: 174, y: 58 },
    to: { x: 254, y: 58 },
    blockedAt: (on) => (on.wifi ? null : { x: 190, y: 58 }),
    result: (on) => {
      if (!on.wifi) return '안 열린다. 와이파이를 꺼서 밖으로 나갈 수가 없다.';
      return on.server
        ? '열린다. 인터넷을 타고 블로그 서버까지 갔다 왔다.'
        : '내 서버를 꺼도 블로그는 열린다. 블로그 서버는 따로 있다.';
    },
  },
};

const pageIds = Object.keys(pages) as PageId[];

/** id는 같은 페이지를 다시 열 때 움직임을 처음부터 시작하게 한다 */
type Visit = {
  id: number;
  page: PageId;
  phase: 'request' | 'response' | 'done';
};

export const RequestPath = () => {
  const [on, setOn] = useState<Switches>({ wifi: true, server: true });
  const [visit, setVisit] = useState<Visit | null>(null);

  const page = visit && pages[visit.page];
  const blocked = page ? page.blockedAt(on) : null;
  const done = visit?.phase === 'done';

  const toggle = (key: keyof Switches) => {
    setOn((prev) => ({ ...prev, [key]: !prev[key] }));
    setVisit(null);
  };

  const open = (next: PageId) => {
    const reduced = window.matchMedia(
      '(prefers-reduced-motion: reduce)',
    ).matches;
    setVisit((prev) => ({
      id: (prev?.id ?? 0) + 1,
      page: next,
      phase: reduced ? 'done' : 'request',
    }));
  };

  const arrive = () =>
    setVisit(
      (prev) =>
        prev && {
          ...prev,
          phase: prev.phase === 'request' && !blocked ? 'response' : 'done',
        },
    );

  let screen = '빈 화면';
  let message = '와이파이나 서버를 끄고 열어 보자. 어떤 게 열릴까?';
  if (page && !done) {
    screen = '여는 중';
    message = visit.phase === 'request' ? '요청 보내는 중' : '페이지 받는 중';
  } else if (page) {
    screen = blocked ? '연결할 수 없음' : page.screen;
    message = page.result(on);
  }

  const start = visit?.phase === 'response' ? page?.to : page?.from;
  const end = visit?.phase === 'response' ? page?.from : (blocked ?? page?.to);

  return (
    <div className="not-prose border-border mx-auto my-8 max-w-md overflow-hidden rounded-lg border font-sans select-none">
      <div className="border-border grid grid-cols-2 border-b p-2">
        <Switch
          label="와이파이"
          checked={on.wifi}
          onClick={() => toggle('wifi')}
        />
        <Switch
          label="서버"
          checked={on.server}
          onClick={() => toggle('server')}
        />
      </div>

      <svg
        viewBox="0 0 360 200"
        role="img"
        aria-label={`내 컴퓨터 안에 브라우저와 서버가 있고, 블로그 서버는 인터넷 건너편에 있다. 와이파이 ${on.wifi ? '켜짐' : '꺼짐'}, 서버 ${on.server ? '켜짐' : '꺼짐'}.`}
        className="block w-full px-2 py-3"
      >
        <rect
          x="8"
          y="8"
          width="182"
          height="184"
          rx="6"
          className="stroke-text-secondary fill-none opacity-50"
        />
        <text x="24" y="26" className="fill-text-secondary text-[11.5px]">
          내 컴퓨터
        </text>

        <Wire from={pages.local.from} to={pages.local.to} on={on.server} />
        <Wire from={pages.blog.from} to={pages.blog.to} on={on.wifi} />
        <text
          x="222"
          y="48"
          textAnchor="middle"
          className="fill-text-secondary text-[11.5px]"
        >
          인터넷
        </text>

        <Box x={24} y={36} width={150} name="브라우저" detail={screen} />
        <Box
          x={24}
          y={132}
          width={150}
          name={on.server ? '서버' : '서버 (꺼짐)'}
          detail={pages.local.address}
          off={!on.server}
        />
        <Box
          x={254}
          y={36}
          width={98}
          name="블로그 서버"
          detail={pages.blog.address}
        />

        {visit && !done && start && end && (
          <m.g
            key={`${visit.id}-${visit.phase}`}
            initial={start}
            animate={end}
            transition={{ duration: 0.8, ease: 'easeInOut' }}
            onAnimationComplete={arrive}
          >
            {visit.phase === 'request' ? <RequestMark /> : <ResponseMark />}
          </m.g>
        )}
        {done && blocked && (
          <g transform={`translate(${blocked.x} ${blocked.y})`}>
            <circle r="8" className="fill-background" />
            <path
              d="M-4.5 -4.5 4.5 4.5M4.5 -4.5-4.5 4.5"
              className="stroke-text-primary"
              strokeWidth="2"
            />
          </g>
        )}
      </svg>

      <p
        aria-live="polite"
        className="text-text-primary min-h-16 px-4 pb-4 text-center text-sm leading-relaxed break-keep"
      >
        {message}
      </p>

      <div className="border-border divide-border grid grid-cols-2 divide-x border-t">
        {pageIds.map((id) => (
          <button
            key={id}
            type="button"
            onClick={() => open(id)}
            className={`focus-visible:outline-text-primary min-h-11 cursor-pointer px-2 text-xs transition-colors focus-visible:outline-2 focus-visible:-outline-offset-2 ${
              visit?.page === id
                ? 'text-text-primary font-semibold'
                : 'text-text-secondary hover:text-text-primary'
            }`}
          >
            <span className="font-mono">{pages[id].address}</span> 열기
          </button>
        ))}
      </div>
    </div>
  );
};

const Switch = ({
  label,
  checked,
  onClick,
}: {
  label: string;
  checked: boolean;
  onClick: () => void;
}) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    onClick={onClick}
    className="text-text-primary focus-visible:outline-text-primary flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded text-xs focus-visible:outline-2"
  >
    <span>{label}</span>
    <span
      aria-hidden
      className={`flex h-4 w-7 items-center rounded-full border px-0.5 transition-colors ${
        checked
          ? 'border-text-primary bg-text-primary'
          : 'border-text-secondary'
      }`}
    >
      <span
        className={`size-2.5 rounded-full transition-transform motion-reduce:transition-none ${
          checked ? 'bg-background translate-x-3' : 'bg-text-secondary'
        }`}
      />
    </span>
    <span aria-hidden className="text-text-secondary w-8 text-left">
      {checked ? '켜짐' : '꺼짐'}
    </span>
  </button>
);
