const $ = (sel) => document.querySelector(sel);
const TYPE_LABEL = { prefix: '前缀', root: '词根', suffix: '后缀', connector: '连接' };

const state = { q: '', frag: '', type: '', status: 'all' };
let current = null;

async function api(path) {
  const res = await fetch(path);
  if (!res.ok) throw new Error(res.statusText);
  return res.json();
}

// 读音播放：有 audio_url 就播音频，否则用浏览器内置 TTS 朗读文本
function speak(text, audioUrl) {
  if (audioUrl) {
    new Audio(audioUrl).play().catch(() => ttsSpeak(text));
  } else {
    ttsSpeak(text);
  }
}
function ttsSpeak(text) {
  if (!('speechSynthesis' in window) || !text) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = 'en-US';
  u.rate = 0.9;
  speechSynthesis.speak(u);
}
// 事件委托：点击任何带 data-speak 的元素就发声
document.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-speak]');
  if (!btn) return;
  speak(btn.dataset.speak, btn.dataset.audio || '');
});
const spk = (text, audio) =>
  `<button class="spk" title="朗读 ${text}" data-speak="${text}" data-audio="${audio || ''}">🔊</button>`;

// 给 segments 里第 N 个词根分配颜色类（root-0/1/2/3 循环），便于区分多个词根
function buildRootIndexMap(segments) {
  const map = {};
  let r = 0;
  segments.forEach((s, i) => { if (s.type === 'root') map[i] = r++; });
  return map;
}
function segClass(seg, rootMap, idx) {
  return seg.type === 'root' ? `root-${rootMap[idx] % 4}` : seg.type;
}

function renderList(words) {
  const list = $('#list');
  list.innerHTML = '';
  if (!words.length) {
    list.innerHTML = '<div class="muted" style="padding:8px">没有匹配的单词。</div>';
    return;
  }
  for (const w of words) {
    const el = document.createElement('div');
    el.className = 'word-item' + (current && current.id === w.id ? ' active' : '');
    // 列表项也显示迷你拆解预览
    let preview = w.word;
    if (w.decomposed && w.segments.length) {
      const rm = buildRootIndexMap(w.segments);
      preview = w.segments.map((s, i) => `<span class="seg ${segClass(s, rm, i)}">${s.text}</span>`).join('<span class="sep">·</span>');
    }
    el.innerHTML = `<span class="w">${preview}</span>` +
      (w.decomposed ? '' : '<span class="pending">待拆解</span>');
    el.onclick = () => selectWord(w.word);
    list.appendChild(el);
  }
}

function renderDetail(w) {
  const d = $('#detail');
  if (!w) {
    d.innerHTML = '<div class="empty">← 选择一个单词查看词根拆解。</div>';
    return;
  }
  let assembled, table = '', decoPhon = '';
  if (w.decomposed && w.segments.length) {
    const rm = buildRootIndexMap(w.segments);
    assembled = w.segments.map((s, i) => `<span class="seg ${segClass(s, rm, i)}">${s.text}</span>`).join('<span class="sep">·</span>');
    // 拆解音标：每段音标同色对齐，只要有任一段带 phon 就显示
    if (w.segments.some((s) => s.phon)) {
      decoPhon = '/' + w.segments
        .map((s, i) => `<span class="seg ${segClass(s, rm, i)}">${s.phon || ''}</span>`)
        .join('<span class="sep">·</span>') + '/';
    }
    table = `<table class="seg-table">${w.segments.map((s, i) => `
      <tr>
        <td class="seg-text ${segClass(s, rm, i)}">${s.text}${s.phon ? `<div class="seg-phon">/${s.phon}/</div>` : ''}</td>
        <td class="seg-type">${TYPE_LABEL[s.type] || s.type}</td>
        <td>${s.meaning || ''}</td>
        <td class="seg-spk">${spk(s.text, s.audio_url)}</td>
      </tr>`).join('')}</table>`;
  } else {
    assembled = `<span class="seg">${w.word}</span><span class="pending" style="margin-left:10px">待拆解</span>`;
  }
  d.innerHTML = `
    <div class="assembled">${assembled} ${spk(w.word, w.audio_url)}</div>
    ${w.phonetic ? `<p class="phonetic">${w.phonetic}</p>` : ''}
    ${decoPhon ? `<p class="phonetic deco">${decoPhon}</p>` : ''}
    ${w.definition ? `<p class="definition">${w.definition}</p>` : ''}
    ${w.definition_en ? `<p class="definition def-en">${w.definition_en}</p>` : ''}
    ${table}`;
}

