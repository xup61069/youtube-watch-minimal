# YouTube 影片頁自動隱藏導覽列

在桌面版 YouTube 看影片時，將滑鼠移到網頁頂端 60px 內即可展開導覽列。滑鼠留在導覽列或搜尋框取得焦點時會保持顯示，移開後立即開始淡出。

## 安裝

1. 在 Chrome 啟用 Tampermonkey。
2. 開啟 [安裝腳本](https://raw.githubusercontent.com/xup61069/youtube-watch-minimal/refs/heads/main/youtube-animated.user.js)，在 Tampermonkey 確認安裝或更新。
3. 若安裝畫面仍顯示 v5.0.1，請改用 [v5.0.2 固定版本](https://raw.githubusercontent.com/xup61069/youtube-watch-minimal/v5.0.2/youtube-animated.user.js) 取得 60px 感應區。固定版本連結不會隨主分支更新。
4. 停用舊版腳本和重複的 Stylus 樣式，再重新整理影片頁。

## 運作方式

- 只在網址以 `https://www.youtube.com/watch?v=` 開頭且有影片 ID 時啟用。腳本涵蓋 YouTube 主站，讓從首頁點進影片也能啟用。全螢幕時沿用 YouTube 介面。
- 以 CSS 感應滑鼠，沒有全頁滑鼠移動監聽器。導覽列內層以 transform 從 95% 展開至全寬，搭配透明度動畫，曲線為 `2s cubic-bezier(0,1,0,1)`。
- 載入和換片後短暫監測捲動，最後一次載入通知後約 6 秒解除。每部影片最多校正 3 次，按捲動鍵或使用滾輪時提前停止。指定留言連結也可能被帶回頁首。
- 只使用 GM_addStyle 加入樣式，腳本不傳送或儲存瀏覽紀錄。

## 快速檢查

開啟影片，從左上角或頂端中央喚出導覽列，移至搜尋框後確認仍然可見。移出後，試著捲到留言區，再切換影片。手動捲動時應保留閱讀位置，換片後應回到頁首。
