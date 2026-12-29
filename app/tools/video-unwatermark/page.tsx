import ClientPage from './client';

export function generateMetadata() {
  return {
    title: '视频去水印 - 9943小工具大全',
    description: '抖音视频/图文、B站视频无水印下载，快手与小红书支持第三方工具引导',
    keywords: '下载视频, 保存视频, 抖音下载, B站下载, 快手去水印, 小红书去水印, 去水印',
  };
}

export default function Page() {
  return <ClientPage />;
}
