# 描红 Miaohong

照着范字练中文和英文打字的网站。浅墨的范字，打对了变成浓墨。

网址：https://miaohong.duckdns.org

> 正在开发。现在可以练诗词、中文句子和词汇、英文短文和单词，也可以添加自己的文本；中文带拼音和读音对照；成绩会记下来，画成曲线。换主题和字体还没有加入。

## 在本地运行

需要 Node 22.22 或更新的版本。

```bash
npm install
npm run dev
```

第一次跑测试之前，先安装 Playwright 用的浏览器：

```bash
npx playwright install chromium webkit
```

```bash
npm run check
```

它依次跑 lint、类型检查、单元测试、build 和浏览器测试（Chromium 和 WebKit）。

## 隐私

没有后端，也不调用外部服务。设置、文本和成绩只保存在你自己的浏览器里。

清除浏览数据或者换电脑，它们就没有了。Safari 还可能清掉一个星期没有打开过的网站的数据。成绩页可以把所有数据导出成一个 JSON 文件，再导入回来，导入时不会覆盖已有的数据。

## 内容来源

原文都在 [data-src](data-src)。改了原文以后运行 `npm run content`，会重新生成带拼音的数据文件和[多音字核对表](data-src/多音字核对表.md)。

| 内容 | 数量 | 来源 |
|---|---|---|
| 诗词 | 唐诗 20 首，宋词 10 首 | 和 [chinese-poetry](https://github.com/chinese-poetry/chinese-poetry)（MIT 许可，全文在 [public/licenses](public/licenses)）逐字比对，再按通行的课本版本修改。改动列在[核对清单](data-src/核对清单.md)里 |
| 中文词汇 | 492 个 | 为这个项目整理，多选容易混淆前后鼻音和平翘舌的词 |
| 英文单词 | 503 个 | 为这个项目整理，英式拼写 |
| 中文句子 | 50 句 | 为这个项目写的 |
| 英文短文 | 12 篇 | 为这个项目写的 |

## 字体来源

字体都放在网站自己的文件里，许可都是 SIL Open Font License 1.1，全文在 [public/licenses](public/licenses)。

| 字体 | 用在哪里 | 来源 |
|---|---|---|
| Source Serif 4 | 拼音、英文 | `@fontsource-variable/source-serif-4` |
| Noto Serif SC 思源宋体 | 中文内容和标题 | `@fontsource-variable/noto-serif-sc` |
| Figtree | 菜单、按钮、数据 | `@fontsource-variable/figtree` |

## 拼音来源

拼音和多音字的读音来自 [pinyin-pro](https://github.com/zh-lx/pinyin-pro)，MIT 许可，全文在 [public/licenses](public/licenses)。
