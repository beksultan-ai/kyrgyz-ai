/* KYRGYZ AI — Landing + Chat */
const API_URL = "https://kyrgyz-ai-server.bekskylyc.workers.dev/api/chat";
const SPEAK_URL = "https://kyrgyz-ai-server.bekskylyc.workers.dev/api/speak";
const TRANSCRIBE_URL = "https://kyrgyz-ai-server.bekskylyc.workers.dev/api/transcribe";
const SUPABASE_URL = "https://akxeexfeqsqvgpbkryrh.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_WKsyjfWzaC6D6RgwuPUnEw_9qOhI12b";

let supabaseClient = null;
let currentUser = null;
let currentConversationId = null;
let currentLang = "ky";
let chatHistory = [];
let selectedImage = null;
let mediaRecorder = null;
let recordedChunks = [];
let isRecording = false;
let replyMode = "fast";
let voiceReplyEnabled = false;
const MAX_HISTORY = 20;

const LANGUAGE_NAMES = {
  ky: "Kyrgyz (кыргызча)",
  ru: "Russian (русский)",
  en: "English"
};

function buildSystemInstruction(userMessage, hasImage) {
  const lang = LANGUAGE_NAMES[currentLang] || LANGUAGE_NAMES.ky;
  const depth = replyMode === "pro"
    ? "Give thorough, detailed professional answers."
    : "Give clear, concise answers. Lead with the point.";
  const parts = [
    "You are KYRGYZ AI (Кыргыз Ай) — flagship professional AI from Kyrgyzstan.",
    "Reply 100% ONLY in " + lang + ". Never mix languages.",
    "Style: clear, direct, top-tier professional. " + depth,
    "Greet only once per conversation. Do not invent facts.",
    "NEVER repeat the same sentence or paragraph. Each sentence must be unique. Keep answers focused.",
    "If the user sends a photo: describe people, clothes, place, mood accurately. Answer their question about the photo.",
    "If the user asks for photo montage / photo edit / Photoshop / background change: you cannot output a new edited image yet. Be honest in one short reply: say you can analyze the photo and suggest a montage plan (style, background, text), but generating a new edited photo will come in the next update. Do NOT write long repeated definitions of montage."
  ];
  if (hasImage) parts.push("A photo is attached. Ground your answer in what is actually visible.");
  const msg = (userMessage || "").toLowerCase();
  if (/монтаж|montage|photoshop|фонду|background|edit the (photo|image)|өзгөрт/.test(msg)) {
    parts.push("User wants montage/edit. Reply briefly and honestly; no repetitive encyclopedia text.");
  }
  return parts.join(" ");
}

function polishReply(r) {
  if (!r) return r;
  let t = String(r).trim();
  t = t.replace(/^(Салам[!!. ]*)+/i, "");
  t = t.replace(/^(Hello[!!. ]*)+/i, "");
  t = t.replace(/^(Здравствуйте[!!. ]*)+/i, "");
  const chunks = t.split(/(?<=[.!?。])\s+/).map((s) => s.trim()).filter(Boolean);
  const unique = [];
  const seen = new Set();
  for (const c of chunks) {
    const key = c.replace(/\s+/g, " ").toLowerCase();
    if (seen.has(key)) continue;
    if (unique.length && key.startsWith(unique[unique.length - 1].replace(/\s+/g, " ").toLowerCase().slice(0, 40))) continue;
    seen.add(key);
    unique.push(c);
  }
  t = unique.join(" ").trim();
  if (t.length > 1200) t = t.slice(0, 1200).trim() + "…";
  return t || String(r).trim().slice(0, 400);
}

function $(id) { return document.getElementById(id); }
function setAuthStatus(msg) { const el = $("authStatus"); if (el) el.textContent = msg || ""; }
function setStatus(msg) { const el = $("statusLine"); if (el) el.textContent = msg || ""; }

function showLanding(show) {
  const land = $("landing");
  if (land) land.hidden = !show;
  document.body.classList.toggle("mode-landing", !!show);
  document.body.classList.toggle("mode-app", !show);
}

function showAuth(show) {
  const auth = $("authScreen");
  const app = $("appShell");
  const land = $("landing");
  if (show) {
    if (land) land.hidden = true;
    document.body.classList.remove("mode-landing");
    document.body.classList.add("mode-app");
  }
  if (auth) { auth.hidden = !show; auth.style.display = show ? "" : "none"; }
  if (app) { app.hidden = show; app.style.display = show ? "none" : "flex"; }
}

