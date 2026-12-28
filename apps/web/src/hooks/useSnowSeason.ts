import { useMounted } from './useMounted';

/** 눈이 내리는 달 (12~2월) */
const SNOW_MONTHS = [12, 1, 2];

/** 지금이 눈 내리는 철인지. 정적 페이지라 서버에서 보면 빌드한 날짜로 굳는다. 브라우저에 뜬 뒤에만 본다 */
export const useSnowSeason = () => {
  const mounted = useMounted();
  return mounted && SNOW_MONTHS.includes(new Date().getMonth() + 1);
};
