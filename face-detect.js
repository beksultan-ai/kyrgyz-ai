/* KYRGYZ AI — MediaPipe Face Detection + save gallery */
(function () {
  var MODEL =
    "https://storage.googleapis.com/mediapipe-models/face_detector/blaze_face_short_range/float16/1/blaze_face_short_range.tflite";
  var WASM = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm";
  var STORE_KEY = "kyrgyz_ai_faces_v1";
  var MAX_FACES = 40;

  function getCurrentNick() {
    try {
      if (window.currentUser && (window.currentUser.nick || window.currentUser.nickname)) {
        return String(window.currentUser.nick || window.currentUser.nickname).trim();
      }
    } catch (e) {}
    try {
      var raw = localStorage.getItem("kyrgyz_ai_profile");
      if (raw) {
        var u = JSON.parse(raw);
        if (u && (u.nick || u.nickname)) return String(u.nick || u.nickname).trim();
      }
    } catch (e) {}
    return "";
  }

  function getCurrentUserId() {
    try {
      if (window.currentUser && window.currentUser.id) return String(window.currentUser.id);
    } catch (e) {}
    try {
      var raw = localStorage.getItem("kyrgyz_ai_profile");
      if (raw) {
        var u = JSON.parse(raw);
        if (u && u.id) return String(u.id);
      }
    } catch (e) {}
    return "";
  }

  var detector = null;
  var stream = null;
  var raf = 0;
  var running = false;
  var lastVideoTime = -1;
  var lastDetections = [];
  var lastFrame = null;
  var pendingCrop = null;

  function $(id) { return document.getElementById(id); }

  function loadFaces() {
    try {
      var raw = localStorage.getItem(STORE_KEY);
      var arr = raw ? JSON.parse(raw) : [];
      return Array.isArray(arr) ? arr : [];
    } catch (e) { return []; }
  }

  function saveFaces(list) {
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify(list.slice(0, MAX_FACES)));
    } catch (e) {
      setStatus("Сактоо катасы (память толук болушу мүмкүн)");
    }
  }

  function setStatus(msg) {
    var el = $("faceStatus");
    if (el) el.textContent = msg || "";
  }

  function ensureModal() {
    if ($("faceModal")) return;
    var div = document.createElement("div");
    div.id = "faceModal";
    div.className = "modal";
    div.hidden = true;
    div.innerHTML =
      '<div class="modal-card" style="max-width:560px">' +
      '<div class="modal-head"><h3>Бет · MediaPipe</h3>' +
      '<button type="button" class="icon-round" id="btnCloseFace">✕</button></div>' +
      '<div class="modal-body">' +
      '<div style="display:flex;gap:8px;margin-bottom:12px">' +
      '<button type="button" class="btn-main" id="tabFaceCam" style="flex:1">Камера</button>' +
      '<button type="button" class="btn-ghost" id="tabFaceGal" style="flex:1">Сакталгандар</button>' +
      '</div>' +
      '<div id="faceCamPane">' +
      '<p style="color:#a1a1b5;font-size:13px;margin:0 0 10px">Ник менен киргенсиз — «Сактоо» бассаңыз бет автоматтык ошол никке байланат.</p>' +
      '<div style="position:relative;border-radius:16px;overflow:hidden;background:#000;aspect-ratio:4/3">' +
      '<video id="faceVideo" playsinline autoplay muted style="width:100%;height:100%;object-fit:cover;display:block"></video>' +
      '<canvas id="faceCanvas" style="position:absolute;left:0;top:0;width:100%;height:100%;pointer-events:none"></canvas>' +
      '</div>' +
      '<p id="faceStatus" style="margin:10px 0 8px;font-size:13px;color:#c4c4d4">Камераны күйгүзүңүз</p>' +
      '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:10px">' +
      '<button type="button" class="btn-main" id="btnFaceStart">Камераны ачуу</button>' +
      '<button type="button" class="btn-ghost" id="btnFaceStop">Токтотуу</button>' +
      '<button type="button" class="btn-main" id="btnFaceCapture" style="background:linear-gradient(135deg,#7c3aed,#a78bfa)">Сактоо</button>' +
      '</div>' +
      '<div id="faceSaveRow" style="display:none;gap:8px;flex-wrap:wrap;align-items:center">' +
      '<img id="facePreview" alt="" style="width:64px;height:64px;border-radius:12px;object-fit:cover;border:1px solid rgba(167,139,250,.4)">' +
      '<input type="text" id="faceNameInput" placeholder="Аты" maxlength="40" style="flex:1;min-width:140px;padding:10px 12px;border-radius:12px;border:1px solid rgba(255,255,255,.15);background:rgba(255,255,255,.06);color:#eee">' +
      '<button type="button" class="btn-main" id="btnFaceConfirm">Сакта</button>' +
      '</div>' +
      '</div>' +
      '<div id="faceGalPane" hidden>' +
      '<p style="color:#a1a1b5;font-size:13px;margin:0 0 10px">Ушул телефондо сакталган беттер</p>' +
      '<div id="faceGallery" style="display:grid;grid-template-columns:repeat(auto-fill,minmax(100px,1fr));gap:10px"></div>' +
      '<p id="faceGalEmpty" style="color:#6b6b7a;font-size:13px;display:none">Азырынча бош. Камерадан сактаңыз.</p>' +
      '</div>' +
      '</div></div>';
    document.body.appendChild(div);

    div.addEventListener("click", function (e) {
      if (e.target === div) closeFace();
    });
    $("btnCloseFace").addEventListener("click", closeFace);
    $("btnFaceStart").addEventListener("click", startFace);
    $("btnFaceStop").addEventListener("click", stopFace);
    $("btnFaceCapture").addEventListener("click", captureFace);
    $("btnFaceConfirm").addEventListener("click", confirmSave);
    $("tabFaceCam").addEventListener("click", function () { showTab("cam"); });
    $("tabFaceGal").addEventListener("click", function () { showTab("gal"); });
  }

  function showTab(which) {
    var cam = $("faceCamPane");
    var gal = $("faceGalPane");
    var t1 = $("tabFaceCam");
    var t2 = $("tabFaceGal");
    if (which === "gal") {
      if (cam) cam.hidden = true;
      if (gal) gal.hidden = false;
      if (t1) t1.className = "btn-ghost";
      if (t2) t2.className = "btn-main";
      renderGallery();
    } else {
      if (cam) cam.hidden = false;
      if (gal) gal.hidden = true;
      if (t1) t1.className = "btn-main";
      if (t2) t2.className = "btn-ghost";
    }
  }

  function captureFace() {
    var video = $("faceVideo");
    if (!video || !running || video.readyState < 2) {
      setStatus("Адегенде камераны ачыңыз");
      return;
    }
    if (!lastDetections.length) {
      setStatus("Бет табылган жок — кадрга караңыз");
      return;
    }
    var det = lastDetections[0];
    var best = 0;
    lastDetections.forEach(function (d) {
      var b = d.boundingBox;
      if (!b) return;
      var area = b.width * b.height;
      if (area > best) { best = area; det = d; }
    });
    var box = det.boundingBox;
    if (!box) {
      setStatus("Бет координаты жок");
      return;
    }
    var pad = 0.15;
    var x = Math.max(0, box.originX - box.width * pad);
    var y = Math.max(0, box.originY - box.height * pad);
    var w = Math.min(video.videoWidth - x, box.width * (1 + pad * 2));
    var h = Math.min(video.videoHeight - y, box.height * (1 + pad * 2));

    var c = document.createElement("canvas");
    c.width = Math.max(64, Math.round(w));
    c.height = Math.max(64, Math.round(h));
    var ctx = c.getContext("2d");
    ctx.drawImage(video, x, y, w, h, 0, 0, c.width, c.height);
    var dataUrl = c.toDataURL("image/jpeg", 0.85);
    pendingCrop = dataUrl;

    var prev = $("facePreview");
    if (prev) prev.src = dataUrl;

    var nick = getCurrentNick();
    var nameEl = $("faceNameInput");
    if (nameEl) nameEl.value = nick || "";

    if (nick) {
      autoSaveWithName(nick, dataUrl);
      var row = $("faceSaveRow");
      if (row) row.style.display = "none";
      return;
    }

    var row = $("faceSaveRow");
    if (row) row.style.display = "flex";
    if (nameEl) nameEl.focus();
    setStatus("Ник жок. Атын жазып «Сакта» басыңыз");
  }

  function autoSaveWithName(name, dataUrl) {
    name = String(name || "").trim();
    if (!name || !dataUrl) return;
    if (name.length > 40) name = name.slice(0, 40);
    var list = loadFaces();
    var uid = getCurrentUserId();
    var idx = -1;
    if (uid) {
      idx = list.findIndex(function (f) { return f.userId && f.userId === uid; });
    }
    if (idx < 0) {
      idx = list.findIndex(function (f) {
        return f.name && f.name.toLowerCase() === name.toLowerCase();
      });
    }
    var entry = {
      id: idx >= 0 ? list[idx].id : ("f_" + Date.now() + "_" + Math.random().toString(36).slice(2, 7)),
      name: name,
      userId: uid || "",
      image: dataUrl,
      createdAt: Date.now()
    };
    if (idx >= 0) list[idx] = entry;
    else list.unshift(entry);
    saveFaces(list);
    pendingCrop = null;
    setStatus("Сакталды: " + name + " · ник менен");
  }

  function confirmSave() {
    if (!pendingCrop) {
      setStatus("Адегенде «Сактоо» басыңыз");
      return;
    }
    var nameEl = $("faceNameInput");
    var name = (nameEl && nameEl.value || "").trim();
    if (name.length < 1) {
      setStatus("Атын жазыңыз");
      return;
    }
    if (name.length > 40) name = name.slice(0, 40);
    autoSaveWithName(name, pendingCrop);
    var row = $("faceSaveRow");
    if (row) row.style.display = "none";
  }

  function renderGallery() {
    var gal = $("faceGallery");
    var empty = $("faceGalEmpty");
    if (!gal) return;
    var list = loadFaces();
    gal.innerHTML = "";
    if (!list.length) {
      if (empty) empty.style.display = "block";
      return;
    }
    if (empty) empty.style.display = "none";
    list.forEach(function (f) {
      var card = document.createElement("div");
      card.style.cssText =
        "background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.1);border-radius:14px;overflow:hidden;text-align:center";
      var img = document.createElement("img");
      img.src = f.image;
      img.alt = f.name;
      img.style.cssText = "width:100%;aspect-ratio:1;object-fit:cover;display:block";
      var lab = document.createElement("div");
      lab.textContent = f.name;
      lab.style.cssText = "padding:6px 4px;font-size:12px;font-weight:600;color:#e8e8f0";
      var del = document.createElement("button");
      del.type = "button";
      del.textContent = "Өчүрүү";
      del.style.cssText =
        "width:100%;border:0;background:rgba(239,68,68,.15);color:#fca5a5;padding:6px;font-size:11px;cursor:pointer";
      del.addEventListener("click", function () {
        if (!confirm("«" + f.name + "» өчүрүлсүнбү?")) return;
        var next = loadFaces().filter(function (x) { return x.id !== f.id; });
        saveFaces(next);
        renderGallery();
      });
      card.appendChild(img);
      card.appendChild(lab);
      card.appendChild(del);
      gal.appendChild(card);
    });
  }

  function openFace() {
    ensureModal();
    $("faceModal").hidden = false;
    showTab("cam");
  }

  function closeFace() {
    stopFace();
    var m = $("faceModal");
    if (m) m.hidden = true;
  }

  async function loadDetector() {
    if (detector) return detector;
    setStatus("MediaPipe жүктөлүүдө...");
    var mod = await import(
      "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/+esm"
    );
    var vision = await mod.FilesetResolver.forVisionTasks(WASM);
    detector = await mod.FaceDetector.createFromOptions(vision, {
      baseOptions: { modelAssetPath: MODEL, delegate: "GPU" },
      runningMode: "VIDEO",
      minDetectionConfidence: 0.5,
      minSuppressionThreshold: 0.3
    });
    return detector;
  }

  async function startFace() {
    ensureModal();
    try {
      await loadDetector();
      stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user", width: { ideal: 640 }, height: { ideal: 480 } },
        audio: false
      });
      var video = $("faceVideo");
      video.srcObject = stream;
      await video.play();
      running = true;
      setStatus("Иштеп жатат — бетти кадрга алыңыз");
      loop();
    } catch (e) {
      console.error(e);
      setStatus(
        e && e.name === "NotAllowedError"
          ? "Камерага уруксат бериңиз"
          : ("Ката: " + (e.message || String(e)))
      );
    }
  }

  function stopFace() {
    running = false;
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
    if (stream) {
      stream.getTracks().forEach(function (t) { t.stop(); });
      stream = null;
    }
    var video = $("faceVideo");
    if (video) video.srcObject = null;
    var canvas = $("faceCanvas");
    if (canvas) {
      var ctx = canvas.getContext("2d");
      if (ctx) ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
    lastDetections = [];
    setStatus("Токтотулду");
  }

  function loop() {
    if (!running) return;
    var video = $("faceVideo");
    var canvas = $("faceCanvas");
    if (!video || !canvas || !detector || video.readyState < 2) {
      raf = requestAnimationFrame(loop);
      return;
    }
    if (canvas.width !== video.videoWidth || canvas.height !== video.videoHeight) {
      canvas.width = video.videoWidth || 640;
      canvas.height = video.videoHeight || 480;
    }
    var now = performance.now();
    if (video.currentTime !== lastVideoTime) {
      lastVideoTime = video.currentTime;
      try {
        var result = detector.detectForVideo(video, now);
        lastDetections = (result && result.detections) || [];
        lastFrame = { w: video.videoWidth, h: video.videoHeight };
        draw(result, canvas);
        var n = lastDetections.length;
        if (!$("faceSaveRow") || $("faceSaveRow").style.display === "none") {
          setStatus(
            n === 0 ? "Бет табылган жок" :
            n === 1 ? "1 бет — «Сактоо»" :
            n + " бет — «Сактоо»"
          );
        }
      } catch (e) {
        console.warn(e);
      }
    }
    raf = requestAnimationFrame(loop);
  }

  function draw(result, canvas) {
    var ctx = canvas.getContext("2d");
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (!result || !result.detections) return;
    result.detections.forEach(function (det) {
      var box = det.boundingBox;
      if (!box) return;
      ctx.strokeStyle = "#a78bfa";
      ctx.lineWidth = Math.max(2, canvas.width / 200);
      ctx.strokeRect(box.originX, box.originY, box.width, box.height);
      var score = det.categories && det.categories[0] ? det.categories[0].score : 0;
      ctx.fillStyle = "rgba(167,139,250,0.9)";
      ctx.font = "bold 14px system-ui,sans-serif";
      ctx.fillText((score * 100).toFixed(0) + "%", box.originX + 4, box.originY + 18);
      if (det.keypoints) {
        det.keypoints.forEach(function (kp) {
          ctx.beginPath();
          ctx.arc(kp.x * canvas.width, kp.y * canvas.height, 3, 0, Math.PI * 2);
          ctx.fillStyle = "#22d3ee";
          ctx.fill();
        });
      }
    });
  }

  function addDrawerButton() {
    var drawer = document.querySelector(".drawer-bottom") || $("drawer");
    if (!drawer || $("btnOpenFace")) return;
    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "drawer-link";
    btn.id = "btnOpenFace";
    btn.textContent = "◎ Бет табуу";
    btn.addEventListener("click", function () {
      openFace();
      var d = $("drawer");
      if (d) d.classList.remove("open");
      var ov = $("drawerOverlay");
      if (ov) ov.hidden = true;
    });
    var settings = $("btnOpenSettings");
    if (settings && settings.parentNode) settings.parentNode.insertBefore(btn, settings);
    else drawer.appendChild(btn);
  }

  function init() {
    ensureModal();
    addDrawerButton();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
  setTimeout(init, 600);
  setTimeout(init, 1500);

  window.KYRGYZ_FACE = {
    open: openFace,
    close: closeFace,
    start: startFace,
    stop: stopFace,
    list: loadFaces
  };
})();
