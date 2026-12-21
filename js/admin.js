/**
 * XG LABS v2.1 // Visual CMS Controller (admin.html)
 * Full CRUD for Brand, Hero, XiangLook, Business Solutions, Labs, Workflow, Briefs,
 * plus live iframe preview sync, JSON export/import, and GitHub Pages publish.
 */
(function () {
  "use strict";

  const Store = window.XGStore;
  let state = null;
  let activeTab = "site";
  let toastTimer = null;
  let saveTimer = null;

  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.from((root || document).querySelectorAll(sel)); }
  function esc(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }
  function toast(msg) {
    const el = $("#cmsToast"); if (!el) return;
    el.textContent = msg; el.classList.add("is-visible");
    clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove("is-visible"), 2200);
  }

  function pushToPreview() {
    const frame = $("#previewFrame");
    if (frame && frame.contentWindow) {
      frame.contentWindow.postMessage({ type: "XG_CMS_PREVIEW", payload: state }, "*");
    }
  }

  function commit(immediate) {
    const badge = $("#saveState");
    if (badge) badge.textContent = "保存中…";
    const run = () => {
      try {
        Store.saveDraft(state);
        if (badge) badge.textContent = "已同步本地草稿";
        pushToPreview();
      } catch (err) {
        if (badge) badge.textContent = "保存失败";
        toast(err.message);
      }
    };
    clearTimeout(saveTimer);
    if (immediate) run(); else saveTimer = setTimeout(run, 180);
  }

  function moveItem(arr, idx, dir) {
    const target = idx + dir;
    if (target < 0 || target >= arr.length) return;
    const tmp = arr[idx]; arr[idx] = arr[target]; arr[target] = tmp;
    commit(true); renderPane();
  }

  function renderPane() {
    const pane = $("#cmsPane"); if (!pane || !state) return;
    if (activeTab === "site") renderSiteTab(pane);
    else if (activeTab === "hero") renderHeroTab(pane);
    else if (activeTab === "xianglook") renderXiangLookTab(pane);
    else if (activeTab === "solutions") renderSolutionsTab(pane);
    else if (activeTab === "labs") renderLabsTab(pane);
    else if (activeTab === "flow") renderFlowTab(pane);
    else if (activeTab === "publish") renderPublishTab(pane);
  }

  function bindValue(el, getter, setter) {
    el.value = getter() ?? "";
    el.addEventListener("input", () => { setter(el.value); commit(false); });
  }

  /* ---------- Tab 01: Global & Sections ---------- */
  function renderSiteTab(pane) {
    const s = state.site;
    const secs = state.sections;
    const secKeys = [
      ["hero", "01 首屏"], ["xianglook", "02 XiangLook"], ["solutions", "03 业务定制"],
      ["labs", "04 实验样板"], ["workflow", "05 交付流程"], ["contact", "06 商务对接"]
    ];
    pane.innerHTML = `
      <div class="pane-head"><h2>01 全局品牌与版块开关</h2></div>
      <div class="card-block">
        <div class="field-row">
          <div class="field"><label>品牌名</label><input type="text" data-k="brandName" value="${esc(s.brandName)}" /></div>
          <div class="field"><label>副标题 / 域名</label><input type="text" data-k="brandSub" value="${esc(s.brandSub)}" /></div>
        </div>
        <div class="field"><label>站点标语</label><input type="text" data-k="tagline" value="${esc(s.tagline)}" /></div>
        <div class="field-row">
          <div class="field"><label>商务邮箱</label><input type="email" data-k="email" value="${esc(s.email)}" /></div>
          <div class="field"><label>版本角标</label><input type="text" data-k="version" value="${esc(s.version)}" /></div>
        </div>
        <div class="field">
          <label>英文字体气质</label>
          <select id="selFontPreset">
            <option value="engineering" ${s.fontPreset !== "mecha" ? "selected" : ""}>A · Space Grotesk（精密高端工程风）</option>
            <option value="mecha" ${s.fontPreset === "mecha" ? "selected" : ""}>B · Chakra Petch（棱角科幻机甲风）</option>
          </select>
        </div>
      </div>

      <div class="card-block">
        <div class="card-head"><span class="card-title-sm">XIANG-LOOK 上线开关</span></div>
        <label class="toggle-line">
          <span>XiangLook 已正式开放（关闭则弹内测预约）</span>
          <input type="checkbox" id="chkXlLive" ${s.xianglookLive ? "checked" : ""} />
        </label>
        <div class="field"><label>产品官网地址</label><input type="url" data-k="xianglookUrl" value="${esc(s.xianglookUrl)}" /></div>
        <div class="field"><label>备案期弹窗说明</label><textarea data-k="filingNote">${esc(s.filingNote)}</textarea></div>
        <div class="field">
          <label>微信二维码图片（可选上传）</label>
          <div class="upload-row">
            ${s.wechatQrDataUrl ? `<img class="upload-thumb" src="${s.wechatQrDataUrl}" alt="QR" />` : ""}
            <label class="file-label">上传二维码<input type="file" id="qrUpload" accept="image/*" /></label>
            ${s.wechatQrDataUrl ? `<button type="button" class="mini-btn danger" id="btnClearQr">清除</button>` : ""}
          </div>
        </div>
      </div>

      <div class="card-block">
        <div class="card-head"><span class="card-title-sm">导航与板块显隐控制</span></div>
        ${secKeys.map(([k, lbl]) => `
          <div class="toggle-line">
            <span style="min-width:96px;font-weight:600;">${lbl}</span>
            <input type="text" data-sec-nav="${k}" value="${esc(secs[k]?.navLabel || lbl)}" style="flex:1;padding:5px 8px;background:#060911;border:1px solid rgba(255,255,255,0.12);color:#F4F7FB;border-radius:2px;font-size:12px;" />
            <input type="checkbox" data-sec-en="${k}" ${secs[k]?.enabled !== false ? "checked" : ""} title="显示/隐藏板块" />
          </div>
        `).join("")}
      </div>
    `;
    $$("[data-k]", pane).forEach(el => el.addEventListener("input", () => { s[el.dataset.k] = el.value; commit(false); }));
    $("#selFontPreset").addEventListener("change", (e) => { s.fontPreset = e.target.value; commit(true); });
    $("#chkXlLive").addEventListener("change", (e) => { s.xianglookLive = e.target.checked; commit(true); });
    $$("[data-sec-nav]", pane).forEach(el => el.addEventListener("input", () => {
      const k = el.dataset.secNav; if (!secs[k]) secs[k] = {}; secs[k].navLabel = el.value; commit(false);
    }));
    $$("[data-sec-en]", pane).forEach(el => el.addEventListener("change", () => {
      const k = el.dataset.secEn; if (!secs[k]) secs[k] = {}; secs[k].enabled = el.checked; commit(true);
    }));
    $("#qrUpload")?.addEventListener("change", async (e) => {
      const f = e.target.files?.[0]; if (!f) return;
      try { s.wechatQrDataUrl = await Store.compressImageFile(f, 420, 0.85); commit(true); renderPane(); toast("二维码已上传"); }
      catch (err) { toast(err.message); }
    });
    $("#btnClearQr")?.addEventListener("click", () => { s.wechatQrDataUrl = ""; commit(true); renderPane(); });
  }

  /* ---------- Tab 02: Hero ---------- */
  function renderHeroTab(pane) {
    const h = state.hero;
    pane.innerHTML = `
      <div class="pane-head"><h2>02 首屏主视觉</h2></div>
      <div class="card-block">
        <div class="field"><label>顶栏索引文案</label><input type="text" data-h="eyebrow" value="${esc(h.eyebrow)}" /></div>
        <div class="field"><label>主标题 · 第一行（轻字重银白）</label><input type="text" data-h="titleLine1" value="${esc(h.titleLine1)}" /></div>
        <div class="field"><label>主标题 · 第二行（加粗纯白锚点）</label><input type="text" data-h="titleLine2" value="${esc(h.titleLine2)}" /></div>
        <div class="field"><label>首屏简介</label><textarea data-h="lead">${esc(h.lead)}</textarea></div>
        <div class="field-row">
          <div class="field"><label>主按钮文案</label><input type="text" data-h="primaryCta" value="${esc(h.primaryCta)}" /></div>
          <div class="field"><label>次按钮文案</label><input type="text" data-h="secondaryCta" value="${esc(h.secondaryCta)}" /></div>
        </div>
      </div>

      <div class="card-block">
        <div class="card-head">
          <span class="card-title-sm">关键数据指标（大字展示）</span>
          <button type="button" class="mini-btn" id="btnAddMetric">+ 新增</button>
        </div>
        ${(h.metrics || []).map((m, i) => `
          <div class="field-row" style="align-items:center;">
            <input type="text" data-mv="${i}" value="${esc(m.value)}" placeholder="数值如 60 FPS" style="padding:7px 9px;background:#060911;border:1px solid rgba(255,255,255,0.12);color:#F4F7FB;border-radius:2px;" />
            <div style="display:flex;gap:4px;">
              <input type="text" data-ml="${i}" value="${esc(m.label)}" placeholder="英文注释" style="flex:1;padding:7px 9px;background:#060911;border:1px solid rgba(255,255,255,0.12);color:#F4F7FB;border-radius:2px;" />
              <button type="button" class="mini-btn danger" data-md="${i}">删</button>
            </div>
          </div>
        `).join("")}
      </div>
    `;
    $$("[data-h]", pane).forEach(el => el.addEventListener("input", () => { h[el.dataset.h] = el.value; commit(false); }));
    $$("[data-mv]", pane).forEach(el => el.addEventListener("input", () => { h.metrics[el.dataset.mv].value = el.value; commit(false); }));
    $$("[data-ml]", pane).forEach(el => el.addEventListener("input", () => { h.metrics[el.dataset.ml].label = el.value; commit(false); }));
    $$("[data-md]", pane).forEach(el => el.addEventListener("click", () => { h.metrics.splice(Number(el.dataset.md), 1); commit(true); renderPane(); }));
    $("#btnAddMetric").addEventListener("click", () => { h.metrics.push({ value: "24H", label: "ONLINE RESPONSE" }); commit(true); renderPane(); });
  }

  /* ---------- Tab 03: XiangLook ---------- */
  function renderXiangLookTab(pane) {
    const xl = state.xianglook;
    const sec = state.sections.xianglook;
    pane.innerHTML = `
      <div class="pane-head"><h2>03 XiangLook 旗舰产品</h2></div>
      <div class="card-block">
        <div class="field"><label>板块大标题</label><input type="text" id="xlSecTitle" value="${esc(sec.title)}" /></div>
        <div class="field"><label>板块副标题</label><input type="text" id="xlSecDesc" value="${esc(sec.desc)}" /></div>
        <div class="field"><label>产品核心主张</label><textarea id="xlLeadInp">${esc(xl.lead)}</textarea></div>
        <div class="field">
          <label>封面大图（URL 或本地上传压缩）</label>
          <div class="upload-row">
            ${xl.image ? `<img class="upload-thumb" src="${esc(xl.image)}" alt="cover" />` : ""}
            <input type="text" id="xlImgUrl" value="${esc(xl.image)}" style="flex:1;padding:7px 9px;background:#060911;border:1px solid rgba(255,255,255,0.12);color:#F4F7FB;border-radius:2px;font-size:12px;" />
            <label class="file-label">上传<input type="file" id="xlImgUpload" accept="image/*" /></label>
          </div>
        </div>
        <div class="field"><label>画面左下角标</label><input type="text" id="xlBadgeInp" value="${esc(xl.imageBadge)}" /></div>
      </div>

      <div class="card-block">
        <div class="card-head">
          <span class="card-title-sm">右侧特性规格行</span>
          <button type="button" class="mini-btn" id="btnAddSpec">+ 新增</button>
        </div>
        ${(xl.specs || []).map((sp, i) => `
          <div style="display:flex;flex-direction:column;gap:5px;padding-bottom:8px;border-bottom:1px solid rgba(255,255,255,0.06);">
            <div style="display:flex;gap:6px;">
              <input type="text" data-sk="${i}" value="${esc(sp.key)}" style="width:120px;padding:6px 8px;background:#060911;border:1px solid rgba(255,255,255,0.12);color:#00D4FF;border-radius:2px;font-size:12px;" />
              <button type="button" class="mini-btn danger" data-sd="${i}" style="margin-left:auto;">删除</button>
            </div>
            <input type="text" data-sv="${i}" value="${esc(sp.value)}" style="width:100%;padding:6px 8px;background:#060911;border:1px solid rgba(255,255,255,0.12);color:#F4F7FB;border-radius:2px;font-size:12.5px;" />
          </div>
        `).join("")}
      </div>
    `;
    bindValue($("#xlSecTitle"), () => sec.title, v => sec.title = v);
    bindValue($("#xlSecDesc"), () => sec.desc, v => sec.desc = v);
    bindValue($("#xlLeadInp"), () => xl.lead, v => xl.lead = v);
    bindValue($("#xlImgUrl"), () => xl.image, v => xl.image = v);
    bindValue($("#xlBadgeInp"), () => xl.imageBadge, v => xl.imageBadge = v);
    $("#xlImgUpload").addEventListener("change", async (e) => {
      const f = e.target.files?.[0]; if (!f) return;
      try { xl.image = await Store.compressImageFile(f, 960, 0.8); commit(true); renderPane(); toast("封面已更新"); }
      catch (err) { toast(err.message); }
    });
    $$("[data-sk]", pane).forEach(el => el.addEventListener("input", () => { xl.specs[el.dataset.sk].key = el.value; commit(false); }));
    $$("[data-sv]", pane).forEach(el => el.addEventListener("input", () => { xl.specs[el.dataset.sv].value = el.value; commit(false); }));
    $$("[data-sd]", pane).forEach(el => el.addEventListener("click", () => { xl.specs.splice(Number(el.dataset.sd), 1); commit(true); renderPane(); }));
    $("#btnAddSpec").addEventListener("click", () => { xl.specs.push({ key: "04 新增特性", value: "请填写特性描述…" }); commit(true); renderPane(); });
  }

  /* ---------- Tab 04: Business Solutions (Full CRUD!) ---------- */
  function renderSolutionsTab(pane) {
    const sols = state.solutions;
    const sec = state.sections.solutions;
    pane.innerHTML = `
      <div class="pane-head">
        <h2>04 业务定制模块 (${sols.length})</h2>
        <button type="button" class="btn btn-sm btn-cyan" id="btnAddSol">+ 新增业务模块</button>
      </div>
      <p class="pane-hint">明天新增任何业务线（如文旅展馆、能源电力、汽车培训），直接点右上角「新增业务模块」即可自动重排为对称网格。</p>
      <div class="card-block">
        <div class="field"><label>板块大标题</label><input type="text" id="solSecTitle" value="${esc(sec.title)}" /></div>
        <div class="field"><label>板块副标题</label><input type="text" id="solSecDesc" value="${esc(sec.desc)}" /></div>
      </div>

      ${sols.map((s, i) => `
        <div class="card-block">
          <div class="card-head">
            <span class="card-title-sm">${esc(s.code)} ${s.enabled === false ? "(已隐藏)" : ""}</span>
            <div class="card-actions">
              <button type="button" class="mini-btn" data-sup="${i}" title="上移">↑</button>
              <button type="button" class="mini-btn" data-sdn="${i}" title="下移">↓</button>
              <button type="button" class="mini-btn" data-stog="${i}">${s.enabled === false ? "显示" : "隐藏"}</button>
              <button type="button" class="mini-btn danger" data-sdel="${i}">删除</button>
            </div>
          </div>
          <div class="field-row">
            <div class="field"><label>编号</label><input type="text" data-sf="code" data-si="${i}" value="${esc(s.code)}" /></div>
            <div class="field"><label>英文标签</label><input type="text" data-sf="sector" data-si="${i}" value="${esc(s.sector)}" /></div>
          </div>
          <div class="field"><label>业务标题</label><input type="text" data-sf="title" data-si="${i}" value="${esc(s.title)}" /></div>
          <div class="field"><label>详细介绍</label><textarea data-sf="body" data-si="${i}">${esc(s.body)}</textarea></div>
          <div class="field-row">
            <div class="field"><label>交付形态</label><input type="text" data-sf="deliverables" data-si="${i}" value="${esc(s.deliverables)}" /></div>
            <div class="field"><label>典型周期</label><input type="text" data-sf="cycle" data-si="${i}" value="${esc(s.cycle)}" /></div>
          </div>
          <div class="field">
            <label>封面图（上传或留空用科技占位底板）</label>
            <div class="upload-row">
              ${s.image ? `<img class="upload-thumb" src="${esc(s.image)}" alt="" />` : ""}
              <input type="text" data-sf="image" data-si="${i}" value="${esc(s.image || "")}" placeholder="assets/... 或 https://..." style="flex:1;padding:6px 8px;background:#060911;border:1px solid rgba(255,255,255,0.12);color:#F4F7FB;border-radius:2px;font-size:12px;" />
              <label class="file-label">上传<input type="file" data-simg="${i}" accept="image/*" /></label>
            </div>
          </div>
        </div>
      `).join("")}
    `;

    bindValue($("#solSecTitle"), () => sec.title, v => sec.title = v);
    bindValue($("#solSecDesc"), () => sec.desc, v => sec.desc = v);
    $("#btnAddSol").addEventListener("click", () => {
      const nextNum = String(sols.length + 1).padStart(2, "0");
      sols.push({
        id: "sol-" + Date.now(),
        code: "MOD." + nextNum,
        sector: "NEW VERTICAL // 3D",
        title: "MOD." + nextNum + " 新业务 3D 交互方案",
        image: "",
        imageAlt: "新业务 3D 模块",
        body: "在此填写新业务的痛点解决方式、核心交互能力与适用客户群体。",
        deliverables: "WebGL / H5 / 定制交付",
        cycle: "2–4 周",
        enabled: true
      });
      commit(true); renderPane(); toast("已新增业务模块，右侧已自动重排");
    });
    $$("[data-sf]", pane).forEach(el => el.addEventListener("input", () => {
      sols[Number(el.dataset.si)][el.dataset.sf] = el.value; commit(false);
    }));
    $$("[data-simg]", pane).forEach(el => el.addEventListener("change", async (e) => {
      const f = e.target.files?.[0]; if (!f) return;
      try {
        sols[Number(el.dataset.simg)].image = await Store.compressImageFile(f, 800, 0.8);
        commit(true); renderPane(); toast("业务封面已上传");
      } catch (err) { toast(err.message); }
    }));
    $$("[data-sup]", pane).forEach(el => el.addEventListener("click", () => moveItem(sols, Number(el.dataset.sup), -1)));
    $$("[data-sdn]", pane).forEach(el => el.addEventListener("click", () => moveItem(sols, Number(el.dataset.sdn), 1)));
    $$("[data-stog]", pane).forEach(el => el.addEventListener("click", () => {
      const item = sols[Number(el.dataset.stog)]; item.enabled = item.enabled === false; commit(true); renderPane();
    }));
    $$("[data-sdel]", pane).forEach(el => el.addEventListener("click", () => {
      sols.splice(Number(el.dataset.sdel), 1); commit(true); renderPane(); toast("已删除业务模块");
    }));
  }

  /* ---------- Tab 05: Labs ---------- */
  function renderLabsTab(pane) {
    const labs = state.labs;
    pane.innerHTML = `
      <div class="pane-head">
        <h2>05 实验样板 (${labs.length})</h2>
        <button type="button" class="btn btn-sm btn-cyan" id="btnAddLab">+ 新增样板</button>
      </div>
      ${labs.map((m, i) => `
        <div class="card-block">
          <div class="card-head">
            <span class="card-title-sm">${esc(m.code)} · ${esc(m.shortName)}</span>
            <div class="card-actions">
              <button type="button" class="mini-btn" data-lup="${i}">↑</button>
              <button type="button" class="mini-btn" data-ldn="${i}">↓</button>
              <button type="button" class="mini-btn danger" data-ldel="${i}">删除</button>
            </div>
          </div>
          <div class="field-row">
            <div class="field"><label>编号</label><input type="text" data-lf="code" data-li="${i}" value="${esc(m.code)}" /></div>
            <div class="field"><label>简称（底栏）</label><input type="text" data-lf="shortName" data-li="${i}" value="${esc(m.shortName)}" /></div>
          </div>
          <div class="field"><label>完整名称</label><input type="text" data-lf="name" data-li="${i}" value="${esc(m.name)}" /></div>
          <div class="field-row">
            <div class="field"><label>行业分类</label><input type="text" data-lf="sector" data-li="${i}" value="${esc(m.sector)}" /></div>
            <div class="field"><label>状态角标</label><input type="text" data-lf="status" data-li="${i}" value="${esc(m.status)}" /></div>
          </div>
          <div class="field-row">
            <div class="field">
              <label>绑定 WebGL 模型</label>
              <select data-lsel="webglModelId" data-li="${i}">
                ${["lab-01","lab-02","lab-03","lab-04"].map(id => `<option value="${id}" ${m.webglModelId === id ? "selected" : ""}>${id}</option>`).join("")}
              </select>
            </div>
            <div class="field">
              <label>蓝图图标</label>
              <select data-lsel="schematic" data-li="${i}">
                ${["gear","vessel","conic","bio"].map(k => `<option value="${k}" ${m.schematic === k ? "selected" : ""}>${k}</option>`).join("")}
              </select>
            </div>
          </div>
          <div class="field"><label>样板摘要</label><textarea data-lf="summary" data-li="${i}">${esc(m.summary)}</textarea></div>
        </div>
      `).join("")}
    `;
    $("#btnAddLab").addEventListener("click", () => {
      const n = String(labs.length + 1).padStart(2, "0");
      labs.push({
        id: "lab-" + Date.now(), code: "LAB-" + n, webglModelId: "lab-01",
        name: "新实验样板 " + n, shortName: "样板" + n, sector: "新行业",
        status: "R&D PREVIEW", statusType: "rnd", schematic: "gear",
        tags: ["3D 交互", "WebGL"], summary: "在此填写样板核心交互说明与适用场景。",
        specs: { partsCount: "06 PARTS", delivery: "WEBGL", loadTarget: "< 2.0 MB", cycle: "2–4 周" },
        enabled: true,
        parts: [{ id: "P-01", name: "核心组件", material: "待填参数", desc: "支持在后台编辑或替换真实模型参数。", difficulty: "难点解析占位文案。", examPoint: "考点/业务要点占位文案。" }]
      });
      commit(true); renderPane(); toast("已新增实验样板");
    });
    $$("[data-lf]", pane).forEach(el => el.addEventListener("input", () => { labs[Number(el.dataset.li)][el.dataset.lf] = el.value; commit(false); }));
    $$("[data-lsel]", pane).forEach(el => el.addEventListener("change", () => { labs[Number(el.dataset.li)][el.dataset.lsel] = el.value; commit(true); }));
    $$("[data-lup]", pane).forEach(el => el.addEventListener("click", () => moveItem(labs, Number(el.dataset.lup), -1)));
    $$("[data-ldn]", pane).forEach(el => el.addEventListener("click", () => moveItem(labs, Number(el.dataset.ldn), 1)));
    $$("[data-ldel]", pane).forEach(el => el.addEventListener("click", () => {
      if (labs.length <= 1) { toast("至少保留 1 个实验样板"); return; }
      labs.splice(Number(el.dataset.ldel), 1); commit(true); renderPane();
    }));
  }

  /* ---------- Tab 06: Workflow & Contact Briefs ---------- */
  function renderFlowTab(pane) {
    const wf = state.workflow;
    const bt = state.contact.briefTemplates;
    pane.innerHTML = `
      <div class="pane-head"><h2>06 交付流程与需求模板</h2></div>
      <div class="card-block">
        <div class="card-head">
          <span class="card-title-sm">05 光学进度轨道步骤</span>
          <button type="button" class="mini-btn" id="btnAddWf">+ 步骤</button>
        </div>
        ${wf.map((w, i) => `
          <div style="display:flex;flex-direction:column;gap:6px;padding-bottom:10px;border-bottom:1px solid rgba(255,255,255,0.06);">
            <div class="field-row">
              <input type="text" data-wf="step" data-wi="${i}" value="${esc(w.step)}" placeholder="01" style="padding:6px 8px;background:#060911;border:1px solid rgba(255,255,255,0.12);color:#00D4FF;border-radius:2px;font-size:12px;" />
              <div style="display:flex;gap:4px;">
                <input type="text" data-wf="kpi" data-wi="${i}" value="${esc(w.kpi)}" placeholder="指标如 60 FPS" style="flex:1;padding:6px 8px;background:#060911;border:1px solid rgba(255,255,255,0.12);color:#F4F7FB;border-radius:2px;font-size:12px;" />
                <button type="button" class="mini-btn danger" data-wd="${i}">删</button>
              </div>
            </div>
            <input type="text" data-wf="title" data-wi="${i}" value="${esc(w.title)}" placeholder="步骤标题" style="padding:6px 8px;background:#060911;border:1px solid rgba(255,255,255,0.12);color:#F4F7FB;border-radius:2px;font-size:12.5px;" />
            <textarea data-wf="body" data-wi="${i}" style="padding:6px 8px;background:#060911;border:1px solid rgba(255,255,255,0.12);color:#CBD5E1;border-radius:2px;font-size:12px;min-height:48px;">${esc(w.body)}</textarea>
          </div>
        `).join("")}
      </div>

      <div class="card-block">
        <div class="card-head">
          <span class="card-title-sm">06 快速需求工单模板</span>
          <button type="button" class="mini-btn" id="btnAddBt">+ 新增模板</button>
        </div>
        ${bt.map((b, i) => `
          <div style="display:flex;flex-direction:column;gap:6px;padding-bottom:10px;border-bottom:1px solid rgba(255,255,255,0.06);">
            <div style="display:flex;gap:6px;">
              <input type="text" data-bt="label" data-bi="${i}" value="${esc(b.label)}" style="flex:1;padding:6px 8px;background:#060911;border:1px solid rgba(255,255,255,0.12);color:#F4F7FB;border-radius:2px;font-size:12px;" />
              <button type="button" class="mini-btn danger" data-bd="${i}">删</button>
            </div>
            <textarea data-bt="template" data-bi="${i}" style="padding:6px 8px;background:#060911;border:1px solid rgba(255,255,255,0.12);color:#CBD5E1;border-radius:2px;font-size:12px;min-height:66px;">${esc(b.template)}</textarea>
          </div>
        `).join("")}
      </div>
    `;
    $$("[data-wf]", pane).forEach(el => el.addEventListener("input", () => { wf[Number(el.dataset.wi)][el.dataset.wf] = el.value; commit(false); }));
    $$("[data-wd]", pane).forEach(el => el.addEventListener("click", () => { wf.splice(Number(el.dataset.wd), 1); commit(true); renderPane(); }));
    $("#btnAddWf").addEventListener("click", () => { wf.push({ step: "0" + (wf.length + 1), kpi: "NEW", title: "新增阶段", body: "阶段交付说明。" }); commit(true); renderPane(); });
    $$("[data-bt]", pane).forEach(el => el.addEventListener("input", () => { bt[Number(el.dataset.bi)][el.dataset.bt] = el.value; commit(false); }));
    $$("[data-bd]", pane).forEach(el => el.addEventListener("click", () => { bt.splice(Number(el.dataset.bd), 1); commit(true); renderPane(); }));
    $("#btnAddBt").addEventListener("click", () => { bt.push({ key: "bt-" + Date.now(), label: "新业务咨询", template: "项目类型：新业务 3D 交互定制\n联系方式：（请填写微信 / 电话）" }); commit(true); renderPane(); });
  }

  /* ---------- Tab 07: Export / Import / GitHub Publish ---------- */
  function renderPublishTab(pane) {
    const gh = Store.readGitHubPrefs();
    pane.innerHTML = `
      <div class="pane-head"><h2>07 备份与发布上线</h2></div>
      <div class="card-block">
        <div class="card-head"><span class="card-title-sm">方式一 · 零配置 JSON 导出 / 导入</span></div>
        <p class="pane-hint">所有改动已实时保存到当前浏览器草稿。点击下方下载 <code>site-data.json</code>，覆盖仓库里的 <code>data/site-data.json</code> 并 push 即可永久生效。</p>
        <div class="field-row">
          <button type="button" class="btn btn-cyan" id="btnDownloadJson">下载 site-data.json</button>
          <label class="btn" style="cursor:pointer;">导入 JSON 恢复<input type="file" id="inpImportJson" accept=".json,application/json" style="display:none;" /></label>
        </div>
        <button type="button" class="btn btn-danger btn-sm" id="btnResetDefault">恢复初始默认配置（清空本地草稿）</button>
      </div>

      <div class="card-block">
        <div class="card-head"><span class="card-title-sm">方式二 · 一键直推 GitHub Pages</span></div>
        <p class="pane-hint">Token 仅保存在你自己的浏览器 localStorage，不会上传至任何第三方服务器。建议使用细粒度 Token（仅授权该仓库 Contents: Read & Write）。</p>
        <div class="field"><label>仓库（owner/repo）</label><input type="text" id="ghRepo" value="${esc(gh.repo || state.site.githubRepo || "jason-xu6/jason-xu6.github.io")}" /></div>
        <div class="field-row">
          <div class="field"><label>分支</label><input type="text" id="ghBranch" value="${esc(gh.branch || "main")}" /></div>
          <div class="field"><label>文件路径</label><input type="text" id="ghPath" value="${esc(gh.path || "data/site-data.json")}" /></div>
        </div>
        <div class="field"><label>GitHub Personal Access Token</label><input type="password" id="ghToken" value="${esc(gh.token || "")}" placeholder="ghp_... 或 github_pat_..." /></div>
        <button type="button" class="btn btn-primary btn-block" id="btnGhPublish">一键推送更新到 GitHub ↗</button>
        <div id="ghStatus"></div>
      </div>
    `;

    $("#btnDownloadJson").addEventListener("click", () => { Store.exportJSON(state, "site-data.json"); toast("已下载 site-data.json"); });
    $("#inpImportJson").addEventListener("change", (e) => {
      const f = e.target.files?.[0]; if (!f) return;
      const r = new FileReader();
      r.onload = () => {
        try {
          const parsed = JSON.parse(r.result);
          state = Store.deepMerge(Store.getDefault(), parsed);
          commit(true); renderPane(); toast("JSON 配置已导入");
        } catch (_) { toast("JSON 格式无效"); }
      };
      r.readAsText(f);
    });
    $("#btnResetDefault").addEventListener("click", () => {
      Store.clearDraft();
      state = Store.getDefault();
      pushToPreview();
      renderPane();
      toast("已恢复初始默认配置");
    });
    $("#btnGhPublish").addEventListener("click", async () => {
      const prefs = {
        repo: $("#ghRepo").value.trim(),
        branch: $("#ghBranch").value.trim(),
        path: $("#ghPath").value.trim(),
        token: $("#ghToken").value.trim()
      };
      Store.saveGitHubPrefs(prefs);
      const box = $("#ghStatus");
      box.className = "status-box";
      box.textContent = "正在推送到 GitHub 仓库…";
      try {
        const res = await Store.publishToGitHub({ ...prefs, data: state });
        box.className = "status-box ok";
        box.innerHTML = `发布成功（Commit <code>${esc(res.commitSha)}</code>）！GitHub Pages 通常 30–60 秒后自动刷新。<br /><a href="${esc(res.commitUrl)}" target="_blank" rel="noopener noreferrer" style="text-decoration:underline;">查看提交记录 ↗</a>`;
        toast("已成功推送到 GitHub");
      } catch (err) {
        box.className = "status-box err";
        box.textContent = err.message;
      }
    });
  }

  /* ---------- Boot ---------- */
  document.addEventListener("DOMContentLoaded", async () => {
    const loaded = await Store.loadSiteData();
    state = loaded.data;

    $$("[data-tab]").forEach(btn => btn.addEventListener("click", () => {
      activeTab = btn.dataset.tab;
      $$("[data-tab]").forEach(b => b.classList.toggle("is-active", b === btn));
      renderPane();
    }));

    $$("[data-vp]").forEach(btn => btn.addEventListener("click", () => {
      $$("[data-vp]").forEach(b => b.classList.toggle("is-active", b === btn));
      $("#previewWrap").setAttribute("data-vp", btn.dataset.vp);
    }));

    $("#btnReloadPreview").addEventListener("click", () => {
      const f = $("#previewFrame");
      f.src = "index.html?preview=draft&t=" + Date.now();
    });
    $("#btnExportQuick").addEventListener("click", () => {
      Store.exportJSON(state, "site-data.json");
      toast("已导出 site-data.json");
    });

    $("#previewFrame").addEventListener("load", () => pushToPreview());

    renderPane();
  });
})();
