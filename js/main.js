/**
 * XG LABS v2.1 // Schema-Driven Renderer & Interactive Controller
 * Renders every section dynamically from SITE_DATA (loaded via XGStore),
 * supports live CMS postMessage preview updates, spotlight borders,
 * reading progress laser bar, scroll-spy nav, collapsible AI pill,
 * and interactive lab blueprint index.
 */
(function () {
  "use strict";

  let SITE_DATA = null;
  let activeLabIdx = 0;
  let activeModelId = "lab-01";
  let activePartId = "P-02";
  let activeAskMode = "desc";
  let activePipeIdx = 0;
  let activeBriefKey = "";
  let aiOpen = false;
  let workbench = null;
  let toastTimer = null;
  let drawerLabId = null;

  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.from((root || document).querySelectorAll(sel)); }

  function esc(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function showToast(msg) {
    const el = $("#toast"); if (!el) return;
    el.textContent = msg; el.classList.add("is-visible");
    clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove("is-visible"), 2200);
  }

  function copyText(text, successMsg) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(() => showToast(successMsg)).catch(() => fallbackCopy(text, successMsg));
    } else { fallbackCopy(text, successMsg); }
  }

  function fallbackCopy(text, successMsg) {
    const ta = document.createElement("textarea"); ta.value = text; ta.style.position = "fixed"; ta.style.opacity = "0";
    document.body.appendChild(ta); ta.select();
    try { document.execCommand("copy"); showToast(successMsg); } catch (_) { showToast("请手动复制"); }
    document.body.removeChild(ta);
  }

  function getEnabledLabs() {
    return (SITE_DATA?.labs || []).filter(l => l.enabled !== false);
  }

  function getActiveLabByModel(id) {
    const labs = getEnabledLabs();
    return labs.find(l => l.id === id) || labs[0] || null;
  }

  function getPart(lab, partId) {
    if (!lab || !Array.isArray(lab.parts) || !lab.parts.length) return null;
    return lab.parts.find(p => p.id === partId) || lab.parts[0];
  }

  function schematicSVG(kind) {
    if (kind === "vessel") {
      return `<svg viewBox="0 0 240 140" fill="none" aria-hidden="true">
        <rect x="76" y="24" width="88" height="96" rx="3" stroke="rgba(244,247,251,0.55)" stroke-width="1.5"/>
        <rect x="86" y="32" width="68" height="80" rx="2" stroke="#00D4FF" stroke-width="1.3" stroke-dasharray="4 3"/>
        <rect x="98" y="40" width="44" height="64" rx="2" fill="rgba(255,77,0,0.12)" stroke="#FF4D00" stroke-width="1.6"/>
        <rect x="90" y="10" width="60" height="14" rx="2" stroke="rgba(244,247,251,0.65)" stroke-width="1.4"/>
        <line x1="36" y1="72" x2="204" y2="72" stroke="rgba(0,212,255,0.28)" stroke-dasharray="3 4"/>
      </svg>`;
    }
    if (kind === "conic") {
      return `<svg viewBox="0 0 240 140" fill="none" aria-hidden="true">
        <polygon points="120,16 64,118 176,118" stroke="rgba(244,247,251,0.6)" stroke-width="1.5"/>
        <line x1="120" y1="8" x2="120" y2="132" stroke="rgba(0,212,255,0.35)" stroke-dasharray="4 3"/>
        <polygon points="40,88 202,44 196,52 34,96" fill="rgba(255,77,0,0.16)" stroke="#FF4D00" stroke-width="1.4"/>
        <ellipse cx="120" cy="70" rx="34" ry="11" transform="rotate(-15 120 70)" stroke="#00D4FF" stroke-width="2.2"/>
      </svg>`;
    }
    if (kind === "bio") {
      return `<svg viewBox="0 0 240 140" fill="none" aria-hidden="true">
        <path d="M120 16 C166 16 176 54 158 98 C148 122 92 122 82 98 C64 54 74 16 120 16 Z" stroke="rgba(244,247,251,0.55)" stroke-width="1.5"/>
        <path d="M120 28 C154 28 160 58 146 92 C138 110 102 110 94 92 C80 58 86 28 120 28 Z" fill="rgba(255,77,0,0.14)" stroke="#FF4D00" stroke-width="1.6"/>
        <line x1="120" y1="16" x2="120" y2="120" stroke="#00D4FF" stroke-width="2"/>
        <rect x="96" y="24" width="48" height="8" rx="1" stroke="#00D4FF" stroke-width="1.2"/>
      </svg>`;
    }
    return `<svg viewBox="0 0 240 140" fill="none" aria-hidden="true">
      <circle cx="120" cy="70" r="50" stroke="rgba(244,247,251,0.35)" stroke-width="1.2" stroke-dasharray="5 4"/>
      <circle cx="120" cy="70" r="36" stroke="#00D4FF" stroke-width="1.5"/>
      <circle cx="120" cy="70" r="15" fill="rgba(255,77,0,0.18)" stroke="#FF4D00" stroke-width="2"/>
      <circle cx="120" cy="34" r="12" stroke="rgba(244,247,251,0.75)" stroke-width="1.4"/>
      <circle cx="151" cy="88" r="12" stroke="rgba(244,247,251,0.75)" stroke-width="1.4"/>
      <circle cx="89" cy="88" r="12" stroke="rgba(244,247,251,0.75)" stroke-width="1.4"/>
      <line x1="120" y1="10" x2="120" y2="130" stroke="rgba(0,212,255,0.22)"/>
      <line x1="50" y1="70" x2="190" y2="70" stroke="rgba(0,212,255,0.22)"/>
    </svg>`;
  }

  /* ---------- Full Schema-Driven Render ---------- */
  function renderSite(data, isLivePreview) {
    SITE_DATA = data;
    const site = data.site || {};
    const secs = data.sections || {};

    // Brand & font preset
    document.body.setAttribute("data-font", site.fontPreset === "mecha" ? "mecha" : "engineering");
    document.title = `${site.brandName || "XG LABS"}｜${site.tagline || "AI × 3D 实时交互工程实验室"}`;
    $$("[data-brand-name]").forEach(el => { el.textContent = site.brandName || "XG LABS"; });
    $$("[data-brand-sub]").forEach(el => { el.textContent = site.brandSub || "XIANGGOU.STUDIO"; });
    $$("[data-version]").forEach(el => { el.textContent = site.version || "V2.1"; });
    $$("[data-email-text]").forEach(el => { el.textContent = site.email || "contact@xianggou.studio"; });

    // Section visibility & dynamic navigation
    const sectionOrder = [
      { key: "hero", id: "workbench", idx: "01" },
      { key: "xianglook", id: "xianglook", idx: "02" },
      { key: "solutions", id: "solutions", idx: "03" },
      { key: "labs", id: "labs", idx: "04" },
      { key: "workflow", id: "workflow", idx: "05" },
      { key: "contact", id: "contact", idx: "06" }
    ];

    const navDesktop = $("#desktopNav");
    const navMobile = $("#mobileNavList");
    const navItems = [];
    sectionOrder.forEach(s => {
      const cfg = secs[s.key] || { enabled: true, navLabel: s.key };
      const el = document.getElementById(s.id);
      if (el) el.classList.toggle("is-hidden", cfg.enabled === false);
      if (cfg.enabled !== false) {
        navItems.push({ id: s.id, idx: s.idx, label: cfg.navLabel || s.key });
      }
    });
    if (navDesktop) {
      navDesktop.innerHTML = navItems.map(n =>
        `<a href="#${n.id}" class="nav-link" data-nav-target="${n.id}"><span class="idx">${n.idx}</span>${esc(n.label)}</a>`
      ).join("");
    }
    if (navMobile) {
      navMobile.innerHTML = navItems.map(n =>
        `<a href="#${n.id}">${esc(n.label)}<span class="mono">${n.idx}</span></a>`
      ).join("");
      $$("a", navMobile).forEach(a => a.addEventListener("click", closeAllDrawers));
    }

    // Section headings
    ["xianglook", "solutions", "labs", "workflow", "contact"].forEach(k => {
      const cfg = secs[k] || {};
      const ey = $(`#${k}Eyebrow`), ti = $(`#${k}Title`), de = $(`#${k}Desc`);
      if (ey && cfg.eyebrow) ey.textContent = cfg.eyebrow;
      if (ti && cfg.title) ti.textContent = cfg.title;
      if (de && cfg.desc) de.textContent = cfg.desc;
    });

    // 01 Hero
    const hero = data.hero || {};
    $("#heroEyebrow").textContent = hero.eyebrow || secs.hero?.eyebrow || "WEBGL 2.0 × AI";
    $("#heroH1").innerHTML = `<span class="line-soft">${esc(hero.titleLine1 || "让复杂结构，")}</span><span class="line-bold">${esc(hero.titleLine2 || "在浏览器中实时拆解。")}</span>`;
    $("#heroLead").textContent = hero.lead || "";
    $("#heroPrimaryCta").textContent = hero.primaryCta || "试用 XiangLook ↗";
    $("#heroSecondaryCta").textContent = hero.secondaryCta || "预约定制 ↓";
    $("#heroMetrics").innerHTML = (hero.metrics || []).map(m =>
      `<div class="metric-item"><span class="metric-val">${esc(m.value)}</span><span class="metric-lbl">${esc(m.label)}</span></div>`
    ).join("");

    // 02 XiangLook 60:40 Theater
    const xl = data.xianglook || {};
    $("#xlDomainChip").textContent = xl.badgeDomain || "XIANGLOOK.COM";
    const xlBadge = $("#xianglookStatusBadge");
    if (xlBadge) {
      xlBadge.textContent = site.xianglookLive ? "ONLINE // 正式开放" : "BETA // 备案审核中";
      xlBadge.className = site.xianglookLive ? "chip chip-ok" : "chip chip-accent";
    }
    $("#xlLead").textContent = xl.lead || "";
    const xlImg = $("#xianglookShowcaseImg");
    if (xlImg && xl.image) xlImg.src = xl.image;
    $("#xlMediaBadge").textContent = xl.imageBadge || "";
    $("#xlPrimaryCta").textContent = xl.ctaPrimary || "前往体验 ↗";
    $("#xlSecondaryCta").textContent = xl.ctaSecondary || "获取试用方案";
    $("#xlSpecsList").innerHTML = (xl.specs || []).map(sp =>
      `<div class="spec-row"><span class="spec-row-key">${esc(sp.key)}</span><span class="spec-row-val">${esc(sp.value)}</span></div>`
    ).join("");
    renderPipeline(xl.stages || []);

    // Modal sync
    $("#xianglookFilingNote").textContent = site.filingNote || "";
    $("#xianglookDirectLink").href = site.xianglookUrl || "https://xianglook.com";
    const qrBox = $("#wechatQrBox");
    if (qrBox) {
      if (site.wechatQrDataUrl) {
        qrBox.innerHTML = `<img src="${site.wechatQrDataUrl}" alt="微信二维码" /><div class="mono" style="font-size:11.5px;color:var(--ink-muted);">扫码添加商务微信</div>`;
      } else {
        qrBox.innerHTML = `<svg width="68" height="68" viewBox="0 0 72 72" fill="none" stroke="currentColor" stroke-width="2" opacity="0.6" aria-hidden="true"><rect x="6" y="6" width="22" height="22"/><rect x="12" y="12" width="10" height="10" fill="currentColor"/><rect x="44" y="6" width="22" height="22"/><rect x="50" y="12" width="10" height="10" fill="currentColor"/><rect x="6" y="44" width="22" height="22"/><rect x="12" y="50" width="10" height="10" fill="currentColor"/><rect x="44" y="44" width="10" height="10" fill="var(--accent)"/><rect x="58" y="44" width="8" height="8"/><rect x="44" y="58" width="8" height="8"/><rect x="56" y="56" width="10" height="10"/></svg><div class="mono" style="font-size:11.5px;color:var(--ink-muted);">${esc(site.wechatNote || "可在后台上传微信二维码图片")}</div>`;
      }
    }

    // 03 Solutions (Smart count-aware grid!)
    const sols = (data.solutions || []).filter(s => s.enabled !== false);
    const solGrid = $("#solutionsGrid");
    const countKey = sols.length <= 4 ? String(sols.length) : "many";
    solGrid.setAttribute("data-count", countKey);
    solGrid.innerHTML = sols.map(s => `
      <article class="solution-card spotlight-card">
        <div class="sol-media">
          ${s.image ? `<img src="${esc(s.image)}" alt="${esc(s.imageAlt || s.title)}" loading="lazy" />` : `<div class="sol-media-fallback">${esc(s.code || "MOD")} // 3D MODULE</div>`}
        </div>
        <div class="sol-content">
          <div class="sol-top">
            <span class="sol-code">${esc(s.code)}</span>
            <span class="sol-sector">${esc(s.sector)}</span>
          </div>
          <h3 class="sol-title">${esc(s.title)}</h3>
          <p class="sol-body">${esc(s.body)}</p>
          <div class="sol-specs">
            <div class="sol-spec-line"><span>交付形态</span><span>${esc(s.deliverables)}</span></div>
            <div class="sol-spec-line"><span>典型周期</span><span>${esc(s.cycle)}</span></div>
          </div>
        </div>
      </article>
    `).join("");

    // 04 Interactive Labs Index
    renderLabsIndex();

    // 05 Optical Progress Rail
    const wfGrid = $("#workflowGrid");
    const steps = data.workflow || [];
    wfGrid.style.gridTemplateColumns = "";
    wfGrid.innerHTML = steps.map((w, i) => `
      <div class="rail-step">
        <div class="rail-node-row">
          <span class="rail-node">${esc(w.step || "0" + (i + 1))}</span>
        </div>
        <div class="rail-kpi">${esc(w.kpi || w.step || "")}</div>
        <h3 class="rail-title">${esc(w.title)}</h3>
        <p class="rail-body">${esc(w.body)}</p>
      </div>
    `).join("");

    // 06 Contact Channels & Brief Builder
    const contact = data.contact || {};
    $("#channelCards").innerHTML = (contact.channels || []).map(ch => {
      const actionHtml = ch.actionType === "xianglook"
        ? `<div><a href="${esc(site.xianglookUrl || "https://xianglook.com")}" class="btn btn-sm" data-xianglook-cta>${esc(ch.actionLabel || "进入 XiangLook ↗")}</a></div>`
        : `<div class="mono" style="font-size:13.5px;font-weight:700;color:var(--cyan);"><a href="mailto:${esc(site.email || "contact@xianggou.studio")}">${esc(site.email || ch.actionLabel || "")}</a></div>`;
      return `<div class="channel-card spotlight-card">
        <div class="chip-row"><span class="chip ${ch.actionType === "xianglook" ? "chip-cyan" : "chip-accent"}">${esc(ch.tag)}</span><span class="chip">${esc(ch.badge)}</span></div>
        <h3>${esc(ch.title)}</h3>
        <p>${esc(ch.desc)}</p>
        ${actionHtml}
      </div>`;
    }).join("");

    renderBriefs(contact.briefTemplates || []);

    // Wire XiangLook CTAs dynamically
    $$("[data-xianglook-cta]").forEach(el => {
      el.setAttribute("href", site.xianglookUrl || "https://xianglook.com");
      el.onclick = (e) => {
        if (!site.xianglookLive) { e.preventDefault(); openModal("xianglookModal"); }
      };
    });

    // Update Hero workbench model tabs
    renderModelTabs();
    updateInspectorUI();
    bindSpotlights();
    if (!isLivePreview) updateScrollSpy();
  }

  function renderPipeline(stages) {
    const tabsEl = $("#pipelineTabs");
    const textEl = $("#pipelineStageText");
    if (!stages.length) { tabsEl.innerHTML = ""; textEl.innerHTML = ""; return; }
    if (activePipeIdx >= stages.length) activePipeIdx = 0;
    tabsEl.innerHTML = stages.map((st, idx) =>
      `<button type="button" class="pipeline-tab ${idx === activePipeIdx ? "is-active" : ""}" data-pipe-idx="${idx}"><span class="mono">${esc(st.step)}</span><strong>${esc(st.label)}</strong></button>`
    ).join("");
    const cur = stages[activePipeIdx];
    textEl.innerHTML = `<h4>${esc(cur.title)}</h4><p>${esc(cur.desc)}</p>`;
    $$("[data-pipe-idx]", tabsEl).forEach(btn => {
      btn.addEventListener("click", () => {
        activePipeIdx = Number(btn.getAttribute("data-pipe-idx"));
        renderPipeline(stages);
      });
    });
  }

  function renderLabsIndex() {
    const labs = getEnabledLabs();
    const listEl = $("#labIndexList");
    const prevEl = $("#labBlueprintPanel");
    if (!labs.length) { listEl.innerHTML = ""; prevEl.innerHTML = ""; return; }
    if (activeLabIdx >= labs.length) activeLabIdx = 0;

    listEl.innerHTML = labs.map((m, idx) => `
      <button type="button" class="lab-row ${idx === activeLabIdx ? "is-active" : ""}" data-lab-idx="${idx}">
        <span class="lab-row-code">${esc(m.code)}</span>
        <div>
          <div class="lab-row-title">${esc(m.name)}</div>
          <div class="lab-row-sub">${esc(m.sector)} · ${esc((m.tags || []).join(" / "))}</div>
        </div>
        <div class="lab-row-meta">
          <span class="chip ${m.statusType === "ready" ? "chip-ok" : "chip-cyan"}">${esc(m.status)}</span>
        </div>
      </button>
    `).join("");

    const updatePreview = (idx) => {
      activeLabIdx = idx;
      const m = labs[idx];
      $$("[data-lab-idx]", listEl).forEach(r => r.classList.toggle("is-active", Number(r.getAttribute("data-lab-idx")) === idx));
      prevEl.innerHTML = `
        <div class="blueprint-box">
          <span class="bp-corner">${esc(m.code)} // SCHEMATIC</span>
          ${schematicSVG(m.schematic)}
        </div>
        <div>
          <h3 style="margin:0 0 8px;font-family:var(--font-display);font-size:21px;">${esc(m.name)}</h3>
          <p style="margin:0;font-size:13.5px;color:var(--ink-muted);line-height:1.68;font-weight:300;">${esc(m.summary)}</p>
        </div>
        <div class="bp-spec-row">
          <div class="bp-spec-cell"><span>PARTS</span><strong>${esc(m.specs?.partsCount || "—")}</strong></div>
          <div class="bp-spec-cell"><span>PAYLOAD</span><strong>${esc(m.specs?.loadTarget || "—")}</strong></div>
          <div class="bp-spec-cell"><span>PIPELINE</span><strong>${esc(m.specs?.delivery || "—")}</strong></div>
          <div class="bp-spec-cell"><span>CYCLE</span><strong>${esc(m.specs?.cycle || "—")}</strong></div>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <button type="button" class="btn btn-primary btn-sm" style="flex:1;" id="bpLoadBtn">载入 WebGL 舞台 ↗</button>
          <button type="button" class="btn btn-sm" id="bpDrawerBtn">工程卷宗</button>
        </div>
      `;
      $("#bpLoadBtn")?.addEventListener("click", () => loadLabIntoWorkbench(m.id));
      $("#bpDrawerBtn")?.addEventListener("click", () => openLabDrawer(m.id));
    };

    $$("[data-lab-idx]", listEl).forEach(row => {
      const idx = Number(row.getAttribute("data-lab-idx"));
      row.addEventListener("mouseenter", () => updatePreview(idx));
      row.addEventListener("click", () => { updatePreview(idx); openLabDrawer(labs[idx].id); });
    });
    updatePreview(activeLabIdx);
  }

  function renderBriefs(list) {
    const chips = $("#briefChips"), pre = $("#briefPreview");
    if (!list.length) { chips.innerHTML = ""; pre.textContent = ""; return; }
    if (!list.some(b => b.key === activeBriefKey)) activeBriefKey = list[0].key;
    const cur = list.find(b => b.key === activeBriefKey) || list[0];
    chips.innerHTML = list.map(b =>
      `<button type="button" class="brief-chip ${b.key === cur.key ? "is-active" : ""}" data-brief-key="${esc(b.key)}">${esc(b.label)}</button>`
    ).join("");
    pre.textContent = cur.template || "";
    $$("[data-brief-key]", chips).forEach(btn => {
      btn.addEventListener("click", () => { activeBriefKey = btn.getAttribute("data-brief-key"); renderBriefs(list); });
    });
    $("#copyBriefBtn").onclick = () => copyText(cur.template || "", "已复制需求模板，可直接粘贴发送");
  }

  /* ---------- Hero Workbench & Collapsible AI Pill ---------- */
  function renderModelTabs() {
    const bar = $("#wbModelsBar"); if (!bar) return;
    const labs = getEnabledLabs();
    if (!labs.some(l => l.id === activeModelId) && labs[0]) activeModelId = labs[0].id;
    bar.innerHTML = labs.slice(0, 5).map((m, i) =>
      `<button type="button" class="wb-model-btn ${m.id === activeModelId ? "is-active" : ""}" data-model-id="${esc(m.id)}">0${i + 1} ${esc(m.shortName || m.name)}</button>`
    ).join("");
    $$("[data-model-id]", bar).forEach(btn => btn.addEventListener("click", () => {
      loadLabIntoWorkbench(btn.getAttribute("data-model-id"), true);
    }));
  }

  function setAiOpen(open) {
    aiOpen = !!open;
    $("#aiCardExpanded")?.classList.toggle("is-open", aiOpen);
    $("#aiPillToggle")?.setAttribute("aria-expanded", String(aiOpen));
  }

  function updateInspectorUI() {
    const lab = getActiveLabByModel(activeModelId);
    const part = getPart(lab, activePartId);
    if (!lab || !part) return;
    $("#aiPillLabel").textContent = `${part.id} · ${part.name.split(" (")[0]}`;
    $("#aiPartId").textContent = part.id;
    $("#aiPartName").textContent = part.name;
    let text = `${part.material} — ${part.desc}`;
    if (activeAskMode === "difficulty") text = `【AI 难点拆解】${part.difficulty}`;
    if (activeAskMode === "exam") text = `【AI 教学考点】${part.examPoint}`;
    $("#aiPartBody").textContent = text;
    const chipsWrap = $("#partChips");
    chipsWrap.innerHTML = (lab.parts || []).map(p =>
      `<button type="button" class="part-chip ${p.id === part.id ? "is-active" : ""}" data-select-part="${esc(p.id)}">${esc(p.id)}</button>`
    ).join("");
    $$("[data-select-part]", chipsWrap).forEach(btn => btn.addEventListener("click", () => {
      activePartId = btn.getAttribute("data-select-part");
      activeAskMode = "desc";
      if (workbench) workbench.setSelectedPart(activePartId);
      updateInspectorUI(); syncAskButtons();
    }));
    $$("[data-model-id]").forEach(btn => btn.classList.toggle("is-active", btn.getAttribute("data-model-id") === activeModelId));
  }

  function syncAskButtons() {
    $$("[data-ask-mode]").forEach(btn => btn.classList.toggle("is-active", btn.getAttribute("data-ask-mode") === activeAskMode));
  }

  function setExplodeUI(pct) {
    const slider = $("#explodeSlider"), readout = $("#explodeReadout");
    if (slider) slider.value = String(pct);
    if (readout) readout.textContent = `${pct}%`;
    if (workbench) workbench.setExplode(pct / 100);
  }

  function loadLabIntoWorkbench(labId, stayHere) {
    const lab = getEnabledLabs().find(l => l.id === labId);
    if (!lab) return;
    activeModelId = lab.id;
    activeAskMode = "desc";
    const firstPart = lab.parts?.[Math.min(1, lab.parts.length - 1)]?.id || "P-01";
    activePartId = firstPart;
    if (workbench) {
      workbench.loadModel(lab.webglModelId || lab.id, stayHere ? { keepExplode: true } : { explode: 0.52 });
      workbench.setSelectedPart(activePartId);
    }
    if (!stayHere) {
      setExplodeUI(52);
      document.getElementById("workbench")?.scrollIntoView({ behavior: "smooth", block: "start" });
      showToast(`已载入 ${lab.code} ${lab.shortName || ""}`);
    }
    updateInspectorUI(); syncAskButtons();
  }

  function initWorkbench() {
    const glCanvas = $("#cadWebGL"), hudCanvas = $("#cadHud");
    if (!glCanvas || !hudCanvas || typeof window.WebGLCADWorkbench !== "function") return;
    workbench = new window.WebGLCADWorkbench(glCanvas, hudCanvas, {
      theme: "dark",
      initialModel: "lab-01",
      onPartSelect: (partId) => {
        activePartId = partId; activeAskMode = "desc";
        updateInspectorUI(); syncAskButtons();
        setAiOpen(true); // Picking a 3D part opens the AI inspector cleanly
      },
      onTelemetry: (t) => {
        if ($("#telRot")) $("#telRot").textContent = `${t.rotX}°/${t.rotY}°`;
        if ($("#telScan")) $("#telScan").textContent = `${t.scanMm}mm`;
        if ($("#telFps")) $("#telFps").textContent = `${t.fps} FPS`;
      }
    });
    $("#explodeSlider")?.addEventListener("input", (e) => setExplodeUI(Number(e.target.value)));
    $$("[data-render-mode]").forEach(btn => btn.addEventListener("click", () => {
      $$("[data-render-mode]").forEach(b => b.classList.toggle("is-active", b === btn));
      workbench.setMode(btn.getAttribute("data-render-mode"));
    }));
    const autoBtn = $("#camAutoBtn");
    autoBtn?.addEventListener("click", () => {
      const next = !autoBtn.classList.contains("is-active");
      autoBtn.classList.toggle("is-active", next);
      workbench.setAutoOrbit(next);
    });
    $("#camZoomIn")?.addEventListener("click", () => workbench.zoomBy(0.14));
    $("#camZoomOut")?.addEventListener("click", () => workbench.zoomBy(-0.14));
    $("#camReset")?.addEventListener("click", () => workbench.resetView());
    $("#aiPillToggle")?.addEventListener("click", () => setAiOpen(!aiOpen));
    $("#aiCloseMini")?.addEventListener("click", () => setAiOpen(false));
    $$("[data-ask-mode]").forEach(btn => btn.addEventListener("click", () => {
      const m = btn.getAttribute("data-ask-mode");
      activeAskMode = activeAskMode === m ? "desc" : m;
      syncAskButtons(); updateInspectorUI();
    }));
    setExplodeUI(40);
    setAiOpen(false);
  }

  /* ---------- Drawers & Modals ---------- */
  function openModal(id) { const el = document.getElementById(id); if (!el) return; el.classList.add("is-open"); el.setAttribute("aria-hidden", "false"); }
  function closeModal(id) { const el = document.getElementById(id); if (!el) return; el.classList.remove("is-open"); el.setAttribute("aria-hidden", "true"); }

  function openLabDrawer(labId) {
    const m = getEnabledLabs().find(l => l.id === labId); if (!m) return;
    drawerLabId = m.id;
    $("#drawerCode").textContent = `${m.code} // ${m.sector}`;
    $("#drawerTitle").textContent = m.name;
    $("#drawerSummary").textContent = m.summary;
    $("#drawerSpecs").innerHTML = `
      <div class="drawer-spec-box"><span>PARTS</span><strong>${esc(m.specs?.partsCount || "—")}</strong></div>
      <div class="drawer-spec-box"><span>PIPELINE</span><strong>${esc(m.specs?.delivery || "—")}</strong></div>
      <div class="drawer-spec-box"><span>PAYLOAD</span><strong>${esc(m.specs?.loadTarget || "—")}</strong></div>
      <div class="drawer-spec-box"><span>CYCLE</span><strong>${esc(m.specs?.cycle || "—")}</strong></div>
    `;
    $("#drawerParts").innerHTML = (m.parts || []).map(p => `
      <div class="drawer-part-item">
        <span class="mono" style="color:var(--accent);font-weight:700;">${esc(p.id)}</span>
        <div><div style="font-weight:600;color:var(--ink);">${esc(p.name)}</div><div class="mono" style="font-size:11.5px;color:var(--ink-faint);margin-top:2px;">${esc(p.material)}</div></div>
      </div>
    `).join("");
    $("#drawerBackdrop").classList.add("is-open");
    $("#specDrawer").classList.add("is-open");
    $("#specDrawer").setAttribute("aria-hidden", "false");
  }

  function closeAllDrawers() {
    $("#drawerBackdrop")?.classList.remove("is-open");
    $("#specDrawer")?.classList.remove("is-open");
    $("#specDrawer")?.setAttribute("aria-hidden", "true");
    $("#mobileDrawer")?.classList.remove("is-open");
    $("#mobileDrawer")?.setAttribute("aria-hidden", "true");
  }

  /* ---------- Spotlight Hover & Scroll Telemetry ---------- */
  function bindSpotlights() {
    $$(".spotlight-card").forEach(card => {
      card.onmousemove = (e) => {
        const r = card.getBoundingClientRect();
        card.style.setProperty("--mx", `${e.clientX - r.left}px`);
        card.style.setProperty("--my", `${e.clientY - r.top}px`);
      };
    });
  }

  function updateScrollSpy() {
    const prog = $("#scrollProgress");
    const docH = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    if (prog) prog.style.width = `${Math.min(100, Math.max(0, (window.scrollY / docH) * 100))}%`;

    const spyY = window.scrollY + 140;
    let current = "workbench";
    ["workbench", "xianglook", "solutions", "labs", "workflow", "contact"].forEach(id => {
      const el = document.getElementById(id);
      if (el && !el.classList.contains("is-hidden") && el.offsetTop <= spyY) current = id;
    });
    $$(".nav-link[data-nav-target]").forEach(a => {
      a.classList.toggle("is-current", a.getAttribute("data-nav-target") === current);
    });
  }

  /* ---------- Boot ---------- */
  document.addEventListener("DOMContentLoaded", async () => {
    const loaded = await window.XGStore.loadSiteData();
    initWorkbench();
    renderSite(loaded.data, false);

    // Show subtle draft banner only when NOT inside admin iframe
    const inIframe = window.self !== window.top;
    if (loaded.source === "draft" && !inIframe) {
      $("#draftBanner")?.classList.add("is-visible");
    }

    $("#exitDraftBtn")?.addEventListener("click", () => {
      window.XGStore.clearDraft();
      location.search = "";
    });
    $("#copyEmailBtn")?.addEventListener("click", () => copyText(SITE_DATA?.site?.email || "contact@xianggou.studio", "已复制邮箱地址"));
    $("#modalCopyEmailBtn")?.addEventListener("click", () => copyText(SITE_DATA?.site?.email || "contact@xianggou.studio", "已复制预约邮箱地址"));
    $("#openWechatBtn")?.addEventListener("click", () => openModal("wechatModal"));
    $("#mobileMenuBtn")?.addEventListener("click", () => {
      $("#drawerBackdrop")?.classList.add("is-open");
      $("#mobileDrawer")?.classList.add("is-open");
      $("#mobileDrawer")?.setAttribute("aria-hidden", "false");
    });
    $("#mobileDrawerClose")?.addEventListener("click", closeAllDrawers);
    $("#specDrawerClose")?.addEventListener("click", closeAllDrawers);
    $("#drawerBackdrop")?.addEventListener("click", closeAllDrawers);
    $("#drawerLoadWorkbenchBtn")?.addEventListener("click", () => {
      if (!drawerLabId) return;
      const target = drawerLabId;
      closeAllDrawers();
      loadLabIntoWorkbench(target, false);
    });
    $$("[data-close-modal]").forEach(btn => btn.addEventListener("click", () => closeModal(btn.getAttribute("data-close-modal"))));
    $$(".modal-backdrop").forEach(bd => bd.addEventListener("click", (e) => {
      if (e.target === bd) { bd.classList.remove("is-open"); bd.setAttribute("aria-hidden", "true"); }
    }));

    // Live CMS iframe sync
    window.addEventListener("message", (e) => {
      if (e.data && e.data.type === "XG_CMS_PREVIEW" && e.data.payload) {
        renderSite(window.XGStore.deepMerge(window.XGStore.getDefault(), e.data.payload), true);
      }
    });

    // Keyboard shortcuts: Escape closes modals/drawers, Alt+Shift+C opens CMS
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        closeAllDrawers();
        $$(".modal-backdrop.is-open").forEach(m => { m.classList.remove("is-open"); m.setAttribute("aria-hidden", "true"); });
      }
      if (e.altKey && e.shiftKey && (e.key === "C" || e.key === "c")) {
        if (typeof window.__XG_OPEN_INLINE_CMS === "function") {
          window.__XG_OPEN_INLINE_CMS();
        } else {
          window.location.href = "admin.html";
        }
      }
    });

    window.addEventListener("scroll", updateScrollSpy, { passive: true });
    updateScrollSpy();

    // Expose hook for inline CMS inside standalone preview artifact
    window.__XG_RENDER_DATA = (nextData) => renderSite(nextData, true);
    window.__XG_GET_DATA = () => SITE_DATA;
  });
})();
