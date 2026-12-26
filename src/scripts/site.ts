// 全站轻量交互：主题切换、本地搜索、代码复制、表格滚动容器、发行表筛选、设备选择器。
// 所有功能都是渐进增强：脚本不运行时，页面内容与链接依然完整可用。

interface SearchDoc {
  u: string;
  t: string;
  d: string;
  k: string;
  h: string[];
}

const root = document.documentElement;

/* ---------- 主题 ---------- */
function currentTheme(): 'light' | 'dark' {
  const set = root.getAttribute('data-theme');
  if (set === 'light' || set === 'dark') return set;
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

document.querySelectorAll<HTMLButtonElement>('[data-theme-toggle]').forEach((btn) => {
  const sync = () => btn.setAttribute('aria-pressed', String(currentTheme() === 'dark'));
  sync();
  btn.addEventListener('click', () => {
    const next = currentTheme() === 'dark' ? 'light' : 'dark';
    root.setAttribute('data-theme', next);
    try {
      localStorage.setItem('theme', next);
    } catch {
      /* 存储不可用时仅本次生效 */
    }
    sync();
  });
});

/* ---------- 移动菜单：点击外部或按 Esc 关闭 ---------- */
const mobileNav = document.querySelector<HTMLDetailsElement>('.mobile-nav');
if (mobileNav) {
  document.addEventListener('click', (e) => {
    if (mobileNav.open && !mobileNav.contains(e.target as Node)) mobileNav.open = false;
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && mobileNav.open) {
      mobileNav.open = false;
      mobileNav.querySelector<HTMLElement>('summary')?.focus();
    }
  });
}

/* ---------- 文档侧栏：宽屏默认展开，窄屏默认收起 ---------- */
const sideNav = document.querySelector<HTMLDetailsElement>('[data-side-nav]');
if (sideNav) {
  const wide = window.matchMedia('(min-width: 900px)');
  const syncSide = () => {
    sideNav.open = wide.matches;
  };
  syncSide();
  wide.addEventListener('change', syncSide);
}

/* ---------- 本地搜索 ---------- */
const dialog = document.getElementById('search-dialog') as HTMLDialogElement | null;
const input = document.getElementById('search-input') as HTMLInputElement | null;
const results = document.getElementById('search-results');
const hint = document.getElementById('search-hint');
let index: SearchDoc[] | null = null;
let loading: Promise<void> | null = null;

function loadIndex(): Promise<void> {
  if (index) return Promise.resolve();
  loading ??= fetch('/search-index.json')
    .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
    .then((data: SearchDoc[]) => {
      index = data;
    })
    .catch(() => {
      index = [];
      if (hint) hint.textContent = '搜索索引加载失败，请改用站点地图。';
    });
  return loading;
}

function score(doc: SearchDoc, terms: string[]): number {
  let total = 0;
  const title = doc.t.toLowerCase();
  const kw = doc.k.toLowerCase();
  const desc = doc.d.toLowerCase();
  const heads = doc.h.join(' ').toLowerCase();
  for (const term of terms) {
    let s = 0;
    if (title.includes(term)) s += 6;
    if (kw.includes(term)) s += 5;
    if (heads.includes(term)) s += 3;
    if (desc.includes(term)) s += 2;
    if (doc.u.includes(term)) s += 1;
    if (s === 0) return 0;
    total += s;
  }
  return total;
}

function renderResults(query: string) {
  if (!results || !index) return;
  results.textContent = '';
  const terms = query.toLowerCase().split(/\s+/).filter(Boolean).slice(0, 6);
  if (terms.length === 0) return;
  const hits = index
    .map((doc) => ({ doc, s: score(doc, terms) }))
    .filter((x) => x.s > 0)
    .sort((a, b) => b.s - a.s)
    .slice(0, 12);
  if (hits.length === 0) {
    const li = document.createElement('li');
    li.className = 'search-hint';
    li.textContent = '没有匹配的页面。可以换一个更短的关键词，或查看站点地图。';
    results.append(li);
    return;
  }
  for (const { doc } of hits) {
    const li = document.createElement('li');
    const a = document.createElement('a');
    a.href = doc.u;
    const strong = document.createElement('strong');
    strong.textContent = doc.t;
    const span = document.createElement('span');
    span.textContent = doc.d;
    a.append(strong, span);
    li.append(a);
    results.append(li);
  }
}

function openSearch() {
  if (!dialog || typeof dialog.showModal !== 'function') return false;
  if (!dialog.open) dialog.showModal();
  void loadIndex().then(() => renderResults(input?.value ?? ''));
  input?.focus();
  return true;
}

