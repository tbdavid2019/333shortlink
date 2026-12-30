# CHANGELOG & Deployment Gotchas (開發與部署備忘錄)

## 📅 [2026-12-30] Dependabot 安全警示修補

* 透過 `pnpm-workspace.yaml` overrides 將 `node-forge` 升級至 `1.5.0`、`tar` 升級至 `^8.2.3`（最新版），並將直接依賴 `ua-parser-js` 升級至 `^2.0.11`、`minimatch`（11.x）升級至 `11.0.31`，清除全部 open 警示。

## 📅 [2026-12-05] 修復已登入首頁跳轉 404 問題與修補全數 Dependabot 安全警示

* **修復已登入用戶開啟首頁跳轉 `/dashboard/links` 顯示 404（Zod v4 相容性）**：
  * **問題根因**：先前升級 `zod` 至 `4.6.x`，但 `@vee-validate/zod@4.15.1` 與 `app/components/ui/auto-form/` 仍呼叫 Zod v3 內部 API（`value._def.defaultValue()`、`_def.typeName`、`_def.values`、`_def.type`），導致已登入狀態訪問 `/`（含 `glsoft.ai`）由 `auth.global.ts` 自動導向 `/dashboard/links` 時拋出 `TypeError: t._def.defaultValue is not a function`，並被 `app/error.vue` 顯示為 404 畫面。
  * **程式碼修正**：
    * 新增 [`app/utils/zod-typed-schema.ts`](app/utils/zod-typed-schema.ts)，實作相容 Zod v4（與 Zod v3）的 `toTypedSchema`，正確處理 `def.defaultValue` 取值、`invalid_union` 的 `errors` 結構與巢狀路徑描述。
    * 更新 [`app/components/ui/auto-form/utils.ts`](app/components/ui/auto-form/utils.ts)、[`AutoForm.vue`](app/components/ui/auto-form/AutoForm.vue)、[`AutoFormFieldObject.vue`](app/components/ui/auto-form/AutoFormFieldObject.vue) 與 [`AutoFormFieldArray.vue`](app/components/ui/auto-form/AutoFormFieldArray.vue)，共用 `buildObjectShapes` 並支援 Zod v4 的 `def.type`、`options` / `entries` 與 `element`。
    * 更新 [`app/components/dashboard/links/Editor.vue`](app/components/dashboard/links/Editor.vue) 改用 `~/utils/zod-typed-schema`。
    * 強化 [`app/error.vue`](app/error.vue)：僅在 `404` 時顯示 `404.svg`，非 404 執行期錯誤改顯示實際狀態碼與錯誤訊息及返回首頁按鈕，避免將 500 例外誤判為 404。
* **修補全數 Dependabot 安全警示與 `pnpm audit` 漏洞（0 vulnerabilities）**：
  * 將 [`package.json`](package.json) 之 `nuxt` 升級至 `^4.7.1`（連帶更新 `@nuxt/nitro-server`、`@nuxt/vite-server`、`@nuxt/schema` 至 `4.7.1`）。
  * 於 [`pnpm-workspace.yaml`](pnpm-workspace.yaml) 更新 `@intlify/*` 與 `vue-i18n` 至 `11.4.25`，並透過 `overrides` 將 `tar`（`^8.1.3`）、`glob`（`^14.0.7`）、`node-forge`（`^1.4.4`）、`minimatch`（`^11.0.10`）、`cross-spawn`（`^7.1.2`）、`ws`（`^8.23.1`）、`terser`（`^5.51.4`）鎖定至修補版本，`pnpm audit` 降至 `0` 項弱點。
* **測試驗證**：新增 [`tests/zod-typed-schema.spec.ts`](tests/zod-typed-schema.spec.ts) 覆蓋 Zod v4 預設值、`cast`、`parse`、`describe` 與 `auto-form` 工具函式；`pnpm lint`（0 errors）、`pnpm build:worker`、`pnpm test`（13 個測試檔、69 項測試）、`pnpm audit`（0 vulnerabilities）與本機 `wrangler dev` 已登入 `/` → `/dashboard/links` 端對端驗證全數通過。
* **部署備註**：本機工作目錄未含 `wrangler.local.jsonc` / `wrangler.*.local.jsonc`（僅含範本 `wrangler.jsonc`），需於設定真實 KV Namespace ID 後執行 `pnpm run deploy` 或 `pnpm run deploy:all` 更新線上 Worker（包含 `glsoft.ai`）。

## 📅 [2026-11-12] Node.js 22 安全版本升級

* 將 `.node-version` 升級至 `22.23.5`，防護 Node.js 官方 2026-11-11 發布之多項 High severity 安全性漏洞修補。


## 📅 [2026-10-29] Dependabot 安全警示修補

* 將 `@intlify/core`、`@intlify/core-base`、`@intlify/shared`、`@intlify/message-compiler` 與 `vue-i18n` 統一鎖定至 `11.4.14`，修補 Vue I18n 的 7 筆 XSS 與跳脫處理警示；Schema 與環境變數無變更。
* `deepmerge@4.3.1` 尚無上游修補版，現有 pnpm patch 會在來源及目標物件合併時拒絕 `__proto__`，並附原型污染回歸測試；GitHub 告警以已緩解風險結案並記錄此理由。
* 部署沿用既有 Worker 設定，安裝需保留 `pnpm-workspace.yaml`、`pnpm-lock.yaml` 與 `patches/`。

## 📅 [2026-10-29] 轉場頁內容安全修補

* 使用 HTML 解析與允許清單過濾轉場頁內容及設定頁預覽，移除指令碼、事件處理器、不安全的網址協定與任意樣式屬性，並保留常見格式、圖片與安全連結。
* 新增惡意 HTML 與 Worker 回應的回歸測試；Schema 與環境變數維持原狀。既有自訂內容在顯示時套用新規則，部署需依更新後的 lockfile 安裝依賴。

## 📅 [2026-10-29]

### 📌 deepmerge 安全補丁

* 為間接依賴 `deepmerge@4.3.1` 加入 pnpm 本地補丁，過濾來源及目標物件的 `__proto__`，涵蓋套件三個 JavaScript 入口；上游目前尚未提供修補版本，GitHub 仍可能依版本顯示告警。
* 新增原型污染回歸測試與測試用途的開發依賴。部署時需保留 `patches/` 並依 lockfile 安裝；上游發布修補版後應移除補丁並更新依賴。Schema 無變更。

### 📌 LINE 瀏覽器與預覽爬蟲辨識

* 縮小社群預覽的 User-Agent 判斷，讓 LINE 內建瀏覽器依連結設定正常跳轉，LINE 預覽爬蟲仍取得 Open Graph 資訊。
* 新增 LINE 預覽及內建瀏覽器的跳轉回歸測試；地理資訊仍採用 Cloudflare 請求 IP 的估算結果。爬蟲流量預設計入統計，可使用 `NUXT_DISABLE_BOT_ACCESS_LOG=true` 排除已辨識的爬蟲；既有統計資料不會回溯修正。
* Schema 無變更；部署依既有 Worker 流程進行。

## 📅 [2026-10-28]

### 📌 Dependabot 相依套件安全更新與 Vitest 4 遷移

* **修補可修補的 Dependabot 警示**：更新 Nuxt、Zod、Vitest、Cloudflare Workers Vitest plugin 與 `cf` CLI，並在 `pnpm-workspace.yaml` 鎖定仍受上游套件範圍限制的修補版解析；包含 `undici`、MapLibre、Vue server renderer、Sharp 等套件。
* **移除過期測試依賴**：刪除只用於產生測試資料的 `@anatine/zod-mock` 與 `@faker-js/faker`，改用明確的 URL/slug fixture，讓測試資料可重現並支援 Zod 4。
* **遷移 Cloudflare Workers 測試設定**：改用 `@cloudflare/vitest-plugin` 的 `cloudflareTest()` API，新增不含遠端 AI 綁定的 `wrangler.test.jsonc`，讓測試以本機模擬執行；`tsconfig.json` 同步更新 Cloudflare 測試型別路徑。
* **未修補警示**：`deepmerge@4.3.1` 仍有 1 項 low severity 警示，上游目前未提供修補版；該套件由 Nuxt/Nitro build 工具鏈間接引入。
* **部署結果**：使用 `pnpm run deploy:all` 成功發布 `aiurltw`（`aiurl.tw`、`x.aiurl.tw`）與 `sink`（`glsoft.ai`）；部署後 `aiurl.tw`、`glsoft.ai` 首頁皆回應 HTTP 200。
* **驗證結果**：Vitest 11 個測試檔、60 項測試全數通過；lint 0 errors（保留 1 個既存 Tailwind class warning）；Cloudflare Worker production build 與雙 Worker 部署成功。

## 📅 [2026-10-06]

### 📌 標題去「開源」化與專業短網址品牌調校 (Title & SEO Neutralization - Remove "Open-Source")

