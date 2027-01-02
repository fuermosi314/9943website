import { categories, tools, type Tool } from '@/lib/tools';

/**
 * 零依赖轻量拼音全拼/首字母索引与容错模糊检索
 * - 覆盖全站工具名称、描述、分类、tags、keywords 的中文/全拼/首字母/多词与容错模糊匹配
 * - 纯 TypeScript 实现，零外部 npm 依赖，初始化一次缓存索引
 */

const CHAR_PINYIN: Record<string, string> = {
  图: 'tu', 片: 'pian', 压: 'ya', 缩: 'suo', 格: 'ge', 式: 'shi', 转: 'zhuan', 换: 'huan',
  裁: 'cai', 剪: 'jian', 切: 'qie', 调: 'tiao', 整: 'zheng', 大: 'da', 小: 'xiao', 旋: 'xuan',
  翻: 'fan', 标: 'biao', 提: 'ti', 取: 'qu', 二: 'er', 维: 'wei', 码: 'ma', 生: 'sheng',
  成: 'cheng', 字: 'zi', 数: 'shu', 统: 'tong', 计: 'ji', 算: 'suan', 器: 'qi', 体: 'ti',
  重: 'zhong', 健: 'jian', 康: 'kang', 随: 'sui', 机: 'ji', 密: 'mi', 单: 'dan', 位: 'wei',
  专: 'zhuan', 业: 'ye', 科: 'ke', 学: 'xue', 程: 'cheng', 序: 'xu', 员: 'yuan', 日: 'ri',
  期: 'qi', 简: 'jian', 记: 'ji', 笔: 'bi', 录: 'lu', 心: 'xin', 情: 'qing', 文: 'wen',
  档: 'dang', 合: 'he', 并: 'bing', 拆: 'chai', 分: 'fen', 盘: 'pan', 决: 'jue', 策: 'ce',
  爆: 'bao', 款: 'kuan', 开: 'kai', 头: 'tou', 案: 'an', 毁: 'hui', 灭: 'mie', 地: 'di',
  球: 'qiu', 的: 'de', 电: 'dian', 磁: 'ci', 炮: 'pao', 游: 'you', 戏: 'xi', 视: 'shi',
  频: 'pin', 去: 'qu', 水: 'shui', 印: 'yin', 抖: 'dou', 音: 'yin', 站: 'zhan', 快: 'kuai',
  手: 'shou', 红: 'hong', 书: 'shu', 高: 'gao', 速: 'su', 下: 'xia', 载: 'zai', 天: 'tian',
  阁: 'ge', 收: 'shou', 纳: 'na', 耗: 'hao', 知: 'zhi', 通: 'tong', 消: 'xiao', 品: 'pin',
  库: 'ku', 存: 'cun', 搜: 'sou', 索: 'suo', 间: 'jian', 析: 'xi', 客: 'ke',
  户: 'hu', 端: 'duan', 工: 'gong', 具: 'ju', 箱: 'xiang', 网: 'wang', 易: 'yi', 远: 'yuan',
  控: 'kong', 制: 'zhi', 吧: 'ba', 硬: 'ying', 件: 'jian', 检: 'jian', 测: 'ce', 智: 'zhi',
  能: 'neng', 桌: 'zhuo', 面: 'mian', 理: 'li', 师: 'shi', 弹: 'dan', 幕: 'mu', 在: 'zai',
  线: 'xian', 编: 'bian', 译: 'yi', 绘: 'hui', 白: 'bai', 板: 'ban', 流: 'liu', 思: 'si',
  代: 'dai', 截: 'jie', 化: 'hua', 校: 'xiao', 验: 'yan', 沙: 'sha', 修: 'xiu', 激: 'ji',
  活: 'huo', 系: 'xi', 免: 'mian', 费: 'fei', 资: 'zi', 源: 'yuan', 导: 'dao', 航: 'hang',
  便: 'bian', 民: 'min', 查: 'cha', 询: 'xun', 爱: 'ai', 看: 'kan', 人: 'ren', 影: 'ying',
  割: 'ge', 九: 'jiu', 宫: 'gong', 柒: 'qi', 夜: 'ye', 黑: 'hei', 技: 'ji', 壁: 'bi',
  纸: 'zhi', 由: 'you', 我: 'wo', 打: 'da', 方: 'fang', 横: 'heng', 五: 'wu', 谱: 'pu',
  病: 'bing', 毒: 'du', 安: 'an', 全: 'quan', 扫: 'sao', 描: 'miao', 交: 'jiao', 互: 'hu',
  支: 'zhi', 教: 'jiao', 示: 'shi', 词: 'ci', 精: 'jing', 选: 'xuan', 云: 'yun', 君: 'jun',
  厨: 'chu', 房: 'fang', 菜: 'cai', 鸟: 'niao', 认: 'ren', 反: 'fan', 应: 'ying', 力: 'li',
  忆: 'yi', 无: 'wu', 畏: 'wei', 契: 'qi', 约: 'yue', 灵: 'ling', 敏: 'min', 度: 'du',
  租: 'zu', 号: 'hao', 账: 'zhang', 藏: 'cang', 历: 'li', 史: 'shi', 部: 'bu', 发: 'fa',
  娱: 'yu', 乐: 'le', 软: 'ruan', 尺: 'chi', 寸: 'cun', 瘦: 'shou', 身: 'shen',
  抠: 'kou', 放: 'fang', 镜: 'jing', 像: 'xiang', 追: 'zhui', 剧: 'ju', 做: 'zuo',
  饭: 'fan', 抽: 'chou', 签: 'qian', 胖: 'pang', 进: 'jin', 预: 'yu', 览: 'lan',
  材: 'cai', 保: 'bao', 质: 'zhi', 补: 'bu', 货: 'huo', 备: 'bei', 忘: 'wang', 拼: 'pin',
  接: 'jie', 除: 'chu', 瓦: 'wa', 特: 'te',
};

