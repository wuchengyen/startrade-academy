// 從 Google 新聞 RSS 抓取繁體中文財經新聞，依關鍵字附上新手學習點，輸出 news.json
// 由 GitHub Actions 每 3 小時執行一次。不需安裝任何套件（Node 20 內建 fetch）。
import { readFile, writeFile } from 'node:fs/promises';

const QUERIES = [
  ['台股 大盤', '台股'],
  ['美股 道瓊 那斯達克', '美股'],
  ['聯準會 央行 利率', '總經'],
  ['ETF 投資', 'ETF'],
  ['財報 營收 EPS', '財報'],
];

const TIPS = [
  [/升息|降息|利率|聯準會|Fed|FOMC|央行|貨幣政策/i, '利率是資金的價格。升息讓借錢變貴，通常對股市、尤其高本益比的成長股較不利；市場更在意的是「和預期相比」。'],
  [/通膨|CPI|PCE|物價/i, '通膨高於預期，市場會擔心央行維持高利率，股債常一起承壓。'],
  [/非農|就業|失業率/i, '就業數據反映景氣強弱，也影響央行對利率的判斷。'],
  [/財報|營收|EPS|獲利|毛利率|法說/i, '看財報時要和「市場預期」比：成長但不如預期，股價也可能下跌（利多出盡）。'],
  [/除息|除權|股利|配息|殖利率|填息/i, '除息當天股價會扣掉股利，真正賺到要看能不能「填息」。殖利率 = 現金股利 ÷ 股價。'],
  [/ETF|0050|0056|00878|指數基金/i, 'ETF 一次買進一籃子股票，能分散單一公司風險，是新手入門常見的選擇。'],
  [/外資|投信|自營商|法人|買超|賣超|籌碼/i, '法人買賣超是籌碼面指標。連續買超代表資金流入，但短期也常反覆，不宜單獨作為買賣依據。'],
  [/漲停|大漲|創新高|噴出|飆/i, '大漲時最容易追高。進場前先想好停損在哪、風險報酬比是否至少 1:2。'],
  [/跌停|重挫|崩|大跌|暴跌|殺盤/i, '急跌時先檢查自己的部位與停損，不要越跌越攤平。'],
  [/AI|半導體|台積電|輝達|NVIDIA|晶片/i, '熱門題材股漲得快也跌得快，單一題材持股過重會讓帳戶波動很大。'],
  [/匯率|新台幣|美元|日圓/i, '匯率影響外資進出與出口企業獲利。新台幣升值常伴隨外資匯入。'],
  [/油價|黃金|原物料|銅/i, '原物料價格會影響相關產業成本與通膨預期，也常被當作避險指標。'],
  [/VIX|恐慌|波動/i, 'VIX 恐慌指數上升代表市場預期波動加大，這時應該縮小每筆部位。'],
];
const DEFAULT_TIP = '看新聞時先問兩件事：這和市場原本的預期差多少？會影響公司長期獲利，還是只是短期情緒？';

const decode = (s) => s
  .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
  .replace(/<[^>]+>/g, '')
  .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"')
  .replace(/&#39;|&apos;/g, "'").replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&')
  .trim();
const pick = (xml, tag) => {
  const m = xml.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)</${tag}>`));
  return m ? decode(m[1]) : '';
};

export function parseRss(xml, cat) {
  return xml.split(/<item>/).slice(1).map((raw) => {
    const item = raw.split('</item>')[0];
    const source = pick(item, 'source');
    let title = pick(item, 'title');
    if (source && title.endsWith(' - ' + source)) title = title.slice(0, -(source.length + 3));
    const date = new Date(pick(item, 'pubDate'));
    const tip = (TIPS.find(([re]) => re.test(title)) || [null, DEFAULT_TIP])[1];
    return { title, link: pick(item, 'link'), source, date: isNaN(date) ? null : date.toISOString(), cat, tip };
  }).filter((n) => n.title && n.link.startsWith('https://') && n.date);
}

async function main() {
  const all = [];
  for (const [q, cat] of QUERIES) {
    const url = `https://news.google.com/rss/search?q=${encodeURIComponent(q + ' when:2d')}&hl=zh-TW&gl=TW&ceid=TW:zh-Hant`;
    try {
      const r = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0 (StarTrade news bot)' } });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      all.push(...parseRss(await r.text(), cat).slice(0, 12));
    } catch (e) {
      console.warn('抓取失敗', q, e.message);
    }
  }
  const seen = new Set();
  const items = all
    .sort((a, b) => b.date.localeCompare(a.date))
    .filter((n) => {
      const k = n.title.replace(/\s|[，。、！？「」:：|｜-]/g, '').slice(0, 18);
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    })
    .slice(0, 30);

  if (items.length < 5) {
    console.warn(`只抓到 ${items.length} 則，保留舊的 news.json`);
    return;
  }
  await writeFile('news.json', JSON.stringify({ updated: new Date().toISOString(), items }, null, 1));
  console.log(`已更新 ${items.length} 則新聞`);
}

if (process.argv[1] && import.meta.url.endsWith(process.argv[1].split('/').pop())) main();
