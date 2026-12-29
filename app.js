function toggleSound() {
  soundEnabled = !soundEnabled;
  document.getElementById("soundState").textContent = soundEnabled ? "ON" : "OFF";
  playClickSound();
}

function toggleDropdown() {
  playClickSound();
  document.getElementById("profileDropdown").classList.toggle("open");
}

function openModal(id) { playClickSound(); document.getElementById(id).classList.add("open"); }
function closeModal(id) { playClickSound(); document.getElementById(id).classList.remove("open"); }

function switchAuthTab(mode) {
  playClickSound();
  document.getElementById("tabLogin").classList.toggle("active", mode === "login");
  document.getElementById("tabRegister").classList.toggle("active", mode === "register");
  document.getElementById("loginForm").style.display = mode === "login" ? "block" : "none";
  document.getElementById("registerForm").style.display = mode === "register" ? "block" : "none";
}

function go(tab) {
  playClickSound();
  document.querySelectorAll(".screen").forEach(s => s.classList.remove("active"));
  document.getElementById("screen-" + tab).classList.add("active");
  document.querySelectorAll(".nav-btn").forEach(b => b.classList.toggle("active", b.dataset.tab === tab));
  if (currentUser) refreshMemberData();
}

function renderPlans() {
  const grid = document.getElementById("plansGrid");
  grid.innerHTML = PLANS.map(p => `
    <div class="plan-card">
      <div class="flex-between"><b>Plan ${p.no}</b><span class="pill">${p.days}d</span></div>
      <div class="plan-price">₹${p.price.toLocaleString("en-IN")}</div>
      <div class="muted">Daily: ₹${p.daily.toLocaleString("en-IN")}</div>
      <div class="muted">Total: ₹${p.total.toLocaleString("en-IN")}</div>
      <button class="btn-gold" onclick="buyPlan(${p.no})">Invest Now →</button>
    </div>
  `).join("");
}

async function handleRegister() {
  playClickSound();
  const full_name = document.getElementById("regName").value.trim();
  const mobile = document.getElementById("regMobile").value.trim();
  const email = document.getElementById("regEmail").value.trim().toLowerCase();
  const password_plain = document.getElementById("regPass").value.trim();
  const referred_by = document.getElementById("regRef").value.trim() || null;
  if (!full_name || !mobile || !email || !password_plain) return toast("All fields are required.");

  const { data: existing } = await sb.from("members")
    .select("id").or(`email.eq.${email},mobile.eq.${mobile}`).limit(1);
  if (existing && existing.length) return toast("Email or mobile already registered. Please login.");

  const referral_code = "RIP" + Math.floor(100000 + Math.random() * 900000);
  const { data, error } = await sb.from("members").insert([{
    full_name, mobile, email, password_plain, referral_code, referred_by,
    recharge_balance: 0, earning_balance: 0, total_invested: 0, level: "None", account_status: "active"
  }]).select().single();
  if (error) return toast("Registration failed: " + error.message);

  localStorage.setItem("rip_member_id", data.id);
  currentUser = data;
  enterApp(true);
}

async function handleLogin() {
  playClickSound();
  const idVal = document.getElementById("loginId").value.trim().toLowerCase();
  const passVal = document.getElementById("loginPass").value.trim();
  if (!idVal || !passVal) return toast("Enter Gmail/Mobile and password.");

  const { data, error } = await sb.from("members")
    .select("*").or(`email.eq.${idVal},mobile.eq.${idVal}`).eq("password_plain", passVal).single();
  if (error || !data) return toast("Invalid credentials.");
  if (data.account_status === "banned") return toast("Your account has been banned. Contact Support.");

  localStorage.setItem("rip_member_id", data.id);
  currentUser = data;
  enterApp(false);
}

async function resetPasswordDirect() {
  playClickSound();
  const email = document.getElementById("fpEmail").value.trim().toLowerCase();
  const newPass = document.getElementById("fpPass").value.trim();
  if (!email || !newPass) return toast("Enter registered Gmail and new password.");

  const { data, error } = await sb.from("members")
    .update({ password_plain: newPass }).eq("email", email).select().single();
  if (error || !data) return toast("Registered Gmail not found.");

  closeModal("forgotModal");
  toast("Password updated successfully. Please login.");
}

async function enterApp(isNewReg) {
  document.getElementById("topAuthActions").style.display = "flex";
  document.getElementById("bottomNav").style.display = "grid";
  document.getElementById("tickerWrap").style.display = "block";
  go("home");
  await refreshMemberData();
  subscribeRealtime();

  if (isNewReg && currentUser && !currentUser.welcome_voice_played) {
    toast("✨ <b>Welcome to RealtyInvestPro Dubai Family!</b>");
    speakWelcomeOnce();
    await sb.from("members").update({ welcome_voice_played: true }).eq("id", currentUser.id);
  }
}

