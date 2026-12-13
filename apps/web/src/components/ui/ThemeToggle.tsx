'use client';

import { useTheme } from 'next-themes';
import { useRef } from 'react';
import { useMounted } from '@/hooks/useMounted';

const ICON_SIZE = 'block size-6 2xl:size-[max(24px,1.3vw)]';

/** 뒤집기 한 번의 길이(ms) */
const FLIP_MS = 440;
/** 칸이 옆으로 누워 보이지 않는 구간(전체에서의 비율). 이 사이에 테마를 바꾼다 */
const EDGE_FROM = 0.42;
const EDGE_TO = 0.58;

const turn = (deg: number) => `perspective(60px) rotateY(${deg}deg)`;

/**
 * 흑백 칸 하나로 켜고 끈다. 칸은 글자색으로 칠해서 늘 바탕과 반대 색이다 (라이트에서는 검은 칸, 다크에서는 흰 칸).
 * 마우스를 올리면 칸이 살짝 젖혀지고, 누르면 뒤집힌다. 옆으로 누워 안 보이는 순간에 테마가 바뀌어
 * 반대 색 면으로 돌아온다.
 * 처음 온 사람은 기기 설정(system)을 따르고, 누르면 지금 보이는 것의 반대로 바뀌어 기억된다.
 */
export const ThemeToggle = () => {
  const { resolvedTheme, setTheme } = useTheme();
  const mounted = useMounted();
  const tile = useRef<SVGSVGElement>(null);
  const flipping = useRef(false);

  // 서버에서는 기기 설정을 모르므로 자리만 잡아 두고, 그린 뒤에 아이콘을 보인다
  if (!mounted) return <span className={ICON_SIZE} aria-hidden />;

  const dark = resolvedTheme === 'dark';

  const toggle = () => {
    const next = dark ? 'light' : 'dark';
    const el = tile.current;
    // 움직임 줄이기를 켠 사람에게는 뒤집지 않고 바로 바꾼다
    if (!el || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setTheme(next);
      return;
    }
    // 뒤집히는 중에 또 누르면 무시한다 (두 번 바뀌어 제자리로 오는 것을 막는다)
    if (flipping.current) return;
    flipping.current = true;

    // 처음과 끝 각도는 적지 않는다: 지금 각도(마우스를 올려 젖혀졌으면 그 각도)에서 출발해 눕고,
    // 누운 채 잠깐 머문 뒤(반대쪽으로 건너뛰어도 안 보인다) 그때의 제자리 각도로 부드럽게 일어난다.
    // 전환할 때 테마가 CSS transition을 잠시 꺼도 Web Animations는 그대로 움직인다
    const flip = el.animate(
      [
        { transform: turn(90), offset: EDGE_FROM },
        { transform: turn(90), offset: 0.5 },
        { transform: turn(-90), offset: 0.5 },
        {
          transform: turn(-90),
          offset: EDGE_TO,
          easing: 'cubic-bezier(.22,1,.36,1)',
        },
      ],
      { duration: FLIP_MS },
    );
    window.setTimeout(() => setTheme(next), FLIP_MS * EDGE_FROM);
    flip.onfinish = flip.oncancel = () => {
      flipping.current = false;
    };
  };

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={dark ? '라이트 모드로 바꾸기' : '다크 모드로 바꾸기'}
      className="group text-text-primary block cursor-pointer"
    >
      <svg
        ref={tile}
        viewBox="0 0 24 24"
        aria-hidden
        className={`${ICON_SIZE} [transition:transform_300ms_cubic-bezier(.22,1,.36,1)] motion-safe:group-hover:[transform:perspective(60px)_rotateY(35deg)] motion-safe:group-focus-visible:[transform:perspective(60px)_rotateY(35deg)]`}
      >
        <rect x={5} y={5} width={14} height={14} fill="currentColor" />
      </svg>
    </button>
  );
};
