import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // 개발 중에만 보이는 Next.js 표시. 홈 아래 왼쪽 메뉴를 가리지 않게 옮긴다
  devIndicators: { position: 'bottom-right' },
  async headers() {
    return [
      {
        // 주소에 버전(?v=)이 붙어 있어 다시 확인할 필요가 없다. 파일을 바꾸면 ASSET_VERSION을 올린다
        source: '/chess/:path*',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=31536000, immutable',
          },
        ],
      },
      {
        source: '/:path(giscus-.*\\.css)',
        headers: [
          {
            key: 'Access-Control-Allow-Origin',
            value: 'https://giscus.app',
          },
        ],
      },
    ];
  },
};

export default nextConfig;
