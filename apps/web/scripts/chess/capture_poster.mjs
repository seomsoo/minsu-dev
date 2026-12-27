/**
 * 홈의 3D 체스판을 투명 배경으로 캡처해 포스터(public/chess/poster-*.webp)를 만든다.
 * 사용법은 README.md. Node 22 이상과 Chrome만 있으면 된다.
 */
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const URL_ = process.argv[2] ?? 'http://localhost:3000';
const OUT = new URL('../../public/chess/', import.meta.url).pathname;
const CHROME =
  process.env.CHROME ??
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const QUALITY = 85;

/** 3D 캔버스는 선명도가 2배까지라 그림도 2배로 뽑는다 */
const SHOTS = [
  { name: 'landscape', width: 1600, height: 1000, touch: false },
  // 세로 화면은 휴대폰이 대부분이라 휴대폰용(가벼운 반사·그림자) 장면을 찍는다
  { name: 'portrait', width: 430, height: 880, touch: true },
];

const profile = mkdtempSync(join(tmpdir(), 'chess-poster-'));
const chrome = spawn(CHROME, [
  '--headless=new',
  '--use-angle=metal',
  '--remote-debugging-port=0',
  `--user-data-dir=${profile}`,
  '--no-first-run',
  'about:blank',
]);

try {
  const port = await new Promise((resolve, reject) => {
    chrome.on('error', reject);
    chrome.stderr.on('data', (data) => {
      const found = /ws:\/\/[^:]+:(\d+)\//.exec(data);
      if (found) resolve(found[1]);
    });
  });
  for (const shot of SHOTS) await capture(port, shot);
} finally {
  const closed = new Promise((resolve) => chrome.once('exit', resolve));
  chrome.kill();
  await closed;
  // Chrome이 뒤늦게 파일을 쓰고 있어 못 지울 때가 있다. 임시 폴더라 그대로 둬도 된다
  try {
    rmSync(profile, { recursive: true, force: true, maxRetries: 5 });
  } catch {}
}

async function capture(port, { name, width, height, touch }) {
  const tab = await (
    await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, {
      method: 'PUT',
    })
  ).json();
  const socket = new WebSocket(tab.webSocketDebuggerUrl);
  await new Promise((resolve) => (socket.onopen = resolve));
  let id = 0;
  const waiting = new Map();
  socket.onmessage = ({ data }) => {
    const message = JSON.parse(data);
    waiting.get(message.id)?.(message);
  };
  const send = async (method, params = {}) => {
    const { result, error } = await new Promise((resolve) => {
      waiting.set(++id, resolve);
      socket.send(JSON.stringify({ id, method, params }));
    });
    if (error) throw new Error(`${method}: ${error.message}`);
    return result;
  };
  const run = async (expression) =>
    (await send('Runtime.evaluate', { expression, returnByValue: true })).result
      .value;

  await send('Emulation.setDeviceMetricsOverride', {
    width,
    height,
    deviceScaleFactor: 2,
    mobile: touch,
  });
  await send('Emulation.setTouchEmulationEnabled', { enabled: touch });
  // 움직임을 줄이면 판이 기울거나 흔들리지 않아 정면으로 찍힌다
  await send('Emulation.setEmulatedMedia', {
    features: [{ name: 'prefers-reduced-motion', value: 'reduce' }],
  });
  await send('Page.navigate', { url: URL_ });
  const started = Date.now();
  while (!(await run(`!!document.querySelector('[data-chess-live]')`))) {
    if (Date.now() - started > 60000) throw new Error('3D 판이 뜨지 않는다');
    await new Promise((resolve) => setTimeout(resolve, 200));
  }

  // 체스판만 남기고 배경까지 투명하게
  await run(`document.head.insertAdjacentHTML('beforeend', \`<style>
    * { visibility: hidden !important; background: none !important; }
    canvas { visibility: visible !important; }
  </style>\`)`);
  await send('Emulation.setDefaultBackgroundColorOverride', {
    color: { r: 0, g: 0, b: 0, a: 0 },
  });
  await new Promise((resolve) => setTimeout(resolve, 1500));

  // 찍는 범위는 페이지가 포스터를 놓는 자리 그대로
  const clip = await run(`(() => {
    const { x, y, width, height } =
      document.querySelector('[data-chess-poster]').getBoundingClientRect();
    return { x, y, width, height, scale: 1 };
  })()`);
  const { data } = await send('Page.captureScreenshot', {
    format: 'webp',
    quality: QUALITY,
    clip,
  });
  const file = Buffer.from(data, 'base64');
  writeFileSync(join(OUT, `poster-${name}.webp`), file);
  console.log(`poster-${name}.webp ${Math.round(file.length / 1024)}KB`);
  socket.close();
}
