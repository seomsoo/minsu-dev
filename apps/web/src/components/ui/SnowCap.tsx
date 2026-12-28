'use client';

import dynamic from 'next/dynamic';
import { useSnowSeason } from '@/hooks/useSnowSeason';

// 눈이 없는 철에는 코드를 내려받지 않는다
const SnowCapCanvas = dynamic(() =>
  import('./SnowCapCanvas').then((module) => module.SnowCapCanvas),
);

/** 겨울에만 부모의 윗변에 눈을 쌓는다. 커서로 밀어 굴리고, 눈덩이를 집어 쌓을 수 있다. 부모는 relative이고 overflow가 잘리지 않아야 한다 */
export const SnowCap = () => (useSnowSeason() ? <SnowCapCanvas /> : null);