function goToChatGate() {
  showLanding(false);
  if (currentUser) showAuth(false);
  else showAuth(true);
  try { window.scrollTo(0, 0); } catch (e) {}
}

function playIntroSound() {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = "sine";
    o.frequency.setValueAtTime(220, ctx.currentTime);
    o.frequency.exponentialRampToValueAtTime(440, ctx.currentTime + 0.35);
    o.frequency.exponentialRampToValueAtTime(660, ctx.currentTime + 0.7);
    g.gain.setValueAtTime(0.0001, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.08, ctx.currentTime + 0.08);
    g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 1.1);
    o.connect(g); g.connect(ctx.destination);
    o.start(); o.stop(ctx.currentTime + 1.15);
  } catch (e) {}
}

function vibrateIntro() {
  try { if (navigator.vibrate) navigator.vibrate([30, 40, 30, 40, 60]); } catch (e) {}
}

function finishIntro() {
  const cine = $("cinematicIntro");
  if (cine) {
    cine.classList.add("hide");
    setTimeout(() => { cine.hidden = true; cine.style.display = "none"; }, 700);
  }
  const hash = (location.hash || "").toLowerCase();
  if (hash === "#chat" || hash === "#app") {
    goToChatGate();
  } else {
    showLanding(true);
    const auth = $("authScreen");
    const app = $("appShell");
    if (auth) { auth.hidden = true; auth.style.display = "none"; }
    if (app) { app.hidden = true; app.style.display = "none"; }
  }
}

function startIntro() {
  vibrateIntro();
  playIntroSound();
  const skip = $("btnSkipIntro");
  if (skip) skip.addEventListener("click", finishIntro, { once: true });
  setTimeout(finishIntro, 2800);
}

