# 描红 Miaohong

照着范字练中文和英文打字的网站。浅墨的范字，打对了变成浓墨。

网址：https://miaohong.duckdns.org

> 正在开发。现在可以用几句固定的中文和英文练习，中文带拼音和读音对照。词库和诗词还没有加入。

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

## 字体来源

字体都放在网站自己的文件里，许可都是 SIL Open Font License 1.1，全文在 [public/licenses](public/licenses)。

| 字体 | 用在哪里 | 来源 |
|---|---|---|
| Source Serif 4 | 拼音、英文 | `@fontsource-variable/source-serif-4` |
| Noto Serif SC 思源宋体 | 中文内容和标题 | `@fontsource-variable/noto-serif-sc` |
| Figtree | 菜单、按钮、数据 | `@fontsource-variable/figtree` |

## 拼音来源

拼音和多音字的读音来自 [pinyin-pro](https://github.com/zh-lx/pinyin-pro)，MIT 许可，全文在 [public/licenses](public/licenses)。
