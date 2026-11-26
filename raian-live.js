/* ==========================================================================
   RAIAN LIVE WEB COMPANION — Actual Pixel Raian Living on the Landing Page!
   Uses Raian's real sprites: walks, welcomes visitors, perches on page cards,
   drags & throws with physics, chases a 60 FPS pixel ball, head-pat hearts,
   and chats naturally with life, leadership, workaholic & supportive replies.
   ========================================================================== */

(() => {
  const petEl = document.getElementById("webPet");
  const spriteEl = document.getElementById("webPetSprite");
  const shadowEl = document.getElementById("webPetShadow");
  const bubbleEl = document.getElementById("webBubble");
  const bubbleTextEl = document.getElementById("webBubbleText");
  const bubbleChoicesEl = document.getElementById("webBubbleChoices");
  const bubbleFormEl = document.getElementById("webBubbleForm");
  const bubbleInputEl = document.getElementById("webBubbleInput");
  const bubbleCloseEl = document.getElementById("webBubbleClose");
  const ballEl = document.getElementById("webBall");
  const menuEl = document.getElementById("webPetMenu");
  const perchHintEl = document.getElementById("webPerchHint");
  const toggleBtn = document.getElementById("toggleWebPetBtn");

  if (!petEl || !spriteEl) return;

  const OUTFIT_KEYS = ["default", "sando", "office", "uniform"];
  let currentOutfit = "default";

  function spriteUrl(name, outfit = currentOutfit) {
    const fileMap = {
      idle: "idle.png",
      walk1: "walk1.png",
      walk2: "walk2.png",
      sit: "sit.png",
      eat: "eat.png",
      fly: "fly.png",
      grab1: "grab1.png",
      grab2: "grab2.png",
      sleep: "sleep.png",
    };
    const fn = fileMap[name] || "idle.png";
    return outfit === "default" ? `assets/${fn}` : `assets/outfits/${outfit}/${fn}`;
  }

  function preloadOutfit(outfit) {
    ["idle", "walk1", "walk2", "sit", "eat", "fly", "grab1", "grab2", "sleep"].forEach((k) => {
      const im = new Image();
      im.src = spriteUrl(k, outfit);
    });
  }
  preloadOutfit("default");

  function setOutfit(outfit, announce = true) {
    const key = OUTFIT_KEYS.includes(outfit) ? outfit : "default";
    currentOutfit = key;
    preloadOutfit(key);
    // Immediately refresh live web Raian sprite
    spriteEl.src = spriteUrl(currentSprite || "idle", key);
    // Sync all Hero 5-panel showcase & FAQ mascot sprites + active wardrobe buttons!
    document.querySelectorAll("[data-pose-img]").forEach((img) => {
      const pose = img.getAttribute("data-pose-img");
      if (pose) img.src = spriteUrl(pose, key);
    });
    document.querySelectorAll(".wardrobe-btn").forEach((b) => {
      b.classList.toggle("active", b.dataset.outfit === key);
    });
    if (announce) {
      spawnParticles("✦", "#1d63ff", 5);
      const msgs = {
        default: "Back to my classic denim jacket! 👕✨",
        sando: "Presko mode ON! Sando & shorts feel so comfy~ 🩳✨",
        office: "Suited up in Office Attire! Ready to lead the day! 👔💼",
        uniform: "School Uniform Type A on! Looking crisp & sharp! 🎓✨",
      };
      say(msgs[key] || "Fresh outfit! ✨", 3800);
    }
  }

  const WISDOM_QUOTES = [
    "Great leaders don't carry every brick alone—they trust and grow the people around them. 🌟",
    "Workaholic alert!! Stepping away for 5 minutes usually solves the problem twice as fast! 🧠",
    "You don't have to figure out all of life today—just the next honest step. ✨",
    "Hey—I see all the quiet effort you put in that nobody else notices. Proud of you! 💙",
    "Coffee isn't a full meal, boss! Go grab real water too! 💧",
    "A calm leader turns chaos into a plan. Breathe first, decide second. 🧭",
    "Protect your peace like it's your most important deadline. 🛡️",
    "Drag me onto any card on this page—or toss my pixel ball! ⚽",
  ];

  // State machine
  let enabled = true;
  let state = "intro"; // intro | idle | walk | sit | sleep | eat | fly | travel | grab | fall
  let dir = -1; // 1 = right, -1 = left
  let x = window.innerWidth - 130;
  let y = -130;
  let vx = 0;
  let vy = 0;
  let stateUntil = 0;
  let walkFrame = 0;
  let walkToggleAt = 0;
  let currentSprite = "";
  let currentFlip = false;
  let perchedEl = null;
  let perchedOffsetX = 0.5;
  let perchedOffsetY = 0;
  let lastTopic = "";

  // Travel curve
  let travel = null;

  // Speech bubble spring-follow state
  let bubbleVisible = false;
  let bubbleUntil = 0;
  let bubbleHover = false;
  let bubbleX = x;
  let bubbleY = y;
  let nextSpontaneousAt = performance.now() + 14000;

  // Drag & Throw
  let pointerDown = false;
  let movedDrag = false;
  let dragStartX = 0;
  let dragStartY = 0;
  let dragOffX = 0;
  let dragOffY = 0;
  let dragSamples = [];
  let dropTargetEl = null;

  // Head-pat tracking
  let patLastX = null;
  let patDir = 0;
  let patSwings = 0;
  let patCooldownUntil = 0;

  // Bouncy Pixel Ball state
  const ball = {
    visible: false,
    x: 200,
    y: 120,
    vx: 260,
    vy: -140,
    rot: 0,
    kickCdUntil: 0,
    dragging: false,
  };

  function petW() {
    return petEl.offsetWidth || 108;
  }
  function petH() {
    return petEl.offsetHeight || 124;
  }
  function floorY() {
    return window.innerHeight - petH() - 6;
  }

  function setSprite(name, facingDir = dir) {
    const flip = facingDir < 0;
    const wantedSrc = spriteUrl(name);
    if (name !== currentSprite || !spriteEl.src.endsWith(wantedSrc)) {
      currentSprite = name;
      spriteEl.src = wantedSrc;
      petEl.classList.toggle("sleep-pose", name === "sleep");
    }
    if (flip !== currentFlip) {
      currentFlip = flip;
      spriteEl.style.transform = flip ? "scaleX(-1)" : "scaleX(1)";
    }
  }

  function spawnParticles(symbol, color, count = 4) {
    const cx = x + petW() * 0.5;
    const ty = y + 18;
    for (let i = 0; i < count; i++) {
      const el = document.createElement("span");
      el.className = "web-particle";
      el.textContent = symbol;
      el.style.color = color;
      el.style.setProperty("--px", `${cx + (Math.random() - 0.5) * 44}px`);
      el.style.setProperty("--py", `${ty + (Math.random() - 0.5) * 16}px`);
      el.style.setProperty("--dx", `${(Math.random() - 0.5) * 42}px`);
      document.body.appendChild(el);
      setTimeout(() => el.remove(), 1150);
    }
  }

  // ------------------------------------------------------------------------
  // Smooth Pixel Speech Bubble + Built-In Simple Web Conversation
  // ------------------------------------------------------------------------
  function say(text, duration = 6000, choices = [], openInput = false) {
    if (!enabled) return;
    bubbleTextEl.textContent = text;
    bubbleChoicesEl.innerHTML = "";
    if (choices && choices.length) {
      choices.forEach((ch) => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "web-bubble-choice";
        b.textContent = ch.label;
        b.addEventListener("click", (e) => {
          e.stopPropagation();
          if (ch.action) ch.action();
          else if (ch.send) handleChatMessage(ch.send);
        });
        bubbleChoicesEl.appendChild(b);
      });
    }
    bubbleFormEl.classList.toggle("open", !!openInput);
    bubbleVisible = true;
    bubbleEl.classList.add("visible");
    bubbleUntil = performance.now() + duration;
    if (openInput) {
      setTimeout(() => bubbleInputEl.focus(), 40);
    }
  }

  function hideBubble() {
    bubbleVisible = false;
    bubbleEl.classList.remove("visible");
    bubbleFormEl.classList.remove("open");
  }

  function openTalk() {
    if (!enabled) setEnabled(true);
    say(
      "Hey! Talk to me about life, work, leadership—or give me a command! 💙",
      18000,
      [
        { label: "⚽ Toss Ball", action: () => toggleBall(true) },
        { label: "💼 Workaholic check", send: "workaholic check-in" },
        { label: "🌟 Leadership tip", send: "leadership tip" },
      ],
      true
    );
  }

  function handleChatMessage(raw) {
    const text = (raw || "").trim();
    if (!text) return;
    const m = text.toLowerCase();

    // Outfit chat commands on the web!
    if (/sando|shorts|pambahay/.test(m)) {
      setOutfit("sando");
      return;
    }
    if (/office|suit|blazer|formal/.test(m)) {
      setOutfit("office");
      return;
    }
    if (/uniform|type a/.test(m)) {
      setOutfit("uniform");
      return;
    }
    if (/denim|default outfit|casual/.test(m)) {
      setOutfit("default");
      return;
    }

    // Direct pet actions on the website
    if (/\b(ball|fetch|play ball)\b/.test(m)) {
      toggleBall(true);
      return;
    }
    if (/\b(fly|wings|take flight)\b/.test(m) && m.split(/\s+/).length <= 5) {
      startFlight();
      return;
    }
    if (/\b(sit|perch)\b/.test(m) && m.split(/\s+/).length <= 5) {
      perchRandomCard();
      return;
    }
    if (/\b(eat|snack|feed)\b/.test(m) && m.split(/\s+/).length <= 5) {
      feed();
      return;
    }
    if (/\b(sleep|nap)\b/.test(m) && m.split(/\s+/).length <= 5) {
      nap();
      return;
    }
    if (/\b(download|exe|apk)\b/.test(m)) {
      document.getElementById("download")?.scrollIntoView({ behavior: "smooth" });
      say("Scrolled straight to the .EXE & .APK downloads! Take me to your real desktop! ⬇️✨", 6500, [], true);
      return;
    }
    if (/\b(house|home)\b/.test(m) && m.split(/\s+/).length <= 5) {
      document.getElementById("house")?.scrollIntoView({ behavior: "smooth" });
      say("Click Bed, Armchair, Table, or Roof on my cozy house to send me right in! 🏠", 6500, [], true);
      return;
    }

    // Natural simple conversation (Life, Leadership, Workaholic, Supportive!)
    let reply = "";
    if (/leader|team|manage|boss|delegat|mentor/.test(m)) {
      lastTopic = "leadership";
      reply = "Great leaders don't carry every brick alone—trusting and growing your people is the real superpower. 🌟 How's your team doing?";
    } else if (/workaholic|overwork|overtime|deadline|burnout|busy|grind|working late|work/.test(m) && !/stressed|rough|sad|tired/.test(m)) {
      lastTopic = "workaholic";
      reply = "Workaholic alert!! Stepping away for 5 minutes actually solves things faster. Did you drink water yet? 💧";
    } else if (/life|purpose|future|overthink|lost|advice/.test(m)) {
      lastTopic = "life";
      reply = "You don't have to figure out all of life today—just the next honest step. Protect your peace! 🛡️💙";
    } else if (/stress|rough|tired|exhaust|overwhelm|sad|encourage|support|hard day|anxious/.test(m)) {
      lastTopic = "support";
      spawnParticles("♥", "#ff6b9d", 4);
      reply = "Hey—I'm right here in your corner. Take one slow breath; you've survived 100% of your toughest days. Proud of you! 💙✨";
    } else if (/^(hi|hey|hello|yo|sup|kumusta|kamusta)\b/.test(m)) {
      lastTopic = "checkin";
      reply = "Hey!! So glad you're visiting my page! How's your day going so far? 😊";
    } else if (/\b(yeah|yes|true|honestly|same|fr)\b/.test(m)) {
      reply =
        lastTopic === "workaholic"
          ? "Haha caught red-handed! 😄 Promise me a quick 5-minute stretch break soon, okay?"
          : "I hear you! Sometimes just pausing for a quick chat makes the whole day lighter. ✨";
    } else if (/joke|funny/.test(m)) {
      reply = "Why do programmers prefer dark mode? Because light attracts bugs! 🐛😄";
    } else {
      reply = "I hear you! Thanks for chatting with me—grab my Windows .exe if you want me cheering you on right on your real desktop! 💙";
    }
    say(reply, 9500, [], true);
  }

  bubbleFormEl.addEventListener("submit", (e) => {
    e.preventDefault();
    const val = bubbleInputEl.value.trim();
    if (!val) return;
    bubbleInputEl.value = "";
    handleChatMessage(val);
  });

  bubbleCloseEl.addEventListener("click", (e) => {
    e.stopPropagation();
    hideBubble();
  });
  bubbleEl.addEventListener("mouseenter", () => (bubbleHover = true));
  bubbleEl.addEventListener("mouseleave", () => (bubbleHover = false));

  // ------------------------------------------------------------------------
  // Interactive Pet Actions (Perch on Page Cards, House Zones, Flight, Ball)
  // ------------------------------------------------------------------------
  function flyTo(destX, destY, endPose, msg, targetEl = null, relX = 0.5, relY = 0) {
    perchedEl = null;
    state = "travel";
    const sx = x;
    const sy = y;
    const dx = destX - sx;
    const dy = destY - sy;
    const dist = Math.hypot(dx, dy);
    const dur = Math.max(0.42, Math.min(1.15, dist / 520));
    travel = {
      sx,
      sy,
      cx: (sx + destX) * 0.5,
      cy: Math.min(sy, destY) - Math.min(130, 48 + dist * 0.14),
      ex: destX,
      ey: destY,
      elapsed: 0,
      dur,
      endPose,
      msg,
      targetEl,
      relX,
      relY,
    };
    dir = dx >= 0 ? 1 : -1;
    setSprite("fly", dir);
  }

  function perchOnElement(el, pose = "sit") {
    if (!enabled) setEnabled(true);
    const rect = el.getBoundingClientRect();
    if (rect.width < 40 || rect.bottom < 0 || rect.top > window.innerHeight) {
      el.scrollIntoView({ behavior: "smooth", block: "center" });
      setTimeout(() => perchOnElement(el, pose), 480);
      return;
    }
    const relX = 0.25 + Math.random() * 0.5;
    const destX = Math.max(8, Math.min(window.innerWidth - petW() - 8, rect.left + rect.width * relX - petW() * 0.5));
    const destY = Math.max(66, rect.top - petH() + 18);
    flyTo(destX, destY, pose, "Comfiest seat on the whole website! 🪑✨", el, relX, 18);
  }

  function perchRandomCard() {
    const cards = Array.from(document.querySelectorAll(".raian-perchable")).filter((el) => {
      const r = el.getBoundingClientRect();
      return r.top > 90 && r.top < window.innerHeight - 90 && r.width > 90;
    });
    if (cards.length) {
      perchOnElement(cards[Math.floor(Math.random() * cards.length)], Math.random() < 0.7 ? "sit" : "idle");
    } else {
      startFlight();
    }
  }

  function visitHouseZone(houseWrap, zone) {
    if (!enabled) setEnabled(true);
    const r = houseWrap.getBoundingClientRect();
    const map = {
      bed:   { rx: 0.245, ry: 0.80, pose: "sleep", msg: "Climbing into my pixel bed... nighty night~ 🛏️💤" },
      couch: { rx: 0.562, ry: 0.77, pose: "sit",   msg: "Kickin' back in my cozy armchair! 🛋️✨" },
      table: { rx: 0.755, ry: 0.86, pose: "eat",   msg: "Snack time at my dining table! 🌯✨" },
      roof:  { rx: 0.500, ry: 0.14, pose: "sit",   msg: "Best rooftop view on the webpage! 🏠👀" },
    };
    const cfg = map[zone] || map.couch;
    const destX = r.left + r.width * cfg.rx - petW() * 0.5;
    const destY = r.top + r.height * cfg.ry - petH() + (cfg.pose === "sleep" ? 20 : 12);
    flyTo(destX, destY, cfg.pose, cfg.msg, houseWrap, cfg.rx, r.height * cfg.ry + (cfg.pose === "sleep" ? 20 : 12));
  }

  function startFlight() {
    if (!enabled) setEnabled(true);
    perchedEl = null;
    travel = null;
    state = "fly";
    dir = Math.random() < 0.5 ? -1 : 1;
    vx = dir * (190 + Math.random() * 80);
    vy = -80 - Math.random() * 60;
    stateUntil = performance.now() + 4200;
    setSprite("fly", dir);
    say("Wheee!! Flying across the website! 🪽✨", 3200);
  }

  function feed() {
    if (!enabled) setEnabled(true);
    state = "eat";
    stateUntil = performance.now() + 3400;
    setSprite("eat", dir);
    spawnParticles("✦", "#1d63ff", 4);
    say("Yum!! Best pixel snack ever! 🌯💙", 3400);
  }

  function nap() {
    if (!enabled) setEnabled(true);
    state = "sleep";
    stateUntil = performance.now() + 8000;
    setSprite("sleep", dir);
    say("Zzz... quick power nap right here~ 💤", 3400);
  }

  function cheer(msg) {
    if (!enabled) setEnabled(true);
    spawnParticles("♥", "#ff6b9d", 4);
    spawnParticles("✦", "#1d63ff", 3);
    if (msg) say(msg, 4600);
  }

  function toggleBall(forceOn = null) {
    if (!enabled) setEnabled(true);
    const next = forceOn === null ? !ball.visible : !!forceOn;
    ball.visible = next;
    ballEl.classList.toggle("visible", next);
    if (next) {
      ball.x = Math.max(60, Math.min(window.innerWidth - 90, x + (dir > 0 ? 180 : -180)));
      ball.y = Math.max(100, window.innerHeight * 0.35);
      ball.vx = (Math.random() < 0.5 ? -1 : 1) * (240 + Math.random() * 140);
      ball.vy = -180;
      perchedEl = null;
      travel = null;
      if (state === "sleep" || state === "sit" || state === "eat") {
        state = "idle";
      }
      say("WOOHOO!! Watch me chase the pixel ball! ⚽✨", 3600, [
        { label: "Put away ball", action: () => toggleBall(false) },
      ]);
    } else {
      say("Put the ball away! That was fun~ ✨", 2600);
    }
  }

  // ------------------------------------------------------------------------
  // Pointer Events: Click, Drag/Throw, Drop-to-Perch, Head-Pats, Right-Click
  // ------------------------------------------------------------------------
  function findDropPerch() {
    const cx = x + petW() * 0.5;
    const footY = y + petH();
    const els = document.querySelectorAll(".raian-perchable");
    for (const el of els) {
      const r = el.getBoundingClientRect();
      if (cx >= r.left + 12 && cx <= r.right - 12 && Math.abs(footY - (r.top + 18)) <= 42) {
        return { el, rect: r };
      }
    }
    return null;
  }

  petEl.addEventListener("pointerdown", (e) => {
    if (e.button === 2) return;
    closeMenu();
    pointerDown = true;
    movedDrag = false;
    dragStartX = e.clientX;
    dragStartY = e.clientY;
    dragOffX = e.clientX - x;
    dragOffY = e.clientY - y;
    dragSamples = [{ t: performance.now(), x: e.clientX, y: e.clientY }];
    petEl.setPointerCapture(e.pointerId);
  });

  petEl.addEventListener("pointermove", (e) => {
    if (pointerDown) {
      if (!movedDrag && Math.hypot(e.clientX - dragStartX, e.clientY - dragStartY) > 6) {
        movedDrag = true;
        perchedEl = null;
        travel = null;
        state = "grab";
        petEl.classList.add("dragging");
        setSprite("grab1", dir);
        say("WHEEEE!! Drop me on any card or toss me! ✈️", 2800);
      }
      if (movedDrag) {
        x = Math.max(0, Math.min(window.innerWidth - petW(), e.clientX - dragOffX));
        y = Math.max(54, Math.min(window.innerHeight - petH(), e.clientY - dragOffY));
        dragSamples.push({ t: performance.now(), x: e.clientX, y: e.clientY });
        if (dragSamples.length > 6) dragSamples.shift();
        const first = dragSamples[0];
        const last = dragSamples[dragSamples.length - 1];
        const svx = (last.x - first.x) / Math.max(0.016, (last.t - first.t) / 1000);
        setSprite(Math.abs(svx) > 120 ? "grab2" : "grab1", svx < -60 ? -1 : svx > 60 ? 1 : dir);

        const dp = findDropPerch();
        dropTargetEl = dp ? dp.el : null;
        if (dp) {
          perchHintEl.classList.add("visible");
          perchHintEl.style.transform = `translate3d(${Math.round(x + petW() * 0.5 - 64)}px, ${Math.round(dp.rect.top + 8)}px, 0)`;
        } else {
          perchHintEl.classList.remove("visible");
        }
      }
      return;
    }

    // Head-pat detection on hover!
    if (state !== "grab" && state !== "fall" && performance.now() > patCooldownUntil) {
      const rect = petEl.getBoundingClientRect();
      if (e.clientY - rect.top < rect.height * 0.45) {
        if (patLastX !== null && Math.abs(e.clientX - patLastX) > 7) {
          const nd = e.clientX > patLastX ? 1 : -1;
          if (patDir !== 0 && nd !== patDir) patSwings++;
          patDir = nd;
          patLastX = e.clientX;
          if (patSwings >= 3) {
            patSwings = 0;
            patCooldownUntil = performance.now() + 4000;
            cheer("Hehe~ head pats!! You're the best! 💙🥹");
          }
        } else if (patLastX === null) {
          patLastX = e.clientX;
        }
      }
    }
  });

  petEl.addEventListener("pointerup", (e) => {
    if (!pointerDown) return;
    pointerDown = false;
    petEl.classList.remove("dragging");
    perchHintEl.classList.remove("visible");
    try { petEl.releasePointerCapture(e.pointerId); } catch {}

    if (!movedDrag) {
      openTalk();
      return;
    }

    // Drop onto a perchable card!
    if (dropTargetEl) {
      const r = dropTargetEl.getBoundingClientRect();
      perchedEl = dropTargetEl;
      perchedOffsetX = Math.max(0.15, Math.min(0.85, (x + petW() * 0.5 - r.left) / Math.max(1, r.width)));
      perchedOffsetY = 18;
      y = r.top - petH() + 18;
      state = "sit";
      stateUntil = performance.now() + 12000;
      setSprite("sit", dir);
      spawnParticles("✦", "#1d63ff", 3);
      say("Ooh, nice spot! Sitting right here~ 🪑✨", 3000);
      dropTargetEl = null;
      return;
    }

    // Throw velocity!
    const first = dragSamples[0];
    const last = dragSamples[dragSamples.length - 1];
    const dt = Math.max(0.02, (last.t - first.t) / 1000);
    vx = Math.max(-950, Math.min(950, ((last.x - first.x) / dt) * 0.55));
    vy = Math.max(-850, Math.min(600, ((last.y - first.y) / dt) * 0.55));
    state = "fall";
    setSprite("grab2", vx < -40 ? -1 : vx > 40 ? 1 : dir);
  });

  // Right-Click Pixel Mini Menu on Web Raian
  function closeMenu() {
    menuEl.classList.remove("open");
  }
  petEl.addEventListener("contextmenu", (e) => {
    e.preventDefault();
    const mx = Math.max(10, Math.min(window.innerWidth - 206, e.clientX + 6));
    const my = Math.max(66, Math.min(window.innerHeight - 280, e.clientY - 120));
    menuEl.style.transform = `translate3d(${mx}px, ${my}px, 0)`;
    menuEl.classList.add("open");
  });
  document.addEventListener("click", (e) => {
    if (!menuEl.contains(e.target)) closeMenu();
  });
  menuEl.querySelectorAll("[data-pet-cmd]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const cmd = btn.dataset.petCmd;
      closeMenu();
      if (cmd === "talk") openTalk();
      else if (cmd === "ball") toggleBall();
      else if (cmd === "perch") perchRandomCard();
      else if (cmd === "fly") startFlight();
      else if (cmd === "eat") feed();
      else if (cmd === "sleep") nap();
      else if (cmd === "download") document.getElementById("download")?.scrollIntoView({ behavior: "smooth" });
    });
  });

  menuEl.querySelectorAll("[data-pet-outfit]").forEach((btn) => {
    btn.addEventListener("click", () => {
      closeMenu();
      setOutfit(btn.dataset.petOutfit || "default");
    });
  });

  // Wire Hero Wardrobe Switcher buttons!
  document.querySelectorAll(".wardrobe-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      setOutfit(btn.dataset.outfit || "default");
    });
  });

  // Click ball to give it an extra bounce!
  ballEl.addEventListener("click", () => {
    ball.vx = (Math.random() < 0.5 ? -1 : 1) * (280 + Math.random() * 180);
    ball.vy = -420 - Math.random() * 140;
  });

  function setEnabled(val) {
    enabled = !!val;
    petEl.style.display = enabled ? "flex" : "none";
    if (!enabled) {
      hideBubble();
      closeMenu();
      toggleBall(false);
    }
    if (toggleBtn) toggleBtn.textContent = enabled ? "🐾 PET: ON" : "🐾 PET: OFF";
  }

  toggleBtn?.addEventListener("click", () => setEnabled(!enabled));

  // ------------------------------------------------------------------------
  // Smooth 60 FPS Main Animation Loop (GPU-Composited translate3d)
  // ------------------------------------------------------------------------
  let lastNow = performance.now();

  function tick(now) {
    const dt = Math.min(0.05, Math.max(0.001, (now - lastNow) / 1000));
    lastNow = now;

    if (enabled) {
      const fy = floorY();
      const maxX = Math.max(0, window.innerWidth - petW());

      // 1. Update Bouncy Pixel Ball
      if (ball.visible) {
        ball.vy += 980 * dt;
        ball.x += ball.vx * dt;
        ball.y += ball.vy * dt;
        const bFloor = window.innerHeight - 40;
        if (ball.y >= bFloor) {
          ball.y = bFloor;
          ball.vy = -Math.abs(ball.vy) * 0.72;
          if (Math.abs(ball.vy) < 40) ball.vy = 0;
          ball.vx *= 0.94;
        }
        if (ball.x <= 6) {
          ball.x = 6;
          ball.vx = Math.abs(ball.vx) * 0.85;
        } else if (ball.x >= window.innerWidth - 40) {
          ball.x = window.innerWidth - 40;
          ball.vx = -Math.abs(ball.vx) * 0.85;
        }
        ball.rot += ball.vx * dt * 1.4;
        ballEl.style.transform = `translate3d(${ball.x.toFixed(1)}px, ${ball.y.toFixed(1)}px, 0) rotate(${ball.rot.toFixed(0)}deg)`;
      }

      // 2. Keep perched Raian synced to scrolled card/house!
      if (perchedEl && state !== "grab" && state !== "travel" && state !== "fall" && state !== "fly") {
        const r = perchedEl.getBoundingClientRect();
        if (r.top < 54 || r.top > window.innerHeight + 20) {
          perchedEl = null;
          state = "fall";
          vy = -40;
        } else {
          x = Math.max(4, Math.min(maxX - 4, r.left + r.width * perchedOffsetX - petW() * 0.5));
          y = r.top - petH() + perchedOffsetY;
        }
      }

      // 3. Pet State Machine
      if (state === "intro") {
        // Welcome parachute / flight landing!
        const targetY = fy;
        const targetX = Math.max(20, window.innerWidth - petW() - 36);
        x += (targetX - x) * Math.min(1, dt * 4.2);
        y += Math.max(120, (targetY - y) * 3.8) * dt;
        setSprite("fly", -1);
        if (y >= targetY - 2) {
          y = targetY;
          state = "idle";
          stateUntil = now + 5200;
          setSprite("idle", -1);
          spawnParticles("✦", "#1d63ff", 4);
          say(
            "Hey! Welcome to my page! 👋💙\nClick me to chat, drag me onto any card, or try my pixel ball!",
            11000,
            [
              { label: "⚽ Toss Ball", action: () => toggleBall(true) },
              { label: "💬 Talk", action: () => openTalk() },
              { label: "⬇ Download", action: () => document.getElementById("download")?.scrollIntoView({ behavior: "smooth" }) },
            ]
          );
        }
      } else if (state === "travel" && travel) {
        travel.elapsed += dt;
        const t = Math.min(1, travel.elapsed / travel.dur);
        const u = 1 - t;
        x = u * u * travel.sx + 2 * u * t * travel.cx + t * t * travel.ex;
        y = u * u * travel.sy + 2 * u * t * travel.cy + t * t * travel.ey;
        setSprite("fly", travel.ex >= travel.sx ? 1 : -1);
        if (t >= 1) {
          x = travel.ex;
          y = travel.ey;
          perchedEl = travel.targetEl;
          perchedOffsetX = travel.relX;
          perchedOffsetY = travel.relY;
          state = travel.endPose;
          stateUntil = now + (state === "sleep" ? 9000 : state === "eat" ? 4500 : 10000);
          setSprite(state === "eat" ? "eat" : state === "sleep" ? "sleep" : state === "sit" ? "sit" : "idle", dir);
          spawnParticles("✦", "#1d63ff", 3);
          if (travel.msg) say(travel.msg, 3800);
          travel = null;
        }
      } else if (state === "fall") {
        vy += 1200 * dt;
        x += vx * dt;
        y += vy * dt;
        if (x < 0) { x = 0; vx = Math.abs(vx) * 0.6; }
        if (x > maxX) { x = maxX; vx = -Math.abs(vx) * 0.6; }
        if (y >= fy) {
          y = fy;
          if (Math.abs(vy) > 260) {
            vy = -vy * 0.34;
            vx *= 0.68;
          } else {
            vx = 0;
            vy = 0;
            state = "idle";
            stateUntil = now + 2600;
            setSprite("idle", dir);
          }
        }
      } else if (state === "fly") {
        x += vx * dt;
        y += (vy + Math.sin(now * 0.006) * 45) * dt;
        if (x <= 10) { x = 10; vx = Math.abs(vx); dir = 1; }
        if (x >= maxX - 10) { x = maxX - 10; vx = -Math.abs(vx); dir = -1; }
        if (y <= 76) { y = 76; vy = Math.abs(vy) * 0.7; }
        if (y >= fy - 40) { y = fy - 40; vy = -Math.abs(vy) * 0.8; }
        setSprite("fly", dir);
        if (now >= stateUntil) {
          state = "fall";
          vy = 40;
          vx *= 0.4;
        }
      } else if (ball.visible && (state === "idle" || state === "walk")) {
        // Chase & Kick Pixel Ball smoothly at 60 FPS!
        const cx = x + petW() * 0.5;
        const dx = ball.x + 17 - cx;
        dir = dx >= 0 ? 1 : -1;
        if (Math.abs(dx) > 26) {
          x = Math.max(0, Math.min(maxX, x + dir * 230 * dt));
          y = fy;
          if (now >= walkToggleAt) {
            walkFrame = 1 - walkFrame;
            walkToggleAt = now + 95;
          }
          setSprite(walkFrame ? "walk1" : "walk2", dir);
        } else {
          setSprite("idle", dir);
        }
        const dist = Math.hypot(ball.x + 17 - cx, ball.y + 17 - (y + petH() * 0.72));
        if (dist < 46 && now >= ball.kickCdUntil) {
          ball.kickCdUntil = now + 700;
          ball.vx = dir * (310 + Math.random() * 190);
          ball.vy = -380 - Math.random() * 160;
          spawnParticles("✦", "#1d63ff", 3);
        }
      } else if (state === "walk") {
        x += dir * 92 * dt;
        y = fy;
        if (x <= 12) { x = 12; dir = 1; }
        if (x >= maxX - 12) { x = maxX - 12; dir = -1; }
        if (now >= walkToggleAt) {
          walkFrame = 1 - walkFrame;
          walkToggleAt = now + 155;
        }
        setSprite(walkFrame ? "walk1" : "walk2", dir);
        if (now >= stateUntil) {
          state = "idle";
          stateUntil = now + 2600 + Math.random() * 3200;
          setSprite("idle", dir);
        }
      } else if (state === "idle" || state === "sit" || state === "eat" || state === "sleep") {
        if (!perchedEl) y = fy;
        if (now >= stateUntil) {
          if (perchedEl) {
            // Stay cozy perched or hop back down
            if (Math.random() < 0.55) {
              stateUntil = now + 7000;
            } else {
              perchedEl = null;
              state = "fall";
              vy = -70;
            }
          } else {
            const roll = Math.random();
            if (roll < 0.55) {
              state = "walk";
              dir = Math.random() < 0.5 ? -1 : 1;
              stateUntil = now + 2600 + Math.random() * 3000;
            } else if (roll < 0.78) {
              state = "sit";
              stateUntil = now + 4800 + Math.random() * 3600;
              setSprite("sit", dir);
            } else {
              perchRandomCard();
            }
          }
        }
      }

      // Apply GPU-composited transform to Web Raian
      petEl.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
      if (shadowEl) {
        const airborne = state === "fly" || state === "fall" || state === "grab" || state === "travel" || state === "intro";
        shadowEl.style.opacity = airborne ? "0.18" : "0.75";
      }

      // 4. Smoothly Spring-Follow Pixel Speech Bubble!
      if (bubbleVisible) {
        if (!bubbleHover && document.activeElement !== bubbleInputEl && now >= bubbleUntil) {
          hideBubble();
        } else {
          const bw = bubbleEl.offsetWidth || 240;
          const bh = bubbleEl.offsetHeight || 72;
          const anchorX = x + petW() * 0.5;
          const tx = Math.max(12, Math.min(window.innerWidth - bw - 12, anchorX - bw * 0.5));
          const ty = Math.max(70, y - bh - 14);
          const alpha = 1 - Math.exp(-16 * dt);
          bubbleX += (tx - bubbleX) * alpha;
          bubbleY += (ty - bubbleY) * alpha;
          bubbleEl.style.transform = `translate3d(${bubbleX.toFixed(1)}px, ${bubbleY.toFixed(1)}px, 0)`;
          const tailPct = Math.max(14, Math.min(86, ((anchorX - bubbleX) / Math.max(1, bw)) * 100));
          bubbleEl.style.setProperty("--tail-x", `${tailPct.toFixed(0)}%`);
        }
      } else if (now >= nextSpontaneousAt && (state === "idle" || state === "walk" || state === "sit")) {
        nextSpontaneousAt = now + 18000 + Math.random() * 10000;
        say(WISDOM_QUOTES[Math.floor(Math.random() * WISDOM_QUOTES.length)], 5600);
      }
    }

    requestAnimationFrame(tick);
  }

  window.addEventListener("resize", () => {
    x = Math.max(0, Math.min(window.innerWidth - petW(), x));
    if (!perchedEl && state !== "fly" && state !== "travel") {
      y = Math.min(floorY(), y);
    }
  });

  // Expose clean API for page buttons & interactive house
  window.WebRaian = {
    say,
    openTalk,
    toggleBall,
    perchOnElement,
    perchRandomCard,
    visitHouseZone,
    startFlight,
    feed,
    nap,
    cheer,
    setOutfit,
    setEnabled,
  };

  requestAnimationFrame(tick);
})();
