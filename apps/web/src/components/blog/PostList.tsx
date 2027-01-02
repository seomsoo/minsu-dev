'use client';

import { useRef } from 'react';

/**
 * 블로그 글 목록. 가리킨 글에 시리즈 판과 같은 검은 칸이 놓이고, 다른 글을 가리키면 그 줄로 미끄러져 간다.
 * 칸은 글자 위에 얹은 밝은 면을 difference로 섞은 것이라, 칸이 지나간 자리만 글자와 배경의 흑백이 뒤집힌다
 * (다크모드에서는 흰 칸이 된다)
 */
export function PostList({ children }: { children: React.ReactNode }) {
  const square = useRef<HTMLDivElement>(null);

  const moveTo = (target: EventTarget) => {
    const row = target instanceof Element ? target.closest('a') : null;
    const el = square.current;
    if (!row || !el) return;
    // 꺼져 있었으면 다른 줄에서 날아오지 않고 그 줄에서 바로 열린다
    const first = el.dataset.on === undefined;
    if (first) el.style.transition = 'none';
    el.style.transform = `translateY(${row.offsetTop}px)`;
    el.style.height = `${row.offsetHeight}px`;
    if (first) {
      void el.offsetHeight; // 위치를 먼저 확정한 뒤 애니메이션을 되살린다
      el.style.transition = '';
    }
    el.dataset.on = '';
  };
  const hide = () => {
    delete square.current?.dataset.on;
  };

  return (
    <div
      className="relative"
      // 손가락은 누르면 바로 넘어가므로 칸을 띄우지 않는다
      onPointerOver={(event) => {
        if (event.pointerType !== 'touch') moveTo(event.target);
      }}
      onPointerLeave={hide}
      onFocus={(event) => {
        if (event.target.matches(':focus-visible')) moveTo(event.target);
      }}
      onBlur={hide}
    >
      {children}
      <div
        ref={square}
        aria-hidden
        className="group/square pointer-events-none absolute inset-x-[-12px] top-0 mix-blend-difference transition-[transform,height] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none sm:inset-x-0"
      >
        {/* 왼쪽에서 열리고 오른쪽으로 닫힌다 */}
        <div className="h-full origin-right scale-x-0 bg-(--square-blend) transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-data-on/square:origin-left group-data-on/square:scale-x-100 motion-reduce:transition-none" />
      </div>
    </div>
  );
}
