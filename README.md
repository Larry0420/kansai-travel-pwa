# 關西自由行離線指南 PWA（2026/11/30–12/5）

以你的關西自由行完整規劃報告、精簡指南、一頁海報及 Hotel Arashi Nambaminami No.003 五張交通路線圖建構之離線優先 Progressive Web App。

## 功能特色
- **逐日行程（Itinerary）**：6 日 5 夜（`11/30–12/5`）時間軸、展開式交通／餐飲／注意事項卡片、一鍵切換替代路線（京都雨天錦市場方案、鞍馬至貴船 3.9km 森林健行、和歌山貴志川線貓電車、阪堺電車住吉大社）及 **12/2 六甲山 ↔ 12/4 大阪日天氣緩衝對調**。
- **互動地圖（Map）**：Leaflet 互動地圖同步當日路線折線與地標，點擊「喺地圖睇」即時定位，並內置 5 張離線原裝酒店與車站步行圖。
- **預訂與快搜（Bookings）**：支援 HK Express（`UO862` / `UO863`）PNR、實付金額及 Airbnb / 訂房平台確認碼編輯（自動儲存於本機 `localStorage`），含過午夜入住／退房寄存行李切換、快速搜尋及 3 份完整 PDF 離線檢視。
- **隨行工具（Tools）**：出發前／衣物裝備／離境核對清單、JPY ↔ HKD 匯率換算、預算明細與實支記帳、Klook/KKday 交通券結論、12 月天氣穿搭及一鍵撥號緊急聯絡。
- **離線優先（Offline-First PWA）**：Workbox Service Worker 預先快取所有程式碼、JSON 行程、5 張交通圖及 3 份 PDF，並快取瀏覽過之地圖圖磚。

## 本地開發與預覽
```powershell
npm install
npm run dev
```

建置與預覽生產版 PWA（測試離線與 Service Worker）：
```powershell
npm run build
npm run preview
```