* **全站標題 (Title) 與 SEO Meta 去「開源」化**：
  * **繁體中文 (`i18n/locales/zh-TW.json`)**：SEO 標題調整為「現代化極速短網址服務 | 隱私安全・即時分析・客製跳轉」，描述同步去「開源」字樣，凸顯極速、穩定、隱私安全之核心價值。
  * **簡體中文 (`i18n/locales/zh-CN.json`)**：SEO 標題調整為「现代化极速短链接服务 | 隐私安全・即时分析・客制跳转」。
  * **英文與多語系 (`en-US`, `de-DE`, `fr-FR`, `vi-VN`)**：標題全面去除 `Open-Source` / `open source` / `mã nguồn mở`，統一聚焦為 `Modern URL Shortener | Fast, Secure & Custom Redirects`。
  * **全站應用設定 (`app/app.config.ts`)**：全域預設 description 去除「開源」，維護產品純粹、商務與專業形象。
  * **社群分享橫幅 (`public/banner.svg` & `public/banner.png`)**：
    * 頂部副標題由「⚡ 極速開源・安全隱私・即時分析短網址」校正為「⚡ 極速穩定・安全隱私・即時分析短網址」。
    * 英文描述由 `Modern, High-Performance Open-Source URL Shortener.` 調整為 `Modern, High-Performance URL Shortener.`。
    * 特色膠囊（Feature Pill）由 `Open Source` 替換為 `Privacy First`。
    * 透過 Sharp 重新編譯生成標準 1200x630px 社群預覽圖。
  * **單元測試同步驗證 (`tests/seo.spec.ts`)**：測試案例加入反向斷言 `expect(html).not.toContain('現代化極速開源短網址服務')` 與 `expect(html).not.toContain('Modern Open-Source URL Shortener')`，確保未來回歸零風險。

### 📌 中文排版層級全面升級放大與登入版面大氣重構 (CJK Typography Scale & Login Layout Upgrade)

* **中文字體視覺比例深度校正與層級大幅放大 ([`app/layouts/auth.vue`](app/layouts/auth.vue) & [`app/components/login/index.vue`](app/components/login/index.vue))**：
  * **正視中文字（方塊字）與西文字之視覺體積差異**：西文字母具備上下伸展（Ascender / Descender）與寬窄變化，在 11-14px 仍具基本辨識度；而中文方塊字筆畫密集（8-20+ 筆劃密集於方塊內），微縮尺寸極易模糊失真。全面破除預設西文小字限制，將中文字體依視覺光學比例全面放大升級。
  * **登入頁左側主視覺全面擴展**：
    * **主標題大器居首**：由原先 `text-3xl xl:text-4xl` 大幅升級至 `text-4xl sm:text-5xl lg:text-5xl xl:text-6xl font-black leading-[1.15]`，在桌面寬螢幕展現極致視覺震撼力與權威感。
    * **副標題與描述文案放大**：由 `text-base` 升級為 `text-lg sm:text-xl lg:text-2xl leading-relaxed text-[#dbe8cb]/95`，閱讀清晰不費力。
    * **內容容器寬度倍增**：由狹窄拘謹的 `max-w-md`（448px）擴展至 `max-w-xl xl:max-w-2xl`（672px），徹底消除大螢幕上過度空曠的黑底真空感。
    * **「跳轉示意」與「Tabs URL Copy」卡片字級升級**：內部原先模糊之 `text-[11px]` 全部躍升至 `text-xs sm:text-sm` 及 `text-sm sm:text-base`，內襯墊與圖標（Arrow / Chrome）同步加大，視覺重心勻稱協調。
    * **品牌標誌與技術提供**：頂部 Logo 放大至 `:size="56"`，品牌字躍升至 `text-xl sm:text-2xl font-black`；底部「技術提供 `david888.com`」擴大為 `text-sm sm:text-base font-bold`。
  * **右側登入卡片容器與元件尺寸升級**：
    * **卡片本體加寬與呼吸感**：容器由 `max-w-md` 拓寬為 `max-w-lg xl:max-w-xl`，內襯墊增至 `p-8 sm:p-12`。
    * **標題與內文**：標題放大至 `text-3xl sm:text-4xl lg:text-[2.6rem] font-black`，描述文案提升為 `text-base sm:text-lg`。
    * **Passkey 按鈕與輸入框加高加重**：Passkey 主要按鈕加高至 `h-14 sm:h-16 text-base sm:text-lg font-bold`；Site Token 輸入框與提交按鈕加高至 `h-13 sm:h-14 text-base sm:text-lg`，點擊與觸控反饋更為紮實穩健。
* **原生 CJK 字型堆疊與渲染優化 ([`app/assets/css/tailwind.css`](app/assets/css/tailwind.css))**：
  * 在 `body` 明確定義原生繁簡黑體字族優先鏈（`PingFang TC`, `Noto Sans TC`, `Microsoft JhengHei`），確保在 macOS、Windows、iOS、Android 各端均展現最高品質的黑體骨架與筆畫銳利度。
* **橄欖綠「333 短址」Logo 字級光學校準 ([`app/components/BrandLogo.vue`](app/components/BrandLogo.vue) & [`scripts/build-assets.mjs`](scripts/build-assets.mjs))**：
  * 重新調整向量字重與字號：數字 `333` 字級提升至 `40px`（`font-weight="900"`），「`短址`」字級提升至 `26px`（`font-weight="800"`、`letter-spacing: 2px`），並同步以 Sharp 重新編譯各尺寸圖標、橫幅與 Favicon。


* **全新橄欖綠「333 短址」品牌視覺標誌 ([`app/components/BrandLogo.vue`](app/components/BrandLogo.vue))**：
  * **字藝排列**：改為雙層居中排列——上層醒目呈現加粗特黑幾何數字 `333`（`font-weight="900"`），下層以現代黑體排印帶字距之 `短址`（`font-weight="700"`、`letter-spacing="3px"`）。
  * **橄欖綠雙漸層徽章**：採用奢華質感之橄欖綠（`#668235` → `#4c6224` → `#303e16`）搭配微透亮邊框光暈（`rgba(255,255,255,0.35)`），全站各尺寸圖標（`public/icon.png`、`public/banner.png`、`favicon.ico` 等）均透過 [`scripts/build-assets.mjs`](scripts/build-assets.mjs) 原生向量重繪渲染。
* **登入首頁字藝與色彩深度融合 ([`app/layouts/auth.vue`](app/layouts/auth.vue) & [`app/components/login/index.vue`](app/components/login/index.vue))**：
  * **左側側邊欄沈浸式橄欖底色**：由冷翡翠色全面升級為溫潤沉穩的深橄欖絲絨色（`bg-[#18210e]`），並搭配橄欖金亮色（`#cde49e`、`#8fa85b`）強化「連結跳轉示意」與「Tabs URL Copy」卡片視覺重心。
  * **主次字藝層次昇華**：首頁主標題採用特黑 `font-extrabold tracking-tight text-balance`；短網址與原始連結採用 `font-mono tracking-tight` 明顯區分自然語言與網址代碼；登入按鈕與圖示色彩與橄欖品牌調性完美一體。

* **全站底層排版渲染優化 ([`app/assets/css/tailwind.css`](app/assets/css/tailwind.css))**：
  * 啟用 `antialiased` 與 `text-rendering: optimizeLegibility`，顯著改善各作業系統（macOS / Windows / iOS / Android）下 CJK 中文字體與無襯線拉丁字元之邊緣鋸齒。
  * 開啟 OpenType 高級排版特性（`cv02`, `cv03`, `cv04`, `cv11`），使數字、標點及字母組合更為勻稱。
  * 品牌客製化文字選取樣式（`::selection` 改為翡翠綠微透亮綠底色），消除瀏覽器預設死板藍底，提升視覺沉浸感。
* **登入畫面文字層級與對比調校 ([`app/layouts/auth.vue`](app/layouts/auth.vue) & [`app/components/login/index.vue`](app/components/login/index.vue))**：
  * 主標題導入 `text-balance`（`text-wrap: balance`），杜絕多國語系下標題行末孤字（Orphan Word）現象。
  * 深色底色（`#102c28`）排版光學校正：放寬 Display 字體字距（`tracking-normal`）並校正行高（`leading-[1.2]`），提升低對比暗底易讀性。
  * 網址識別符號（URL Identifiers）採用等寬字體（`font-mono tracking-tight`），增強機器可讀性與短網址識別感。
  * 警告提示框內 Inline Code 標籤重構，搭配 `rounded-md bg-muted px-1.5 py-0.5 font-mono text-xs font-semibold` 強化代碼質感。

### 📌 登入頁左側側邊欄新增「技術提供 david888.com」與「Tabs URL Copy」擴充功能推廣卡片 (Login Sidebar Enhancement)

* **新增「技術提供 david888.com」標註**：
  * 於登入頁面左側側邊欄底部（以及行動裝置視圖底端）加入「技術提供 `david888.com`」連結標註，支援 6 國語言（`zh-TW`、`zh-CN`、`en-US`、`fr-FR`、`de-DE`、`vi-VN`）。
* **新增「Tabs URL Copy」Chrome 擴充功能推廣推薦**：
  * 於登入頁左側區域新增專屬 Chrome 擴充功能推薦卡片，直接導向至 Chrome Web Store 頁面。
  * 支援多國語系推廣文案，提供一鍵大量複製分頁網址與短網址管理協同體驗。
* **更新本機 Wrangler CLI**：
  * 將開發相依套件 `wrangler` 從 `4.45.3` 更新至 `4.147.0`，同步更新 `pnpm-lock.yaml`。
  * 此版本提供 `wrangler pages deployment delete`，可清理 Cloudflare Pages 專案的舊部署記錄。
  * 無應用程式 schema 或部署設定變更。

## 📅 [2026-09-30]

### 📌 徹底修復 333 Logo 組件打包解析與重新導出標準 OpenGraph 橫幅 (Brand Logo Bundling Fix & Balanced OpenGraph Banner)