const TOOL_PINYIN_ALIASES: Record<string, string[]> = {
  'image-compress': ['tupianyasuo', 'tpys', 'tupian', 'yasuo', 'tp'],
  qrcode: ['erweimashengcheng', 'erweima', 'ewm', 'saoma', 'qr'],
  'word-count': ['zishutongji', 'zishu', 'zstj', 'zs', 'tongji'],
  bmi: ['bmijisuanqi', 'tizhong', 'shengao', 'jiankang', 'bmi'],
  'random-generator': ['suijishushengchengqi', 'suiji', 'sjs', 'mima', 'uuid'],
  'unit-converter': ['danweihuansuan', 'danwei', 'dwhs', 'dw'],
  calculator: ['zhuanyejisuanqi', 'jisuanqi', 'jsq', 'kexue', 'jinzhi'],
  'simple-note': ['jiandanji', 'jdj', 'riji', 'biji', 'jishi'],
  'image-convert': ['tupiangeshizhuanhuan', 'tpgszh', 'geshizhuanhuan', 'tpzh', 'tp'],
  'image-crop': ['tupiancaijian', 'tpcj', 'caijian', 'qietu', 'tp'],
  'image-resize': ['tupiantiaozhengdaxiao', 'tptzdx', 'suofang', 'chicun', 'tp'],
  'image-rotate': ['tupianxuanzhuanfanzhuan', 'tpxz', 'xuanzhuan', 'fanzhuan', 'tp'],
  'icon-extract': ['tubiaotiqu', 'tbtq', 'tubiao', 'ico', 'exe'],
  'pdf-to-office': ['pdfzhuanoffice', 'pdfzhuanword', 'pdfzword', 'pdf', 'word', 'excel', 'ppt'],
  'office-to-pdf': ['officezhuanpdf', 'wordzhuanpdf', 'pdf', 'word', 'excel', 'ppt'],
  'pdf-merge': ['pdfhebing', 'pdfhb', 'hebing', 'pdf'],
  'pdf-split': ['pdfchaifen', 'pdfcf', 'chaifen', 'pdf'],
  'pdf-compress': ['pdfyasuo', 'pdfys', 'pdfshoushen', 'pdf'],
  'md-to-html': ['markdownzhuanhtml', 'mdzhuanpdf', 'md', 'markdown', 'html', 'pdf'],
  wheel: ['dazhuanpan', 'dzp', 'zhuanpan', 'chouqian', 'suiji'],
  'hook-generator': ['baokuankaitoushengchengqi', 'baokuan', 'bkkt', 'wenan', 'biaoti'],
  'earth-cannon': ['huimiediqiudediancipao', 'diancipao', 'dcp', 'xiaoyouxi'],
  'video-unwatermark': ['shipinqushuiyin', 'spqsy', 'qushuiyin', 'douyin', 'shipin', 'sp', 'qsy'],
  'fast-download': ['gaosuxiazai', 'gsxz', 'xiazai', 'jiasu'],
  tianjige: ['tianjige', 'tjg', 'shouna', 'wupin', '3d'],
  consumables: ['haozhitong', 'hzt', 'haocai', 'hc', 'consumables', 'xiaohaopin', 'riyongpin', 'kucun', 'buhuo'],
  everything: ['everythingxiazai', 'wenjiansousuo', 'miaosou', 'everything'],
  treesize: ['treesizexiazai', 'cipanfenxi', 'cipan', 'dawenjian', 'treesize'],
  steam: ['steamxiazai', 'steam', 'youxipingtai'],
  steampp: ['watttoolkit', 'steamjiasu', 'steampp', 'watt'],
  uuremote: ['wangyiuuyuancheng', 'uuyuancheng', 'yuanchengkongzhi', 'uu', 'yc'],
  tbtool: ['tubagongjuxiang', 'tuba', 'tbgjx', 'yingjianjiance', 'tb'],
  'online-compiler': ['zaixianbianyiqi', 'zxbyq', 'bianyiqi', 'biancheng', 'daima'],
  excalidraw: ['excalidraw', 'baiban', 'liuchengtu', 'huatu', 'siweidaotu'],
  carbon: ['carbon', 'daimajietu', 'daima', 'jietu'],
  jsonformatter: ['jsongeshihua', 'json', 'geshihua', 'jiaoyan'],
  codesandbox: ['codesandbox', 'daimashaxiang', 'qianduan', 'shaxiang'],
  photopea: ['photopea', 'zaixianps', 'xiutu', 'psd', 'ps'],
  kms: ['kmsjihuo', 'kms', 'jihuo', 'windows', 'office'],
  pdf24: ['pdf24tools', 'pdf24', 'pdfgongjuxiang', 'pdf'],
  s7zy: ['s7ziyuanku', 's7', 'ruanjianxiazai', 'ziyuanku'],
  fmhy: ['fmhy', 'mianfeiziyuan', 'daohang'],
  bmcx: ['bianminchaxunwang', 'bmcx', 'chaxun', 'shenfenzheng', 'ip'],
  aikanbot: ['aikanjiqiren', 'akjqr', 'yingshi', 'dianying', 'zhuiju'],
  imagesplitter: ['imagesplitter', 'tupianfenge', 'jiugongge', 'qietu', 'tpfg'],
  qinight: ['qiyedaohang', 'qydh', 'daohang', 'heikeji'],
  phwalls: ['phwalls', 'bizhi', 'shoujibizhi', 'bz'],
  paperme: ['zhiyouwo', 'paperme', 'dayinzhi', 'fanggezhi', 'wuxianpu'],
  virustotal: ['virustotal', 'chadu', 'bingdu', 'anquan', 'shadu'],
  learngitbranching: ['learngitbranching', 'git', 'xuegit', 'fenzhi'],
  aishort: ['aishort', 'tishici', 'prompt', 'chatgpt', 'claude'],
  cook: ['yunyoujundechufang', 'caipu', 'zuofan', 'chufang', 'cp'],
  runoob: ['cainiaojiaocheng', 'cnjc', 'jiaocheng', 'biancheng'],
  'human-benchmark': ['humanbenchmark', 'fanyingli', 'jiyili', 'ceshi'],
  steamshare: ['steamzuhao', 'zuhao', 'zhanghao', 'steam'],
};

