# ONE MORE KING JAMES｜2027 NBA 追星之旅網站 — 進度記錄

## 完成時間：2026-12-04
## 本次完成
- 研究：LeBron 2026-27 加盟費城 76 人（2 年 800 萬美元，第二年球員選擇權）；76 人 2027/1/1–4/11 共 48 場賽程（ESPN＋Wikipedia 交叉比對）；
  KAYAK 台北出發 7 條航線機票、美國國內線、Wanderu 火車、KAYAK/Booking 住宿、Vivid Seats/TickPick 每場球票起價；LeBron 12/2 背傷缺賽、12/3 解禁。
- 網站：純靜態（index.html / style.css / app.js / data.js），11 組行程排行、篩選、機票比較表、賽程日曆（美國當地＋台灣時間）、Leaflet 路線地圖（OSM 底圖）、旅費試算器、購買入口、風險、資料來源。
- 部署：GitHub Pages（repo one-more-king-james，main 分支根目錄）。

## 目前狀態
- 手機 390px 各區塊截圖驗證過；無 JS 錯誤。

## 更新資料方式（網址不變）
1. 只改 `data.js`（GAMES 票價、ITINS 機票、HOTEL、META.updatedTW）
2. `git commit -am "data: 更新價格" && git push` → GitHub Pages 約 1 分鐘自動更新
3. 截圖測試：`?only=calendar` 等參數可只顯示單一區塊

## 已知風險
- 機票「參考價」日期需自行重查；部分住宿／國內段為暫估（頁面有標示）
- 地圖用 tile.openstreetmap.org（低流量可用、已標註出處）；CARTO 底圖現需 API key 已棄用
- 票價為二手市場起價快照，會變動

## 下一步
- 出發前 1–2 個月重抓機票與球票價格，更新 data.js
- 團友選定行程後可加「投票／報名」功能
