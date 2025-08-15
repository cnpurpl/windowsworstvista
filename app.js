/* Windows Vista–style desktop (vanilla JS) */
const $ = (sel, ctx=document) => ctx.querySelector(sel);
const $$ = (sel, ctx=document) => Array.from(ctx.querySelectorAll(sel));

const desktop = $("#desktop");
const taskArea = $("#taskArea");
const startBtn = $("#startBtn");
const startMenu = $("#startMenu");
const clockEl = $("#clock");

let zCounter = 10;
let windows = new Map(); // id -> window element
let tasks = new Map();   // id -> task button

function formatTime(d=new Date()){
  return d.toLocaleString(undefined, { hour:"2-digit", minute:"2-digit", day: "2-digit", month: "short" });
}

function updateClock(){
  clockEl.textContent = formatTime();
}
setInterval(updateClock, 30_000);
updateClock();

// Start menu toggle
startBtn.addEventListener("click", () => {
  const open = startMenu.hasAttribute("hidden");
  startMenu.toggleAttribute("hidden", !open);
  startBtn.setAttribute("aria-expanded", String(open));
});
document.addEventListener("click", (e) => {
  if (!startMenu.hasAttribute("hidden") && !startMenu.contains(e.target) && e.target !== startBtn) {
    startMenu.hidden = true;
    startBtn.setAttribute("aria-expanded","false");
  }
});

// Desktop icons and Start menu items open apps
$$(".icon, .start-item").forEach(btn => {
  btn.addEventListener("dblclick", () => openApp(btn.dataset.app));
  btn.addEventListener("click", (e) => {
    // single click for start menu
    if (btn.classList.contains("start-item")) {
      openApp(btn.dataset.app);
      startMenu.hidden = true;
      startBtn.setAttribute("aria-expanded","false");
    }
  });
});

$("#shutdownBtn")?.addEventListener("click", () => {
  // Close all windows
  windows.forEach(win => win.remove());
  windows.clear();
  tasks.clear();
  taskArea.innerHTML = "";
  startMenu.hidden = true;
  startBtn.setAttribute("aria-expanded","false");
});

function createWindow({ id, title, icon, content, width=620, height=420 }){
  if (windows.has(id)) { focusWindow(id); return windows.get(id); }
  const tpl = $("#windowTemplate");
  const win = tpl.content.firstElementChild.cloneNode(true);
  win.style.width = width + "px";
  win.style.height = height + "px";
  win.style.zIndex = ++zCounter;
  win.dataset.id = id;

  $(".title-text", win).textContent = title;
  $(".title-icon", win).src = icon;

  const contentEl = $(".content", win);
  contentEl.append(content);

  desktop.append(win);
  positionWindow(win);
  makeWindowInteractive(win);
  createTaskButton(id, title, icon);

  windows.set(id, win);
  return win;
}

function positionWindow(win){
  // Stagger new windows
  const offset = (windows.size % 6) * 24 + 80;
  win.style.left = offset + "px";
  win.style.top = offset + "px";
}

function focusWindow(id){
  const win = windows.get(id);
  if (!win) return;
  win.style.zIndex = ++zCounter;
  $$(".task-button").forEach(b => b.classList.remove("active"));
  tasks.get(id)?.classList.add("active");
}

function makeWindowInteractive(win){
  // Focus on click
  win.addEventListener("mousedown", () => focusWindow(win.dataset.id));

  // Dragging by titlebar
  const bar = $(".titlebar", win);
  let dragging = false, dx=0, dy=0;
  bar.addEventListener("mousedown", (e) => {
    if (e.target.closest(".window-controls")) return;
    dragging = true;
    const rect = win.getBoundingClientRect();
    dx = e.clientX - rect.left;
    dy = e.clientY - rect.top;
    document.body.style.cursor = "grabbing";
  });
  window.addEventListener("mousemove", (e) => {
    if (!dragging) return;
    win.style.left = Math.max(0, Math.min(window.innerWidth - 100, e.clientX - dx)) + "px";
    win.style.top  = Math.max(0, Math.min(window.innerHeight - 100, e.clientY - dy)) + "px";
  });
  window.addEventListener("mouseup", () => { dragging = false; document.body.style.cursor=""; });

  // Resize
  const resizer = $(".resizer-se", win);
  let resizing = false, sx=0, sy=0, sw=0, sh=0;
  resizer.addEventListener("mousedown", (e) => {
    resizing = true; sx = e.clientX; sy = e.clientY;
    const r = win.getBoundingClientRect(); sw = r.width; sh = r.height;
    document.body.style.cursor = "nwse-resize";
  });
  window.addEventListener("mousemove", (e) => {
    if (!resizing) return;
    const w = Math.max(360, sw + (e.clientX - sx));
    const h = Math.max(240, sh + (e.clientY - sy));
    win.style.width = w + "px";
    win.style.height = h + "px";
  });
  window.addEventListener("mouseup", () => { resizing = false; document.body.style.cursor=""; });

  // Controls
  $(".btn.close", win).addEventListener("click", () => closeWindow(win.dataset.id));
  $(".btn.min", win).addEventListener("click", () => minimizeWindow(win.dataset.id));
  $(".btn.max", win).addEventListener("click", () => toggleMaximize(win.dataset.id));
}