interface IndexedTool {
  tool: Tool;
  idLower: string;
  idCompact: string;
  nameLower: string;
  descLower: string;
  catNameLower: string;
  catPinyin: string;
  catInitials: string;
  namePinyin: string;
  nameInitials: string;
  tagsLower: string[];
  keywordsLower: string[];
  aliases: string[];
  combinedTokens: string[];
}

function toPinyinPair(text: string): { full: string; initials: string } {
  let full = '';
  let initials = '';
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    const py = CHAR_PINYIN[ch];
    if (py) {
      full += py;
      initials += py[0];
    } else if (/[a-zA-Z0-9]/.test(ch)) {
      const low = ch.toLowerCase();
      full += low;
      initials += low;
    }
  }
  return { full, initials };
}

function isSubsequence(needle: string, haystack: string): boolean {
  if (needle.length < 2 || needle.length > haystack.length) return false;
  let j = 0;
  for (let i = 0; i < haystack.length && j < needle.length; i++) {
    if (haystack[i] === needle[j]) j++;
  }
  return j === needle.length;
}

function withinOneEdit(a: string, b: string): boolean {
  if (a.length < 3 || b.length < 3) return false;
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  let j = 0;
  let edits = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) {
      i++;
      j++;
    } else {
      edits++;
      if (edits > 1) return false;
      if (a.length > b.length) i++;
      else if (b.length > a.length) j++;
      else {
        i++;
        j++;
      }
    }
  }
  return edits + (a.length - i) + (b.length - j) <= 1;
}

let cachedIndex: IndexedTool[] | null = null;

