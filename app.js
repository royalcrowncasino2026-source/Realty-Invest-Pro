function toggleSound() {
  soundEnabled = !soundEnabled;
  const el = document.getElementById("soundState");
  if (el) el.textContent = soundEnabled ? "ON" : "OFF";
  playClickSound();
}

function toggleDropdown() {
  playClickSound();
  document.getElementById("profileDropdown").classList.toggle("open");
}

function openModal(id) {
  playClickSound();
  document.getElementById(id).classList.add("open");
}

function closeModal(id) {
  playClickSound();
  document.getElementById(id).classList.remove("open");
}

function switchAuthTab(mode) {
  playClickSound();
  const isLogin = mode === "login";
  document.getElementById("tabLogin").classList.toggle("active", isLogin);
  document.getElementById("tabRegister").classList.toggle("active", !isLogin);
  document.getElementById("loginForm").style.display = isLogin ? "block" : "none";
  document.getElementById("registerForm").style.display = isLogin ? "none" : "block";
  document.getElementById("authHeading").innerHTML = isLogin
    ? "Welcome <span>Back</span>"
    : "Create Your <span>Account</span>";
  document.getElementById("authSub").textContent = isLogin
    ? "Invest Smart. Grow Global."
    : "Join RealtyInvestPro and start your wealth journey today.";
}

function switchPayTab(mode) {
  playClickSound();
  const isQR = mode === "qr";
  document.getElementById("tabQR").classList.toggle("active", isQR);
  document.getElementById("tabUPI").classList.toggle("active", !isQR);
  document.getElementById("payQRBox").style.display = isQR ? "block" : "none";
  document.getElementById("payUPIBox").style.display = isQR ? "none" : "block";
}

function go(tab) {
  playClickSound();
  document.querySelectorAll(".screen").forEach((s) => s.classList.remove("active"));
  document.getElementById("screen-" + tab).classList.add("active");
  document.querySelectorAll(".nav-btn").forEach((b) => b.classList.toggle("active", b.dataset.tab === tab));
  if (currentUser) refreshMemberData();
}

function renderPlans() {
  const grid = document.getElementById("plansGrid");
  if (!grid) return;
  grid.innerHTML = PLANS.map((p) => `
    <div class="plan-card">
      <img class="plan-img" src="${p.img}" alt="${p.name}" loading="lazy" />
      <div class="plan-body">
        <div class="flex-between">
          <b>${p.name}</b>
          <span class="pill">${p.tier}</span>
        </div>
        <div class="muted xs">${p.loc}</div>
        <div class="plan-price">₹${p.price.toLocaleString("en-IN")}</div>
        <div class="muted xs">Daily: ₹${p.daily.toLocaleString("en-IN")} • ${p.days}d</div>
        <div class="muted xs">Total: ₹${p.total.toLocaleString("en-IN")}</div>
        <button class="btn-gold mt" onclick="buyPlan(${p.no})">Invest Now →</button>
      </div>
    </div>
  `).join("");
}

async function handleRegister() {
  playClickSound();
  const full_name = document.getElementById("regName").value.trim();
  const mobile = document.getElementById("regMobile").value.trim();
  const email = document.getElementById("regEmail").value.trim().toLowerCase();
  const password_plain = document.getElementById("regPass").value.trim();
  const confirmPass = document.getElementById("regPass2").value.trim();
  const referred_by = document.getElementById("regRef").value.trim() || null;

  if (!full_name || !mobile || !email || !password_plain) {
    return toast("All fields are required.");
  }
  if (confirmPass && password_plain !== confirmPass) {
    return toast("Password and Confirm Password do not match.");
  }

  const { data: existing } = await sb
    .from("members")
    .select("id")
    .or(`email.eq.${email},mobile.eq.${mobile}`)
    .limit(1);
  if (existing && existing.length) {
    return toast("Email or mobile already registered. Please login.");
  }

  const referral_code = "RIP" + Math.floor(100000 + Math.random() * 900000);
  const { data, error } = await sb
    .from("members")
    .insert([{
      full_name,
      mobile,
      email,
      password_plain,
      referral_code,
      referred_by,
      recharge_balance: 0,
      earning_balance: 0,
      total_invested: 0,
      total_recharge_approved: 0,
      level: "None",
      account_status: "active"
    }])
    .select()
    .single();

  if (error) return toast("Registration failed: " + error.message);

  localStorage.setItem("rip_member_id", data.id);
  currentUser = data;
  enterApp();
}

async function handleLogin() {
  playClickSound();
  const idVal = document.getElementById("loginId").value.trim().toLowerCase();
  const passVal = document.getElementById("loginPass").value.trim();
  if (!idVal || !passVal) return toast("Enter Mobile/Email and password.");

  const { data, error } = await sb
    .from("members")
    .select("*")
    .or(`email.eq.${idVal},mobile.eq.${idVal}`)
    .eq("password_plain", passVal)
    .single();

  if (error || !data) return toast("Invalid credentials.");
  if (data.account_status === "banned") return toast("Your account has been banned. Contact Support.");

  localStorage.setItem("rip_member_id", data.id);
  currentUser = data;
  enterApp();
}