* **修復 333 BrandLogo 組件打包與解析機制**：
  * **根治 Nuxt 組件解析失效**：原先放置於 `app/components/ui/` 的組件因 `shadcn-nuxt` 設定 `prefix: ''`，導致模板使用 `<UiBrandLogo>` 時無法正確解析成全域組件。新增獨立組件 [`app/components/BrandLogo.vue`](app/components/BrandLogo.vue) 並於 [`app/layouts/auth.vue`](app/layouts/auth.vue)、[`app/components/login/index.vue`](app/components/login/index.vue) 與 [`app/components/layouts/Header.vue`](app/components/layouts/Header.vue) 採顯式引入（Explicit Import），確保前端客戶端 Bundle（`dist/public/_nuxt/SDeNMG88.js`）100% 完整打包內建 SVG 向量與漸層定義。
  * **全面替換舊有圖標資源**：透過 [`scripts/build-assets.mjs`](scripts/build-assets.mjs) 重新生成全套高解析度 333 Badge 圖示，包含 [`public/sink.png`](public/sink.png)、[`public/favicon.ico`](public/favicon.ico)、[`public/icon.png`](public/icon.png)、[`public/icon-192.png`](public/icon-192.png)、[`public/android-chrome-512x512.png`](public/android-chrome-512x512.png) 等，徹底清除舊版閃電圖示殘留。
* **重構完美平衡之 1200x630px OpenGraph 橫幅 ([`public/banner.png`](public/banner.png))**：
  * **修復圖像位移裁切與歪斜問題**：先前的 `banner.png` 因裁切偏移導致上方標籤邊界被切、右側字樣截斷、左側 Logo 消失。現透過原生 SVG 佈局與標準 Sharp 渲染管道重構，精確控制安全邊界（Safe Padding），左右預留 100px 對稱留白。
  * **醒目呈現 333 品牌徽章**：於左側黃金視覺焦點置入 120x120px 翡翠綠漸層圓角徽章，搭配微發光陰影與俐落清晰的白色 `333` 圓潤幾何字樣。
  * **完美相容各社群平台預覽**：無論在 X (Twitter) Card、Facebook、Telegram 或 LinkedIn，均能完整展現「333shortlink 品牌 Logo」、「極速開源・安全隱私・即時分析短網址」以及 5 項核心特色標籤（Fast Redirection, Passkey WebAuthn, Real-time Analytics, Custom Transition, Open Source），無任何字元溢出或邊界裁切。

### 📌 修正 ai360 Worker 目標名稱 (aiurltw) 與保留多 Token 驗證 (Worker Target Correction & Auth Token Preservation)

* **修正 Cloudflare Worker 目標部署實體**：
  * 將 `wrangler.ai360.local.jsonc` 之 Worker 名稱由預設 `sink` 修正為目標 Worker 名稱 `aiurltw`。
  * 明確綁定環境變數 `NUXT_SITE_TOKEN`、`NUXT_CF_ACCOUNT_ID`、`NUXT_CF_API_TOKEN`，確保多組管理員 Token（含 `0906541100`、`miru2026`、`OtwD-9Gk-dn1`）100% 正確生效。
  * 重新部署至 `aiurltw` 並將自訂網域 `aiurl.tw` 與 `x.aiurl.tw` 完整切換導向至 `aiurltw`。
  * 清理錯誤建立之暫存 Worker `sink`，避免網域衝突與未授權登入失敗。

### 📌 支援多語系動態 SEO 與 En | 繁體 介面語系切換器 (Dynamic Multi-Language SEO & Locale Switcher)

* **徹底消除繁體中文硬編碼，實現全動態 SSR 多語系 SEO**：
  * **i18n 多國語言字典擴充**：於全數 6 種語系字典（`en-US.json`、`zh-TW.json`、`zh-CN.json`、`fr-FR.json`、`de-DE.json`、`vi-VN.json`）新增專屬 `"seo"` 字典區塊（`seo.title` 與 `seo.description`）。
  * **動態 SSR HTML `<head>`**：
    * 於 [`app/app.vue`](app/app.vue) 透過 `useI18n()` 響應式計算 `seoTitle`、`seoDescription`、`ogImageAlt`。
    * 動態映射 `ogLocale`（例如 `en-US` 轉為 `en_US`，`zh-TW` 轉為 `zh_TW`）。
    * 動態更新 `<html lang="...">` 屬性（`en-US`, `zh-TW`, `zh-CN` 等），徹底擺脫硬編碼。
    * 於首頁 [`app/pages/index.vue`](app/pages/index.vue) 同步接入多語系 `t('seo.title')` 與 `t('seo.description')`。
* **全新 En | 繁體 語系切換組件 ([`app/components/SwitchLanguage.vue`](app/components/SwitchLanguage.vue))**：
  * **清晰視覺識別**：按鈕直觀顯示當前選擇語言之縮寫標籤（如 `En`、`繁體`、`简体`、`Fr`、`De`、`Vi`），配合語系圖示讓使用者一眼辨識。
  * **狀態指示與選單優化**：下拉選單中當前啟用的語系特別標示高亮字體與綠色打勾圖示（`Check`）。
  * **語系偏好持久化**：切換時自動寫入 `sink_i18n_redirected` Cookie（有效期限 1 年），確保使用者下次訪問或跨頁面時自動維持選擇之語系。
* **自動化測試套件擴充 ([`tests/seo.spec.ts`](tests/seo.spec.ts))**：
  * 新增傳送 `Accept-Language: zh-TW` 驗證繁體中文標題與描述之單元測試。
  * 新增傳送 `Accept-Language: en-US` 驗證英文標題（`Modern Open-Source URL Shortener`）與描述之單元測試。
  * 確保全站 11 個測試套件、60 項單元測試 100% 通過。

### 📌 修復 SEO Meta 標籤、OpenGraph 規範與全站 333 Logo 品牌升級 (SEO, Meta Tags & Brand Logo Upgrade)

* **修復 SEO、Canonical 與 OpenGraph 完整性（OG 評分提升至 100/100）**：
  * **動態 Canonical 與 `og:url`**：修復原先因預渲染導出 `undefined` 的問題，改由 Cloudflare Workers 邊緣 SSR 即時解析當前訪問之多網域（例如 `https://aiurl.tw` 與 `https://glsoft.ai`），動態產生對應的 `<link rel="canonical" href="...">` 與 `<meta property="og:url" content="...">`。
  * **移除首頁 `noindex, nofollow` 限制**：在 [`app/pages/index.vue`](app/pages/index.vue) 與 [`app/app.vue`](app/app.vue) 移除錯誤阻擋搜尋引擎爬蟲的指令，改為 `robots: 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1'`。
  * **優化 Title 與 Meta Description 規格長度**：
    * 抬頭改為推薦之 50–60 字元長度：`${siteBrand} — 現代化極速開源短網址服務 | 隱私安全・即時分析・客製跳轉`。
    * 描述改為客觀專注於短網址核心功能之 85 字元（110–160 字元最佳區間），去除過度宣傳詞彙與過度綁定字樣。
  * **OpenGraph 橫幅標準化與文案校正（1200x630px）**：
    * 校正橫幅文案與 Feature Pills，去除浮誇的「AI 原生短網址」與「Cloudflare Workers」行銷標籤，回歸短網址的核心能力（極速跳轉、Passkey 免密登入、即時數據分析、客製過渡頁面與開源部署）。
    * 以原生工具精確導出標準 1200x630px 之 [`public/banner.png`](public/banner.png)。
    * 於 `<head>` 明確標註 `og:image:width: 1200`、`og:image:height: 630`、`og:image:type: image/png` 以及絕對路徑 `og:image:secure_url`。
  * **清除硬編碼社群帳號**：移除舊有特定個人 Twitter handle（`@oobwei`），改為純淨動態配置。
* **全新 333 品牌 Logo 視覺體系升級**：
  * 新增 [`app/components/ui/BrandLogo.vue`](app/components/ui/BrandLogo.vue) 核心向量 Logo 組件，支援數字 `333` 圓潤幾何設計與漸層 Badge 雙重模式。
  * 全面替換頁首（`Header.vue`）、登入頁側邊欄（`auth.vue`）與後台登入框中的舊 `sink.png`。
  * 重新生成整套高解析度圖示資源：[`public/favicon.svg`](public/favicon.svg)、[`public/favicon.ico`](public/favicon.ico)、[`public/icon.png`](public/icon.png)、[`public/icon-192.png`](public/icon-192.png)、[`public/apple-touch-icon.png`](public/apple-touch-icon.png)。
* **專用伺服端 `/llms.txt` 與 `/llms-full.txt` 路由**：
  * 新增 [`server/routes/llms.txt.ts`](server/routes/llms.txt.ts)、[`server/routes/llms-full.txt.ts`](server/routes/llms-full.txt.ts) 與常數定義 [`server/utils/llms.ts`](server/utils/llms.ts)，確保無論是否啟用靜態資源皆能 100% 穩定秒級返回標準 Markdown 內容。
  * 新增單元測試 [`tests/seo.spec.ts`](tests/seo.spec.ts) 與 [`tests/llms.spec.ts`](tests/llms.spec.ts)，全站測試套件擴充至 11 個測試檔、59 項測試 100% 通過。
* **Cloudflare Custom Domain 綁定與全域快取清除優化**：
  * 在 `wrangler.*.local.jsonc` 顯式配置 `routes`（`aiurl.tw` 與 `x.aiurl.tw` 開啟 `custom_domain: true`），解決 Cloudflare 預設舊 Worker 路由占用問題，使 `aiurl.tw` 成功直接由最新 `sink` Worker 驅動。
  * 強化 [`scripts/purge-cache.mjs`](scripts/purge-cache.mjs)，當傳入 `all` 時自動透過 `cf zones list` 抓取所屬所有 Zone ID 進行無縫快取清空。

### 📌 支援 llms.txt 規範標準與升級 Google Chrome WebMCP 官方規格 (Support llms.txt Standard & Chrome WebMCP Specification)