function getSearchIndex(): IndexedTool[] {
  if (cachedIndex) return cachedIndex;
  const catMap = new Map<string, string>();
  for (const cat of categories) {
    catMap.set(cat.id, cat.name);
  }

  cachedIndex = tools.map((tool) => {
    const idLower = tool.id.toLowerCase();
    const idCompact = idLower.replace(/-/g, '');
    const nameLower = tool.name.toLowerCase();
    const descLower = tool.description.toLowerCase();
    const catName = catMap.get(tool.category) ?? tool.category;
    const catNameLower = catName.toLowerCase();
    const namePy = toPinyinPair(tool.name);
    const catPy = toPinyinPair(catName);
    const tagsLower = tool.tags.map((t) => t.toLowerCase());
    const keywordsLower = (tool.keywords ?? []).map((k) => k.toLowerCase());
    const aliases = TOOL_PINYIN_ALIASES[tool.id] ?? [];

    const kwPinyins: string[] = [];
    for (const kw of keywordsLower) {
      const pair = toPinyinPair(kw);
      if (pair.full) kwPinyins.push(pair.full);
      if (pair.initials && pair.initials.length >= 2) kwPinyins.push(pair.initials);
    }

    const combinedTokens = [
      idLower,
      idCompact,
      nameLower,
      namePy.full,
      namePy.initials,
      catNameLower,
      catPy.full,
      catPy.initials,
      ...tagsLower,
      ...keywordsLower,
      ...aliases,
      ...kwPinyins,
    ].filter(Boolean);

    return {
      tool,
      idLower,
      idCompact,
      nameLower,
      descLower,
      catNameLower,
      catPinyin: catPy.full,
      catInitials: catPy.initials,
      namePinyin: namePy.full,
      nameInitials: namePy.initials,
      tagsLower,
      keywordsLower,
      aliases,
      combinedTokens,
    };
  });

  return cachedIndex;
}

function scoreSingleToken(item: IndexedTool, q: string): number {
  let score = 0;

  if (item.nameLower === q) score += 120;
  else if (item.nameLower.startsWith(q)) score += 95;
  else if (item.nameLower.includes(q)) score += 72;

  if (item.idLower === q || item.idCompact === q) score += 108;
  else if (item.idLower.startsWith(q) || item.idCompact.startsWith(q)) score += 80;
  else if (q.length >= 2 && (item.idLower.includes(q) || item.idCompact.includes(q))) score += 54;

  if (item.namePinyin === q || item.nameInitials === q || item.aliases.includes(q)) {
    score += 105;
  } else if (
    item.namePinyin.startsWith(q) ||
    item.nameInitials.startsWith(q) ||
    item.aliases.some((a) => a.startsWith(q))
  ) {
    score += 82;
  } else if (
    (q.length >= 2 && item.namePinyin.includes(q)) ||
    item.aliases.some((a) => a.includes(q))
  ) {
    score += 58;
  }

  if (item.catNameLower.includes(q) || item.catPinyin.startsWith(q) || item.catInitials === q) {
    score += 48;
  }

  for (const tag of item.tagsLower) {
    if (tag === q) score += 75;
    else if (tag.startsWith(q)) score += 52;
    else if (tag.includes(q)) score += 34;
  }
  for (const kw of item.keywordsLower) {
    if (kw === q) score += 68;
    else if (kw.startsWith(q)) score += 46;
    else if (kw.includes(q)) score += 32;
  }

  if (item.descLower.includes(q)) score += 22;

  if (score === 0 && /^[a-z0-9]{3,}$/.test(q)) {
    for (const tok of item.combinedTokens) {
      if (withinOneEdit(q, tok)) {
        score = Math.max(score, 30);
        break;
      }
      if (q.length >= 3 && tok.length <= q.length + 4 && isSubsequence(q, tok)) {
        score = Math.max(score, 20);
      }
    }
  }

  return score;
}

export function searchHomeTools(query: string): Tool[] {
  const q = query.toLowerCase().trim();
  if (!q) return tools;

  const index = getSearchIndex();
  const words = q.split(/\s+/).filter(Boolean);

  const scored: Array<{ tool: Tool; score: number }> = [];

  for (const item of index) {
    let total = scoreSingleToken(item, q);
    if (words.length > 1) {
      let matchedWords = 0;
      let wordSum = 0;
      for (const w of words) {
        const s = scoreSingleToken(item, w);
        if (s > 0) {
          matchedWords++;
          wordSum += s;
        }
      }
      if (matchedWords === words.length) {
        total += wordSum + 30;
      } else if (matchedWords > 0) {
        total += (wordSum / words.length) * 0.6;
      }
    }

    if (total > 0) {
      scored.push({ tool: item.tool, score: total });
    }
  }

  scored.sort((a, b) => b.score - a.score);
  return scored.map((entry) => entry.tool);
}
