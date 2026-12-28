'use client';

import { m } from 'motion/react';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import { Component, useCallback, useEffect, useRef, useState } from 'react';
import { preload } from 'react-dom';
import {
  BOARD_MAP_URL,
  MODEL_URLS,
  PIECE_COLOR_URLS,
  PIECE_MAP_URLS,
} from '../chess/constants';
import { POSTER, POSTER_RATIO, POSTER_WIDTH } from '../chess/poster';
import { Snow } from '../ui/Snow';
import { ThemeToggle } from '../ui/ThemeToggle';

const LINKS = [
  { href: '/about', label: 'about' },
  { href: '/blog', label: 'blog' },
];

const loadChess = () => import('../chess/ChessHero');
const ChessHero = dynamic(loadChess, { ssr: false });

/**
 * 3D 코드와 판·말 파일을 한꺼번에 받기 시작한다. 그냥 두면 3D 코드가 다 온 뒤에야 파일을 요청한다.
 * HTML에 preload로 실으면 더 일찍 시작하지만, 첫 JS와 대역폭을 다퉈 타이포가 두 배 넘게 늦어진다.
 * crossOrigin은 three.js 로더가 요청하는 방식과 맞춘 것. 다르면 같은 파일을 두 번 받는다
 */
if (typeof window !== 'undefined') {
  loadChess().catch(() => {}); // 실패는 ChessHero를 그릴 때 드러난다
  for (const url of MODEL_URLS) {
    preload(url, { as: 'fetch', crossOrigin: 'anonymous' });
  }
  for (const url of [BOARD_MAP_URL, ...PIECE_COLOR_URLS, ...PIECE_MAP_URLS]) {
    preload(url, { as: 'image', crossOrigin: 'anonymous' });
  }
}

/** 3D를 못 켜면(WebGL 미지원, 파일을 못 받음) 홈 전체가 에러 화면이 되지 않게 3D만 빼고 포스터를 남긴다 */
class ChessBoundary extends Component<{
  onError: () => void;
  children: React.ReactNode;
}> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    this.props.onError();
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

/** 포스터 위로 3D가 나타나는 시간(ms) */
const SWAP = 400;