* **支援 llms.txt 規範標準 ([llmstxt.org](https://llmstxt.org/))**：
  * 新增 [`public/llms.txt`](public/llms.txt)：依據 llmstxt.org 標準編寫之精簡機器可讀摘要，提供 H1 抬頭、區塊引言說明、MCP 服務端點、全功能工具清單（`shorten_url`、`lookup_link`、`list_links`、`delete_link`、`get_link_analytics`、`get_service_info`）與模組化文件索引。
  * 新增 [`public/llms-full.txt`](public/llms-full.txt)：包含系統架構、MCP JSON-RPC 2.0 協議結構、工具參數 Schema、安全防護與各平台客戶端整合的完整串接 Markdown 文件，供大語言模型直接載入 Context Window。
  * 更新 [`app/app.vue`](app/app.vue)：於全站 HTML `<head>` 自動注入 `<link rel="help" type="text/markdown" href="/llms.txt" title="LLMs.txt">` 與 `<link rel="alternate" type="text/markdown" href="/llms.txt" title="LLMs.txt">`，提供 AI Agent 與網路爬蟲自動探索標準。
* **全面對齊 Google Chrome 官方 WebMCP 規格標準 ([developer.chrome.com/docs/ai/webmcp](https://developer.chrome.com/docs/ai/webmcp))**：
  * **工具安全標記（Annotations Metadata）**：
    * 於 [`server/utils/mcp.ts`](server/utils/mcp.ts)、[`app/plugins/webmcp.client.ts`](app/plugins/webmcp.client.ts) 與 [`public/.webmcp/bridge.js`](public/.webmcp/bridge.js) 為全數 6 個工具補齊 Chrome WebMCP `annotations` 規範：
      * `readOnlyHint`: 針對冪等性唯讀工具（`lookup_link`、`list_links`、`get_link_analytics`、`get_service_info`）宣告為 `true`，標明不會修改系統狀態。
      * `consequentialHint`: 針對不可逆的刪除工具（`delete_link`）宣告為 `true`，提示 Chrome 瀏覽器端 Agent 及 AI 客戶端於執行前強制彈窗向使用者請求確認。
      * `untrustedContentHint`: 明確標記外部不受信任字串之處理。
  * **AbortSignal 請求取消機制（Request Cancellation）**：
    * 在前端注入之 `document.modelContext.registerTool` 工具 `execute(args, options)` 中，將 `options.signal` 正確傳遞至底層 `fetch` / `$fetch`，支援當 Agent 或使用者中止對話時即時取消傳輸中的網路請求。
  * **模組化手冊擴充（`docs/mcp.md`）**：
    * 補充 Chrome 瀏覽器本地測試實驗旗標說明（`chrome://flags/#enable-webmcp-testing`）。
    * 提供 Model Context Tool Inspector Chrome 擴充套件除錯與工具沙盒測試指南。
    * 同步更新三語 README（`README.md`、`README.zh-TW.md`、`README.zh-CN.md`），納入 `/llms.txt` 與 WebMCP 最新規範。

### 📌 專案正式命名為 333shortlink 與全站開源資訊脫敏 (Project Renaming to 333shortlink & Neutralization)

* **專案全面重命名為 `333shortlink`**：
  * GitHub 儲存庫正式重命名為 `https://github.com/tbdavid2019/333shortlink`，更新 git origin 遠端位址。
  * 更新 [`package.json`](package.json) 專案名稱為 `"333shortlink"`。
  * 更新 [`wrangler.jsonc`](wrangler.jsonc) 與 [`wrangler.local.example.jsonc`](wrangler.local.example.jsonc) 之 Worker 名稱為 `"333shortlink"`。
  * 更新 [`app/app.config.ts`](app/app.config.ts) 與 [`app/composables/brand.ts`](app/composables/brand.ts) 的預設品牌 fallback 為中立開源名稱 `'333shortlink'`。
* **敏感個資、真實網域與 Zone ID 完全清除與安全脫敏**：
  * 徹底重構 [`scripts/purge-cache.mjs`](scripts/purge-cache.mjs)，移除非公開的特定 Zone ID 與特定網域名稱映射，改為從參數或環境變數動態傳入，確保腳本 100% 適用於任何開源使用者。
  * 清除 [`app/app.config.ts`](app/app.config.ts) 中所有個人私人信箱、社群帳號與部落格連結，回歸純淨開源中立預設值。
  * 清除 [`app/components/dashboard/settings/Index.vue`](app/components/dashboard/settings/Index.vue) 中的特定公司名稱範例佔位符。
  * 清除 [`.env.example`](.env.example) 中的特定名稱金鑰與私人網域範例。
  * 全面重構 [`README.md`](README.md) 與 [`docs/deployment/install-options.md`](docs/deployment/install-options.md)，清除所有本機絕對檔案路徑與私有公司資料，提供開源社群最專業乾淨的新手指南。

### 📌 動態多站台部署架構與開源新手指南 (Dynamic Multi-Site Deployment & Open Source Quickstart)

* **動態多站台部署管理器（`scripts/deploy.mjs`）**：
  * 徹底重構部署腳本，消除原先在 `package.json` 中寫死特定個人或站點帳號名稱的硬編碼設計。
  * 實作動態多站台探索與調度：
    * `pnpm run deploy`：自動部署至本地預設環境（`wrangler.local.jsonc` 或 `wrangler.jsonc`）。
    * `pnpm run deploy <site>`：動態匹配本地 `wrangler.<site>.local.jsonc` 進行單一站台部署（例如 `pnpm run deploy siteA`、`pnpm run deploy siteB`）。
    * `pnpm run deploy all`：自動掃描並探索本機所有 `wrangler.*.local.jsonc` 設定檔，僅編譯一次 Workers 產物，接著依序全自動部署至所有目標站點。
    * 支援 `--list` 列出本機偵測到的所有可用站台，以及 `--dry-run` 模擬解析目標設定檔而不觸發實體建置或上傳。
  * 未來無論新增多少個自訂站台或客戶環境，均只需新增對應的 `wrangler.<name>.local.jsonc`（受 `.gitignore` 保護，永不進入版本庫），無需改動任何專案原始碼或 `package.json`。
* **通用快取清除腳本（`scripts/purge-cache.mjs`）**：
  * 新增通用 Cloudflare 快取清除輔助工具，支援以 `pnpm run purge:cache <site>` 或 `pnpm run purge:cache all` 指定站台清除 CDN 快取。
* **開源版本庫新手安裝與 5 分鐘部署手冊（`README.md` & `docs/deployment/workers.md`）**：
  * 在 [`README.md`](README.md) 為開源社群及新進開發者編寫從零開始的完整 7 步驟指南：
    1. 環境需求與版本相容性（Node.js >= 22.18.0、pnpm）。
    2. 複製專案與安裝依賴。
    3. 本地環境變數設定（`.env`）。
    4. 本地開發伺服器啟動與熱重載（`pnpm dev`）。
    5. 5 分鐘快速部署至 Cloudflare Workers（建立 KV Namespace、私有配置 `wrangler.local.jsonc`、單鍵發布 `pnpm run deploy`）。
    6. 多站台/多租戶部署操作指南（`wrangler.<site>.local.jsonc` 與動態部署指令）。
    7. Passkey 首次註冊與全自動單元測試驗證（`pnpm test`）。
  * 同步更新 [`docs/deployment/workers.md`](docs/deployment/workers.md)，提供標準化的私有資源隔離指南。

* **全站多網域品牌動態化（Multi-Tenant Dynamic Domain Branding）**：
  * 新增 [`app/composables/brand.ts`](app/composables/brand.ts)（`useSiteBrand()`），自動根據當前瀏覽器 `window.location.host` 或 Nuxt 伺服端 `useRequestURL().host` 判定造訪網域，消除開源庫中寫死單一商業網域的問題。
  * 更新 [`app/components/layouts/Header.vue`](app/components/layouts/Header.vue)、[`app/components/layouts/Footer.vue`](app/components/layouts/Footer.vue)、[`app/components/dashboard/Breadcrumb.vue`](app/components/dashboard/Breadcrumb.vue)、[`app/layouts/auth.vue`](app/layouts/auth.vue) 及 [`app/app.vue`](app/app.vue)，使頁首、頁尾、後台麵包屑、登入側邊欄及 SEO / JSON-LD 結構化資料完全動態反映當前站點網域。
  * 更新 [`app/app.config.ts`](app/app.config.ts)、[`app/utils/login-copy.ts`](app/utils/login-copy.ts) 及多國語言字典（`i18n/locales/*.json`），將預設 fallback 品牌統一調整為中立開源名稱 `'333shortlink'`。
  * 更新 [`server/utils/passkey.ts`](server/utils/passkey.ts)，將 WebAuthn RP 名稱與使用者帳號識別動態綁定至 `challenge.rpId`，使 Touch ID / Face ID 授權視窗精準顯示所在站點網域。
* **靜態預渲染排除 `/mcp` 端點（修復 POST 405 Method Not Allowed）**：
  * 在 [`nuxt.config.ts`](nuxt.config.ts) 的 `routeRules` 加入 `'/mcp': { prerender: false }`，並在 `nitro.prerender.ignore` 中加入 `'/mcp'`。
  * 修復因 `crawlLinks: true` 爬取 `app/app.vue` 中 `<link rel="model-context" href="/mcp">` 而將 `/mcp` 意外寫入靜態資源清單 `dist/public/mcp`，導致 Cloudflare Workers Static Assets 攔截 `POST /mcp` 並拒絕請求（405 Method Not Allowed）的問題。
  * 排除後完整 Vitest 測試套件（包含 12 項 MCP & WebMCP JSON-RPC 協議與工具呼叫測試）100% 通過（56/56 tests passed）。

### 📌 登入頁短網址範例與站點品牌動態化

* **短網址示範格式修正（單層 Slug 路由）**：
  * 修正 [`app/layouts/auth.vue`](app/layouts/auth.vue) 中寫死的範例路徑：短網址路由為根路徑單層 Slug 架構（`domain/{slug}`，`slugRegex` 為 `/^[a-z0-9]+(?:-[a-z0-9]+)*$/i`），系統並不使用 `/go/...` 二層路徑。
  * 將短網址範例修正為符合真實機制的 `{domain}/demo`。
* **站點網域與品牌動態讀取**：
  * 在 [`app/layouts/auth.vue`](app/layouts/auth.vue) 加入 `displayHost` 計算屬性，優先讀取當前造訪網域（`window.location.host` / `useRequestURL().host`），若無則讀取 [`app/app.config.ts`](app/app.config.ts) 設定中的 `title`。
  * 更新 [`app/utils/login-copy.ts`](app/utils/login-copy.ts) 的 `useLoginCopy()`，動態注入 `appConfig.title` 作為 `brand`，確保不同網域或自訂站名時自動連動顯示。
* **部署架構切換至 Cloudflare Workers (with Static Assets)**：
  * 在 [`nuxt.config.ts`](nuxt.config.ts) 將 `nitro.preset` 預設值切換為 `cloudflare-module`，使建置產物產出標準 Workers 執行檔 `dist/server/index.mjs` 與靜態資源目錄 `dist/public/`。
  * 刪除舊版冗餘的 `wrangler.toml`（原為 Pages 舊設定），統一由 `wrangler.jsonc` 管理 Workers 專案名稱、入口腳本、靜態資源目錄與所有雲端綁定（KV、Analytics Engine、Workers AI 等）。
  * 更新 [`package.json`](package.json) 腳本：`pnpm run deploy`（或 `pnpm deploy:worker`）預設執行 Cloudflare Workers 部署（`pnpm build:worker && wrangler deploy`）；因 pnpm 10 內建 `pnpm deploy` 命令，請使用 `pnpm run deploy` 或 `pnpm deploy:worker`；並同步保留 `build:pages` 與 `deploy:pages` 作為雙軌相容備選。
* **開源安全性與本地配置隔離 (`wrangler.local.jsonc`)**：
  * 在 [`.gitignore`](.gitignore) 加入 `wrangler.local.jsonc` 與 `wrangler.*.local.*`，嚴格防止開發者真實的 Cloudflare 資源 ID（如 KV Namespace ID）洩漏至公開版本庫。
  * [`wrangler.jsonc`](wrangler.jsonc) 保持純淨通用範本與安全佔位符 `YOUR_KV_NAMESPACE_ID`。
  * [`package.json`](package.json) 的 `deploy:worker` 部署指令自動偵測本地是否存在 `wrangler.local.jsonc`，若存在自動帶入 `-c wrangler.local.jsonc` 優先套用本機私有資源綁定。
* **Cloudflare 新一代官方 CLI (`cf`) 安裝與配置**：
  * 安裝官方新版 Cloudflare CLI (`cf`，版本 `1.0.0-beta.5`) 至全域系統 (`/usr/local/bin/cf`) 並加入專案開發依賴。
  * 在 [`package.json`](package.json) 加入 `"cf": "cf"` 便捷指令，支援 `pnpm cf <command>`。
  * 更新本地部署備忘手冊 [`local.md`](local.md)，補充 Workers 部署指南與 `cf auth login` 認證步驟。

---

## 📅 [2026-09-29]

### 📌 Dashboard Settings Canonical Routes、Passkey 解碼修正與 Pages 部署配置

* **後台 Canonical Routes 直達**：
  * 將 [`app/pages/dashboard/settings.vue`](app/pages/dashboard/settings.vue) 重構為 [`app/pages/dashboard/settings/[[tab]].vue`](app/pages/dashboard/settings/[[tab]].vue)，支援直達路徑 `/dashboard/settings/security`、`/dashboard/settings/seo`、`/dashboard/settings/enterprise`、`/dashboard/settings/transition`。
  * 點擊頁籤時自動透過 `router.replace` 同步更新瀏覽器網址列為 Canonical Route，重新整理或加入書籤皆能精準保留所在頁籤，並相容 `?tab=...` 查詢參數。
  * 在 [`nuxt.config.ts`](nuxt.config.ts) 的 `nitro.prerender.routes` 明確加入上述設定直達子路徑，建置時產出獨立靜態 HTML 檔，免去 404 跳轉延遲。
  * 修正 [`app/components/dashboard/Breadcrumb.vue`](app/components/dashboard/Breadcrumb.vue) 中 `const { title } = useAppConfig()` 遮蔽 prop `title` 的問題（原先麵包屑會重複顯示站點名稱 `domain > 儀表板 > domain`），並新增子路徑階層支援（例如 `domain > 儀表板 > 設定 > Security`）。
  * 修正 [`app/components/dashboard/Nav.vue`](app/components/dashboard/Nav.vue) 於設定子路徑時無法維持「設定」頁籤高亮狀態的問題。
* **Passkey WebAuthn Challenge 解碼與重放防護修正**：
  * 修正 [`server/utils/passkey.ts`](server/utils/passkey.ts) 中 `base64UrlToBytes` 的字元驗證正則：原先誤寫為 `/^[w-]*$/`（僅匹配英文字母 `w` 與 `-`），導致任何標準 Base64URL challenge payload 解碼直接拋錯，觸發 `Passkey request expired` 或 `Passkey challenge token is not valid Base64URL`。已修正為 `/^[\w-]*={0,2}$/`。
  * 將 Challenge 傳遞改為顯式 HMAC 簽名 `challengeToken`，消除 Cookie 遺失與跨域限制。
  * **Codex Code Review 安全加固**：依據 Codex Code Review 指出 challenge 在 120 秒過期前可遭重放的潛在風險，在 `consumeChallenge` 加入基於 Cloudflare KV 的單次消費防重放機制（`passkey:challenge:consumed:<requestId>`，帶動態 TTL 自動過期清理），確保任何 challenge 經驗證後立即作廢，徹底杜絕 Replay Attack。
  * 新增 [`tests/passkey.spec.ts`](tests/passkey.spec.ts) 單元測試，涵蓋 registration options 產生、challengeToken 簽章/解碼驗證與二次重放請求阻斷測試。
* **Cloudflare Pages 部署備忘 (`local.md`)**：
  * 新增本地開發與部署備忘錄 [`local.md`](local.md)（已列入 [`.gitignore`](.gitignore) 防止外洩），詳細註記專案採用 Cloudflare Pages 部署。
* **i18n 多國語系靜態打包與防呆修復**：
  * 在 [`i18n/i18n.config.ts`](i18n/i18n.config.ts) 中直接靜態引入所有語系 JSON（`de-DE`、`en-US`、`fr-FR`、`vi-VN`、`zh-CN`、`zh-TW`）並注入 `messages` 物件，確保編譯產物內嵌完整語系字串，徹底根絕 `/dashboard/login` 渲染出 raw key（如 `login.brand`、`login.workspace_title`、`login.title` 等）的問題。
  * 在 [`nuxt.config.ts`](nuxt.config.ts) 明確宣告 `vueI18n: './i18n/i18n.config.ts'`，並將 `/dashboard/login` 納入 `nitro.prerender.routes`，使登入頁面具備靜態 HTML 預渲染。
* **Cloudflare Pages 預設建置 Preset 修復**：
  * 根因分析：Cloudflare Pages 於 CI 自動建置時預設調用 `pnpm build`（即 `nuxt build`）；原先 `nuxt.config.ts` 的 `nitro.preset` 未定義且專案目錄存在 `wrangler.jsonc`，導致 Nitro 自動回退為 `cloudflare-module`，產出 `dist/server/index.mjs` 與 `dist/public`，缺少 Pages 必需的 `dist/_worker.js`，導致部署至 Pages 後邊緣 API 與部分頁面遭遇 404 或快取錯亂。
* **首頁去品牌化並改為登入頁面**：
  * 將 [`app/pages/index.vue`](app/pages/index.vue) 原有的示範公司簡介（統編、代表人、地址等品牌資訊）以及 loading spinner 完全移除，去品牌化並直接改為與 `/dashboard/login` 一致的 `<Login />` 登入介面（`layout: 'auth'`）。
  * 更新 [`app/middleware/auth.global.ts`](app/middleware/auth.global.ts)，使首頁 `/` 與 `/dashboard/login` 統一作為認證入口：已登入者造訪 `/` 或 `/dashboard/login` 自動跳轉至 `/dashboard`；未登入者直接在 `/` 進行 Passkey 或 Site Token 登入。
  * 移除 [`server/middleware/1.redirect.ts`](server/middleware/1.redirect.ts) 與 [`nuxt.config.ts`](nuxt.config.ts) 中的 `homeURL` 強制跳轉邏輯，避免環境變數（如 `NUXT_HOME_URL`）將首頁訪問劫持至外部站點或失效網址，保證訪客造訪根域名 `/` 必為登入頁面。
  * 自 [`app/app.config.ts`](app/app.config.ts) 移除不再使用的 `company` 設定區塊。

### 📌 Dashboard Passkey 登入與裝置管理

* 新增 WebAuthn Passkey 登入，支援平台驗證器的 Touch ID、Face ID、Windows Hello 與密碼管理器。
* 在 Dashboard Settings 新增 Security 頁籤，可註冊及移除 Passkey；首次註冊使用既有 Site Token 登入。
* Passkey 驗證使用 120 秒隨機 challenge、RP ID / origin / 使用者驗證檢查與 Web Crypto ES256 簽章驗證；成功後建立 8 小時 HttpOnly session cookie。
* 保留 `NUXT_SITE_TOKEN` 作為登入備援及既有 API / MCP bearer access，既有下游 App 不需更換 token。
* 移除共用頁尾中的公司版權文字，保留名稱與社群連結。
* Passkey 公開金鑰與裝置名稱存入既有 Cloudflare KV；未新增環境變數或外部依賴。

本文件記錄了專案開發、部署及設定過程中遇到的一些關鍵「坑」與解決方案，供後續維護參考。

---

## 📅 [2026-09-10]

### 📌 午夜邊界與分析日期範圍回歸防護

* 明確確認分析查詢採用包含端點的閉區間：`startAt <= timestamp <= endAt`；完整日曆日期範圍的結束時間必須傳入當地 `23:59:59`。
* 補充 [`docs/api.md`](docs/api.md) 的分析時間範圍契約，說明 API 不會把 `00:00:00` 自動推展至當日結束，也說明 rolling 與 calendar-to-now 快捷範圍的差異。
* `date2unix` 的日末轉換明確設為 `23:59:59.999` 後轉成 Unix seconds，並避免修改呼叫者傳入的 `Date` 物件。
* 收斂 `date2unix` 的邊界參數為 `'start' | 'end'`，並支援傳入明確 IANA timezone，避免伺服器與瀏覽器執行環境的時區差異影響日初/日末計算。
* 新增日期範圍與 SQL 閉區間回歸測試，涵蓋 `9/1 00:00:00` 至 `9/9 23:59:59`。

---

## 📅 [2026-09-03]

### 📌 儀表板執行期錯誤與即時分析修復 (Fix Dashboard 404 & Realtime Globe)

* **修復 `/dashboard/links` 拋出 404 錯誤**：
  * 在 [`app/components/dashboard/links/Editor.vue`](app/components/dashboard/links/Editor.vue) 中移除 JavaScript SFC `<script setup>` 內非法的 `<string | undefined>` TypeScript 泛型語法，避免瀏覽器將其視為變數比較運算並拋出 `ReferenceError: string is not defined` 導致 Nuxt 渲染 404 錯誤頁。
* **修復 `/dashboard/realtime` 3D 地球儀與即時日誌空白崩潰**：
  * 重建並補回遺失之 [`server/api/logs/events.get.ts`](server/api/logs/events.get.ts) 與 [`server/api/logs/locations.get.ts`](server/api/logs/locations.get.ts) 統計端點，並加入安全查詢與錯誤攔截。
  * 在 [`app/components/dashboard/realtime/Globe.vue`](app/components/dashboard/realtime/Globe.vue) 與 [`Logs.vue`](app/components/dashboard/realtime/Logs.vue) 加入 `try/catch` 容錯防護，即使 Analytics 資料集暫無數據也不會中斷 3D 地球儀初始化渲染。
* **客戶端 `/dashboard` 路由補齊**：
  * 新增 [`app/pages/dashboard/index.vue`](app/pages/dashboard/index.vue)，確保客戶端導航存取 `/dashboard` 時能正確跳轉至 `/dashboard/links`。
* **`Logs.vue` 陣列原生反轉優化**：
  * 在 [`app/components/dashboard/realtime/Logs.vue`](app/components/dashboard/realtime/Logs.vue) 中改用現代 JavaScript ES2023 原生 `data.toReversed()`，語意清晰且效能更佳，徹底避免 `Array.prototype.reverse()` 原地修改副作用。
* **文件本機路徑清理與自動化防護 (Pre-commit Hook)**：
  * 清理 [`CHANGELOG.md`](CHANGELOG.md) 與 [`README.md`](README.md) 中所有的 `file:///Users/david/...` 本機絕對路徑，全數改為相對路徑。
  * 新增 [`scripts/check-file-uris.mjs`](scripts/check-file-uris.mjs) 檢查腳本並整合至 `lint-staged` pre-commit hook，防止未來編輯 Markdown 文件時誤貼或誤提交本機 `file:///` 路徑。
* **API 降級可觀測性強化與防快取穿透 (Anti-Cache Degradation)**：
  * 在 [`server/api/logs/events.get.ts`](server/api/logs/events.get.ts) 與 [`server/api/logs/locations.get.ts`](server/api/logs/locations.get.ts) 加入 `X-Sink-Status: degraded` 響應標頭與 `Cache-Control: no-store`，確保在後端服務異常降級回傳空陣列時，Cloudflare CDN 與瀏覽器快取不會暫存空白數據，保障服務恢復後的即時刷新。
  * 在 [`wrangler.jsonc`](wrangler.jsonc) 配置 `"observability": { "enabled": true }`，啟用 Cloudflare Workers 100% 原生日誌串流與可觀測性追蹤。

---

### 📌 全面安全性稽核與漏洞修復 (Security Audit Remediation)

經過 Cloudflare `security-audit-skill` 6 階段深度稽核，全面修復發現的高風險與中風險安全弱點：

### ✅ 變更內容

* **URL 協議限制與 Stored DOM XSS 防禦**：
  * 在 [`schemas/link.ts`](schemas/link.ts) 中針對 `url` 與 `image` 加入協定限制驗證，強制僅允許 `http://` 與 `https://`，嚴格阻斷 `javascript:`、`data:` 與 `vbscript:` 偽協定。
  * 在 [`server/api/link/ai.get.ts`](server/api/link/ai.get.ts) 補齊 URL 最大長度與 `http`/`https` 驗證。
  * 在 [`server/middleware/1.redirect.ts`](server/middleware/1.redirect.ts) 執行重定向與渲染前強制檢查 `target` 協定。
* **過渡跳轉頁面 XSS 與腳本逃逸防護**：
  * 在 [`server/middleware/1.redirect.ts`](server/middleware/1.redirect.ts) 新增 `sanitizeTransitionHtml` 過濾器，清除 `transitionContent` 內的危險標籤（`<script>`、`<iframe>`、`<object>` 等）與 `on*` 事件屬性。
  * 新增 `safeJsonStringify` 序列化函式，將內聯 `<script>` 中的 `<` 逸出為 `\u003c`，杜絕藉由 `</script>` 標籤逃逸執行的 XSS。
* **Markdown 渲染 XSS 防禦**：
  * 在 [`app/pages/index.vue`](app/pages/index.vue) 與 [`app/components/dashboard/settings/Index.vue`](app/components/dashboard/settings/Index.vue) 的 `marked.parse` 輸出端新增 HTML 清洗函式，消除公開首頁與後台預覽區塊的代碼注入風險。
* **MCP 服務存取控制與防竄改強化**：
  * **Fail-Closed 驗證防護**：修正 [`server/utils/mcp.ts`](server/utils/mcp.ts) `isAuthorized`，當未配置站點金鑰時強制拒絕存取（fail-closed），杜絕空金鑰全開放漏洞。
  * **Demo 預覽模式保護**：在 MCP `delete_link` 工具中補齊 `previewMode` 判斷，阻斷 demo 站點利用公開 `SinkCool` 金鑰刪除短網址的越權操作。
  * **保留路由衝突防護**：在 MCP `shorten_url`、`server/api/link/create.post.ts` 與 `server/api/link/upsert.post.ts` 全面強制校驗 `appConfig.reserveSlug`，防止惡意佔用 `dashboard`、`api`、`mcp` 等系統核心路徑。
  * **未授權查詢脫敏**：未攜帶合法金鑰調用 MCP `lookup_link` 時自動過濾管理備註 `comment` 等機敏欄位。
* **Cloudflare Analytics Engine SQL 注入與錯誤洩漏修復**：
  * 在 [`server/api/stats/views.get.ts`](server/api/stats/views.get.ts) 中為 `clientTimezone` 加上嚴格的 IANA 時區正則校驗 `/^[A-Za-z0-9_/+ -]+$/`，並將 `unit` 限制為 enum，杜絕 ClickHouse 語法破出注入。
  * 在 [`server/api/stats/views.get.ts`](server/api/stats/views.get.ts)、[`metrics.get.ts`](server/api/stats/metrics.get.ts) 與 [`counters.get.ts`](server/api/stats/counters.get.ts) 將 `useWAE` 包裹於 `try/catch` 之中，遮蔽上游錯誤訊息，防止 `cfAccountId` 等帳號資訊外洩。
  * 在 `metrics.get.ts` 驗證 `query.type` 是否存在於 `logsMap` 鍵值中。
* **過渡頁面追蹤信標 401 錯誤修復**：
  * 調整 [`server/middleware/2.auth.ts`](server/middleware/2.auth.ts)，將 `/api/tracking/event` 納入身分驗證豁免清單，讓一般訪客於過渡跳轉頁面觸發的 GA4 / Meta Pixel / LINE 追蹤事件與 Token 驗證能正常傳輸。
* **測試覆蓋**：
  * 於 [`tests/api/link.spec.ts`](tests/api/link.spec.ts) 補充安全性迴歸測試（阻擋 `javascript:`、阻擋保留 slug、驗證追蹤信標），全數 51 個測試皆順利通過。

---

## 📅 [2026-08-19]

### 📌 新增 Model Context Protocol (MCP) 與 Cloudflare WebMCP 支援

### ✅ 變更內容

* **標準 JSON-RPC 2.0 MCP 端點**：新增 `/mcp` 與 `/api/mcp` 端點，支援 Model Context Protocol 標準協議規範（版本 `2024-11-05`），包含 `initialize`、`ping`、`tools/list`、`tools/call`、`resources/list` 與 `resources/read`。
* **提供 6 大核心 AI Tools**：
  1. `shorten_url`：建立短網址（支援自訂 slug、過期時間如 `1h`, `7d`、註解備註與 OG 卡片設定，自動支援隨機短網址重複使用）。
  2. `lookup_link`：查詢特定短網址之目的網址、過期時間與建立資訊。
  3. `list_links`：分頁查詢短網址清單（需帶 Site Token 驗證）。
  4. `delete_link`：刪除特定短網址與關聯索引（需帶 Site Token 驗證）。
  5. `get_link_analytics`：查詢短網址點擊分析與訪問指標（需帶 Site Token 驗證）。
  6. `get_service_info`：查詢 Sink 服務狀態、版本與 WebMCP 特性能力。
* **WebMCP 瀏覽器端原生支援**：
  * **HTML Head 探索標籤**：新增 `<link rel="model-context" href="/mcp">` 與 `<meta name="model-context-protocol" content="/mcp">`。
  * **Nuxt 4 Client Plugin**：新增 [app/plugins/webmcp.client.ts](app/plugins/webmcp.client.ts)，當 Chrome 146+ 或 Cloudflare BrowserRun 啟用 `document.modelContext` / `navigator.modelContext` 時，自動向瀏覽器註冊工具。
  * **獨立 Bridge 腳本**：新增 [public/.webmcp/bridge.js](public/.webmcp/bridge.js) 橋接腳本（相容 ES Module 腳本中 `document.currentScript` 為 null 之情境，並具備精確選取器與 `/mcp` fallback），相容 Cloudflare WebMCP 邊緣注入與外部網頁嵌入。
* **雙路由端點架構**：統一由 `server/utils/mcp.ts` 導出 `handleMcpEvent`，供 `/mcp`（WebMCP 預設探索路徑）與 `/api/mcp`（標準 API 客戶端）共用並標註明確註解說明。
* **安全與權限隔離**：
  * 公開查詢與快速縮短支援無障礙調用。
  * 管理類 Tools（列表、刪除、統計數據）支援透過 HTTP `Authorization: Bearer <token>` 或 Tool 參數 `token` 進行多層次授權驗證。
* **保留路由更新**：於 [app/app.config.ts](app/app.config.ts) 的 `reserveSlug` 補上 `mcp`、`.webmcp` 與 `api`，避免短網址路由衝突。
* **測試覆蓋**：新增 [tests/mcp.spec.ts](tests/mcp.spec.ts)，完整覆蓋 MCP 初始化、工具清單、工具調用、未授權阻擋、Bearer 授權執行與刪除流程（11 個測試全數通過）。

---

## 📅 [2026-08-04]

### 📌 新增 OG 預覽透通模式 (Passthrough Mode) 支援

### ✅ 變更內容

* **新增 OG 預覽透通模式 (Passthrough Mode)**：當社群平台預覽爬蟲（Facebook、LINE、X/Twitter、Telegram、Discord 等）存取短網址時，支援選擇「透通模式」，使系統直接回應 302 重定向至原始目標網址，由爬蟲直接讀取目標頁面原始的 Open Graph 預覽資訊。
* **全域與單一連結獨立設定**：
  * **全域設定**：於 `Dashboard -> Settings -> Site SEO` 增加「全域社群預覽模式」選擇（`Custom` 自訂模式 或 `Passthrough` 透通模式）。
  * **單一連結設定**：於 `Dashboard -> Links Editor` 增加「OG Preview Mode」設定，支援 `Inherit` (繼承全域)、`Custom` (強制自訂) 與 `Passthrough` (強制透通)。
* **Schema 變更**：更新 `SeoSettingsSchema` (`ogMode: 'custom' | 'passthrough'`) 與 `LinkSchema` (`ogMode: 'inherit' | 'custom' | 'passthrough'`)。
* **重定向中間件更新**：在 `server/middleware/1.redirect.ts` 中新增爬蟲透通邏輯判斷與 302 直轉處理。
* **測試覆蓋**：於 `tests/redirect.spec.ts` 新增全域及單一連結在透通與自訂模式下的重定向與 HTML 渲染單元測試。

---

## 📅 [2026-07-30]

### 📌 隨機短網址重複使用與歷史資料 migration

### ✅ 變更內容

* 新增 `isCustomSlug` 標記，區分隨機 slug 與自訂 slug。
* 相同完整目的網址以隨機 slug 建立時，系統會回傳最早建立的既有短網址，不再重複產生新短碼。
* 手動輸入或 AI 產生的自訂 slug 可繼續指向相同目的網址，不受重複使用規則限制。
* 新增網址反向索引，並在建立、編輯、刪除及 upsert 時同步維護。
* 新增 `pnpm migrate:link-index`：將所有無標記歷史連結視為隨機 slug，補上 `isCustomSlug: false` 與網址索引；預設 dry run，需加上 `--apply` 才會寫入 KV。
* 升級步驟、驗證方式與回復注意事項請見[隨機短網址重複使用升級教學](docs/deployment/random-link-reuse-upgrade.md)。

### 💡 部署前後注意事項

1. 先部署程式碼，再依 README 的指令執行 migration。
2. migration 使用的 Cloudflare API Token 需具備 `Workers KV Storage Read` 和 `Workers KV Storage Write` 權限。
3. Cloudflare KV 為最終一致性儲存，migration 寫入後跨地區快取最多可能需要約 60 秒才完全反映。

---

## 📅 [2026-07-14]

### 📌 6. 修正全站 OG / SEO Meta 標籤與社群預覽圖

### ✅ 變更內容

修復 OG 分數 37/100 的多項 SEO 問題，包含社群預覽與搜尋引擎索引最佳化：

* **修正 OG Image 過小問題**：預設 OG 圖片改為 `/banner.png` (本地 2400×1260px)；Dashboard 後台設定的 OG Image 若指向 SVG logo (94×23px) 需手動更新。
* **補齊遺漏的 OG / Twitter 標籤**：`og:url`、`og:locale` (zh_TW)、`og:image:width` (1200)、`og:image:height` (630)、`og:image:alt`、`twitter:site`，同時寫入 `app/app.vue` 與 `app/pages/index.vue`。
* **新增 SEO 實用標籤**：`<link rel="canonical">`、`<link rel="manifest">`、`<meta name="theme-color">` (#10b981)、32×32 PNG favicon、SVG favicon、JSON-LD 結構化資料 (WebSite Schema)。
* **修正預設 Description 過長**：`app/app.config.ts` description 從 `'短網址'` 改為完整描述 (`'333shortlink - 快速短網址服務，支援自訂短網址、訪問分析與團隊管理'`)，Dashboard 後台設定若仍為舊值需手動更新。
* **Loading 狀態補上 H1**：首頁載入中狀態新增 `<h1>` 標籤，讓搜尋引擎爬蟲能讀到頁面主題。

### 💡 部署後手動設定
部署後請進入 `Dashboard -> Settings -> Site SEO`，確認以下欄位：

* **OG Image URL** → `/banner.png`
* **Description** → 建議 110–160 字元的簡短描述
* **Site Title** → 建議 `333shortlink`

---



## 📅 [2026-07-08]

### 📌 5. 最佳化中轉頁跳轉與追蹤時序、防止 SEO 被索引與重複 LIFF 跳轉

### ✅ 變更內容

為了解決中轉頁（Transition Page）在追蹤與跳轉時的體驗與合規性問題，進行了以下調整：

* **爬蟲與 SEO 最佳化**：
  * 新增 `isGeneralBot` 用於過濾搜尋引擎爬蟲（如 `Googlebot`、`Bingbot` 等），搜尋引擎爬蟲將繞過中轉頁直接執行 302 重導向，防止資源浪費。
  * 社交預覽爬蟲與中轉頁面均新增 `<meta name="robots" content="noindex, nofollow">` 以及 `X-Robots-Tag: noindex, nofollow` 回應標頭，防止短網址頁面被搜尋引擎索引而稀釋目標網址的 SEO。
* **解決「回上一頁無限迴圈（Back Button Trap）」與「追蹤被取消」問題**：
  * 轉址方式從 `window.location.href = target` 改為 `window.location.replace(target)`，避免中轉頁殘留在歷史紀錄中導致使用者點擊回上一頁時卡死。
  * 對於自動跳轉（`redirect_auto`）與點擊跳轉（`redirect_now`），在執行 `location.replace` 前引進了 150ms 延遲，以確保 GA4 (`gtag`) 和 Meta Pixel (`fbq`) 等非同步第三方 SDK 在頁面卸載（unload）前有足夠的時間完成發送。
* **避免 LINE/LIFF 雙重登入跳轉**：
  * 中轉頁初始化 LIFF SDK 前會先檢查 Target URL。若 Target URL 本身就是 LIFF 連結（包含 `liff.line.me` 或 `line://` 協定），中轉頁將跳過 LIFF 認證，避免重複授權造成的白畫面與延遲。

---

## 📅 [2026-07-03]

### 📌 4. 短網址支援 LINE / 社群 Open Graph 預覽

### ✅ 變更內容

短網址 route 原本會直接 301/302 到目的地，因此 LINE、Facebook 等預覽 crawler 讀不到 `og:title`、`og:description`、`og:image`。

本次調整 redirect middleware：

* 一般使用者打開短網址時，仍照原本規則 redirect 或顯示 transition page。
* 社群預覽 crawler 打開短網址時，回傳 200 HTML，內含 OG / Twitter meta。
* 短網址自己的 `title`、`description`、`image` 優先於 Site SEO；未填時才 fallback 到 `Dashboard -> Settings -> Site SEO`。

---

### 📌 3. 修正 Default Transition Mode 會誤開中轉頁

### ✅ 變更內容

修正 **Global Transition Mode = Default** 的 redirect 判斷：

* 短連結明確設為 `on` 時，才顯示 transition page。
* 短連結為 `inherit` 或未設定 transition mode 時，直接跳轉。
* 全域 `Force All Links` 仍會強制所有短連結顯示 transition page。

本次也補上測試，覆蓋 `Default` + link `inherit` 必須直接跳轉的行為，並更新後台與 README 文案。

---

### 📌 2. Site SEO / OG Meta 改為後台可設定

### ✅ 變更內容
原本全站 `title`、`description`、`og:title`、`og:site_name`、`og:description`、`og:image`、Twitter card 等資訊只吃 `app/app.config.ts` 的硬編碼 fallback，導致部署後無法由使用者自行修改。

本次新增：

* `SeoSettingsSchema`，管理 Site Title、Description、OG Image、OG Site Name。
* `GET /api/public/settings/seo`，供前台 runtime 讀取 SEO/OG 設定。
* `POST /api/settings/seo`，供後台儲存 SEO/OG 設定。
* `Dashboard -> Settings -> Site SEO` 設定頁。
* `app/app.vue` 改為優先讀 KV 設定，空值才 fallback 到 `app.config.ts`。
* 移除首頁 `/` 的 prerender，避免 crawler 讀到 build-time 固化的舊 OG meta。

### 💡 使用方式
進入後台：

`Dashboard -> Settings -> Site SEO`

填入 Site Title、Description、OG / Twitter Image URL、OG Site Name 後儲存即可。

---

### 📌 1. Transition Page 新增 GA4、Meta Pixel 與 LINE LIFF 登入追蹤

### ✅ 變更內容
中轉頁現在可在跳轉前送出第三方追蹤事件，並支援需要 LINE 身份識別的客戶流程。

本次新增：

* `TrackingSettingsSchema`，管理 GA4、Meta Pixel、LINE LIFF、LINE Channel ID、強制 LINE Login 與跳轉倒數秒數。
* `GET /api/public/settings/tracking`，供後台與中轉頁讀取追蹤設定。
* `POST /api/settings/tracking`，供後台儲存追蹤設定。
* `POST /api/tracking/event`，供中轉頁回報追蹤事件與 LINE ID token。
* 中轉頁會依設定注入 GA4 `gtag.js`、Meta Pixel、LINE LIFF SDK。
* LINE LIFF 登入成功後，前端傳送 `liff.getIDToken()`，後端再呼叫 LINE `oauth2/v2.1/verify` 驗證，不直接信任瀏覽器送出的 profile。
* 中轉頁目的 URL 輸出補上 HTML escaping，避免特殊 URL 破壞頁面結構。

### 💡 使用方式
進入後台：

`Dashboard -> Settings -> Transition Page -> Tracking Integrations`

可填入：

* **GA4 Measurement ID**：例如 `G-XXXXXXXXXX`。
* **Meta Pixel ID**：例如 `123456789012345`。
* **LINE LIFF ID**：例如 `1234567890-AbcdEfgh`。
* **LINE Channel ID**：LINE Login Channel 的 Channel ID。
* **Require LINE Login before redirect**：開啟後，訪客需完成 LINE LIFF / LINE Login 授權後才會繼續跳轉。
* **Redirect Delay Seconds**：中轉頁自動跳轉倒數秒數。

### 🔍 補充說明
第三方像素追蹤只會在顯示 Transition Page 時執行；如果短網址直接 302 跳轉，瀏覽器不會執行 GA、Meta 或 LIFF SDK。需要 LINE 身份識別的客戶，請在 LINE Developers Console 的 LIFF app scopes 開啟 `openid`，需要基本 profile 時再加 `profile`。

---

## 📅 [2026-06-29]

### 📌 1. Dashboard Links 頁面新增短網址總數顯示

### ✅ 變更內容
`/dashboard/links` 原本只會用分頁方式載入短網址卡片，畫面上看得到目前已載入的資料，但無法直接知道站內一共有多少筆短網址。

本次新增：

* `GET /api/link/count` API，用來統計 KV 中 `link:` 前綴的全部短網址數量。
* Dashboard Links 頁面上的「短網址總數」卡片。
* 建立或刪除短網址後，前端會同步更新總數，避免使用者還要手動重新整理。

### 💡 使用方式
進入後台：

`Dashboard -> Links`

在建立按鈕與搜尋列下方，現在會看到目前站內的短網址總數。

### 🔍 補充說明
因為原本的 `/api/link/list` 是分頁清單 API，只會回傳當頁資料與 cursor，不會回傳完整總數，所以需要額外補一支 count API 才能正確顯示。

---

## 📅 [2026-06-26]

### 📌 1. Transition Page 新增全域強制模式

### ✅ 變更內容
Transition Page 的全域設定由原本單純的開關，調整為三種模式：

* `Disabled`：全域不啟用 transition page。
* `Default`：不全域強制顯示；只有短連結明確設為 `on` 才會顯示。
* `Force All Links`：強制所有短連結都先進入 transition page，不接受個別短連結關閉。

### 💡 使用方式
進入後台 `Dashboard -> Settings -> Transition Page`：

1. 將 **Global Transition Mode** 設成 `Default`，表示由各短連結自行決定。
2. 將 **Global Transition Mode** 設成 `Force All Links`，表示所有短連結都一定會經過 transition page。
3. 如果只想讓少數短連結生效，請將全域設成 `Disabled` 或 `Default`，再到該短連結編輯頁將 `Interstitial Page Mode` 設為 `on`。

---

### 📌 2. 個別短連結剛修改 transition 設定時，可能短時間內看起來沒生效

#### ❌ 遇到問題
例如將短網址設為要顯示 transition page，但實測時仍直接跳轉到目的網址。

### 🔍 原因分析
原本 redirect middleware 在讀取短連結資料時使用了 KV 快取 TTL。這會導致：

* 短連結剛被修改後，邊緣節點仍可能在一段時間內讀到舊資料。
* `transitionMode`、`transitionHtml` 等欄位即使已在後台儲存完成，前台訪問該短連結時仍可能繼續沿用舊的 redirect 行為。

### 💡 解決方法
已將 redirect 路徑上的短連結讀取改為直接讀最新 KV，不再對短連結目標資料使用快取 TTL。現在：

* 個別短連結的 `on / off / inherit` 設定會更快反映。
* 全域 transition 模式調整後，使用者再次訪問短連結時會更接近即時生效。

---

## 📅 [2026-06-25]

### 📌 1. Cloudflare Pages 與 Workers 的編譯預設差異 (API 404 問題)

### ❌ 遇到問題
在執行部署後，訪問 `/dashboard/login` 登入或點擊任何 API 時，瀏覽器回傳 `[GET] "/api/verify": 404` 錯誤。

### 🔍 原因分析
* 本專案同時支援 Cloudflare Workers（執行 `wrangler deploy`）與 Cloudflare Pages（執行 `wrangler pages deploy`）部署。
* 預設情況下，Nuxt/Nitro 在本地打包時會將編譯目標偵測為 `cloudflare-module` (用於 Worker)，並將後端編譯至 `dist/server/index.mjs`。
* 當把 `dist` 目錄部署到 **Cloudflare Pages** 時，Pages 找不到專屬的 `_worker.js` 入口檔案（也無 `functions` 目錄），因此 Pages 會將其作為**純靜態網站**進行部署，導致所有 `/api/*` 的動態路由全部遺失，回傳 404。

### 💡 解決方法
部署至 Pages 時，必須強制指定 Nitro 的 Preset（編譯預設值）：
```bash
# 1. 指定 cloudflare-pages 預設編譯（這會在 dist 下產出 _worker.js 與 _routes.json）
NITRO_PRESET=cloudflare-pages pnpm build

# 2. 部署至 Pages 專案
npx wrangler pages deploy dist --project-name 333shortlink
```

---

## 📌 2. Cloudflare Pages 環境變數與加密密碼 (Secrets) 的生效機制

### ❌ 遇到問題
在 Cloudflare 控制台或使用 `wrangler pages secret put` 修改、刪除了 `NUXT_SITE_TOKEN` 或 `NUXT_HOME_URL` 等環境變數後，線上網頁依然在使用舊的值。

### 🔍 原因分析
* 與 Cloudflare Workers 的環境變數即時生效不同，**Cloudflare Pages 的環境變數是與特定的「部署版本 (Deployment)」綁定的**。
* 在控制台更新環境變數或加密密碼後，這些變數**不會**自動注入到目前已經在線上運行的舊部署中。

### 💡 解決方法
修改任何環境變數/加密密碼後，**必須重新進行一次編譯與部署**，新的變數才會在最新生成的部署中生效：
```bash
NITRO_PRESET=cloudflare-pages pnpm build
npx wrangler pages deploy dist --project-name 333shortlink
```

---

## 📌 3. 登入頁面無限重定向迴圈 (Infinite Redirect Loop)

### ❌ 遇到問題
當未登入或 token 過期時，打開儀表板會進入無限重新整理、無限跳轉登入頁的死循環。

### 🔍 原因分析
* 在客戶端全域路由守衛 `app/middleware/auth.global.ts` 中，只要路由為 `/dashboard/login`，便會發起驗證請求 `useAPI('/api/verify')`。
* 當未登入（`localStorage` 中無 token）時，`/api/verify` 必定回傳 `401 Unauthorized`。
* `useAPI` 攔截器捕獲到 `401` 錯誤時，會清除 token 並執行 `navigateTo('/dashboard/login')`，此動作再次觸發路由守衛，從而形成無限請求與重定向迴圈。

### 💡 解決方法
優化 `app/middleware/auth.global.ts`，**僅在客戶端本地儲存有 token 時**才調用驗證接口。如果沒有 token，則直接停留在登入頁面，防止死循環。

---

## 📌 4. 網站名稱與品牌設定的來源

### ❓ 常見疑問
網站首頁、頁尾以及瀏覽器分頁標題上顯示的品牌名稱是在哪裡設定的？

### 💡 設定檔案
全域品牌與 SEO 設定優先由後台管理（`Dashboard -> Settings -> Site SEO`），未設定時由 **[app/app.config.ts](app/app.config.ts)** 提供預設值：
* `title`: 網站品牌標題（預設為 `333shortlink`），被 Header、Footer 和麵包屑組件共同使用。
* **自訂方法**：直接在後台設定或編輯該檔案中的對應欄位，重新編譯部署即可全局更新。