async function resetPasswordDirect() {
  playClickSound();
  const email = document.getElementById("fpEmail").value.trim().toLowerCase();
  const newPass = document.getElementById("fpPass").value.trim();
  if (!email || !newPass) return toast("Enter registered Gmail and new password.");

  const { data, error } = await sb
    .from("members")
    .update({ password_plain: newPass })
    .eq("email", email)
    .select()
    .single();

  if (error || !data) return toast("Registered Gmail not found.");

  closeModal("forgotModal");
  toast("Password updated successfully. Please login.");
}

async function enterApp() {
  document.getElementById("topBar").style.display = "flex";
  document.getElementById("bottomNav").style.display = "grid";
  document.getElementById("tickerWrap").style.display = "flex";
  go("home");
  await refreshMemberData();
  subscribeRealtime();
}

async function refreshMemberData() {
  const savedId = localStorage.getItem("rip_member_id");
  if (!savedId) return;

  const { data: member } = await sb.from("members").select("*").eq("id", savedId).maybeSingle();
  if (!member) {
    toast("Account removed by admin.");
    return logoutUser();
  }
  if (member.account_status === "banned") {
    toast("Your account has been banned.");
    return logoutUser();
  }
  currentUser = member;

  const fmt = (n) => "₹" + Number(n || 0).toLocaleString("en-IN");
  document.getElementById("homeRechargeBal").textContent = fmt(member.recharge_balance);
  document.getElementById("walletRechargeBal").textContent = fmt(member.recharge_balance);
  document.getElementById("homeEarningBal").textContent = fmt(member.earning_balance);
  document.getElementById("homeInvested").textContent = fmt(member.total_invested);
  document.getElementById("homeApproved").textContent = fmt(member.total_recharge_approved);
  document.getElementById("homeLevel").textContent = member.level || "None";
  document.getElementById("homeRefCode").textContent = member.referral_code || "—";
  document.getElementById("investWalletPill").textContent = "Recharge: " + fmt(member.recharge_balance);
  document.getElementById("headerName").textContent = (member.full_name || "Member").split(" ")[0];
  document.getElementById("accName").textContent = member.full_name;
  document.getElementById("accMeta").textContent = `${member.email} • ${member.mobile} • ${member.level || "None"}`;
  document.getElementById("myRefCode").textContent = "Referral Code: " + member.referral_code;

  const av = member.avatar_url
    ? `<img src="${member.avatar_url}" alt="Avatar" />`
    : (member.full_name?.[0] || "A").toUpperCase();
  document.getElementById("headerAvatar").innerHTML = av;
  document.getElementById("accAvatar").innerHTML = av;

  const { data: notices } = await sb
    .from("recharge_notifications")
    .select("*")
    .eq("member_id", member.id)
    .order("created_at", { ascending: false })
    .limit(10);
  document.getElementById("notifCount").textContent = (notices || []).length;
  document.getElementById("rechargeNoticesList").innerHTML = notices && notices.length
    ? notices.map((n) => `<div class="row"><span>${n.member_name} (${n.mobile}) • ${fmt(n.amount)}</span><span class="pill">${n.status}</span></div>`).join("")
    : "No recharge notices yet.";

  const { data: invs } = await sb
    .from("investments")
    .select("*")
    .eq("member_id", member.id)
    .order("created_at", { ascending: false });
  document.getElementById("myInvestmentsList").innerHTML = invs && invs.length
    ? invs.map((i) => `<div class="row"><span>${i.plan_name} (${fmt(i.invest_amount)})</span><span class="pill">${i.daily_income}/day</span></div>`).join("")
    : "No plans purchased yet.";

  const { data: wds } = await sb
    .from("withdrawals")
    .select("*")
    .eq("member_id", member.id)
    .order("created_at", { ascending: false });
  document.getElementById("withdrawalsList").innerHTML = wds && wds.length
    ? wds.map((w) => `<div class="row"><span>${fmt(w.amount)} • ${w.payout_details}</span><span class="pill">${w.status}</span></div>`).join("")
    : "No withdrawal requests yet.";
}

function handleProofFile(e) {
  const file = e.target.files?.[0];
  if (!file) return;
  if (file.size > 5 * 1024 * 1024) return toast("Max file size is 5MB.");
  const reader = new FileReader();
  reader.onload = () => {
    proofDataUrl = reader.result;
    document.getElementById("proofLabel").textContent = "Selected: " + file.name;
  };
  reader.readAsDataURL(file);
}

