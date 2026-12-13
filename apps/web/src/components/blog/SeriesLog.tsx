'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import type { SeriesId, SeriesPiece } from '@/lib/blog-series';
import { SERIES_PIECE_PATHS } from '@/lib/piece-paths';
import { lastReadStore } from '@/lib/series-progress';

export type SeriesLogRow =
  | {
      type: 'post';
      slug: string;
      number: string;
      title: string;
      date: string;
    }
  | { type: 'stage'; stage: number; title: string };

const isTyping = (target: EventTarget | null) =>
  target instanceof HTMLElement &&
  (target.isContentEditable ||
    ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName));

export function SeriesLog({
  rows,
  series,
  piece,
}: {
  rows: SeriesLogRow[];
  series: SeriesId;
  piece: SeriesPiece;
}) {
  const router = useRouter();
  const posts = rows.filter((row) => row.type === 'post');
  const [active, setActive] = useState<string | null>(null);
  const refs = useRef(new Map<string, HTMLAnchorElement>());
  // 말(시리즈마다 폰·룩·퀸): 이 방문자가 이 시리즈에서 마지막으로 읽은 글 칸에 서 있다가
  // (읽은 적이 없으면 없다), 가리킨 글의 칸으로 메인 라인을 따라 미끄러져 간다
  const list = useRef<HTMLDivElement>(null);
  const marker = useRef<HTMLSpanElement>(null);
  const nodes = useRef(new Map<string, HTMLSpanElement>());
  // 지나온 길: 첫 단계 칸(start)부터 마지막으로 읽은 글 칸까지 메인 라인을 진하게 덧그린다.
  // 말은 가리킨 글로 옮겨 가도 이 선은 읽은 곳에 남아서 "읽은 곳"과 "가리킨 곳"이 나뉘어 보인다
  const start = useRef<HTMLSpanElement>(null);
  const trail = useRef<HTMLSpanElement>(null);
  const store = lastReadStore(series);
  const lastRead = useSyncExternalStore(
    store.subscribe,
    store.getSnapshot,
    store.getServerSnapshot,
  );
  const resting = posts.some((post) => post.slug === lastRead)
    ? lastRead
    : null;
  const target = active ?? resting;

  useLayoutEffect(() => {
    const place = () => {
      const node = target ? nodes.current.get(target) : undefined;
      const ol = list.current;
      const el = marker.current;
      if (!ol || !el) return;
      if (!node) {
        // 갈 칸이 없으면 숨긴다. 다음에 나타날 때는 그 칸에 바로 선다
        el.style.visibility = 'hidden';
        return;
      }
      const box = node.getBoundingClientRect();
      const origin = ol.getBoundingClientRect();
      const left = box.left - origin.left;
      const top = box.top - origin.top;
      // 처음 놓일 때는 미끄러지지 않고 바로 그 칸에 선다
      const first = el.style.visibility !== 'visible';
      if (first) el.style.transition = 'none';
      el.style.transform = `translate(${left}px, ${top}px)`;
      el.style.visibility = 'visible';
      if (first) {
        void el.offsetHeight; // 위치를 먼저 확정한 뒤 애니메이션을 되살린다
        el.style.transition = '';
      }
    };
    place();
    window.addEventListener('resize', place);
    return () => window.removeEventListener('resize', place);
  }, [target, rows]);

  useLayoutEffect(() => {
    const draw = () => {
      const ol = list.current;
      const line = trail.current;
      const from = start.current;
      const to = resting ? nodes.current.get(resting) : undefined;
      if (!ol || !line) return;
      if (!from || !to) {
        line.style.visibility = 'hidden';
        return;
      }
      const origin = ol.getBoundingClientRect().top;
      const center = (el: HTMLElement) => {
        const box = el.getBoundingClientRect();
        return box.top - origin + box.height / 2;
      };
      line.style.top = `${center(from)}px`;
      line.style.height = `${center(to) - center(from)}px`;
      line.style.visibility = 'visible';
    };
    draw();
    window.addEventListener('resize', draw);
    return () => window.removeEventListener('resize', draw);
  }, [resting, rows]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      if (isTyping(event.target)) return;

      const down = event.key === 'j' || event.key === 'ArrowDown';
      const up = event.key === 'k' || event.key === 'ArrowUp';

      if (down || up) {
        event.preventDefault();
        const index = posts.findIndex((post) => post.slug === active);
        const nextIndex =
          index === -1
            ? 0
            : Math.min(posts.length - 1, Math.max(0, index + (down ? 1 : -1)));
        const node = refs.current.get(posts[nextIndex].slug);
        node?.focus({ preventScroll: true });
        node?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
        setActive(posts[nextIndex].slug);
      } else if (event.key === 'Enter' && active) {
        router.push(`/blog/${active}`);
      } else if (event.key === 'Escape') {
        setActive(null);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [posts, active, router]);

  // 단계마다 묶는다: 단계도 글과 같은 메인 라인 위의 칸(이정표)이 되고, 라인은 처음부터 끝까지 끊기지 않는다
  type PostRow = Extract<SeriesLogRow, { type: 'post' }>;
  const groups: { stage: number; title: string; posts: PostRow[] }[] = [];
  for (const row of rows) {
    if (row.type === 'stage') {
      groups.push({ stage: row.stage, title: row.title, posts: [] });
    } else {
      groups.at(-1)?.posts.push(row);
    }
  }

  // 노드(칸)는 글 순서대로 흑백이 번갈아 간다 (단계가 바뀌어도 이어서 센다)
  let square = 0;

  return (
    <div
      ref={list}
      className="relative text-sm"
      onMouseLeave={() => setActive(null)}
    >
      {/* 지나온 길: 옅은 메인 라인 위에 진하게 겹친다. 칸(z-10)보다는 아래 */}
      <span
        ref={trail}
        aria-hidden
        style={{ visibility: 'hidden' }}
        className="bg-text-primary pointer-events-none absolute left-[11.5px] z-[5] w-px"
      />
      {/* 말: 메인 라인 위를 미끄러져 다닌다 */}
      <span
        ref={marker}
        aria-hidden
        style={{ visibility: 'hidden' }}
        className="pointer-events-none absolute top-0 left-0 z-20 flex h-[3.25rem] w-6 items-center justify-center transition-transform duration-300 ease-out motion-reduce:transition-none"
      >
        <svg
          viewBox="0 0 24 24"
          className="text-text-primary bg-background size-6 py-0.5"
          fill="currentColor"
        >
          <path d={SERIES_PIECE_PATHS[piece]} />
        </svg>
      </span>
      {groups.map((group, groupIndex) => {
        const firstGroup = groupIndex === 0;
        const lastGroup = groupIndex === groups.length - 1;
        return (
          <section key={group.stage}>
            {/* 단계 사이 여백에도 라인을 그어 길이 끊기지 않게 한다 */}
            {!firstGroup && (
              <div aria-hidden className="relative h-10">
                <Line className="inset-y-0" />
              </div>
            )}
            {/* 단계 칸: 검은 칸 안에 단계 숫자. 라인은 첫 단계 칸의 가운데에서 시작한다 */}
            <div className="relative grid grid-cols-[24px_1fr] items-center gap-3 py-2">
              <Line className={firstGroup ? 'top-1/2 bottom-0' : 'inset-y-0'} />
              <span
                ref={firstGroup ? start : undefined}
                aria-hidden
                className="bg-text-primary text-background relative z-10 flex size-6 items-center justify-center text-xs font-bold tabular-nums"
              >
                {group.stage}
              </span>
              <h2 className="text-base leading-snug font-bold break-keep md:text-lg">
                {group.title}
              </h2>
            </div>
            <ol className="relative">
              {group.posts.map((row, postIndex) => {
                const strong = square++ % 2 === 0;
                const isActive = active === row.slug;
                // 라인은 마지막 글 칸의 가운데에서 끝난다
                const lastPost =
                  lastGroup && postIndex === group.posts.length - 1;
                return (
                  <li
                    key={row.slug}
                    className="relative grid grid-cols-[24px_1fr] gap-3"
                  >
                    <Line
                      className={lastPost ? 'top-0 bottom-1/2' : 'inset-y-0'}
                    />
                    <span
                      ref={(node) => {
                        if (node) nodes.current.set(row.slug, node);
                        else nodes.current.delete(row.slug);
                      }}
                      className="relative z-10 flex h-[3.25rem] items-center justify-center"
                    >
                      <span
                        aria-hidden
                        className={`border-text-primary size-2.5 border ${
                          strong ? 'bg-text-primary' : 'bg-background'
                        }`}
                      />
                    </span>
                    <Link
                      ref={(node) => {
                        if (node) refs.current.set(row.slug, node);
                        else refs.current.delete(row.slug);
                      }}
                      href={`/blog/${row.slug}`}
                      onMouseEnter={() => setActive(row.slug)}
                      onFocus={() => setActive(row.slug)}
                      className={`-mx-2 flex min-h-[3.25rem] items-center gap-3 px-2 transition-colors outline-none ${
                        isActive ? 'bg-text-primary/5' : ''
                      }`}
                    >
                      <span className="text-text-secondary w-10 shrink-0 text-xs whitespace-nowrap tabular-nums">
                        {row.number}
                      </span>
                      <span className="line-clamp-2 flex-1 leading-snug md:text-base">
                        {row.title}
                      </span>
                      <time
                        className={`text-text-secondary hidden shrink-0 text-xs tabular-nums transition-opacity duration-200 sm:block ${
                          isActive ? 'opacity-100' : 'opacity-0'
                        }`}
                      >
                        {row.date}
                      </time>
                    </Link>
                  </li>
                );
              })}
            </ol>
          </section>
        );
      })}
    </div>
  );
}

/** 메인 라인: 노드 사이를 잇는 얇은 세로선 */
function Line({ className }: { className: string }) {
  return (
    <span
      aria-hidden
      className={`bg-text-secondary/30 absolute left-[11.5px] w-px ${className}`}
    />
  );
}