document.querySelectorAll<HTMLAnchorElement>('[data-search-open]').forEach((el) => {
  el.addEventListener('click', (e) => {
    if (openSearch()) e.preventDefault();
  });
});

input?.addEventListener('input', () => {
  if (input.value.length > 80) input.value = input.value.slice(0, 80);
  void loadIndex().then(() => renderResults(input.value));
});

document.addEventListener('keydown', (e) => {
  const target = e.target as HTMLElement | null;
  const typing = target && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName));
  if (e.key === '/' && !typing && !e.ctrlKey && !e.metaKey && !e.altKey) {
    if (openSearch()) e.preventDefault();
  }
});

dialog?.addEventListener('click', (e) => {
  if (e.target === dialog) dialog.close();
});

/* ---------- 代码块复制按钮 ---------- */
document.querySelectorAll<HTMLPreElement>('.prose pre').forEach((pre) => {
  if (!navigator.clipboard) return;
  const wrap = document.createElement('div');
  wrap.className = 'code-wrap';
  pre.replaceWith(wrap);
  wrap.append(pre);
  pre.tabIndex = 0;
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'copy-btn';
  btn.textContent = '复制';
  btn.setAttribute('aria-label', '复制这段代码');
  btn.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(pre.innerText);
      btn.textContent = '已复制';
    } catch {
      btn.textContent = '复制失败';
    }
    setTimeout(() => (btn.textContent = '复制'), 1600);
  });
  wrap.append(btn);
});

/* ---------- 正文表格：可键盘滚动 ---------- */
document.querySelectorAll<HTMLTableElement>('.prose > table').forEach((table) => {
  table.tabIndex = 0;
  table.setAttribute('role', 'region');
  table.setAttribute('aria-label', '可横向滚动的表格');
});

/* ---------- 发行资产筛选 ---------- */
document.querySelectorAll<HTMLElement>('[data-asset-filter]').forEach((bar) => {
  const scope = bar.closest('[data-asset-scope]') ?? document;
  const selects = [...bar.querySelectorAll<HTMLSelectElement>('select[data-key]')];
  const status = bar.querySelector<HTMLElement>('[data-filter-status]');
  const rows = [...scope.querySelectorAll<HTMLElement>('tr[data-asset]')];
  bar.hidden = false;

  const apply = () => {
    let shown = 0;
    for (const row of rows) {
      const ok = selects.every((sel) => !sel.value || row.dataset[sel.dataset.key as string] === sel.value);
      row.hidden = !ok;
      if (ok) shown += 1;
    }
    scope.querySelectorAll<HTMLElement>('[data-asset-group]').forEach((group) => {
      const any = group.querySelector('tr[data-asset]:not([hidden])');
      group.hidden = !any;
    });
    if (status) {
      status.textContent =
        shown === 0
          ? '没有同时满足这些条件的发行文件。请放宽条件，或到上游发行页核对。'
          : `显示 ${shown} / ${rows.length} 个文件。筛选只是帮助阅读，下载前请再核对一次系统与架构。`;
    }
  };
  selects.forEach((sel) => sel.addEventListener('change', apply));
  bar.querySelector<HTMLButtonElement>('[data-filter-reset]')?.addEventListener('click', () => {
    selects.forEach((sel) => (sel.value = ''));
    apply();
  });
  apply();
});

/* ---------- 首页设备选择器（手动选择，不做指纹跳转） ---------- */
document.querySelectorAll<HTMLElement>('[data-device-picker]').forEach((picker) => {
  const tabs = [...picker.querySelectorAll<HTMLAnchorElement>('[role="tab"]')];
  const panels = [...picker.querySelectorAll<HTMLElement>('[role="tabpanel"]')];
  const select = (id: string, focus = false) => {
    tabs.forEach((tab) => {
      const on = tab.dataset.device === id;
      tab.setAttribute('aria-selected', String(on));
      tab.tabIndex = on ? 0 : -1;
      if (on && focus) tab.focus();
    });
    panels.forEach((panel) => (panel.hidden = panel.dataset.device !== id));
  };
  tabs.forEach((tab, i) => {
    tab.addEventListener('click', (e) => {
      e.preventDefault();
      select(tab.dataset.device as string);
    });
    tab.addEventListener('keydown', (e) => {
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
      e.preventDefault();
      const next = tabs[(i + (e.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length];
      select(next.dataset.device as string, true);
    });
  });
  if (tabs[0]) select(tabs[0].dataset.device as string);
});
