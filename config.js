const SUPABASE_URL = "https://haukyymlcqtxtqolfbqx.supabase.co";
const SUPABASE_KEY = "sb_publishable_SdDT-x6qf95uof1XLPQqJg_hru4ulhD";
const sb = supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

const PLANS = [
  {
    no: 1, tier: "Silver", name: "Ajman One Phase 2",
    loc: "Al Rashidiya, Ajman • ~650 – 1,800 sq. ft.",
    img: "https://sanimgcdn.com/u/1e361041a02d9bbe1d4cd38e99f3ec14.jpg",
    price: 500, daily: 300, days: 7, total: 2100
  },
  {
    no: 2, tier: "Silver", name: "Verdana Residence",
    loc: "Dubai Investments Park • ~400 – 1,400 sq. ft.",
    img: "https://sanimgcdn.com/u/f86ff8dc511dfef0db9a2c1940fd383e.jpg",
    price: 700, daily: 500, days: 7, total: 3500
  },
  {
    no: 3, tier: "Silver", name: "Ghaff Land Residence",
    loc: "Dubai Studio City • ~450 – 1,250 sq. ft.",
    img: "https://sanimgcdn.com/u/7545f0332a662ab4f3ba6c69be56859c.jpg",
    price: 900, daily: 730, days: 7, total: 5110
  },
  {
    no: 4, tier: "Silver", name: "Vista Del Mar",
    loc: "Ras Al Khaimah, UAE • ~850 – 3,500 sq. ft.",
    img: "https://sanimgcdn.com/u/7b51d43f1465c7f113ab9f0067b7ea65.jpg",
    price: 1151, daily: 900, days: 10, total: 9000
  },
  {
    no: 5, tier: "Silver", name: "Elitz by Danube",
    loc: "JVC District 11, Dubai • ~400 – 1,650 sq. ft.",
    img: "https://sanimgcdn.com/u/1959a43dd84df1da5cddea0e0b125e8c.jpg",
    price: 1551, daily: 1400, days: 10, total: 14000
  },
  {
    no: 6, tier: "Gold", name: "Golf Views Seven City",
    loc: "Jumeirah Lakes Towers, Dubai • ~385 – 1,520 sq. ft.",
    img: "https://sanimgcdn.com/u/96e3d9321877ca9a69dac2057b277410.jpg",
    price: 2100, daily: 1951, days: 10, total: 19510
  },
  {
    no: 7, tier: "Gold", name: "Al Habtoor Tower",
    loc: "Al Habtoor City, Dubai • ~850 – 3,500+ sq. ft.",
    img: "https://sanimgcdn.com/u/004c02086866877e32695e23a783fbd3.jpg",
    price: 2551, daily: 2151, days: 14, total: 30114
  },
  {
    no: 8, tier: "Crown", name: "Sharjah Garden City Villas",
    loc: "Sharjah, UAE • ~3,000 – 6,000+ sq. ft.",
    img: "https://sanimgcdn.com/u/fa8c0c6b011d91e738d74a4811be712c.jpg",
    price: 3100, daily: 2751, days: 15, total: 41265
  },
  {
    no: 9, tier: "Crown", name: "Binghatti Skyrise",
    loc: "Business Bay, Dubai • ~420 – 1,990 sq. ft.",
    img: "https://sanimgcdn.com/u/92dba31bdb83cac48a78d8547af06117.jpg",
    price: 3551, daily: 3351, days: 15, total: 50265
  },
  {
    no: 10, tier: "Crown", name: "Baccarat Hotel & Residences",
    loc: "Downtown Dubai, UAE • ~2,100 – 14,000+ sq. ft.",
    img: "https://sanimgcdn.com/u/5f86fe25e4db2869c46c5d49232a7b79.jpg",
    price: 5100, daily: 5151, days: 15, total: 77265
  },
  {
    no: 11, tier: "Crown", name: "Palm Beach Towers 3",
    loc: "Palm Jumeirah, Dubai • ~1,100 – 6,000+ sq. ft.",
    img: "https://sanimgcdn.com/u/0943d2c39a919610f1368f248c2829e5.jpg",
    price: 4100, daily: 4001, days: 15, total: 60015
  }
];

let currentUser = null;
let soundEnabled = true;
let realtimeChannel = null;
let proofDataUrl = null;

function playClickSound() {
  if (!soundEnabled) return;
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(620, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.06);
    gain.gain.setValueAtTime(0.05, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.07);
    osc.connect(gain); gain.connect(ctx.destination);
    osc.start(); osc.stop(ctx.currentTime + 0.07);
  } catch (_) {}
}

function toast(msg) {
  const el = document.getElementById("toastBox");
  el.innerHTML = msg;
  el.classList.add("show");
  clearTimeout(window._t);
  window._t = setTimeout(() => el.classList.remove("show"), 4000);
}