async function submitRecharge() {
  playClickSound();
  if (!currentUser) return toast("Please login first.");
  const amount = Number(document.getElementById("recAmount").value);
  const utr_ref = document.getElementById("recUtr").value.trim();
  if (!amount || amount <= 0 || !utr_ref) return toast("Enter valid amount and UTR.");

  const { error } = await sb.from("recharge_requests").insert([{
    member_id: currentUser.id,
    member_name: currentUser.full_name,
    mobile: currentUser.mobile,
    email: currentUser.email,
    amount,
    utr_ref,
    status: "pending"
  }]);
  if (error) return toast("Error: " + error.message);

  document.getElementById("recAmount").value = "";
  document.getElementById("recUtr").value = "";
  proofDataUrl = null;
  document.getElementById("proofLabel").textContent = "JPG, PNG (Max 5MB) — Optional Proof";
  toast("Recharge notice sent! Admin approval credits 1:1.");
  refreshMemberData();
}

async function buyPlan(planNo) {
  playClickSound();
  if (!currentUser) return toast("Please login first.");
  const plan = PLANS.find((p) => p.no === planNo);
  if (!plan) return;
  if (Number(currentUser.recharge_balance) < plan.price) {
    return toast("Insufficient Recharge Wallet balance. Add money in Wallet first.");
  }

  const newRecharge = Number(currentUser.recharge_balance) - plan.price;
  const newInvested = Number(currentUser.total_invested) + plan.price;

  // Step-by-step hidden tier progression: None -> Silver -> Gold -> Crown
  let nextLevel = currentUser.level || "None";
  if (plan.tier === "Crown") nextLevel = "Crown";
  else if (plan.tier === "Gold" && nextLevel !== "Crown") nextLevel = "Gold";
  else if (nextLevel === "None") nextLevel = "Silver";

  const { error: invErr } = await sb.from("investments").insert([{
    member_id: currentUser.id,
    member_name: currentUser.full_name,
    mobile: currentUser.mobile,
    plan_no: plan.no,
    plan_name: `${plan.name} (${plan.tier})`,
    invest_amount: plan.price,
    daily_income: plan.daily,
    duration_days: plan.days,
    total_income: plan.total,
    status: "active"
  }]);
  if (invErr) return toast("Investment failed: " + invErr.message);

  await sb
    .from("members")
    .update({ recharge_balance: newRecharge, total_invested: newInvested, level: nextLevel })
    .eq("id", currentUser.id);

  toast(`${plan.name} activated! Principal does not return to wallet.`);
  refreshMemberData();
}

function openWithdrawFlow() {
  playClickSound();
  if (!currentUser) return toast("Please login first.");
  const lvl = currentUser.level || "None";
  const title = document.getElementById("wdTitle");
  const desc = document.getElementById("wdDesc");
  const form = document.getElementById("wdFormWrap");

  if (lvl === "Crown") {
    title.textContent = "Crown Active — 100% Withdrawal Unlocked";
    desc.textContent = "Enter your withdrawal amount and UPI/Bank details below.";
    form.style.display = "block";
  } else if (lvl === "Gold") {
    title.textContent = "Upgrade to Crown Required";
    desc.textContent = "Your Gold plan is active. Activate a Crown plan in Invest to unlock 100% withdrawal.";
    form.style.display = "none";
  } else if (lvl === "Silver") {
    title.textContent = "Upgrade to Gold Required";
    desc.textContent = "Your Silver plan is active. Activate a Gold plan in Invest to continue your upgrade path.";
    form.style.display = "none";
  } else {
    title.textContent = "Activate a Plan First";
    desc.textContent = "Activate a Silver plan in Invest to begin your portfolio.";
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
    member_id: currentUser.id,
    member_name: currentUser.full_name,
    mobile: currentUser.mobile,
    amount,
    payout_details,
    status: "pending"
  }]);
  await sb
    .from("members")
    .update({ earning_balance: Number(currentUser.earning_balance) - amount })
    .eq("id", currentUser.id);

  closeModal("withdrawModal");
  toast("Withdrawal submitted for admin review.");
  refreshMemberData();
}

function uploadAvatar(e) {
  const file = e.target.files?.[0];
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

function copyUPI() {
  playClickSound();
  navigator.clipboard?.writeText("realtyinvestpro@upi");
  toast("UPI ID copied!");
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
  document.getElementById("topBar").style.display = "none";
  document.getElementById("bottomNav").style.display = "none";
  document.getElementById("tickerWrap").style.display = "none";
  document.querySelectorAll(".screen").forEach((s) => s.classList.remove("active"));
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
  const el = document.getElementById("tickerText");
  if (el) el.textContent = "Live Withdrawal: " + tickerSamples[tIdx];
}, 3000);

renderPlans();
if (localStorage.getItem("rip_member_id")) enterApp();