async function refreshMemberData() {
  const savedId = localStorage.getItem("rip_member_id");
  if (!savedId) return;

  const { data: member } = await sb.from("members").select("*").eq("id", savedId).maybeSingle();
  if (!member) { toast("Account removed by admin."); return logoutUser(); }
  if (member.account_status === "banned") { toast("Your account has been banned."); return logoutUser(); }
  currentUser = member;

  const fmt = n => "₹" + Number(n || 0).toLocaleString("en-IN");
  document.getElementById("homeRechargeBal").textContent = fmt(member.recharge_balance);
  document.getElementById("homeEarningBal").textContent = fmt(member.earning_balance);
  document.getElementById("homeInvested").textContent = fmt(member.total_invested);
  document.getElementById("homeLevel").textContent = member.level;
  document.getElementById("investWalletPill").textContent = "Recharge: " + fmt(member.recharge_balance);
  document.getElementById("headerName").textContent = member.full_name.split(" ")[0];
  document.getElementById("accName").textContent = member.full_name;
  document.getElementById("accMeta").textContent = `${member.email} • ${member.mobile} • ${member.level}`;
  document.getElementById("myRefCode").textContent = "Referral Code: " + member.referral_code;

  const av = member.avatar_url ? `<img src="${member.avatar_url}" alt="Avatar" />` : (member.full_name[0] || "A").toUpperCase();
  document.getElementById("headerAvatar").innerHTML = av;
  document.getElementById("accAvatar").innerHTML = av;

  const { data: notices } = await sb.from("recharge_notifications")
    .select("*").eq("member_id", member.id).order("created_at", { ascending: false }).limit(10);
  document.getElementById("notifCount").textContent = (notices || []).length;
  document.getElementById("rechargeNoticesList").innerHTML = (notices && notices.length)
    ? notices.map(n => `<div class="row"><span>${n.member_name} (${n.mobile}) • ${fmt(n.amount)}</span><span class="pill">${n.status}</span></div>`).join("")
    : "No recharge notices yet.";

  const { data: invs } = await sb.from("investments")
    .select("*").eq("member_id", member.id).order("created_at", { ascending: false });
  document.getElementById("myInvestmentsList").innerHTML = (invs && invs.length)
    ? invs.map(i => `<div class="row"><span>${i.plan_name} (${fmt(i.invest_amount)})</span><span class="pill">${i.daily_income}/day</span></div>`).join("")
    : "No plans purchased yet.";

  const { data: wds } = await sb.from("withdrawals")
    .select("*").eq("member_id", member.id).order("created_at", { ascending: false });
  document.getElementById("withdrawalsList").innerHTML = (wds && wds.length)
    ? wds.map(w => `<div class="row"><span>${fmt(w.amount)} • ${w.payout_details}</span><span class="pill">${w.status}</span></div>`).join("")
    : "No withdrawal requests yet.";
}

async function submitRecharge() {
  playClickSound();
  const amount = Number(document.getElementById("recAmount").value);
  const utr_ref = document.getElementById("recUtr").value.trim();
  if (!amount || amount <= 0 || !utr_ref) return toast("Enter valid amount and UTR.");

  const { error } = await sb.from("recharge_requests").insert([{
    member_id: currentUser.id, member_name: currentUser.full_name,
    mobile: currentUser.mobile, email: currentUser.email, amount, utr_ref, status: "pending"
  }]);
  if (error) return toast("Error: " + error.message);

  document.getElementById("recAmount").value = "";
  document.getElementById("recUtr").value = "";
  toast("Recharge notice sent! Admin approval will credit 1:1.");
  refreshMemberData();
}

async function buyPlan(planNo) {
  playClickSound();
  const plan = PLANS.find(p => p.no === planNo);
  if (!plan) return;
  if (Number(currentUser.recharge_balance) < plan.price) {
    return toast("Insufficient Recharge Wallet balance. Only Recharge Wallet can buy plans.");
  }

  const newRecharge = Number(currentUser.recharge_balance) - plan.price;
  const newInvested = Number(currentUser.total_invested) + plan.price;
  let nextLevel = currentUser.level;
  if (plan.price >= 2500) nextLevel = "Crown";
  else if (nextLevel !== "Crown" && Number(currentUser.total_recharge_approved) >= 1150) nextLevel = "Gold";
  else if (nextLevel === "None") nextLevel = "Silver";

  const { error: invErr } = await sb.from("investments").insert([{
    member_id: currentUser.id, member_name: currentUser.full_name, mobile: currentUser.mobile,
    plan_no: plan.no, plan_name: "Plan " + plan.no, invest_amount: plan.price,
    daily_income: plan.daily, duration_days: plan.days, total_income: plan.total, status: "active"
  }]);
  if (invErr) return toast("Investment failed: " + invErr.message);

  await sb.from("members").update({
    recharge_balance: newRecharge, total_invested: newInvested, level: nextLevel
  }).eq("id", currentUser.id);

  toast(`Plan ${plan.no} activated! Principal does not return to wallet.`);
  refreshMemberData();
}

