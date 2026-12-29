# 每日運動滿分格 · 明翊 × 偉榮互相督促

雙人每日運動打卡與互相督促小程序（LINE Mini App / Web / Cloudflare Workers）。

## 功能特色

- **雙人即時切換與進度對比**：明翊 × 偉榮雙卡片切換、即時領先提示、5 色迷你進度條。
- **5 大運動項目 10 格滿分網格**（每日總目標 320 下）：
  - 伏地挺身（50 下，`-5 / +5 / +10`）
  - 單槓（20 下，`-2 / +2 / +4`）
  - 慢速開合跳（100 下，`-10 / +20 / +30`）
  - 仰臥起坐（100 下，`-10 / +20 / +30`）
  - 啞鈴高舉（50 下，`-5 / +5 / +10`）
- **AI 東方美女加油彈窗 + 甜美女生多語調語音**：每次打卡隨機輪換不同加油夥伴與語調（開心元氣、甜美輕聲、活潑甜美、溫柔耳語），支援一鍵滿分彩帶慶祝與 5 秒復原。
- **歷史紀錄與連續滿分天數**：近 7 日達標日曆、歷史明細與日期回溯。
- **PK 戰績與即時動態流**：7 日累積次數、勝場與滿分天數、各項目對比條與操作紀錄。
- **小黃助手 & 每半小時督促提醒**：內建自然語言指令（「做完了」、「偉榮做完了」、「明翊伏地挺身+10」、「進度」）、每 30 分鐘進度督促文案與 LINE Bot Webhook / Cron 排程後端。

## 本機啟動

```bash
npm run dev
```

啟動後打開 `http://localhost:3000`。

## 部署到 Cloudflare Workers

1. 在 Cloudflare 建立 KV Namespace 並填入 `wrangler.toml` 中的 `WORKOUT_KV`。
2. （選填）設定 LINE Bot 環境變數：
   ```bash
   wrangler secret put LINE_CHANNEL_ACCESS_TOKEN
   wrangler secret put LINE_CHANNEL_SECRET
   wrangler secret put LINE_GROUP_ID
   ```
3. 執行部署：
   ```bash
   npm run deploy
   ```
