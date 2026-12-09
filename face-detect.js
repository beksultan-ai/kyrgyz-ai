/* KYRGYZ AI — MediaPipe Face Detection (browser camera)
   Detection = finds faces. Recognition (who is who) = later step. */
(function () {
  var MODEL =
    "https://storage.googleapis.com/mediapipe-models/face_detector/blaze_face_short_range/float16/1/blaze_face_short_range.tflite";
  var WASM = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm";

  var detector = null;
  var stream = null;
  var raf = 0;
  var running = false;
  var lastVideoTime = -1;

  function $(id) { return document.getElementById(id); }

  function ensureModal() {
    if ($("faceModal")) return;
    var div = document.createElement("div");
    div.id = "faceModal";
    div.className = "modal";
    div.hidden = true;
    div.innerHTML =
      '<div class="modal-card" style="max-width:520px">' +
      '<div class="modal-head"><h3>Бет табуу · MediaPipe</h3>' +
      '<button type="button" class="icon-round" id="btnCloseFace">✕</button></div>' +
      '<div class="modal-body">' +
      '<p style="color:#a1a1b5;font-size:13px;margin:0 0 12px">Камерадан бетти табат. «Ким экенин» билүү — кийинки этап (таануу).</p>' +
      '<div style="position:relative;border-radius:16px;overflow:hidden;background:#000;aspect-ratio:4/3">' +
      '<video id="faceVideo" playsinline autoplay muted style="width:100%;height:100%;object-fit:cover;display:block"></video>' +
      '<canvas id="faceCanvas" style="position:absolute;left:0;top:0;width:100%;height:100%;pointer-events:none"></canvas>' +
      '</div>' +
      '<p id="faceStatus" style="margin:12px 0 8px;font-size:13px;color:#c4c4d4">Камераны күйгүзүңүз</p>' +
      '<div style="display:flex;gap:8px;flex-wrap:wrap">' +
      '<button type="button" class="btn-main" id="btnFaceStart">Камераны ачуу</button>' +
      '<button type="button" class="btn-ghost" id="btnFaceStop">Токтотуу</button>' +
      '</div>' +
      '</div></div>';
    document.body.appendChild(div);

    div.addEventListener("click", function (e) {
      if (e.target === div) closeFace();
    });
    $("btnCloseFace").addEventListener("click", closeFace);
    $("btnFaceStart").addEventListener("click", startFace);
    $("btnFaceStop").addEventListener("click", stopFace);
  }

  function openFace() {
    ensureModal();
    $("faceModal").hidden = false;
  }

  function closeFace() {
    stopFace();
    var m = $("faceModal");
    if (m) m.hidden = true;
  }

  async function loadDetector() {
    if (detector) return detector;
    var status = $("faceStatus");
    if (status) status.textContent = "MediaPipe жүктөлүүдө...";

    var mod = await import(
      "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/+esm"
    );
    var FilesetResolver = mod.FilesetResolver;
    var FaceDetector = mod.FaceDetector;

    var vision = await FilesetResolver.forVisionTasks(WASM);
    detector = await FaceDetector.createFromOptions(vision, {
      baseOptions: {
        modelAssetPath: MODEL,
        delegate: "GPU"
      },
      runningMode: "VIDEO",
      minDetectionConfidence: 0.5,
      minSuppressionThreshold: 0.3
    });
    return detector;
  }

  async function startFace() {
    ensureModal();
    var status = $("faceStatus");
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
      if (status) status.textContent = "Иштеп жатат...";
      loop();
    } catch (e) {
      console.error(e);
      if (status) {
        status.textContent =
          e && e.name === "NotAllowedError"
            ? "Камерага уруксат бериңиз"
            : ("Ката: " + (e.message || String(e)));
      }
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
    var status = $("faceStatus");
    if (status) status.textContent = "Токтотулду";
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
        draw(result, canvas);
        var n = (result && result.detections && result.detections.length) || 0;
        var status = $("faceStatus");
        if (status) {
          status.textContent =
            n === 0 ? "Бет табылган жок" :
            n === 1 ? "1 бет табылды" :
            n + " бет табылды";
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
      var x = box.originX;
      var y = box.originY;
      var w = box.width;
      var h = box.height;
      ctx.strokeStyle = "#a78bfa";
      ctx.lineWidth = Math.max(2, canvas.width / 200);
      ctx.strokeRect(x, y, w, h);

      var score = det.categories && det.categories[0] ? det.categories[0].score : 0;
      ctx.fillStyle = "rgba(167,139,250,0.9)";
      ctx.font = "bold 14px system-ui,sans-serif";
      ctx.fillText((score * 100).toFixed(0) + "%", x + 4, y + 18);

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
    if (settings && settings.parentNode) {
      settings.parentNode.insertBefore(btn, settings);
    } else {
      drawer.appendChild(btn);
    }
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
    stop: stopFace
  };
})();
