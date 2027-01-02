'use client';

import { ArrowUpRight, Terminal } from 'lucide-react';
import ToolShell from '@/components/ToolShell';
import { useToolHistory } from '@/lib/useToolHistory';

interface CompilerSite {
  name: string;
  url: string;
  desc: string;
  icon: string;
}

interface LanguageGroup {
  language: string;
  icon: string;
  sites: CompilerSite[];
}

const compilers: LanguageGroup[] = [
  {
    language: 'C / C++',
    icon: '⚙️',
    sites: [
      {
        name: 'OnlineGDB',
        url: 'https://www.onlinegdb.com/',
        desc: '支持 C/C++/Java/Python 等，内置调试器',
        icon: '🟢',
      },
      {
        name: 'Compiler Explorer',
        url: 'https://godbolt.org/',
        desc: 'Godbolt 编译器探索器，查看汇编输出',
        icon: '🔬',
      },
      {
        name: 'Programiz',
        url: 'https://www.programiz.com/c-programming/online-compiler/',
        desc: '简洁易用，适合初学者',
        icon: '📘',
      },
    ],
  },
  {
    language: 'Python',
    icon: '🐍',
    sites: [
      {
        name: 'Programiz',
        url: 'https://www.programiz.com/python-programming/online-compiler/',
        desc: '简洁易用，支持 Python 3',
        icon: '📘',
      },
      {
        name: 'OnlineGDB',
        url: 'https://www.onlinegdb.com/online_python_compiler',
        desc: '支持调试，可安装 pip 包',
        icon: '🟢',
      },
      {
        name: 'Replit',
        url: 'https://replit.com/',
        desc: '在线 IDE，支持 50+ 语言，可多人协作',
        icon: '⚡',
      },
    ],
  },
  {
    language: 'Java',
    icon: '☕',
    sites: [
      {
        name: 'OnlineGDB',
        url: 'https://www.onlinegdb.com/online_java_compiler',
        desc: '支持 Java 17，内置调试器',
        icon: '🟢',
      },
      {
        name: 'Programiz',
        url: 'https://www.programiz.com/java-programming/online-compiler/',
        desc: '简洁界面，快速编译运行',
        icon: '📘',
      },
      {
        name: 'JDoodle',
        url: 'https://www.jdoodle.com/online-java-compiler/',
        desc: '支持多版本 Java，可保存代码',
        icon: '📝',
      },
    ],
  },
  {
    language: 'JavaScript / TypeScript',
    icon: '📜',
    sites: [
      {
        name: 'CodePen',
        url: 'https://codepen.io/',
        desc: '前端代码在线编辑器，实时预览',
        icon: '✏️',
      },
      {
        name: 'JSFiddle',
        url: 'https://jsfiddle.net/',
        desc: '经典前端在线编辑器，支持框架',
        icon: '🎯',
      },
      {
        name: 'TypeScript Playground',
        url: 'https://www.typescriptlang.org/play',
        desc: 'TypeScript 官方在线编辑器',
        icon: '🔷',
      },
    ],
  },
  {
    language: 'Go',
    icon: '🐹',
    sites: [
      {
        name: 'Go Playground',
        url: 'https://go.dev/play/',
        desc: 'Go 官方在线运行环境',
        icon: '🔵',
      },
      {
        name: 'OnlineGDB',
        url: 'https://www.onlinegdb.com/online_go_compiler',
        desc: '支持 Go 调试',
        icon: '🟢',
      },
      {
        name: 'Programiz Go',
        url: 'https://www.programiz.com/golang/online-compiler/',
        desc: '简洁易用，快速编写运行 Go 代码',
        icon: '📘',
      },
    ],
  },
  {
    language: 'Rust',
    icon: '🦀',
    sites: [
      {
        name: 'Rust Playground',
        url: 'https://play.rust-lang.org/',
        desc: 'Rust 官方在线编辑器',
        icon: '🦀',
      },
      {
        name: 'OnlineGDB',
        url: 'https://www.onlinegdb.com/online_rust_compiler',
        desc: '支持 Rust 编译运行',
        icon: '🟢',
      },
      {
        name: 'Rust Explorer',
        url: 'https://rust.godbolt.org/',
        desc: '查看生成的汇编代码',
        icon: '🔬',
      },
    ],
  },
  {
    language: 'MATLAB / Octave',
    icon: '📊',
    sites: [
      {
        name: 'Octave Online',
        url: 'https://octave-online.net/',
        desc: 'GNU Octave 免费在线版，兼容 MATLAB 语法',
        icon: '🔵',
      },
      {
        name: 'MATLAB Online',
        url: 'https://matlab.mathworks.com/',
        desc: 'MathWorks 官方在线版（需账号）',
        icon: '📐',
      },
      {
        name: 'Tutorialspoint MATLAB',
        url: 'https://www.tutorialspoint.com/execute_matlab_online.php',
        desc: '轻量级 MATLAB/Octave 在线运行环境',
        icon: '⚡',
      },
    ],
  },
  {
    language: 'SQL',
    icon: '🗄️',
    sites: [
      {
        name: 'DB Fiddle',
        url: 'https://www.db-fiddle.com/',
        desc: '支持 MySQL/PostgreSQL/SQLite 在线运行',
        icon: '🗄️',
      },
      {
        name: 'SQLite Online',
        url: 'https://sqliteonline.com/',
        desc: 'SQLite 在线编辑器',
        icon: '📦',
      },
      {
        name: 'SQL Fiddle',
        url: 'http://sqlfiddle.com/',
        desc: '经典 SQL 在线练习工具',
        icon: '📝',
      },
    ],
  },
];

