import type { Tool } from '@/lib/tools';

export type NativeBrandId =
  | 'steam'
  | 'everything'
  | 'treesize'
  | 'steampp'
  | 'uuremote'
  | 'excalidraw'
  | 'carbon'
  | 'codesandbox'
  | 'photopea'
  | 'virustotal'
  | 'pdf24'
  | 'learngitbranching'
  | 'runoob';

export interface HomeToolMeta {
  /** 静态默认态超短用途（约 12–16 字，保证全站卡片单行整齐） */
  shortDesc: string;
  /** 桌面悬停延伸区展示的完整功能说明 */
  detailDesc: string;
  /** 悬停延伸区展示的 2–3 个短亮点标签 */
  highlights: string[];
  /** 是否为外站或下载/桌面软件（用于角落克制外链角标） */
  isExternalOrApp: boolean;
  /** 强辨识度软件/外站的无外框原生矢量标志 ID（0ms 两态直切） */
  nativeBrandId?: NativeBrandId;
  /** 现有 public/ 下可用透明底原生图片路径（0ms 两态直切） */
  nativeImageSrc?: string;
}

export const HOME_TOOL_META: Record<string, HomeToolMeta> = {
  'image-compress': {
    shortDesc: '纯本地压缩图片，输出 WebP / JPG',
    detailDesc: '支持常见图片格式纯浏览器本地压缩瘦身，可自由调节质量并导出 WebP 或 JPG。',
    highlights: ['WebP / JPG', '本地处理', '画质可控'],
    isExternalOrApp: false,
  },
  qrcode: {
    shortDesc: '自定义生成二维码，颜色尺寸可调',
    detailDesc: '输入网址或文本即可实时生成高清二维码，支持自定义前背景色与导出尺寸。',
    highlights: ['颜色定制', '尺寸可调', '即时生成'],
    isExternalOrApp: false,
  },
  'word-count': {
    shortDesc: '粘贴即统计字数、字符、行数段落',
    detailDesc: '实时统计中文字数、英文单词、标点、行数与段落数，适合文章与论文校核。',
    highlights: ['中英统计', '行段计数', '粘贴即出'],
    isExternalOrApp: false,
  },
  bmi: {
    shortDesc: '公制英制双向换算身体质量指数',
    detailDesc: '输入身高与体重快速计算 BMI 数值，支持公制与英制切换及健康区间参考。',
    highlights: ['公制 / 英制', '健康参考', '即时计算'],
    isExternalOrApp: false,
  },
  'random-generator': {
    shortDesc: '一键生成随机数、UUID 与强密码',
    detailDesc: '支持指定区间随机数、随机字符串、标准 UUID 与高强度安全密码批量生成。',
    highlights: ['UUID', '强密码', '抽签随机'],
    isExternalOrApp: false,
  },
  'unit-converter': {
    shortDesc: '长度重量温度面积体积六类互转',
    detailDesc: '覆盖长度、重量、温度、面积、体积与时间常见单位，输入数值同步换算。',
    highlights: ['六大维度', '实时换算', '精准快捷'],
    isExternalOrApp: false,
  },
  calculator: {
    shortDesc: '标准、科学、程序员与日期四模式',
    detailDesc: '内置标准算术、科学函数、进制位运算与日期间隔四套专业计算面板。',
    highlights: ['科学计算', '进制转换', '日期推算'],
    isExternalOrApp: false,
  },
  'simple-note': {
    shortDesc: '轻盈好用的本地心情日记笔记本',
    detailDesc: '安静记录每日心情、文字片段与生活故事，纯本地存储无注册打扰。',
    highlights: ['本地存储', '心情记录', '清爽无广'],
    isExternalOrApp: false,
  },
  'image-convert': {
    shortDesc: 'JPG、PNG、WebP 常见图片互转',
    detailDesc: '纯前端完成 JPG、PNG 与 WebP 格式互转，按需选择目标格式并一键导出。',
    highlights: ['三格式互转', '免上传', '即转即下'],
    isExternalOrApp: false,
  },
  'image-crop': {
    shortDesc: '自由与五种经典比例拖拽裁图',
    detailDesc: '支持自由框选及 1:1、4:3、16:9、9:16 比例裁剪，按原图格式本地导出。',
    highlights: ['五种比例', '拖拽框选', '原图格式'],
    isExternalOrApp: false,
  },
  'image-resize': {
    shortDesc: '按比例或指定像素精准调整尺寸',
    detailDesc: '支持等比缩放或自定义宽高像素，放大与缩小均可实时预览清晰效果。',
    highlights: ['像素精调', '等比锁定', '本地处理'],
    isExternalOrApp: false,
  },
  'image-rotate': {
    shortDesc: '0–360° 任意旋转与水平垂直镜像',
    detailDesc: '快速校正横竖屏方向，支持 90° 快捷旋转、任意角度微调及水平垂直翻转。',
    highlights: ['任意角度', '镜像翻转', '一键校正'],
    isExternalOrApp: false,
  },
  'icon-extract': {
    shortDesc: '从 EXE / DLL / ICO 中提取图标',
    detailDesc: '本地解析 Windows 可执行文件与图标包，一键提取多尺寸透明图标资源。',
    highlights: ['EXE / DLL', '多尺寸提取', '透明导出'],
    isExternalOrApp: false,
  },
  'pdf-to-office': {
    shortDesc: '纯前端提取 PDF 导出 Word/Excel/PPT',
    detailDesc: '纯浏览器提取 PDF 真实文本并导出 Office 文档，扫描件提供 AI 增强引导。',
    highlights: ['Word / PPT', '纯前端提取', 'AI 扫描引导'],
    isExternalOrApp: false,
  },
  'office-to-pdf': {
    shortDesc: 'Word、Excel、PPT 一键转为 PDF',
    detailDesc: '轻松将常见办公文档转换为标准 PDF 格式，便于归档、分享与打印。',
    highlights: ['Word / Excel', 'PPT 支持', '便捷导出'],
    isExternalOrApp: false,
  },
  'pdf-merge': {
    shortDesc: '多份 PDF 自由排序合并为单文件',
    detailDesc: '本地拖拽添加多个 PDF 文档并调整顺序，合并为一个完整 PDF 无上传泄露。',
    highlights: ['多文件拼接', '纯本地', '零上传'],
    isExternalOrApp: false,
  },
  'pdf-split': {
    shortDesc: '按页码范围把 PDF 拆分为多文件',
    detailDesc: '自由选取页面范围或逐页拆分 PDF 文档，快速提取所需章节页面。',
    highlights: ['按页提取', '批量拆分', '本地处理'],
    isExternalOrApp: false,
  },
  'pdf-compress': {
    shortDesc: '浏览器本地瘦身减小 PDF 体积',
    detailDesc: '纯浏览器本地优化压缩 PDF 文件体积，全程不上传服务器保护文档隐私。',
    highlights: ['不上传文件', '体积瘦身', '隐私安全'],
    isExternalOrApp: false,
  },
  'md-to-html': {
    shortDesc: 'Markdown / HTML / PDF 互转与预览',
    detailDesc: '支持 Markdown 转 HTML/PDF、HTML 转 PDF/MD 以及 PDF 转 Markdown 实时预览。',
    highlights: ['三向互转', '实时预览', 'PDF 解析'],
    isExternalOrApp: false,
  },
  wheel: {
    shortDesc: '自定义选项的随机决策大转盘',
    detailDesc: '选择困难症救星，自由编辑选项与配色，一键旋转抽签帮你迅速做决定。',
    highlights: ['选项定制', '抽签决策', '轻松有趣'],
    isExternalOrApp: false,
  },
  'hook-generator': {
    shortDesc: 'AI 一键生成 10 种风格爆款开头',
    detailDesc: '面向小红书、抖音与图文自媒体，AI 生成 10 种抓眼球开场白提升完播率。',
    highlights: ['10 种风格', '多平台适配', 'AI 赋能'],
    isExternalOrApp: false,
  },
  'earth-cannon': {
    shortDesc: '全屏 Canvas 蓄力发射电磁炮小游',
    detailDesc: '打开即玩的全屏物理光影小游戏，轻点或长按蓄力发射高能电磁炮解压。',
    highlights: ['即开即玩', '蓄力射击', '全屏 Canvas'],
    isExternalOrApp: false,
  },
  'video-unwatermark': {
    shortDesc: '抖音、B站视频图文无水印解析',
    detailDesc: '支持抖音视频/图文与 B站无水印下载，并提供快手、小红书快捷解析入口。',
    highlights: ['抖音 / B站', '图文支持', '高清无水印'],
    isExternalOrApp: false,
  },
  'fast-download': {
    shortDesc: '多线程并行加速拉满本地带宽',
    detailDesc: '浏览器侧多线程分片并行下载工具，有效提升大文件下载速度与稳定性。',
    highlights: ['多线程分片', '带宽拉满', '即开即用'],
    isExternalOrApp: false,
  },
  tianjige: {
    shortDesc: '3D 立体房间家具收纳与物品查找',
    detailDesc: '在可交互 3D 房间模型中记录每件物品的位置、数量与价格，数据仅存本机。',
    highlights: ['3D 立体收纳', '价格库存', '本机隐私'],
    isExternalOrApp: false,
  },
  consumables: {
    shortDesc: '记录日用消耗品库存、价格保质期',
    detailDesc: '管理日用、食品与电子耗材的数量、单价与保质期提醒，支持数据导出备份。',
    highlights: ['保质期追踪', '补货清单', '导出备份'],
    isExternalOrApp: false,
  },
  everything: {
    shortDesc: 'Windows 百万文件毫秒级本地秒搜',
    detailDesc: '超轻量 Windows 文件名瞬时检索神器，秒级定位海量本地文件并提供官方下载。',
    highlights: ['毫秒检索', '极低占用', '官方镜像'],
    isExternalOrApp: true,
    nativeBrandId: 'everything',
    nativeImageSrc: '/site-icons/everything.png',
  },
  treesize: {
    shortDesc: '可视化扫描磁盘空间定位大文件',
    detailDesc: '专业 Windows 磁盘空间占用分析工具，树状直观揪出 C 盘大文件与冗余目录。',
    highlights: ['磁盘分析', '定位大文件', '清理助手'],
    isExternalOrApp: true,
    nativeBrandId: 'treesize',
    nativeImageSrc: '/site-icons/treesize.svg',
  },
  steam: {
    shortDesc: 'Steam 官方客户端多平台下载页',
    detailDesc: '聚合 Steam 客户端官方高速下载地址，支持 Windows、macOS 与 Linux 系统。',
    highlights: ['官方直链', '三端支持', '游戏平台'],
    isExternalOrApp: true,
    nativeBrandId: 'steam',
    nativeImageSrc: '/site-icons/steam.svg',
  },
  steampp: {
    shortDesc: '开源 Steam 社区加速与令牌工具箱',
    detailDesc: 'Watt Toolkit（原 Steam++）一站式游戏网络加速、令牌管理与多账号切换工具。',
    highlights: ['社区加速', '令牌管理', '开源免费'],
    isExternalOrApp: true,
    nativeBrandId: 'steampp',
    nativeImageSrc: '/site-icons/steampp.png',
  },
  uuremote: {
    shortDesc: '真 4K 免费远控与跨端文件传输',
    detailDesc: '网易 UU 远程免费高速远程桌面软件，支持 4K 高帧率、无线副屏与远程开机。',
    highlights: ['真 4K 高帧', '文件传输', '免费远控'],
    isExternalOrApp: true,
    nativeBrandId: 'uuremote',
    nativeImageSrc: '/site-icons/uuremote.ico',
  },
  tbtool: {
    shortDesc: '开源无捆绑 DIY 硬件检测工具集',
    detailDesc: '装机与硬件玩家口碑合集，涵盖 CPU、显卡、硬盘检测烤机且开源无捆绑。',
    highlights: ['硬件检测', '无捆绑', '装机必备'],
    isExternalOrApp: true,
    nativeImageSrc: '/site-icons/tbtool.png',
  },
  'online-compiler': {
    shortDesc: 'C/C++/Python/Java/Go 在线编译',
    detailDesc: '精选多语言在线编程与运行环境导航，无需本地配环境即可快速写码验证。',
    highlights: ['多语言支持', '免配环境', '即时运行'],
    isExternalOrApp: false,
  },
  excalidraw: {
    shortDesc: '手绘风在线白板与多人协作绘图',
    detailDesc: '清爽的手绘风格在线虚拟白板，轻松绘制流程图、架构图并支持实时多人协作。',
    highlights: ['手绘白板', '架构流程图', '多人协作'],
    isExternalOrApp: true,
    nativeBrandId: 'excalidraw',
    nativeImageSrc: '/site-icons/excalidraw.png',
  },
  carbon: {
    shortDesc: '一键生成高颜值精美代码截图',
    detailDesc: '粘贴代码即可自定义语法主题、窗口样式与阴影背景，导出高清分享卡片。',
    highlights: ['代码美图', '多主题', '高清导出'],
    isExternalOrApp: true,
    nativeBrandId: 'carbon',
    nativeImageSrc: '/site-icons/carbon.png',
  },
  jsonformatter: {
    shortDesc: 'JSON 在线格式化、校验与树形浏览',
    detailDesc: '快速美化压缩 JSON 数据，自动定位语法错误并支持交互式树形节点展开查看。',
    highlights: ['语法校验', '树形视图', '美化压缩'],
    isExternalOrApp: true,
    nativeImageSrc: '/site-icons/jsonformatter.svg',
  },
  codesandbox: {
    shortDesc: '云端前端代码沙箱秒建项目预览',
    detailDesc: '打开浏览器即可秒速创建 React、Vue、TS 等云端开发环境并实时分享预览链接。',
    highlights: ['云端 IDE', '前端沙箱', '实时预览'],
    isExternalOrApp: true,
    nativeBrandId: 'codesandbox',
    nativeImageSrc: '/site-icons/codesandbox.png',
  },
  photopea: {
    shortDesc: '网页版 PS，直开 PSD / Sketch / AI',
    detailDesc: '功能强大的免费在线图像编辑器，原生兼容 PSD 图层、Sketch 与矢量设计稿。',
    highlights: ['兼容 PSD', '免安装', '专业修图'],
    isExternalOrApp: true,
    nativeBrandId: 'photopea',
    nativeImageSrc: '/site-icons/photopea.png',
  },
  kms: {
    shortDesc: 'Windows 与 Office 一键 KMS 激活',
    detailDesc: '提供清晰的系统与办公套件 KMS 激活脚本及命令指引，快速完成批量授权配置。',
    highlights: ['Windows', 'Office', '命令指引'],
    isExternalOrApp: true,
    nativeImageSrc: '/site-icons/kms.svg',
  },
  pdf24: {
    shortDesc: '全能免费在线 PDF 处理工具合集',
    detailDesc: '覆盖合并、压缩、编辑、OCR 识别与格式转换等数十项免费无水印 PDF 工具。',
    highlights: ['全能 PDF', '免费无水印', '云端便捷'],
    isExternalOrApp: true,
    nativeBrandId: 'pdf24',
    nativeImageSrc: '/site-icons/pdf24.svg',
  },
  s7zy: {
    shortDesc: '设计办公与系统软件精选资源库',
    detailDesc: '整理常用设计、剪辑、办公及系统实用软件下载索引，分类清晰便于检索。',
    highlights: ['设计软件', '办公套件', '精选索引'],
    isExternalOrApp: true,
    nativeImageSrc: '/site-icons/s7zy.png',
  },
  fmhy: {
    shortDesc: '全球社区维护的免费资源导航库',
    detailDesc: '互联网规模领先的开源免费资源百科导航，覆盖工具、影音、阅读与学习领域。',
    highlights: ['开源百科', '海量精选', '持续更新'],
    isExternalOrApp: true,
    nativeImageSrc: '/site-icons/fmhy.png',
  },
  bmcx: {
    shortDesc: 'IP、手机号与邮编便民在线查询',
    detailDesc: '汇集 IP 归属、手机号段、行政邮编与日常便民信息的老牌快捷查询站。',
    highlights: ['IP / 号段', '便民大全', '快速查询'],
    isExternalOrApp: true,
    nativeImageSrc: '/site-icons/bmcx.png',
  },
  aikanbot: {
    shortDesc: '免注册全网免费影视资源搜索引擎',
    detailDesc: '输入片名即可聚合检索全网免费电影与剧集在线播放源，简洁直达无需注册。',
    highlights: ['影视聚合', '免注册', '搜片直达'],
    isExternalOrApp: true,
    nativeImageSrc: '/site-icons/aikanbot.svg',
  },
  imagesplitter: {
    shortDesc: '在线九宫格与自定义行列图片切割',
    detailDesc: '自由设定行列数或网格比例将大图切成多张小图，适合朋友圈九宫格与长图切片。',
    highlights: ['九宫格切图', '自由网格', '批量打包'],
    isExternalOrApp: true,
    nativeImageSrc: '/site-icons/imagesplitter.png',
  },
  qinight: {
    shortDesc: '人工严选的黑科技实用网站导航',
    detailDesc: '人工筛选并持续维护的工具、设计、学习与效率网站合集，发掘冷门宝藏站点。',
    highlights: ['人工筛选', '分类清晰', '宝藏导航'],
    isExternalOrApp: true,
    nativeImageSrc: '/site-icons/qinight.png',
  },
  phwalls: {
    shortDesc: '免注册海量高清手机壁纸免费下载',
    detailDesc: '精选多风格高分辨率手机锁屏与主屏壁纸，按机型分辨率适配且无需登录下载。',
    highlights: ['高清壁纸', '多分辨率', '免登录'],
    isExternalOrApp: true,
    nativeImageSrc: '/site-icons/phwalls.png',
  },
  paperme: {
    shortDesc: '定制方格、横线、五线谱打印纸',
    detailDesc: '自由调整网格间距、线条颜色与纸张规格，一键导出高清 PDF 随时打印使用。',
    highlights: ['方格 / 五线谱', '间距定制', 'PDF 打印'],
    isExternalOrApp: true,
    nativeImageSrc: '/site-icons/paperme.png',
  },
  virustotal: {
    shortDesc: '70+ 杀毒引擎联合在线查毒检测',
    detailDesc: '上传可疑文件或输入网址，由全球 70 余款安全引擎并发扫描排查恶意风险。',
    highlights: ['70+ 引擎', '文件 / 网址', '权威查毒'],
    isExternalOrApp: true,
    nativeBrandId: 'virustotal',
    nativeImageSrc: '/site-icons/virustotal.png',
  },
  learngitbranching: {
    shortDesc: '可视化闯关交互式学习 Git 分支',
    detailDesc: '通过动态分支树沙盒与趣味关卡，直观掌握 commit、rebase 与 cherry-pick。',
    highlights: ['可视化分支', '闯关学习', '中文支持'],
    isExternalOrApp: true,
    nativeBrandId: 'learngitbranching',
    nativeImageSrc: '/site-icons/learngitbranching.ico',
  },
  aishort: {
    shortDesc: '精选 AI 提示词库一键复制使用',
    detailDesc: '按写作、编程、翻译等场景归类的精选 Prompt 提示词卡片，一键复制直用。',
    highlights: ['场景分类', 'Prompt 精选', '一键复制'],
    isExternalOrApp: true,
    nativeImageSrc: '/site-icons/aishort.png',
  },
  cook: {
    shortDesc: '按现有食材匹配家常菜做法指南',
    detailDesc: '勾选冰箱里现有的食材与厨具，立即筛选可做的家常菜谱与清晰步骤视频。',
    highlights: ['按料选菜', '家常菜谱', '新手友好'],
    isExternalOrApp: true,
    nativeImageSrc: '/site-icons/cook.png',
  },
  runoob: {
    shortDesc: '前后端全栈编程入门在线中文教程',
    detailDesc: '涵盖 HTML、CSS、JS、Python、Java 与 SQL 的经典中文技术教程与在线实例。',
    highlights: ['全栈教程', '中文文档', '在线实例'],
    isExternalOrApp: true,
    nativeBrandId: 'runoob',
    nativeImageSrc: '/site-icons/runoob.png',
  },
  'human-benchmark': {
    shortDesc: '趣味测试反应速度、记忆与打字力',
    detailDesc: '经典在线认知基准测试，包含视觉反应、数字记忆、序列记忆与黑猩猩测试。',
    highlights: ['反应测试', '记忆挑战', '全球百分位'],
    isExternalOrApp: true,
    nativeImageSrc: '/site-icons/human-benchmark.png',
  },
  steamshare: {
    shortDesc: 'Steam 热门游戏账号便捷租赁商城',
    detailDesc: '提供 Steam 热门单机与联机大作账号短租服务，支持快速取号与在线续租。',
    highlights: ['热门大作', '快速取号', '在线续租'],
    isExternalOrApp: true,
    nativeImageSrc: '/site-icons/steamshare.svg',
  },
};

export function getHomeToolMeta(tool: Tool): HomeToolMeta {
  const mapped = HOME_TOOL_META[tool.id];
  if (mapped) return mapped;
  return {
    shortDesc: tool.description.slice(0, 16),
    detailDesc: tool.description,
    highlights: tool.tags.slice(0, 3),
    isExternalOrApp: Boolean(tool.externalUrl),
  };
}

export function hasNativeIcon(meta: HomeToolMeta): boolean {
  return Boolean(meta.nativeBrandId || meta.nativeImageSrc);
}

/** 收集全部已本地化的 `/site-icons/*` 静态图标路径（去重，供首页空闲期静默预加载） */
export function getLocalSiteIconUrls(): string[] {
  const seen = new Set<string>();
  const urls: string[] = [];
  for (const meta of Object.values(HOME_TOOL_META)) {
    const src = meta.nativeImageSrc;
    if (src && src.startsWith('/site-icons/') && !seen.has(src)) {
      seen.add(src);
      urls.push(src);
    }
  }
  return urls;
}
