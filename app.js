/* ==========================================================================
   RAIAN PET — Landing Page Animations, Pixel Wave, Video Chapters & House UI
   ========================================================================== */

(() => {
  // 1. Animated Blue & White Pixel-Dither Wave Canvas in Hero
  const waveCanvas = document.getElementById("heroWaveCanvas");
  if (waveCanvas) {
    const ctx = waveCanvas.getContext("2d");
    const CELL = 12;
    let t = 0;

    function resizeWave() {
      waveCanvas.width = Math.max(320, waveCanvas.clientWidth);
      waveCanvas.height = Math.max(180, waveCanvas.clientHeight);
    }
    resizeWave();
    window.addEventListener("resize", resizeWave);

    function drawWave() {
      const w = waveCanvas.width;
      const h = waveCanvas.height;
      ctx.clearRect(0, 0, w, h);

      const cols = Math.ceil(w / CELL);
      const rows = Math.ceil(h / CELL);

      for (let c = 0; c < cols; c++) {
        const x = c * CELL;
        const wave1 = Math.sin(c * 0.14 + t * 1.6) * 28 + Math.cos(c * 0.06 - t * 0.9) * 16;
        const crestY = h * 0.56 + wave1;

        for (let r = 0; r < rows; r++) {
          const y = r * CELL;
          const depth = y - crestY;
          if (depth < -CELL * 2) continue;

          // Stepped pixel-dither transition from sky blue -> royal blue -> ice fade
          const checker = (c + r) % 2 === 0;
          if (depth < 0) {
            if (checker && depth > -CELL * 1.4) {
              ctx.fillStyle = "#93c5fd";
              ctx.fillRect(x, y, CELL - 1, CELL - 1);
            }
          } else if (depth < CELL * 2.2) {
            ctx.fillStyle = checker ? "#60a5fa" : "#3b82f6";
            ctx.fillRect(x, y, CELL - 1, CELL - 1);
          } else if (depth < CELL * 5.2) {
            ctx.fillStyle = checker ? "#1d63ff" : "#2563eb";
            ctx.fillRect(x, y, CELL - 1, CELL - 1);
          } else if (depth < CELL * 7.2) {
            if (checker) {
              ctx.fillStyle = "#60a5fa";
              ctx.fillRect(x, y, CELL - 1, CELL - 1);
            }
          }
        }
      }

      t += 0.026;
      requestAnimationFrame(drawWave);
    }
    requestAnimationFrame(drawWave);
  }

  // 2. Scroll-Reveal Animations
  const reveals = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) {
            e.target.classList.add("is-visible");
            io.unobserve(e.target);
          }
        }
      },
      { threshold: 0.08 }
    );
    reveals.forEach((el) => io.observe(el));
  } else {
    reveals.forEach((el) => el.classList.add("is-visible"));
  }

  // 3. Demo Video Chapters & Live Timestamp Sync
  const video = document.getElementById("demoVideo");
  const chapterBtns = Array.from(document.querySelectorAll(".chapter-btn"));
  const demoTimeLabel = document.getElementById("demoTimeLabel");
  const replayBtn = document.getElementById("replayDemoBtn");

  function fmtTime(sec) {
    const s = Math.max(0, Math.floor(sec || 0));
    return `00:${String(s).padStart(2, "0")}`;
  }

  if (video) {
    let blobUpgradePromise = null;

    function ensureSeekableBlob() {
      if (video.src.startsWith("blob:")) return Promise.resolve();
      if (!blobUpgradePromise) {
        blobUpgradePromise = fetch("assets/raian-demo.mp4")
          .then((r) => r.blob())
          .then((blob) => {
            const url = URL.createObjectURL(blob);
            const wasPaused = video.paused;
            video.src = url;
            return new Promise((resolve) => {
              video.addEventListener(
                "loadedmetadata",
                () => {
                  if (!wasPaused) video.play().catch(() => {});
                  resolve();
                },
                { once: true }
              );
            });
          })
          .catch(() => {});
      }
      return blobUpgradePromise;
    }

    function seekToChapter(target, activeBtn) {
      chapterBtns.forEach((b) => b.classList.remove("active"));
      if (activeBtn) activeBtn.classList.add("active");
      const canSeekRange = video.seekable && video.seekable.length > 0 && video.seekable.end(0) >= target;
      if (canSeekRange) {
        video.currentTime = target;
        video.play().catch(() => {});
      } else {
        ensureSeekableBlob().then(() => {
          video.currentTime = target;
          video.play().catch(() => {});
        });
      }
    }

    // Proactively enable instant seeking if server lacks HTTP Range headers
    video.addEventListener("loadedmetadata", () => {
      if (!video.seekable || video.seekable.length === 0 || video.seekable.end(0) < 1) {
        ensureSeekableBlob();
      }
    });

    chapterBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        const target = parseFloat(btn.dataset.time || "0");
        seekToChapter(target, btn);
      });
    });

    video.addEventListener("timeupdate", () => {
      const cur = video.currentTime || 0;
      const dur = video.duration || 26;
      if (demoTimeLabel) {
        demoTimeLabel.textContent = `${fmtTime(cur)} / ${fmtTime(dur)}`;
      }
      let activeIdx = 0;
      chapterBtns.forEach((btn, idx) => {
        if (cur >= parseFloat(btn.dataset.time || "0") - 0.15) {
          activeIdx = idx;
        }
      });
      chapterBtns.forEach((b, i) => b.classList.toggle("active", i === activeIdx));
    });

    if (replayBtn) {
      replayBtn.addEventListener("click", () => {
        video.currentTime = 0;
        video.play().catch(() => {});
      });
    }
  }

  // 4. Numbered Electric-Blue Carousel Card ("01 / 04")
  const SLIDES = [
    {
      num: "01",
      tag: "LIVING BUDDY",
      title: "PERCHES ON ICONS & WINDOWS",
      desc: "Raian automatically spots visible desktop icons and open app titlebars, flies up with his pixel wings, sits or stands on them, and rides smoothly along if you move a window.",
    },
    {
      num: "02",
      tag: "COZY HOUSE",
      title: "DRAG HIS LIVING HOUSE ANYWHERE",
      desc: "Build Raian's pixel cutaway house on your desktop and drag it anywhere across monitors. Enjoy real-time Day, Sunset & Night skies, chimney smoke, clickable lamps, and unlockable Bond decor.",
    },
    {
      num: "03",
      tag: "SIMPLE CHAT",
      title: "LIFE, LEADERSHIP & ANTI-BURNOUT",
      desc: "Chat casually in Raian's pixel chat window or gliding speech bubble. He checks in on workaholic habits, shares leadership & life encouragement, sets reminders, and optionally connects to Ollama.",
    },
    {
      num: "04",
      tag: "60 FPS SMOOTH",
      title: "PIXEL RPG UI, BALL TOY & FOCUS",
      desc: "Toss his bouncy pixel ball for smooth 60 FPS chases, start a Pomodoro Study Buddy sprint, earn Bond XP diary entries, and customize everything from a crisp pixel-art RPG menu.",
    },
  ];

  let slideIdx = 0;
  const slideNum = document.getElementById("slideNum");
  const slideTag = document.getElementById("slideTag");
  const slideTitle = document.getElementById("slideTitle");
  const slideDesc = document.getElementById("slideDesc");
  const slideCounter = document.getElementById("slideCounter");

  function renderSlide(i) {
    slideIdx = (i + SLIDES.length) % SLIDES.length;
    const s = SLIDES[slideIdx];
    if (slideNum) slideNum.textContent = s.num;
    if (slideTag) slideTag.textContent = s.tag;
    if (slideTitle) slideTitle.textContent = s.title;
    if (slideDesc) slideDesc.textContent = s.desc;
    if (slideCounter) slideCounter.textContent = `${s.num} / 0${SLIDES.length}`;
  }

  document.getElementById("slidePrev")?.addEventListener("click", () => renderSlide(slideIdx - 1));
  document.getElementById("slideNext")?.addEventListener("click", () => renderSlide(slideIdx + 1));
  setInterval(() => renderSlide(slideIdx + 1), 6500);

  // 5. Interactive Cozy House Sky & Lamp Preview + Live Web Raian Integration
  const houseCard = document.getElementById("houseStageCard");
  const lampBtn = document.getElementById("houseLampToggle");
  const skyBtns = Array.from(document.querySelectorAll("[data-sky-pick]"));
  let lampsOn = false;

  function syncLamps() {
    if (!houseCard || !lampBtn) return;
    houseCard.classList.toggle("lamps-on", lampsOn);
    lampBtn.textContent = lampsOn ? "💡 LAMPS: ON" : "💡 LAMPS: OFF";
    lampBtn.classList.toggle("active", lampsOn);
  }

  skyBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      const sky = btn.dataset.skyPick || "day";
      if (houseCard) houseCard.dataset.sky = sky;
      skyBtns.forEach((b) => b.classList.toggle("active", b === btn));
      lampsOn = sky === "sunset" || sky === "night";
      syncLamps();
      if (window.WebRaian) {
        const msg =
          sky === "night"
            ? "Night sky + warm lamps ON! Time to wind down~ 🌙"
            : sky === "sunset"
            ? "Golden hour sunset! Take a breather from work~ 🌇"
            : "Bright blue pixel morning! Ready for a great day! ☀️";
        window.WebRaian.say(msg, 4200);
      }
    });
  });

  lampBtn?.addEventListener("click", () => {
    lampsOn = !lampsOn;
    syncLamps();
    if (window.WebRaian) {
      window.WebRaian.say(lampsOn ? "Cozy room lamps ON! 💡✨" : "Lamps OFF — chill vibe~ 🌙", 3000);
    }
  });

  document.querySelectorAll("[data-house-zone]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const zone = btn.dataset.houseZone;
      const houseWrap = document.getElementById("houseWrap");
      if (window.WebRaian && houseWrap) {
        window.WebRaian.visitHouseZone(houseWrap, zone);
      }
    });
  });

  // 6. Wire Hero Pose Panels, Sandbox Buttons & Feature Cards to Live Web Raian
  document.querySelectorAll("[data-pose-demo]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const pose = btn.dataset.poseDemo;
      if (!window.WebRaian) return;
      if (pose === "fly") window.WebRaian.startFlight();
      else if (pose === "sit") window.WebRaian.perchOnElement(btn, "sit");
      else if (pose === "eat") window.WebRaian.feed();
      else if (pose === "sleep") window.WebRaian.nap();
      else window.WebRaian.cheer("That's me!! Drag me around or click me to talk! ✨");
    });
  });

  document.getElementById("btnWebTalk")?.addEventListener("click", () => window.WebRaian?.openTalk());
  document.getElementById("btnWebBall")?.addEventListener("click", () => window.WebRaian?.toggleBall(true));
  document.getElementById("btnWebPerch")?.addEventListener("click", () => window.WebRaian?.perchRandomCard());
  document.getElementById("btnWebFly")?.addEventListener("click", () => window.WebRaian?.startFlight());
  document.getElementById("btnWebFeed")?.addEventListener("click", () => window.WebRaian?.feed());

  document.querySelectorAll("[data-feat-action]").forEach((card) => {
    card.addEventListener("click", () => {
      document.querySelectorAll(".feature-pill-card").forEach((c) => c.classList.remove("active"));
      card.classList.add("active");
      const act = card.dataset.featAction;
      if (!window.WebRaian) return;
      if (act === "perch") window.WebRaian.perchOnElement(card, "sit");
      else if (act === "house") {
        document.getElementById("house")?.scrollIntoView({ behavior: "smooth" });
        window.WebRaian.say("Check out my cozy cutaway house above! Click any room! 🏠✨", 4600);
      } else if (act === "talk") window.WebRaian.openTalk();
      else if (act === "ball") window.WebRaian.toggleBall(true);
      else if (act === "focus") window.WebRaian.say("25m Pomodoro Focus Buddy keeps you calm & on track—no burnout! 🎯", 4600);
      else if (act === "download") {
        document.getElementById("download")?.scrollIntoView({ behavior: "smooth" });
        window.WebRaian.say("Grab my Windows .exe or Android .apk right below! ⬇️✨", 4200);
      }
    });
  });

  // 7. FAQ Accordion
  document.querySelectorAll(".faq-item").forEach((item) => {
    const btn = item.querySelector(".faq-q");
    const plus = item.querySelector(".faq-plus");
    btn?.addEventListener("click", () => {
      const open = item.classList.toggle("open");
      if (plus) plus.textContent = open ? "−" : "+";
    });
  });

  // 8. Dynamically fetch .EXE exact file size via HEAD request when served via HTTP
  fetch("downloads/Raian_Desktop_Pet.exe", { method: "HEAD" })
    .then((res) => {
      const len = Number(res.headers.get("content-length") || 0);
      if (len > 1024 * 1024) {
        const mb = (len / (1024 * 1024)).toFixed(1);
        const meta = document.getElementById("exeMeta");
        if (meta) meta.textContent = `Windows 10 / 11 • ${mb} MB • Standalone`;
      }
    })
    .catch(() => {});
})();