function openWithdrawFlow() {
  playClickSound();
  const lvl = currentUser.level;
  const title = document.getElementById("wdTitle");
  const desc = document.getElementById("wdDesc");
  const form = document.getElementById("wdFormWrap");

  if (lvl === "Crown") {
    title.textContent = "Crown Level Unlocked — 100% Withdrawal";
    desc.textContent = "Your Crown level is active. Submit your withdrawal details below.";
    form.style.display = "block";
  } else if (lvl === "Gold" || Number(currentUser.total_recharge_approved) >= 1150) {
    title.textContent = "Gold Level Active — Crown Required";
    desc.textContent = "Purchase a ₹2,500+ plan to unlock Crown level and 100% withdrawal.";
    form.style.display = "none";
  } else {
    title.textContent = "Silver Level Gate";
    desc.textContent = "Complete investment (Silver), reach ₹1,150+ recharge (Gold), then buy a ₹2,500+ plan for Crown.";
    form.style.display = "none";
  }
  openModal("withdrawModal");
}

async function submitWithdrawal() {
  playClickSound();
  const amount = Number(document.getElementById("wdAmount").value);
  const payout_details = document.getElementById("wdDetails").value.trim();
  if (!amount || amount <= 0 || !payout_details) return toast("Enter valid amount and payout details.");
  if (amount > Number(currentUser.earning_balance)) return toast("Insufficient Earning Balance.");

  await sb.from("withdrawals").insert([{
    member_id: currentUser.id, member_name: currentUser.full_name,
    mobile: currentUser.mobile, amount, payout_details, status: "pending"
  }]);
  await sb.from("members").update({
    earning_balance: Number(currentUser.earning_balance) - amount
  }).eq("id", currentUser.id);

  closeModal("withdrawModal");
  toast("Withdrawal submitted for admin review.");
  refreshMemberData();
}

function uploadAvatar(e) {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = async () => {
    await sb.from("members").update({ avatar_url: reader.result }).eq("id", currentUser.id);
    toast("Profile photo updated!");
    refreshMemberData();
  };
  reader.readAsDataURL(file);
}

function copyRef() {
  playClickSound();
  navigator.clipboard?.writeText(location.origin + "?ref=" + currentUser.referral_code);
  toast("Referral link copied!");
}

function subscribeRealtime() {
  if (realtimeChannel) sb.removeChannel(realtimeChannel);
  realtimeChannel = sb.channel("rip-live")
    .on("postgres_changes", { event: "*", schema: "public", table: "members", filter: `id=eq.${currentUser.id}` }, refreshMemberData)
    .on("postgres_changes", { event: "*", schema: "public", table: "recharge_requests", filter: `member_id=eq.${currentUser.id}` }, refreshMemberData)
    .on("postgres_changes", { event: "*", schema: "public", table: "recharge_notifications", filter: `member_id=eq.${currentUser.id}` }, refreshMemberData)
    .subscribe();
}

function logoutUser() {
  localStorage.removeItem("rip_member_id");
  currentUser = null;
  document.getElementById("topAuthActions").style.display = "none";
  document.getElementById("bottomNav").style.display = "none";
  document.getElementById("tickerWrap").style.display = "none";
  document.querySelectorAll(".screen").forEach(s => s.classList.remove("active"));
  document.getElementById("screen-auth").classList.add("active");
}

const tickerSamples = [
  "A***92 • ₹1,250 • Completed • 3s ago",
  "M***48 • ₹3,400 • Completed • 3s ago",
  "S***19 • ₹5,151 • Completed • 3s ago",
  "Z***74 • ₹2,150 • Completed • 3s ago"
];
let tIdx = 0;
setInterval(() => {
  tIdx = (tIdx + 1) % tickerSamples.length;
  document.getElementById("tickerText").textContent = "Live Withdrawal: " + tickerSamples[tIdx];
}, 3000);

renderPlans();
if (localStorage.getItem("rip_member_id")) enterApp(false);
