const $ = (id) => document.getElementById(id);
const loginView = $("loginView");
const dashboardView = $("dashboardView");
let pollHandle = null;

function toast(message) {
  const el = $("toast");
  el.textContent = message;
  el.classList.add("show");
  setTimeout(() => el.classList.remove("show"), 2600);
}

async function api(url, options = {}) {
  const response = await fetch(url, {
    credentials: "same-origin",
    headers: { "Content-Type": "application/json", ...(options.headers || {}) },
    ...options
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || "İstek başarısız.");
  return data;
}

function showDashboard() {
  loginView.classList.add("hidden");
  dashboardView.classList.remove("hidden");
  refreshState();
  if (pollHandle) clearInterval(pollHandle);
  pollHandle = setInterval(refreshState, 2500);
}

function showLogin() {
  dashboardView.classList.add("hidden");
  loginView.classList.remove("hidden");
  if (pollHandle) clearInterval(pollHandle);
}

function credential(label, value) {
  const wrap = document.createElement("div");
  wrap.className = "credential";
  const title = document.createElement("small");
  title.textContent = label;
  const content = document.createElement("strong");
  content.textContent = value || "—";
  wrap.append(title, content);
  if (value) {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = "KOPYALA";
    button.addEventListener("click", async () => {
      try { await navigator.clipboard.writeText(value); toast(label + " kopyalandı."); }
      catch { toast("Panoya kopyalanamadı."); }
    });
    wrap.append(button);
  }
  return wrap;
}

async function refreshState() {
  try {
    const state = await api("/api/state");
    if (!state.triggered) return;
    $("waitingCard").classList.add("hidden");
    $("sftpCard").classList.remove("hidden");
    $("triggerTime").textContent = state.triggeredAt ? new Date(state.triggeredAt).toLocaleString("tr-TR") : "—";
    const content = $("sftpContent");
    content.replaceChildren(
      credential("SFTP HOST", state.sftp.host),
      credential("PORT", state.sftp.port),
      credential("KULLANICI ADI", state.sftp.username),
      credential("ŞİFRE", state.sftp.password),
      credential("UZAK KLASÖR", state.sftp.remotePath)
    );
    $("sftpMissing").classList.toggle("hidden", state.sftp.configured);
  } catch (error) {
    if (error.message.includes("Oturum")) showLogin();
  }
}

$("loginForm").addEventListener("submit", async (event) => {
  event.preventDefault();
  $("loginError").textContent = "";
  const button = $("loginForm").querySelector("button");
  button.disabled = true;
  try {
    await api("/api/login", {
      method: "POST",
      body: JSON.stringify({ username: $("username").value, password: $("password").value })
    });
    $("password").value = "";
    showDashboard();
  } catch (error) {
    $("loginError").textContent = error.message;
  } finally {
    button.disabled = false;
  }
});

$("logoutButton").addEventListener("click", async () => {
  try { await api("/api/logout", { method: "POST", body: "{}" }); }
  catch {}
  showLogin();
  toast("Oturum kapatıldı.");
});

api("/api/me").then((data) => { if (data.authenticated) showDashboard(); }).catch(() => {});