function createTaskButton(id, title, icon){
  const btn = document.createElement("button");
  btn.className = "task-button active";
  btn.innerHTML = `<img alt="" src="${icon}" width="16" height="16"> <span>${title}</span>`;
  btn.addEventListener("click", () => {
    const win = windows.get(id);
    if (!win) return;
    const hidden = win.style.display === "none";
    win.style.display = hidden ? "" : "none";
    if (!hidden) btn.classList.remove("active");
    else { btn.classList.add("active"); focusWindow(id); }
  });
  $$(".task-button").forEach(b => b.classList.remove("active"));
  taskArea.append(btn);
  tasks.set(id, btn);
}

function closeWindow(id){
  const win = windows.get(id);
  if (!win) return;
  win.remove();
  windows.delete(id);
  tasks.get(id)?.remove();
  tasks.delete(id);
}

function minimizeWindow(id){
  const win = windows.get(id);
  if (!win) return;
  win.style.display = "none";
  tasks.get(id)?.classList.remove("active");
}

function toggleMaximize(id){
  const win = windows.get(id);
  if (!win) return;
  win.classList.toggle("maximized");
  focusWindow(id);
}

// --- Apps ---
function appWelcome(){
  const wrap = document.createElement("div");
  wrap.className = "content-inner";
  wrap.innerHTML = `
    <h2>Welcome to Windows Vista (Web)</h2>
    <p class="small">A lightweight, Vista-inspired desktop recreated with HTML, CSS and JavaScript. Drag windows, use the Start menu, and try Notepad.</p>
    <ul>
      <li>Double‑click desktop icons to open apps.</li>
      <li>Use the taskbar to switch or minimize.</li>
      <li>Resize windows from the bottom‑right corner.</li>
    </ul>
    <p class="small">This project is for fun and education and is not affiliated with Microsoft.</p>
  `;
  return wrap;
}

function appAbout(){
  const wrap = document.createElement("div");
  wrap.className = "content-inner";
  wrap.innerHTML = `
    <h3>About</h3>
    <dl class="info-list">
      <dt>Project</dt><dd>Windows Vista (Web)</dd>
      <dt>Version</dt><dd>1.0.0</dd>
      <dt>License</dt><dd>MIT</dd>
      <dt>Tech</dt><dd>HTML, CSS, JavaScript (vanilla)</dd>
    </dl>
    <p class="small">Built for GitHub Pages. Drop the folder into a repo and enable Pages.</p>
  `;
  return wrap;
}

function appNotepad(){
  const wrap = document.createElement("div");
  wrap.className = "app-notepad";
  const toolbar = document.createElement("div");
  toolbar.className = "toolbar";
  const save = document.createElement("button"); save.textContent = "Save";
  const load = document.createElement("button"); load.textContent = "Load";
  const clear = document.createElement("button"); clear.textContent = "Clear";
  toolbar.append(save, load, clear);
  const area = document.createElement("textarea");
  area.placeholder = "Start typing… (saved to your browser)";
  wrap.append(toolbar, area);

  const KEY = "vista-web-notepad";
  area.value = localStorage.getItem(KEY) || "";
  save.addEventListener("click", () => localStorage.setItem(KEY, area.value));
  load.addEventListener("click", () => area.value = localStorage.getItem(KEY) || "");
  clear.addEventListener("click", () => { area.value=""; localStorage.removeItem(KEY); });

  return wrap;
}

function appComputer(){
  const wrap = document.createElement("div");
  wrap.className = "content-inner";
  wrap.innerHTML = `
    <h3>Computer</h3>
    <p class="small">A simple file explorer mock.</p>
    <ul>
      <li>Documents</li>
      <li>Pictures</li>
      <li>Music</li>
      <li>Downloads</li>
    </ul>
  `;
  return wrap;
}

function appRecycle(){
  const wrap = document.createElement("div");
  wrap.className = "center content-inner";
  wrap.innerHTML = "<p class='small'>Recycle Bin is empty.</p>";
  return wrap;
}

const APP_DEFS = {
  welcome: { title: "Welcome", icon: "assets/star.svg", content: appWelcome },
  about:   { title: "About", icon: "assets/info.svg", content: appAbout },
  notepad: { title: "Notepad", icon: "assets/notepad.svg", content: appNotepad },
  computer:{ title: "Computer", icon: "assets/computer.svg", content: appComputer },
  recycle: { title: "Recycle Bin", icon: "assets/recycle.svg", content: appRecycle },
};

function openApp(key){
  const def = APP_DEFS[key];
  if (!def) return;
  const el = createWindow({
    id: key,
    title: def.title,
    icon: def.icon,
    content: def.content(),
  });
  focusWindow(key);
  return el;
}

// Auto-open Welcome on first load
window.addEventListener("load", () => {
  if (!sessionStorage.getItem("vista-web-welcomed")) {
    openApp("welcome");
    sessionStorage.setItem("vista-web-welcomed","1");
  }
});