function buildQuery() {
  const p = new URLSearchParams();
  if (state.q) p.set('q', state.q);
  if (state.frag) p.set('frag', state.frag);
  if (state.type) p.set('type', state.type);
  if (state.status !== 'all') p.set('status', state.status);
  return p.toString();
}

async function refreshList() {
  const words = await api(`/api/words?${buildQuery()}`);
  renderList(words);
}

async function refreshCounts() {
  const c = await api('/api/counts');
  $('#counts').textContent = `共 ${c.total} · 已拆解 ${c.done} · 待拆解 ${c.pending}`;
}

async function refreshRoots() {
  const seg = await api('/api/segments');
  const roots = seg.root || [];
  $('#rootCount').textContent = `(${roots.length})`;
  const box = $('#rootChips');
  box.innerHTML = '';
  for (const r of roots) {
    const chip = document.createElement('div');
    chip.className = 'root-chip' + (state.frag === r.text && state.type === 'root' ? ' active' : '');
    chip.innerHTML = `<b>${r.text}</b> <span>${r.meaning || ''}</span> <i>${r.count}</i>` +
      `<span class="spk" title="朗读 ${r.text}">🔊</span>`;
    chip.querySelector('.spk').onclick = (e) => { e.stopPropagation(); speak(r.text, r.audio_url); };
    chip.onclick = () => {
      // 点同一个再点取消
      if (state.frag === r.text && state.type === 'root') {
        state.frag = ''; state.type = '';
        $('#frag').value = '';
        $('#type').value = '';
      } else {
        state.frag = r.text; state.type = 'root';
        $('#frag').value = r.text;
        $('#type').value = 'root';
      }
      refreshRoots();
      refreshList();
    };
    box.appendChild(chip);
  }
}

async function selectWord(word) {
  current = await api(`/api/words/${encodeURIComponent(word)}`);
  renderDetail(current);
  document.querySelectorAll('.word-item').forEach((el) => {
    el.classList.toggle('active', el.querySelector('.w').textContent.replace(/\s/g, '') === word.replace(/\s/g, ''));
  });
}

// --- 事件 ---
$('#q').addEventListener('input', debounce((e) => { state.q = e.target.value.trim(); refreshList(); }, 200));
$('#frag').addEventListener('input', debounce((e) => { state.frag = e.target.value.trim(); refreshRoots(); refreshList(); }, 200));
$('#type').addEventListener('change', (e) => { state.type = e.target.value; refreshRoots(); refreshList(); });
$('#status').addEventListener('click', (e) => {
  const btn = e.target.closest('button[data-v]');
  if (!btn) return;
  state.status = btn.dataset.v;
  document.querySelectorAll('#status button').forEach((b) => b.classList.toggle('active', b === btn));
  refreshList();
});
$('#clearBtn').onclick = () => {
  Object.assign(state, { q: '', frag: '', type: '', status: 'all' });
  $('#q').value = ''; $('#frag').value = ''; $('#type').value = '';
  document.querySelectorAll('#status button').forEach((b) => b.classList.toggle('active', b.dataset.v === 'all'));
  refreshRoots(); refreshList();
};

function debounce(fn, ms) {
  let t;
  return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); };
}

// 初始化
refreshCounts();
refreshRoots();
refreshList();
renderDetail(null);
