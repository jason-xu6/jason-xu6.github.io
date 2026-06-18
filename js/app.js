(function(){
  const STORE_KEYS = {
    config:'xg_v05_siteConfig', projects:'xg_v05_projects', columns:'xg_v05_columns', presets:'xg_v05_presets'
  };
  const fallback = window.XG_DATA || {};

  async function getJSON(path, fallbackValue){
    try{
      const res = await fetch(path, {cache:'no-store'});
      if(!res.ok) throw new Error(path);
      return await res.json();
    }catch(e){
      return fallbackValue;
    }
  }
  function readLocal(key, fallbackValue){
    try{ const v = localStorage.getItem(key); return v ? JSON.parse(v) : fallbackValue; }catch(e){ return fallbackValue; }
  }
  function cssVar(name, value){ document.documentElement.style.setProperty(name, value); }
  function escapeHTML(str=''){
    return String(str).replace(/[&<>'"]/g, s => ({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','"':'&quot;'}[s]));
  }

  function applyTheme(config, presets){
    const preset = (presets.presets||[]).find(p=>p.id===config.activePreset);
    const theme = Object.assign({}, preset?.theme || {}, config.theme || {});
    cssVar('--bg', theme.background || '#070A0F');
    cssVar('--surface', theme.surface || '#111722');
    cssVar('--surface2', theme.surface2 || '#171F2B');
    cssVar('--primary', theme.primary || '#F5B642');
    cssVar('--secondary', theme.secondary || '#4FA3FF');
    cssVar('--danger', theme.danger || '#D94A38');
    cssVar('--text', theme.text || '#F2E8D5');
    cssVar('--muted', theme.muted || '#8A8F98');
    cssVar('--radius', (theme.radius || 24) + 'px');
    cssVar('--gridOpacity', theme.gridOpacity ?? 0.22);
    cssVar('--noiseOpacity', theme.noiseOpacity ?? 0.14);
    const interactions = Object.assign({}, preset?.interactions || {}, config.interactions || {});
    document.body.classList.toggle('cursor-crosshair', interactions.cursorStyle === 'crosshair');
    document.body.classList.toggle('cursor-soft-lamp', interactions.cursorStyle === 'soft-lamp');
    document.body.classList.toggle('cursor-dot', interactions.cursorStyle === 'dot');
    cssVar('--motion', interactions.motionIntensity === 'enhanced' ? 1.35 : interactions.motionIntensity === 'light' ? .65 : 1);
    const elephant = config.elephantInteractions || {};
    document.body.classList.toggle('elephant-interactions-on', elephant.enabled !== false);
    document.body.classList.toggle('elephant-cursor-on', elephant.enabled !== false && elephant.cursorEnabled !== false && elephant.cursorMode !== 'off' && elephant.cursorMode !== 'normal-scan');
    document.body.classList.remove('elephant-mode-formal','elephant-mode-fun','elephant-mode-minimal');
    document.body.classList.add('elephant-mode-' + (elephant.mode || 'formal'));
  }

  function bindText(config){
    document.title = config.seo?.title || config.brand?.siteName || document.title;
    const desc = document.querySelector('meta[name="description"]');
    if(desc) desc.content = config.seo?.description || config.brand?.description || '';
    document.querySelectorAll('[data-bind="siteName"]').forEach(el=>el.textContent = config.brand?.siteName || '象构研究所');
    document.querySelectorAll('[data-bind="tagline"]').forEach(el=>el.textContent = config.brand?.tagline || '用影像解构世界');
    document.querySelectorAll('[data-bind="logoText"]').forEach(el=>el.textContent = config.brand?.logoText || '象构');
    document.querySelectorAll('[data-bind="footer"]').forEach(el=>el.textContent = config.brand?.footer || '© 象构研究所');
    const h=config.hero||{};
    setText('heroEyebrow', h.eyebrow);
    setText('heroTitle', h.title);
    setText('heroSubtitle', h.subtitle);
    setText('visualTitle', h.visualTitle);
    setText('visualSubtitle', h.visualSubtitle);
    const primary = document.getElementById('heroPrimary');
    if(primary){ primary.textContent = h.primaryButton || '进入档案库'; primary.href = h.primaryLink || '#projects'; }
    const secondary = document.getElementById('heroSecondary');
    if(secondary){ secondary.textContent = h.secondaryButton || '查看制作流程'; secondary.href = h.secondaryLink || '#process'; }
  }
  function setText(id, text){ const el=document.getElementById(id); if(el && text!==undefined) el.textContent=text; }

  function renderHero(config){
    const stats = document.getElementById('heroStats');
    if(stats){
      stats.innerHTML = (config.hero?.stats||[]).filter(s=>s.enabled!==false).map(s=>`
        <div class="stat-card ${escapeHTML(s.size||'normal')} ${escapeHTML(s.style||'outline')}">
          <b>${escapeHTML(s.title)}</b><small>${escapeHTML(s.subtitle||'')}</small>
        </div>`).join('');
    }
    const labels = document.getElementById('floatingLabels');
    if(labels){
      labels.innerHTML = (config.hero?.floatingLabels||[]).filter(l=>l.enabled!==false).map(l=>`
        <div class="float-label" style="left:${Number(l.x||20)}%;top:${Number(l.y||20)}%">
          <small>${escapeHTML(l.label)}</small><b>${escapeHTML(l.value)}</b>
        </div>`).join('');
    }
  }

  function sectionHead(section){
    return `<div class="section-head reveal"><div><p class="terminal-line"><span class="dot"></span>${escapeHTML(section.id).toUpperCase()}</p><h2>${escapeHTML(section.title)}</h2></div><p>${escapeHTML(section.subtitle||'')}</p></div>`;
  }

  function renderSections(config, projects, columns){
    const root = document.getElementById('sectionsRoot');
    if(!root) return;
    const sections = (config.sections||[]).filter(s=>s.visible!==false).sort((a,b)=>(a.order||0)-(b.order||0));
    root.innerHTML = sections.map(section=>{
      if(section.id==='projects') return renderProjects(section, projects);
      if(section.id==='columns') return renderColumns(section, columns);
      if(section.id==='process') return renderProcess(section, config.processSteps||[]);
      if(section.id==='contact') return renderContact(section, config);
      return '';
    }).join('');
  }
  function renderProjects(section, projects){
    const cards = (projects||[]).filter(p=>p.enabled!==false).map(p=>`
      <a class="archive-card reveal ${escapeHTML(p.size||'normal')} ${escapeHTML(p.style||'archive')}" href="${escapeHTML(p.link||'#')}" data-hover="${escapeHTML(p.hover||'archive-open')}">
        <div class="cover-ghost"></div>
        <div class="archive-top"><span class="archive-code">${escapeHTML(p.code||p.id||'XG-FILE')}</span><span class="archive-status">${escapeHTML(p.status||'档案')}</span></div>
        <div class="archive-title"><h3>${escapeHTML(p.title)}</h3><p>${escapeHTML(p.summary||p.subtitle||'')}</p></div>
        <div class="archive-meta">${(p.tags||[]).map(t=>`<span class="tag">${escapeHTML(t)}</span>`).join('')}</div>
        <span class="open-file">OPEN FILE →</span><span class="elephant-stamp" aria-hidden="true">象构盖章</span><span class="trunk-scan" aria-hidden="true"></span>
      </a>`).join('');
    return `<section class="section" id="projects">${sectionHead(section)}<div class="archive-grid">${cards}</div></section>`;
  }
  function renderColumns(section, columns){
    const cards = (columns||[]).filter(c=>c.enabled!==false).map(c=>`
      <div class="column-card reveal ${escapeHTML(c.size||'normal')}" style="--col-color:${escapeHTML(c.color||'var(--primary)')}">
        <div class="line-art"></div>
        <div class="icon">${escapeHTML(c.icon||'▣')}</div>
        <h3>${escapeHTML(c.title)}</h3>
        <p>${escapeHTML(c.subtitle||'')}</p>
      </div>`).join('');
    return `<section class="section" id="columns">${sectionHead(section)}<div class="columns-grid">${cards}</div></section>`;
  }
  function renderProcess(section, steps){
    const cards = (steps||[]).filter(s=>s.enabled!==false).map(s=>`
      <div class="process-card reveal ${escapeHTML(s.size||'normal')} ${escapeHTML(s.style||'archive')}" style="--step-color:${escapeHTML(s.color||'var(--primary)')}">
        <span class="process-tag">${escapeHTML(s.tag||'STEP')}</span>
        <div class="process-icon">${escapeHTML(s.icon||'◎')}</div>
        <h3>${escapeHTML(s.title)}</h3>
        <p>${escapeHTML(s.body||'')}</p><span class="process-elephant-line" aria-hidden="true"></span>
      </div>`).join('');
    return `<section class="section" id="process">${sectionHead(section)}<div class="process-wrap">${cards}</div></section>`;
  }
  function renderContact(section, config){
    const links = (config.links||[]).filter(l=>l.enabled!==false).map(l=>`<a class="platform-link magnetic" href="${escapeHTML(l.url||'#')}"><b>${escapeHTML(l.name)}</b><span>${escapeHTML(l.label||'')}</span></a>`).join('');
    return `<section class="section" id="contact">${sectionHead(section)}<div class="contact-grid"><div class="contact-card reveal"><h3>${escapeHTML(config.brand?.siteName||'象构研究所')}</h3><p>${escapeHTML(config.brand?.description||'')}</p><p class="terminal-line"><span class="dot"></span>${escapeHTML(config.brand?.contact||'')}</p></div><div class="contact-card reveal"><div class="link-list">${links}</div></div></div></section>`;
  }

  function setupCursor(config){
    const cursor=document.getElementById('scannerCursor');
    const enabled = config.interactions?.scannerCursor !== false;
    if(!cursor || !enabled) return;
    window.addEventListener('mousemove', e=>{
      cssVar('--mx', e.clientX + 'px'); cssVar('--my', e.clientY + 'px');
      cursor.style.transform = `translate3d(${e.clientX}px,${e.clientY}px,0)`;
      cursor.classList.add('is-on');
    }, {passive:true});
    window.addEventListener('mouseleave',()=>cursor.classList.remove('is-on'));
  }
  function setupParallax(config){
    if(config.interactions?.heroParallax===false) return;
    const card=document.getElementById('heroStage');
    if(!card) return;
    card.addEventListener('mousemove', e=>{
      const r=card.getBoundingClientRect();
      const x=(e.clientX-r.left)/r.width-.5; const y=(e.clientY-r.top)/r.height-.5;
      card.style.transform = `rotateX(${(-y*7).toFixed(2)}deg) rotateY(${(x*9).toFixed(2)}deg)`;
    });
    card.addEventListener('mouseleave',()=>card.style.transform='rotateX(0) rotateY(0)');
  }
  function setupMagnetic(config){
    if(!String(config.interactions?.buttonEffect||'').includes('magnetic')) return;
    document.querySelectorAll('.magnetic').forEach(el=>{
      el.addEventListener('mousemove', e=>{
        const r=el.getBoundingClientRect();
        const x=(e.clientX-r.left-r.width/2)*.18; const y=(e.clientY-r.top-r.height/2)*.18;
        el.style.transform=`translate(${x}px,${y}px)`;
      });
      el.addEventListener('mouseleave',()=>el.style.transform='');
    });
  }
  function setupCardLight(){
    document.querySelectorAll('.archive-card,.column-card,.process-card').forEach(card=>{
      card.addEventListener('mousemove', e=>{
        const r=card.getBoundingClientRect();
        card.style.setProperty('--mx-card', ((e.clientX-r.left)/r.width*100).toFixed(2)+'%');
        card.style.setProperty('--my-card', ((e.clientY-r.top)/r.height*100).toFixed(2)+'%');
      });
    });
  }
  function setupReveal(config){
    if(config.interactions?.scrollReveal===false){ document.querySelectorAll('.reveal').forEach(el=>el.classList.add('is-visible')); return; }
    const io = new IntersectionObserver(entries=>{
      entries.forEach(entry=>{ if(entry.isIntersecting){ entry.target.classList.add('is-visible'); io.unobserve(entry.target); } });
    }, {threshold:.12});
    document.querySelectorAll('.reveal').forEach(el=>io.observe(el));
  }


  const ELEPHANT_SVG = `<svg viewBox="0 0 96 96" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><path d="M23 55c0-18 13-31 32-31 13 0 23 7 26 18 8 2 12 8 12 16 0 9-6 15-15 16" stroke="currentColor" stroke-width="4" stroke-linecap="round"/><path d="M32 40c-10-13-25-7-24 7 1 13 16 18 25 6" stroke="currentColor" stroke-width="4" stroke-linecap="round"/><path d="M72 48c11 7 13 19 6 27-4 5-10 7-16 4" stroke="currentColor" stroke-width="4" stroke-linecap="round"/><path d="M37 62v15M57 63v15" stroke="currentColor" stroke-width="4" stroke-linecap="round"/><path d="M58 45h.01" stroke="currentColor" stroke-width="6" stroke-linecap="round"/><path d="M17 64c8 2 13 0 17-5" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></svg>`;
  function defaultElephant(){return {enabled:true,mode:'fun',cursorEnabled:true,cursorMode:'elephant-scan',assistantEnabled:true,stampEnabled:true,trunkLineEnabled:true,showMessages:true,size:'normal',motionStrength:'standard',mobileMode:'simple',sections:{hero:{enabled:true,type:'command',title:'主控象',message:'正在扫描象构档案终端。'},projects:{enabled:true,type:'archive',title:'档案管理员象',message:'进入结构档案库。把鼠标放到作品上，我来打开卷宗。'},columns:{enabled:true,type:'guide',title:'导航象',message:'正在定位栏目入口。'},process:{enabled:true,type:'engineer',title:'工程师象',message:'流程线已就绪。'},contact:{enabled:true,type:'messenger',title:'信使象',message:'从这里进入平台和合作入口。'},default:{enabled:true,type:'researcher',title:'研究员象',message:'我会根据板块切换工作形态。'}}};}
  function setupElephantInteractions(config){
    const opt = Object.assign(defaultElephant(), config.elephantInteractions || {});
    opt.sections = Object.assign(defaultElephant().sections, opt.sections || {});
    if(opt.enabled === false) return;
    setupElephantCursor(opt);
    if(opt.assistantEnabled !== false) setupElephantMascot(opt);
    if(opt.stampEnabled === false) document.body.classList.add('elephant-no-stamp');
  }
  function setupElephantCursor(opt){
    if(opt.cursorEnabled === false || opt.cursorMode === 'off' || opt.cursorMode === 'normal-scan') return;
    const cur = document.createElement('div');
    cur.className = 'xg-elephant-cursor' + (opt.cursorMode === 'elephant-dot' ? ' dot' : '');
    cur.innerHTML = `<i class="scan-ring"></i>${ELEPHANT_SVG}<i class="trunk-beam"></i>`;
    document.body.appendChild(cur);
    let lastX=0, lastY=0;
    window.addEventListener('mousemove', e=>{
      const dx=e.clientX-lastX; const dy=e.clientY-lastY; lastX=e.clientX; lastY=e.clientY;
      const angle=Math.max(-12,Math.min(12,dx*.18));
      cur.style.transform=`translate3d(${e.clientX}px,${e.clientY}px,0) rotate(${angle}deg)`;
      cur.classList.add('is-on');
    }, {passive:true});
    window.addEventListener('mouseleave',()=>cur.classList.remove('is-on'));
  }
  function setupElephantMascot(opt){
    const mascot = document.createElement('div');
    mascot.id = 'xgMascot';
    mascot.className = 'xg-mascot';
    mascot.dataset.type = 'researcher';
    mascot.dataset.size = opt.size || 'normal';
    mascot.innerHTML = `<div class="mascot-bubble"><b></b><span></span></div><div class="mascot-figure">${ELEPHANT_SVG}</div>`;
    document.body.appendChild(mascot);
    const titleEl=mascot.querySelector('b'); const msgEl=mascot.querySelector('span');
    const show = (id, activeClass='is-active', overrideMessage)=>{
      const item = opt.sections[id] || opt.sections.default;
      if(!item || item.enabled === false) return;
      mascot.dataset.type = item.type || 'researcher';
      titleEl.textContent = item.title || '象构小象';
      msgEl.textContent = overrideMessage || item.message || '';
      mascot.classList.add('is-visible', activeClass);
      clearTimeout(mascot._timer);
      mascot._timer=setTimeout(()=>mascot.classList.remove('is-active','is-stamping','is-linking'),1200);
    };
    const hide = ()=>{ if(opt.mode !== 'fun') mascot.classList.remove('is-visible'); };
    [['hero','hero'],['projects','projects'],['columns','columns'],['process','process'],['contact','contact']].forEach(([id,key])=>{
      const el=document.getElementById(id); if(!el) return;
      el.addEventListener('mouseenter',()=>show(key));
      if(opt.mode !== 'fun') el.addEventListener('mouseleave',hide);
    });
    document.querySelectorAll('.archive-card').forEach(card=>{
      card.addEventListener('mouseenter',()=>{card.classList.add('is-elephant-hover'); const t=card.querySelector('h3')?.textContent || '结构档案'; show('projects','is-stamping',`正在打开档案：${t}`);});
      card.addEventListener('mouseleave',()=>card.classList.remove('is-elephant-hover'));
    });
    document.querySelectorAll('.process-card').forEach(card=>{
      card.addEventListener('mouseenter',()=>{card.classList.add('is-elephant-hover'); const t=card.querySelector('h3')?.textContent || '流程节点'; show('process','is-linking',`象鼻已连接流程线：${t}`);});
      card.addEventListener('mouseleave',()=>card.classList.remove('is-elephant-hover'));
    });
    document.querySelectorAll('.column-card').forEach(card=>{
      card.addEventListener('mouseenter',()=>{card.classList.add('is-elephant-hover'); const t=card.querySelector('h3')?.textContent || '栏目'; show('columns','is-active',`正在定位栏目：${t}`);});
      card.addEventListener('mouseleave',()=>card.classList.remove('is-elephant-hover'));
    });
    show('hero');
  }

  async function init(){
    const configBase = await getJSON('data/site-config.json', fallback.siteConfig || {});
    const projectsBase = await getJSON('data/projects.json', fallback.projects || []);
    const columnsBase = await getJSON('data/columns.json', fallback.columns || []);
    const presetsBase = await getJSON('data/presets.json', fallback.presets || {presets:[]});
    const config = readLocal(STORE_KEYS.config, configBase);
    const projects = readLocal(STORE_KEYS.projects, projectsBase);
    const columns = readLocal(STORE_KEYS.columns, columnsBase);
    const presets = readLocal(STORE_KEYS.presets, presetsBase);
    applyTheme(config, presets);
    bindText(config);
    renderHero(config);
    renderSections(config, projects, columns);
    setupCursor(config);
    setupParallax(config);
    setupMagnetic(config);
    setupCardLight();
    setupElephantInteractions(config);
    setupReveal(config);
  }
  init();
})();