export default function OnlineCompilerPage() {
  useToolHistory('online-compiler');

  return (
    <ToolShell
      title="在线编译器"
      toolId="online-compiler"
      category="dev"
      maxWidth="2xl"
      icon={
        <Terminal
          className="w-4 h-4"
          style={{ color: 'var(--home-accent-ink)' }}
          strokeWidth={2.1}
        />
      }
    >
      <div className="animate-fade-in">
        <div className="text-center mb-7">
          <h2
            className="text-2xl font-bold mb-1.5"
            style={{ color: 'var(--home-text-primary)' }}
          >
            在线编译器导航
          </h2>
          <p
            className="text-sm"
            style={{ color: 'var(--home-text-secondary)' }}
          >
            收录各大语言的在线编译运行工具，点击直达新标签页运行
          </p>
        </div>

        <div className="space-y-5">
          {compilers.map((group, gi) => (
            <section
              key={group.language}
              className="glass-card p-5 animate-slide-up"
              style={{ animationDelay: `${gi * 40}ms` }}
            >
              <div className="flex items-center gap-2 mb-3.5">
                <span className="text-xl">{group.icon}</span>
                <h3
                  className="font-bold text-base"
                  style={{ color: 'var(--home-text-primary)' }}
                >
                  {group.language}
                </h3>
              </div>
              <div className="space-y-2.5">
                {group.sites.map((site) => (
                  <a
                    key={site.name}
                    href={site.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-3 p-3 rounded-xl transition-all group"
                    style={{
                      backgroundColor: 'var(--home-input-bg)',
                      border: '1px solid var(--home-border-subtle)',
                    }}
                  >
                    <span className="text-lg shrink-0">{site.icon}</span>
                    <div className="flex-1 min-w-0">
                      <p
                        className="text-sm font-semibold"
                        style={{ color: 'var(--home-text-primary)' }}
                      >
                        {site.name}
                      </p>
                      <p
                        className="text-xs truncate mt-0.5"
                        style={{ color: 'var(--home-text-secondary)' }}
                      >
                        {site.desc}
                      </p>
                    </div>
                    <ArrowUpRight
                      className="w-4 h-4 shrink-0 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                      style={{ color: 'var(--home-accent-ink)' }}
                    />
                  </a>
                ))}
              </div>
            </section>
          ))}
        </div>
      </div>
    </ToolShell>
  );
}
