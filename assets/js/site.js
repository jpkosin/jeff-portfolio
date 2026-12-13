(function () {
  const S = window.SITE, P = window.PROJECTS;
  const $ = (sel, root = document) => root.querySelector(sel);
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Vimeo helpers ---------------------------------------------------------
  // Muted, looping, chrome-less background player
  // An ID may carry an unlisted-video hash: "354387048/4e730cdc12"
  const vid = (v) => { const [id, h] = String(v).split("/"); return { id, q: h ? `h=${h}&` : "" }; };
  const bgSrc = (v) => { const { id, q } = vid(v); return `https://player.vimeo.com/video/${id}?${q}background=1&autoplay=1&loop=1&muted=1&dnt=1`; };
  const fullSrc = (v) => { const { id, q } = vid(v); return `https://player.vimeo.com/video/${id}?${q}dnt=1&title=0&byline=0&portrait=0`; };

  // Fetch a large thumbnail and the video's shape via Vimeo oEmbed (no API key needed)
  async function thumb(id) {
    try {
      const r = await fetch(`https://vimeo.com/api/oembed.json?url=${encodeURIComponent("https://vimeo.com/" + id)}&width=1280`);
      if (!r.ok) return null;
      const j = await r.json();
      return { url: j.thumbnail_url, ratio: j.width && j.height ? j.width / j.height : 16 / 9 };
    } catch { return null; }
  }

  // Shared footer -----------------------------------------------------------
  function fillFooter() {
    const f = $("#footer");
    if (!f) return;
    f.innerHTML = `
      <a class="email" href="mailto:${esc(S.email)}">${esc(S.email)}</a>
      <nav>
        <a class="lab" href="${esc(S.links.vimeo)}">Vimeo</a>
        <a class="lab" href="${esc(S.links.instagram)}">Instagram</a>
        <a class="lab" href="${esc(S.links.linkedin)}">LinkedIn</a>
      </nav>`;
  }

  // Animate-on when scrolled into view ------------------------------------
  function revealOnView(el) {
    if (!el) return;
    if (reduceMotion || !("IntersectionObserver" in window)) { el.classList.add("in"); return; }
    const io = new IntersectionObserver((es) => {
      if (es.some((e) => e.isIntersecting)) { el.classList.add("in"); io.disconnect(); }
    }, { threshold: 0.3 });
    io.observe(el);
  }

  // HOME --------------------------------------------------------------------
  function home() {
    // Intro
    $("#intro-1").textContent = S.intro[0] || "";
    $("#intro-2").textContent = S.intro[1] || "";
    $("#reel-label").textContent = S.reel.label;
    $("#currently").textContent = S.currently;
    revealOnView($("#intro"));

    // Reel
    const box = $("#reel-box");
    let iframe = null;
    if (S.reel.vimeo) {
      iframe = document.createElement("iframe");
      iframe.src = bgSrc(S.reel.vimeo);
      iframe.allow = "autoplay; fullscreen; picture-in-picture";
      iframe.title = "Reel";
      box.appendChild(iframe);
      const sound = $("#reel-sound");
      sound.href = `https://vimeo.com/${S.reel.vimeo}`;
      sound.hidden = false;
    }

    const section = $("#reel-section");
    const stage = $("#reel-stage");
    const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
    let ticking = false;

    function layout() {
      ticking = false;
      const W = stage.clientWidth, H = stage.clientHeight;
      const r = section.getBoundingClientRect();
      const total = section.offsetHeight - H;
      const p = reduceMotion || total <= 0 ? 0 : Math.min(1, Math.max(0, -r.top / total));

      // 0–40%: grow to full screen · 40–70%: hold · 70–100%: shrink back
      let k = p < 0.4 ? ease(p / 0.4) : p < 0.7 ? 1 : 1 - ease((p - 0.7) / 0.3);

      const pad = Math.max(20, W * 0.06), headH = 92;
      let w0 = W - 2 * pad, h0 = (w0 * 9) / 16;
      const maxH = H - headH - 56;
      if (h0 > maxH) { h0 = maxH; w0 = (h0 * 16) / 9; }
      const rw = w0 + (W - w0) * k, rh = h0 + (H - h0) * k;

      const st = stage.style;
      st.setProperty("--k", k.toFixed(4));
      st.setProperty("--rw", rw + "px");
      st.setProperty("--rh", rh + "px");
      st.setProperty("--rx", (W - rw) / 2 + "px");
      st.setProperty("--ry", headH * (1 - k) + "px");
      st.setProperty("--hint", Math.max(0, 1 - p * 12).toFixed(3));

      // Keep the 16:9 video covering the box at any shape
      if (iframe) {
        const vw = Math.max(rw, (rh * 16) / 9), vh = Math.max(rh, (rw * 9) / 16);
        iframe.style.width = vw + "px";
        iframe.style.height = vh + "px";
      }
    }
    const onScroll = () => { if (!ticking) { ticking = true; requestAnimationFrame(layout); } };
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    layout();

    // Work grid
    const grid = $("#grid");
    grid.innerHTML = P.map((p) => `
      <a class="card" href="project.html?p=${encodeURIComponent(p.slug)}" data-vimeo="${esc(p.vimeo)}">
        <div class="thumb"></div>
        <div class="meta">
          <div><div class="t">${esc(p.title)}</div><div class="line">${esc(p.line)}</div></div>
          <div class="lab" style="white-space:nowrap">${esc(p.client)} · ${esc(p.year)}</div>
        </div>
      </a>`).join("");

    // Cards fade and rise in as they scroll into view, one after another
    const cards = [...grid.querySelectorAll(".card")];
    const animate = !reduceMotion && "IntersectionObserver" in window;
    const STEP = 140; // ms between cards
    let nextSlot = 0;
    if (animate) {
      const io = new IntersectionObserver((entries) => {
        entries
          .filter((e) => e.isIntersecting)
          .sort((x, y) => x.boundingClientRect.top - y.boundingClientRect.top || x.boundingClientRect.left - y.boundingClientRect.left)
          .forEach((e) => {
            const now = performance.now();
            const delay = Math.max(0, nextSlot - now);
            nextSlot = now + delay + STEP;
            e.target.style.transitionDelay = `${delay}ms`;
            e.target.classList.add("in");
            io.unobserve(e.target);
          });
      }, { threshold: 0.15, rootMargin: "0px 0px -8% 0px" });
      cards.forEach((c) => { c.classList.add("reveal"); io.observe(c); });
    }

    // Client list: click to show only that client's work, click again to show all
    const list = $("#clients");
    const title = $("#work-title"), showAll = $("#show-all"), empty = $("#work-empty");
    let active = null;
    list.innerHTML = (S.clients || []).map((c) =>
      `<li><button type="button" class="link" aria-pressed="false" data-client="${esc(c)}">${esc(c)}</button></li>`).join("");

    function filter(client) {
      active = client;
      list.querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.client === client)));
      const shown = cards.filter((c, i) => {
        const on = !client || P[i].client.toLowerCase() === client.toLowerCase();
        c.hidden = !on;
        return on;
      });
      title.textContent = client ? `Selected work — ${client}` : "Selected work";
      showAll.hidden = !client;
      empty.hidden = shown.length > 0;
      // Replay the one-at-a-time entrance for the cards now showing
      if (animate) {
        nextSlot = 0;
        shown.forEach((c, i) => {
          c.classList.remove("in");
          c.style.transitionDelay = "0ms";
          void c.offsetWidth;
          c.style.transitionDelay = `${i * STEP}ms`;
          c.classList.add("in");
        });
      }
    }
    list.addEventListener("click", (e) => {
      const b = e.target.closest("button");
      if (!b) return;
      filter(active === b.dataset.client ? null : b.dataset.client);
      $("#work").scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
    });
    showAll.addEventListener("click", () => filter(null));

    cards.forEach(async (card) => {
      const id = card.dataset.vimeo;
      if (!id) return;
      const t = card.querySelector(".thumb");
      const info = await thumb(id);
      if (info && info.url) {
        const img = document.createElement("img");
        img.src = info.url; img.alt = ""; img.loading = "lazy";
        t.appendChild(img);
      }
      // Size the preview to cover the 16:9 frame, cropping wide (2.40) or tall video
      const ratio = (info && info.ratio) || 16 / 9, box = 16 / 9;
      const fw = ratio > box ? (ratio / box) * 100 : 100;
      const fh = ratio < box ? (box / ratio) * 100 : 100;
      // On hover, play a muted loop over the still
      if (!reduceMotion && window.matchMedia("(hover: hover)").matches) {
        let f = null;
        card.addEventListener("mouseenter", () => {
          if (f) return;
          f = document.createElement("iframe");
          f.src = bgSrc(id); f.allow = "autoplay"; f.title = "";
          f.style.width = `calc(${fw}% + 2px)`;
          f.style.height = `calc(${fh}% + 2px)`;
          t.appendChild(f);
          // Stay hidden over the still until real frames are playing
          const show = () => f && f.classList.add("on");
          if (window.Vimeo) {
            const pl = new Vimeo.Player(f);
            pl.on("timeupdate", function once(d) { if (d.seconds > 0) { show(); pl.off("timeupdate", once); } });
          } else {
            f.addEventListener("load", () => setTimeout(show, 600));
          }
        });
        card.addEventListener("mouseleave", () => { if (f) { f.remove(); f = null; } });
      }
    });

    fillFooter();
  }

  // PROJECT PAGE -----------------------------------------------------------
  function project() {
    const slug = new URLSearchParams(location.search).get("p");
    const i = Math.max(0, P.findIndex((x) => x.slug === slug));
    const p = P[i], next = P[(i + 1) % P.length];
    document.title = `${p.title} — ${p.client} · ${S.name}`;

    $("#p-title").textContent = p.title;
    $("#p-line").textContent = p.line;
    $("#p-facts").innerHTML = [["Client", p.client], ["Role", p.role], ["Length", p.length], ["Year", p.year]]
      .map(([k, v]) => `<dt class="lab">${k}</dt><dd>${esc(v)}</dd>`).join("");

    if (p.vimeo) {
      // Match the frame to the video's own shape (e.g. 2.40 or 16:9)
      thumb(p.vimeo).then((info) => { if (info && info.ratio) $("#player").style.aspectRatio = String(info.ratio); });
      $("#player").innerHTML = `<iframe src="${fullSrc(p.vimeo)}" allow="autoplay; fullscreen; picture-in-picture" allowfullscreen title="${esc(p.title)}"></iframe>`;
    }
    $("#p-body").innerHTML = p.body.map((t) => `<p>${esc(t)}</p>`).join("");

    if (p.credits && p.credits.length) {
      $("#credits-list").innerHTML = p.credits.map(([k, v]) => `<dt class="lab">${esc(k)}</dt><dd>${esc(v)}</dd>`).join("");
    } else {
      $("#credits").hidden = true;
    }
    const n = $("#next");
    n.href = `project.html?p=${encodeURIComponent(next.slug)}`;
    n.textContent = `Next: ${next.title} →`;

    revealOnView($("#p-top"));
    fillFooter();
  }

  if (document.body.dataset.page === "home") home();
  if (document.body.dataset.page === "project") project();
})();
