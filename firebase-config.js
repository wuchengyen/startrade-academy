// 貼上 Firebase 專案設定後即啟用「帳號登入 + 雲端同步 + 排行榜」。
// 這些值本來就會公開在網頁中，安全性由 firestore.rules 控制。
// 保持 null 時，網站以「免登入、只存在瀏覽器」模式運作。
window.FB_CONFIG = null;
