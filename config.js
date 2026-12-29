const SUPABASE_URL = "https://haukyymlcqtxtqolfbqx.supabase.co";
const SUPABASE_KEY = "sb_publishable_SdDT-x6qf95uof1XLPQqJg_hru4ulhD";
const sb = supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

const PLANS = [
  {no:1, price:500,  daily:300,  days:7,  total:2100},
  {no:2, price:700,  daily:500,  days:7,  total:3500},
  {no:3, price:900,  daily:730,  days:7,  total:5110},
  {no:4, price:1151, daily:900,  days:10, total:9000},
  {no:5, price:1551, daily:1400, days:10, total:14000},
  {no:6, price:2100, daily:1951, days:10, total:19510},
  {no:7, price:2551, daily:2151, days:14, total:30114},
  {no:8, price:3100, daily:2751, days:15, total:41265},
  {no:9, price:3551, daily:3351, days:15, total:50265},
  {no:10,price:4100, daily:4001, days:15, total:60015},
  {no:11,price:5100, daily:5151, days:15, total:77265}
];

let currentUser = null;
let soundEnabled = true;
let realtimeChannel = null;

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

function speakWelcomeOnce() {
  try {
    if (!("speechSynthesis" in window)) return;
    const u = new SpeechSynthesisUtterance("Welcome to RealtyInvestPro Dubai family!");
    u.pitch = 1.22; u.rate = 0.98;
    const voices = speechSynthesis.getVoices();
    const fem = voices.find(v => /female|zira|samantha|google uk english female|aria/i.test(v.name));
    if (fem) u.voice = fem;
    speechSynthesis.speak(u);
  } catch (_) {}
}

function toast(msg) {
  const el = document.getElementById("toastBox");
  el.innerHTML = msg;
  el.classList.add("show");
  clearTimeout(window._t);
  window._t = setTimeout(() => el.classList.remove("show"), 4200);
}