function openDrawer(open) {
  const d = $("drawer");
  const o = $("drawerOverlay");
  if (!d) return;
  d.classList.toggle("open", open);
  if (o) o.hidden = !open;
}
function openModal(id, open) { const el = $(id); if (!el) return; el.hidden = !open; }
function toggleReplyMode() {
  replyMode = replyMode === "fast" ? "pro" : "fast";
  const btn = $("btnMode");
  if (btn) btn.textContent = replyMode === "fast" ? "⚡ Тез" : "✦ Pro";
  const sel = $("settingMode");
  if (sel) sel.value = replyMode;
}
function hideEmpty() { const e = $("emptyState"); if (e) e.hidden = true; }
function addMessage(text, type) {
  hideEmpty();
  const box = $("messages");
  if (!box) return;
  const div = document.createElement("div");
  div.className = "message " + type;
  div.textContent = text;
  box.appendChild(div);
  box.scrollTop = box.scrollHeight;
}
function addUserImage(message, dataUrl) {
  hideEmpty();
  const box = $("messages");
  if (!box) return;
  const div = document.createElement("div");
  div.className = "message user";
  if (message) { const t = document.createElement("div"); t.textContent = message; div.appendChild(t); }
  const img = document.createElement("img");
  img.src = dataUrl; img.alt = "image";
  div.appendChild(img);
  box.appendChild(div);
  box.scrollTop = box.scrollHeight;
}
function clearChat() {
  const box = $("messages");
  if (box) {
    box.innerHTML = "";
    const empty = document.createElement("div");
    empty.className = "empty-state"; empty.id = "emptyState";
    empty.innerHTML = '<div class="empty-logo">K</div><h2>KYRGYZ AI</h2><p>Сурооңузду жазыңыз — профессионал жооп алыңыз</p>';
    box.appendChild(empty);
  }
  chatHistory = [];
  currentConversationId = null;
}
function enterAsGuest() {
  currentUser = { id: "guest", email: "мейман@local", isGuest: true };
  showLanding(false);
  showAuth(false);
  const chip = $("userChip");
  if (chip) chip.textContent = "Мейман";
  setAuthStatus("");
}
function getRedirectUrl() {
  return window.location.origin + window.location.pathname.replace(/\/index\.html$/, "/");
}
async function handleOAuthCallback() {
  if (!supabaseClient) return;
  const url = new URL(window.location.href);
  const code = url.searchParams.get("code");
  const err = url.searchParams.get("error_description") || url.searchParams.get("error");
  if (err) { setAuthStatus(String(err)); return; }
  if (code) {
    setAuthStatus("Google ырастоо...");
    const { data, error } = await supabaseClient.auth.exchangeCodeForSession(code);
    if (error) { setAuthStatus(error.message || "OAuth катасы"); return; }
    window.history.replaceState({}, document.title, getRedirectUrl());
    applyUser(data.session && data.session.user);
  }
}
function initializeSupabase() {
  if (!window.supabase) { setAuthStatus("Supabase жүктөлгөн жок"); return; }
  try {
    supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
      auth: { detectSessionInUrl: true, persistSession: true, autoRefreshToken: true, flowType: "pkce" }
    });
    supabaseClient.auth.onAuthStateChange((event, session) => {
      setTimeout(() => {
        if (!session && currentUser && currentUser.isGuest) return;
        applyUser(session && session.user);
      }, 0);
    });
    handleOAuthCallback().then(() => supabaseClient.auth.getSession()).then((res) => {
      if (res && res.data) {
        if (!( !res.data.session && currentUser && currentUser.isGuest)) {
          applyUser(res.data.session && res.data.session.user);
        }
      }
    }).catch((e) => console.error(e));
  } catch (e) { setAuthStatus("Auth катасы"); }
}
async function applyUser(user) {
  if (!user && currentUser && currentUser.isGuest) return;
  if (user) {
    currentUser = user;
    showLanding(false);
    showAuth(false);
    const chip = $("userChip");
    if (chip) chip.textContent = user.email || user.phone || user.id;
    await loadConversations();
  } else {
    currentUser = null;
    const land = $("landing");
    if (!(land && !land.hidden)) showAuth(true);
    const chip = $("userChip");
    if (chip) chip.textContent = "—";
  }
}
async function signInEmail() {
  if (!supabaseClient) return;
  const email = ($("authEmail") && $("authEmail").value || "").trim();
  const password = ($("authPassword") && $("authPassword").value) || "";
  if (!email || !password) { setAuthStatus("Email жана сырсөздү жазыңыз"); return; }
  setAuthStatus("Кирүү...");
  const { error } = await supabaseClient.auth.signInWithPassword({ email, password });
  setAuthStatus(error ? error.message : "Ийгиликтүү");
}
async function signUpEmail() {
  if (!supabaseClient) return;
  const email = ($("authEmail") && $("authEmail").value || "").trim();
  const password = ($("authPassword") && $("authPassword").value) || "";
  if (!email || !password) { setAuthStatus("Email жана сырсөздү жазыңыз"); return; }
  if (password.length < 6) { setAuthStatus("Сырсөз кеминде 6 белги"); return; }
  setAuthStatus("Катталуу...");
  const { data, error } = await supabaseClient.auth.signUp({ email, password });
  if (error) setAuthStatus(error.message);
  else if (data.session) setAuthStatus("Аккаунт ачылды");
  else setAuthStatus("Почтаңызды текшерип ырастаңыз");
}
async function signInGoogle() {
  if (!supabaseClient) return;
  setAuthStatus("Google...");
  const { error } = await supabaseClient.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: getRedirectUrl(), queryParams: { access_type: "offline", prompt: "select_account" } }
  });
  if (error) setAuthStatus(error.message);
}
async function signInApple() {
  if (!supabaseClient) return;
  setAuthStatus("Apple...");
  const { error } = await supabaseClient.auth.signInWithOAuth({
    provider: "apple", options: { redirectTo: getRedirectUrl() }
  });
  if (error) setAuthStatus(error.message || "Apple кирүү азырынча жөндөлгөн жок");
}
async function phoneSendCode() {
  if (!supabaseClient) return;
  let phone = ($("authPhone") && $("authPhone").value || "").trim().replace(/\s/g, "");
  if (!phone.startsWith("+")) phone = "+" + phone.replace(/^\+/, "");
  if (phone.length < 10) { setAuthStatus("Толук номер жазыңыз (+996...)"); return; }
  setAuthStatus("SMS жөнөтүлүүдө...");
  const { error } = await supabaseClient.auth.signInWithOtp({ phone });
  if (error) { setAuthStatus(error.message || "SMS иштебей жатат"); return; }
  setAuthStatus("Код жөнөтүлдү");
  const otp = $("authOtp"); const verify = $("btnPhoneVerify");
  if (otp) { otp.hidden = false; otp.focus(); }
  if (verify) verify.hidden = false;
}
async function phoneVerify() {
  if (!supabaseClient) return;
  let phone = ($("authPhone") && $("authPhone").value || "").trim().replace(/\s/g, "");
  if (!phone.startsWith("+")) phone = "+" + phone;
  const token = ($("authOtp") && $("authOtp").value || "").trim();
  if (!token) { setAuthStatus("SMS кодду жазыңыз"); return; }
  setAuthStatus("Текшерүү...");
  const { error } = await supabaseClient.auth.verifyOtp({ phone, token, type: "sms" });
  setAuthStatus(error ? error.message : "Ийгиликтүү");
}
async function signOut() {
  if (currentUser && currentUser.isGuest) {
    currentUser = null; clearChat(); openDrawer(false); showAuth(true); return;
  }
  if (!supabaseClient) return;
  await supabaseClient.auth.signOut();
  clearChat(); openDrawer(false); showAuth(true);
}
async function loadConversations() {
  const list = $("conversationList");
  if (!list || !supabaseClient || !currentUser || currentUser.isGuest) return;
  list.innerHTML = "";
  try {
    const { data, error } = await supabaseClient.from("conversations").select("id,title,updated_at").eq("user_id", currentUser.id).order("updated_at", { ascending: false }).limit(30);
    if (error) throw error;
    (data || []).forEach((c) => {
      const b = document.createElement("button");
      b.type = "button"; b.className = "conv-item"; b.textContent = c.title || "Сүйлөшүү";
      b.onclick = () => openConversation(c.id); list.appendChild(b);
    });
    if (!data || !data.length) list.innerHTML = '<div class="conv-item" style="color:#8a8a8a">Сүйлөшүү жок</div>';
  } catch (e) {
    list.innerHTML = '<div class="conv-item" style="color:#8a8a8a">Тарых азырынча жок</div>';
  }
}
async function openConversation(id) { currentConversationId = id; openDrawer(false); }
async function ensureConversation() {
  if (!supabaseClient || !currentUser || currentUser.isGuest) return null;
  if (currentConversationId) return currentConversationId;
  try {
    const { data, error } = await supabaseClient.from("conversations").insert({ user_id: currentUser.id, title: "Жаңы сүйлөшүү" }).select("id").single();
    if (error) throw error;
    currentConversationId = data.id; return data.id;
  } catch (e) { return null; }
}
async function saveMessage(role, content) {
  if (!supabaseClient || !currentUser || currentUser.isGuest) return;
  try {
    const cid = await ensureConversation();
    if (!cid) return;
    await supabaseClient.from("messages").insert({ conversation_id: cid, user_id: currentUser.id, role, content });
  } catch (e) {}
}
async function sendMessage(event) {
  if (event) event.preventDefault();
  if (!currentUser) { showAuth(true); setAuthStatus("Алгач кириңиз"); return; }
  const input = $("userInput");
  const button = $("sendButton");
  if (!input || !button) return;
  let message = input.value.trim();
  if (!message && selectedImage) message = "Бул сүрөттү талдап бер";
  if (!message && !selectedImage) return;
  const imageToSend = selectedImage;
  if (imageToSend) addUserImage(message, imageToSend);
  else addMessage(message, "user");
  input.value = "";
  clearImage();
  button.disabled = true;
  setStatus("Жооп жазылууда...");
  try {
    chatHistory.push({ role: "user", content: message + (imageToSend ? " [image]" : "") });
    if (chatHistory.length > MAX_HISTORY) chatHistory = chatHistory.slice(-MAX_HISTORY);
    await saveMessage("user", message);
    const systemText = buildSystemInstruction(message, !!imageToSend);
    const payload = {
      message, language: currentLang, lang: currentLang,
      system: systemText, instructions: systemText, system_instruction: systemText,
      history: chatHistory.slice(0, -1), professional: true, company: "KYRGYZ AI",
      temperature: replyMode === "pro" ? 0.5 : 0.4, style: "professional", mode: replyMode
    };
    if (imageToSend) payload.image = imageToSend;
    const response = await fetch(API_URL, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Server error");
    let reply = data.reply || data.response || data.text || data.message;
    if (!reply) throw new Error("Empty response");
    reply = polishReply(String(reply).trim());
    const low = (message || "").toLowerCase();
    const isMontage = /монтаж|montage|photoshop|фонду өзгөрт|edit photo/.test(low);
    if (isMontage && imageToSend) {
      const words = reply.split(/\s+/);
      const uniqRatio = new Set(words.map((w) => w.toLowerCase())).size / Math.max(words.length, 1);
      if (reply.length > 500 && uniqRatio < 0.35) {
        reply = currentLang === "ru"
          ? "Сейчас я вижу ваше фото и могу его описать и предложить план монтажа. Готовый файл пока не генерирую — в следующем обновлении."
          : currentLang === "en"
          ? "I can see your photo and propose a montage plan. I cannot output an edited image file yet."
          : "Сүрөттү көрүп жатам жана монтаж планын берем. Жаңы редакцияланган файл азырынча жок — кийинки жаңыртууда кошулат.";
      }
    }
    chatHistory.push({ role: "assistant", content: reply });
    addMessage(reply, "bot");
    await saveMessage("assistant", reply);
    setStatus("");
  } catch (err) {
    console.error(err);
    setStatus("Ката: " + (err.message || "байланыш"));
  } finally {
    button.disabled = false;
    clearImage();
    if (input) { input.placeholder = "Сурооңузду жазыңыз..."; input.focus(); }
  }
}
function clearImage() {
  selectedImage = null;
  const prev = $("imagePreview"); const img = $("previewImage"); const file = $("imageInput");
  if (img) { img.removeAttribute("src"); img.src = ""; img.style.display = "none"; }
  if (prev) { prev.hidden = true; prev.classList.remove("is-visible"); prev.style.display = "none"; }
  if (file) file.value = "";
}
function onImageSelected(file) {
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    selectedImage = reader.result;
    const prev = $("imagePreview"); const img = $("previewImage");
    if (img) { img.src = selectedImage; img.style.display = "block"; }
    if (prev) { prev.hidden = false; prev.style.display = ""; prev.classList.add("is-visible"); }
    const input = $("userInput");
    if (input) { input.focus(); input.placeholder = "Сүрөт жөнүндө сурооңузду жазыңыз..."; }
  };
  reader.readAsDataURL(file);
}
async function startVoice() {
  if (isRecording && mediaRecorder) { mediaRecorder.stop(); return; }
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { setStatus("Микрофон колдоого алынбайт"); return; }
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    recordedChunks = [];
    mediaRecorder = new MediaRecorder(stream);
    mediaRecorder.ondataavailable = (e) => { if (e.data.size) recordedChunks.push(e.data); };
    mediaRecorder.onstop = async () => {
      isRecording = false;
      stream.getTracks().forEach((t) => t.stop());
      setStatus("Үн иштетилүүдө...");
      try {
        const blob = new Blob(recordedChunks, { type: "audio/webm" });
        const fd = new FormData();
        fd.append("audio", blob, "voice.webm");
        fd.append("language", currentLang);
        const res = await fetch(TRANSCRIBE_URL, { method: "POST", body: fd });
        const data = await res.json();
        const text = data.text || data.transcript || "";
        if (text && $("userInput")) { $("userInput").value = text; setStatus(""); }
        else setStatus("Үн таанылган жок");
      } catch (e) { setStatus("Үн катасы"); }
    };
    mediaRecorder.start();
    isRecording = true;
    setStatus("Жаздыруу... кайра басыңыз");
  } catch (e) { setStatus("Микрофон уруксаты керек"); }
}
function bindUI() {
  $("btnSignIn") && $("btnSignIn").addEventListener("click", signInEmail);
  $("btnGuest") && $("btnGuest").addEventListener("click", enterAsGuest);
  $("btnSignUp") && $("btnSignUp").addEventListener("click", signUpEmail);
  $("btnGoogle") && $("btnGoogle").addEventListener("click", signInGoogle);
  $("btnApple") && $("btnApple").addEventListener("click", signInApple);
  $("btnPhoneSend") && $("btnPhoneSend").addEventListener("click", phoneSendCode);
  $("btnPhoneVerify") && $("btnPhoneVerify").addEventListener("click", phoneVerify);
  $("btnSignOut") && $("btnSignOut").addEventListener("click", signOut);
  $("btnOpenDrawer") && $("btnOpenDrawer").addEventListener("click", () => openDrawer(true));
  $("btnCloseDrawer") && $("btnCloseDrawer").addEventListener("click", () => openDrawer(false));
  $("drawerOverlay") && $("drawerOverlay").addEventListener("click", () => openDrawer(false));
  $("btnNewChat") && $("btnNewChat").addEventListener("click", () => { clearChat(); openDrawer(false); });
  $("chatForm") && $("chatForm").addEventListener("submit", sendMessage);
  $("imageBtn") && $("imageBtn").addEventListener("click", () => $("imageInput") && $("imageInput").click());
  $("imageInput") && $("imageInput").addEventListener("change", (e) => {
    const f = e.target.files && e.target.files[0];
    if (f) onImageSelected(f);
  });
  $("removeImageBtn") && $("removeImageBtn").addEventListener("click", clearImage);
  $("voiceBtn") && $("voiceBtn").addEventListener("click", startVoice);
  $("btnMode") && $("btnMode").addEventListener("click", toggleReplyMode);
  $("btnOpenSettings") && $("btnOpenSettings").addEventListener("click", () => { openDrawer(false); openModal("settingsModal", true); });
  $("btnOpenSettingsTop") && $("btnOpenSettingsTop").addEventListener("click", () => openModal("settingsModal", true));
  $("btnCloseSettings") && $("btnCloseSettings").addEventListener("click", () => openModal("settingsModal", false));
  $("btnOpenPro") && $("btnOpenPro").addEventListener("click", () => { openDrawer(false); openModal("proModal", true); });
  $("btnSettingsPro") && $("btnSettingsPro").addEventListener("click", () => { openModal("settingsModal", false); openModal("proModal", true); });
  $("btnClosePro") && $("btnClosePro").addEventListener("click", () => openModal("proModal", false));
  $("settingMode") && $("settingMode").addEventListener("change", (e) => {
    replyMode = e.target.value === "pro" ? "pro" : "fast";
    const btn = $("btnMode");
    if (btn) btn.textContent = replyMode === "fast" ? "⚡ Тез" : "✦ Pro";
  });
  $("settingVoiceReply") && $("settingVoiceReply").addEventListener("change", (e) => { voiceReplyEnabled = !!e.target.checked; });
  document.querySelectorAll(".plan-card").forEach((card) => {
    card.addEventListener("click", () => {
      const plan = card.getAttribute("data-plan");
      const note = $("proNote");
      if (note) note.textContent = "План тандалды: " + (plan === "year" ? "Жылдык 2490 сом" : "Айлык 299 сом") + ". Төлөм кийин.";
    });
  });
  ["settingsModal", "proModal"].forEach((id) => {
    const m = $(id);
    if (m) m.addEventListener("click", (e) => { if (e.target === m) openModal(id, false); });
  });
  document.querySelectorAll(".auth-tab").forEach((tab) => {
    tab.addEventListener("click", () => {
      document.querySelectorAll(".auth-tab").forEach((t) => t.classList.remove("active"));
      tab.classList.add("active");
      const name = tab.getAttribute("data-tab");
      if ($("emailAuth")) $("emailAuth").hidden = name !== "email";
      if ($("phoneAuth")) $("phoneAuth").hidden = name !== "phone";
    });
  });
  document.querySelectorAll(".lang-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const lang = btn.getAttribute("data-lang") || "ky";
      document.querySelectorAll(".lang-btn").forEach((b) => b.classList.remove("active"));
      document.querySelectorAll('.lang-btn[data-lang="' + lang + '"]').forEach((b) => b.classList.add("active"));
      currentLang = lang;
      chatHistory = [];
    });
  });
}
function bindLanding() {
  ["btnOpenChat", "btnOpenChat2", "btnNavChat"].forEach((id) => {
    const el = $(id);
    if (el) el.addEventListener("click", () => {
      try { if (navigator.vibrate) navigator.vibrate(25); } catch (e) {}
      goToChatGate();
    });
  });
  const back = $("btnBackLanding");
  if (back) back.addEventListener("click", () => {
    showAuth(false);
    const app = $("appShell");
    if (app) { app.hidden = true; app.style.display = "none"; }
    showLanding(true);
  });
}
document.addEventListener("DOMContentLoaded", () => {
  const auth = $("authScreen");
  const app = $("appShell");
  const land = $("landing");
  if (auth) { auth.hidden = true; auth.style.display = "none"; }
  if (app) { app.hidden = true; app.style.display = "none"; }
  if (land) land.hidden = true;
  bindUI();
  bindLanding();
  clearImage();
  initializeSupabase();
  startIntro();
});