export const Hero = ({ nextPageLetters }: { nextPageLetters: string }) => {
  // 대국이 시작되면 거대한 타이포는 배경처럼 흐려지고 판에 시선이 모인다
  const [playing, setPlaying] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  // 3D를 켜는 순간(셰이더 준비 등)에는 화면이 잠깐 멈춘다. 타이포가 다 나온 뒤에 켜서 끊기지 않게 한다
  const [introDone, setIntroDone] = useState(false);
  // 포스터(판을 캡처한 그림)를 먼저 띄우고, 3D가 그려지면 그 위로 겹쳐 나타나게 해서 바꾼다.
  // 판 아래 줄은 포스터와 함께 서서히 나타난다
  const [posterReady, setPosterReady] = useState(false);
  const [boardReady, setBoardReady] = useState(false);
  /** 3D로 다 바뀌었는지. 그때부터 포스터가 사라지고 판이 기운다 */
  const [live, setLive] = useState(false);
  /** 3D를 못 켰는지. 포스터만 남으니 누를 수 있는 것처럼 보이지 않게 한다 */
  const [failed, setFailed] = useState(false);
  /** 3D로 바뀌기 전에 판을 눌렀는지. 바뀌는 대로 다가간다 */
  const wantsPlay = useRef(false);
  const onBoardReady = useCallback((enter: () => void) => {
    setBoardReady(true);
    window.setTimeout(() => {
      setLive(true);
      if (wantsPlay.current) enter();
    }, SWAP);
  }, []);
  // 포스터를 못 받아도 메뉴는 보여야 한다. 기다리다 띄운다
  useEffect(() => {
    const timer = window.setTimeout(() => setPosterReady(true), 4000);
    return () => window.clearTimeout(timer);
  }, []);
  const captionShown = posterReady || boardReady;
  // 홈에는 한글이 없어 한글 글꼴을 받지 않는다. 그대로 about·blog로 가면 다른 글꼴로 보였다가 바뀌며 깜빡인다
  useEffect(() => {
    if (!introDone) return;
    document.fonts
      .load("1em 'Pretendard Variable'", nextPageLetters)
      .catch(() => {}); // 못 받으면 그 페이지에서 다시 받는다
  }, [introDone, nextPageLetters]);
  const caption = useRef<HTMLDivElement>(null);
  const placeCaption = (top: number) => {
    const el = caption.current;
    if (!el) return;
    el.style.top = `${top}px`;
  };

  return (
    <section
      style={
        {
          '--poster-landscape': POSTER_WIDTH.landscape,
          '--poster-portrait': POSTER_WIDTH.portrait,
        } as React.CSSProperties
      }
      className="[container-type:size] relative h-screen overflow-hidden font-sans [--board-bottom:0.351] [--poster-width:var(--poster-landscape)] portrait:[--board-bottom:0.342] portrait:[--poster-width:var(--poster-portrait)]"
    >
      <div className="absolute top-5 right-3 z-20">
        <ThemeToggle />
      </div>
      <m.div
        className={`relative z-10 flex h-full flex-col justify-between transition-opacity duration-700 ${
          playing ? 'opacity-25' : 'opacity-100'
        }`}
      >
        {/* x 대신 transform을 쓴다. x는 JS가 프레임마다 옮겨서, 3D 코드를 읽느라 JS가 바쁘면 끊긴다 */}
        <m.div
          initial={{ opacity: 0, transform: 'translateX(-50px)' }}
          animate={{ opacity: 1, transform: 'translateX(0px)' }}
          transition={{ duration: 0.8, ease: 'easeOut' }}
        >
          <h1
            style={{ letterSpacing: '-0.1em' }}
            className="text-text-primary -mt-[0.1em] -ml-[0.06em] text-[32vw] leading-none font-extrabold md:text-[17vw]"
          >
            minsu
          </h1>
        </m.div>

        <m.div
          initial={{ opacity: 0, transform: 'translateX(50px)' }}
          animate={{ opacity: 1, transform: 'translateX(0px)' }}
          transition={{ duration: 0.8, delay: 0.2, ease: 'easeOut' }}
          onAnimationComplete={() => setIntroDone(true)}
          className="self-end"
        >
          <span
            style={{ letterSpacing: '-0.1em' }}
            className="text-text-primary mr-3 -mb-[0.14em] block text-[36vw] leading-none font-extrabold md:text-[18vw]"
          >
            seo
          </span>
        </m.div>

        {/* 먼 눈은 타이포 앞, 판 뒤로 내린다. 3D를 켜는 동안 끊기지 않게 다 바뀐 뒤에 시작한다 */}
        {(live || failed) && <Snow layer="back" />}
      </m.div>

      {/* 판은 거대한 타이포 앞, 메뉴 뒤에 놓인다. 포스터 → 3D → 포스터를 누르는 면 순서로 겹친다 */}
      <picture>
        <source media="(orientation: portrait)" srcSet={POSTER.portrait} />
        <img
          data-chess-poster
          // hydration 전에 이미 다 받았으면 onLoad가 불리지 않는다
          ref={(img) => {
            if (img?.complete && img.naturalWidth > 0) setPosterReady(true);
          }}
          onLoad={() => setPosterReady(true)}
          src={POSTER.landscape}
          alt=""
          fetchPriority="high"
          draggable={false}
          style={{ aspectRatio: POSTER_RATIO }}
          className={`pointer-events-none absolute top-1/2 left-1/2 z-[14] w-(--poster-width) max-w-none -translate-x-1/2 -translate-y-1/2 ease-out ${
            live ? 'invisible' : 'transition-opacity duration-700'
          } ${posterReady ? 'opacity-100' : 'opacity-0'}`}
        />
      </picture>
      <div
        data-chess-live={live || undefined}
        style={{ transitionDuration: `${SWAP}ms` }}
        className={`absolute inset-0 z-[15] transition-opacity ease-out ${
          boardReady ? 'opacity-100' : 'opacity-0'
        }`}
      >
        {introDone && (
          <ChessBoundary onError={() => setFailed(true)}>
            <ChessHero
              onPlayingChange={setPlaying}
              onStatus={setStatus}
              onCaptionTop={placeCaption}
              onReady={onBoardReady}
              live={live}
            />
          </ChessBoundary>
        )}
      </div>
      {!live && !failed && (
        <div
          onPointerDown={() => {
            wantsPlay.current = true;
          }}
          style={{ aspectRatio: POSTER_RATIO }}
          className="absolute top-1/2 left-1/2 z-[16] w-(--poster-width) -translate-x-1/2 -translate-y-1/2 cursor-pointer"
        />
      )}

      {/* 가까운 눈은 판 앞으로 지나간다. 두는 동안에는 말을 가리지 않게 거둔다 */}
      <div
        className={`pointer-events-none absolute inset-0 z-[17] transition-opacity duration-700 ${
          playing ? 'opacity-0' : 'opacity-100'
        }`}
      >
        {(live || failed) && <Snow layer="front" />}
      </div>

      {/*
        체스 책의 판 그림 아래 설명 줄처럼 판 바로 밑에 한 줄을 둔다.
        평소에는 메뉴, 판에 다가가 두는 동안에는 대국 상태(White to move 등).
        세로 위치는 판이 그려진 자리를 따라 ChessHero가 정한다. 그 전에는 포스터 속 판 바로 밑에 둔다
      */}
      <div
        ref={caption}
        style={{
          top: 'calc(50% + var(--poster-width) * var(--board-bottom) + 28px)',
          visibility: captionShown ? 'visible' : 'hidden',
        }}
        className={`pointer-events-none absolute right-0 left-0 z-20 grid justify-items-center transition-opacity duration-700 ease-out ${
          captionShown ? 'opacity-100' : 'opacity-0'
        } font-mono text-sm sm:text-base 2xl:text-[1vw]`}
      >
        <nav
          aria-label="메인 메뉴"
          className={`col-start-1 row-start-1 flex gap-8 transition-opacity duration-500 ${
            playing ? 'opacity-0' : 'pointer-events-auto opacity-100'
          }`}
        >
          {LINKS.map(({ href, label }) => (
            <Link
              key={href}
              href={href}
              tabIndex={playing ? -1 : undefined}
              // 밑줄이 왼쪽에서 오른쪽으로 그어진다
              className="text-text-secondary hover:text-text-primary bg-[linear-gradient(currentColor,currentColor)] bg-[length:0%_1px] bg-[position:0_100%] bg-no-repeat pb-0.5 transition-[color,background-size] duration-300 hover:bg-[length:100%_1px]"
            >
              {label}
            </Link>
          ))}
        </nav>
        <p
          aria-live="polite"
          className={`text-text-secondary col-start-1 row-start-1 transition-opacity duration-500 ${
            playing && status ? 'opacity-100' : 'opacity-0'
          }`}
        >
          {status}
        </p>
      </div>
    </section>
  );
};
