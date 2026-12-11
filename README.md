# 星軌交易學院 StarTrade Academy

暗色星空主題的股票交易練習網站：新手課程、趨勢判讀、模擬交易（練習／實戰）、策略分析、即時財經新聞與排行榜。

- 網站：https://wuchengyen.github.io/startrade-academy/
- 新聞：`.github/workflows/deploy.yml` 每 3 小時執行 `scripts/fetch-news.mjs`，從 Google 新聞 RSS 抓取並重新部署。
- 帳號：在 `firebase-config.js` 填入 Firebase 設定即可啟用 Email／Google 登入、雲端同步與排行榜；資料庫規則見 `firestore.rules`。

本站僅供教育用途，個股皆為虛構，不構成投資建議。
