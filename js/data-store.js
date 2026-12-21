/**
 * XG LABS v2.1 // Data Store & GitHub Pages Publisher
 * Handles:
 *   1. Loading priority: ?preview=draft / localStorage draft -> data/site-data.json -> DEFAULT_SITE_DATA
 *   2. Deep merge safety so partial/older JSON never breaks rendering
 *   3. Local draft persistence, JSON export/import, client-side image compression
 *   4. One-click GitHub Contents API publish to jason-xu6/jason-xu6.github.io
 */
(function (global) {
  "use strict";

  const DRAFT_KEY = "xg_cms_draft_v21";
  const GH_KEY = "xg_cms_github_v21";

  function deepClone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function deepMerge(base, override) {
    if (!override || typeof override !== "object") return deepClone(base);
    if (Array.isArray(base)) {
      return Array.isArray(override) ? deepClone(override) : deepClone(base);
    }
    const out = deepClone(base);
    for (const k of Object.keys(override)) {
      if (Array.isArray(override[k])) {
        out[k] = deepClone(override[k]);
      } else if (override[k] && typeof override[k] === "object" && base[k] && typeof base[k] === "object") {
        out[k] = deepMerge(base[k], override[k]);
      } else if (override[k] !== undefined) {
        out[k] = override[k];
      }
    }
    return out;
  }

  function getDefault() {
    return deepClone(global.DEFAULT_SITE_DATA || {});
  }

  function readDraft() {
    try {
      const raw = global.localStorage.getItem(DRAFT_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      return deepMerge(getDefault(), parsed);
    } catch (_) {
      return null;
    }
  }

  function saveDraft(data) {
    const clean = deepMerge(getDefault(), data);
    try {
      global.localStorage.setItem(DRAFT_KEY, JSON.stringify(clean));
    } catch (err) {
      throw new Error("本地存储空间不足（可能上传了过大图片），建议压缩或使用图片 URL。");
    }
    return clean;
  }

  function clearDraft() {
    try { global.localStorage.removeItem(DRAFT_KEY); } catch (_) {}
  }

  function hasDraft() {
    try { return !!global.localStorage.getItem(DRAFT_KEY); } catch (_) { return false; }
  }

  async function loadSiteData() {
    const params = new URLSearchParams(global.location.search || "");
    const forceDraft = params.get("preview") === "draft";
    const draft = readDraft();
    if (forceDraft && draft) return { data: draft, source: "draft" };
    if (draft && !params.has("live")) return { data: draft, source: "draft" };

    if (global.location.protocol !== "file:") {
      try {
        const res = await fetch("data/site-data.json?v=" + Date.now(), { cache: "no-store" });
        if (res.ok) {
          const json = await res.json();
          return { data: deepMerge(getDefault(), json), source: "remote" };
        }
      } catch (_) {}
    }
    return { data: getDefault(), source: "default" };
  }

  function exportJSON(data, filename) {
    const json = JSON.stringify(data, null, 2);
    const blob = new Blob([json], { type: "application/json;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename || "site-data.json";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    return json;
  }

  function compressImageFile(file, maxWidth, quality) {
    return new Promise((resolve, reject) => {
      if (!file || !file.type.startsWith("image/")) {
        reject(new Error("请选择有效的图片文件"));
        return;
      }
      const reader = new FileReader();
      reader.onerror = () => reject(new Error("读取图片失败"));
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => reject(new Error("图片解码失败"));
        img.onload = () => {
          const mw = maxWidth || 880;
          const scale = img.width > mw ? mw / img.width : 1;
          const w = Math.max(1, Math.round(img.width * scale));
          const h = Math.max(1, Math.round(img.height * scale));
          const c = document.createElement("canvas");
          c.width = w; c.height = h;
          const ctx = c.getContext("2d");
          ctx.drawImage(img, 0, 0, w, h);
          let out = c.toDataURL("image/webp", quality || 0.8);
          if (!out.startsWith("data:image/webp")) {
            out = c.toDataURL("image/jpeg", quality || 0.82);
          }
          resolve(out);
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  function readGitHubPrefs() {
    try {
      return JSON.parse(global.localStorage.getItem(GH_KEY) || "{}");
    } catch (_) {
      return {};
    }
  }

  function saveGitHubPrefs(prefs) {
    try {
      global.localStorage.setItem(GH_KEY, JSON.stringify({
        repo: prefs.repo || "",
        branch: prefs.branch || "main",
        path: prefs.path || "data/site-data.json",
        token: prefs.token || ""
      }));
    } catch (_) {}
  }

  function utf8ToBase64(str) {
    const bytes = new TextEncoder().encode(str);
    let bin = "";
    for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return btoa(bin);
  }

  async function publishToGitHub({ token, repo, branch, path, data, message }) {
    const cleanRepo = String(repo || "").trim().replace(/^https?:\/\/github\.com\//i, "").replace(/\.git$/i, "").replace(/^\/+|\/+$/g, "");
    const cleanBranch = String(branch || "main").trim();
    const cleanPath = String(path || "data/site-data.json").trim().replace(/^\/+/, "");
    if (!token || !cleanRepo) throw new Error("请填写 GitHub 仓库名（owner/repo）与 Personal Access Token");

    const apiBase = `https://api.github.com/repos/${cleanRepo}/contents/${cleanPath}`;
    const headers = {
      "Authorization": `Bearer ${token}`,
      "Accept": "application/vnd.github+json",
      "Content-Type": "application/json"
    };

    let sha = undefined;
    const getRes = await fetch(`${apiBase}?ref=${encodeURIComponent(cleanBranch)}`, { headers });
    if (getRes.ok) {
      const meta = await getRes.json();
      sha = meta.sha;
    } else if (getRes.status !== 404) {
      const errTxt = await getRes.text();
      throw new Error(`读取仓库文件失败 (${getRes.status}): ${errTxt.slice(0, 160)}`);
    }

    const jsonStr = JSON.stringify(data, null, 2) + "\n";
    const body = {
      message: message || "chore(cms): update data/site-data.json via XG LABS Visual CMS",
      content: utf8ToBase64(jsonStr),
      branch: cleanBranch
    };
    if (sha) body.sha = sha;

    const putRes = await fetch(apiBase, {
      method: "PUT",
      headers,
      body: JSON.stringify(body)
    });
    const out = await putRes.json().catch(() => ({}));
    if (!putRes.ok) {
      throw new Error(`推送失败 (${putRes.status}): ${out.message || "请检查 Token 权限（需 contents:write 或 repo）"}`);
    }
    return {
      commitUrl: out.commit?.html_url || `https://github.com/${cleanRepo}`,
      commitSha: (out.commit?.sha || "").slice(0, 7)
    };
  }

  global.XGStore = {
    DRAFT_KEY,
    deepClone,
    deepMerge,
    getDefault,
    readDraft,
    saveDraft,
    clearDraft,
    hasDraft,
    loadSiteData,
    exportJSON,
    compressImageFile,
    readGitHubPrefs,
    saveGitHubPrefs,
    publishToGitHub
  };
})(window);
