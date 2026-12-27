const CATS = {
  people:{t:'People',b:'People and their stories'},
  music:{t:'Music',b:'Records for particular hours, rooms, and moods.'},
  cinema:{t:'Cinema',b:'Films and shows I kept thinking about long after the credits.'},
  books:{t:'Books',b:'Underlined passages, dog-eared pages, and books I\'d lend you.'},
  photos:{t:'Photos',b:'A digital album of rooms, walks, and the light in between.'},
  thoughts:{t:'Thoughts',b:'Notes from ordinary days, plus a few things I\'m still figuring out.'},
  about:{t:'About me',b:'A little context for this ever-growing collection of things.'}
};
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
let ENTRIES = [];
const TICKER = "The Orpheus that doesn't look back is the Orpheus that never loved Eurydice";
const TICKER_SEP = "   //   ";

const FLOWER = `<svg viewBox="0 0 200 200"><circle cx="100" cy="100" r="92" fill="#050401"/><g fill="#FC5130">${[0,45,90,135].map(a=>`<ellipse cx="100" cy="100" rx="14" ry="48" transform="rotate(${a} 100 100)"/>`).join('')}</g><circle cx="100" cy="100" r="9" fill="#FFFAFF"/></svg>`;
const SHAPE = `<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="38" fill="#050401"/><circle cx="62" cy="38" r="12" fill="#FC5130"/></svg>`;

function md(src){
  const inline = t => esc(t)
    .replace(/!\[([^\]]*)\]\(([^)]+)\)/g,'<img alt="$1" src="$2">')
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g,'<a href="$2">$1</a>')
    .replace(/\*\*(.+?)\*\*/g,'<strong>$1</strong>').replace(/\*(.+?)\*/g,'<em>$1</em>');
  return src.split(/\n\s*\n/).filter(Boolean).map(b=>{
    b = b.trim();
    // a trailing \ or two trailing spaces are just line-break markers
    const yt = b.match(/^(?:https?:\/\/)?(?:www\.|m\.)?(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|shorts\/))([\w-]{11})\S*$/);
    if (yt) return `<div class="video"><iframe src="https://www.youtube-nocookie.com/embed/${yt[1]}" title="YouTube video" loading="lazy" allow="encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe></div>`;
    const lines = b.split('\n').map(l => l.replace(/\\\s*$/,'').replace(/ {2,}$/,''));
    if (lines.every(l=>l.startsWith('>'))) return `<blockquote>${lines.map(l=>inline(l.replace(/^>\s?/,''))).join('<br>')}</blockquote>`;
    if (lines.every(l=>/^[-*] /.test(l))) return `<ul>${lines.map(l=>`<li>${inline(l.slice(2))}</li>`).join('')}</ul>`;
    if (/^#{1,3} /.test(b)) return `<h3>${inline(b.replace(/^#{1,3} /,''))}</h3>`;
    return `<p>${lines.map(inline).join('<br>')}</p>`;
  }).join('');
}
const art = e => `<div class="art ${e.tone||'pink'}">${e.image?`<img src="${esc(e.image)}" alt="${esc(e.title)}" loading="lazy">`:SHAPE}</div>`;
const card = (e,f) => `<a class="card ${f?'feature':''}" href="#/entry/${e.slug}">${art(e)}
  <p class="mono"><span>${esc(e.meta||CATS[e.category]?.t)}</span><span>${esc(e.date||'')}</span></p><h3>${esc(e.title)}</h3><p>${esc(e.desc||'')}</p></a>`;
const head = (t,b) => `<div class="head"><h2>${t}</h2><p>${esc(b)}</p></div>`;

function render(){
  const [, a, b] = location.hash.split('/');
  const view = $('#view');
  $('#nav').innerHTML = Object.entries(CATS).map(([k,v])=>`<a href="#/${k}" class="${a===k?'on':''}">${v.t}</a>`).join('');
  scrollTo(0,0);
  if (a==='entry'){
    const e = ENTRIES.find(x=>x.slug===b);
    view.innerHTML = e ? `<article><p class="mono">${esc(e.meta||'')} ${esc(e.date||'')}</p><h2>${esc(e.title)}</h2>${e.image?`<img src="${esc(e.image)}" alt="">`:''}${md(e.body)}</article>` : '<p>Entry not found.</p>';
    if (e) trackView(b);
  } else if (CATS[a]){
    const list = ENTRIES.filter(e=>e.category===a);
    let body = '';
    if (a==='thoughts') body = `<div class="journal">${list.map(e=>`<a href="#/entry/${e.slug}"><span class="mono">${esc(e.date)}</span><div><h3>${esc(e.title)}</h3><p>${esc(e.desc)}</p></div></a>`).join('')}</div>`;
    else if (a==='about') body = list[0] ? `<article>${md(list[0].body)}</article>` : '';
    else if (a==='photos'){
      const albums = [...new Set(list.map(e=>e.album||'Photos'))];
      body = albums.map(al=>`<h3 class="sec">${esc(al)}</h3><div class="grid">${list.filter(e=>(e.album||'Photos')===al).map(e=>card(e)).join('')}</div>`).join('');
    } else body = `<div class="grid">${list.map((e,i)=>card(e,i===0)).join('')}</div>`;
    view.innerHTML = head(CATS[a].t, CATS[a].b) + (body || '<p>Nothing here yet. Add a file to entries/'+a+'.</p>');
  } else {
    view.innerHTML = head('A cabinet of <em>curiosities.</em>','Art, records, films, books and little pieces of life. Collected slowly, in no particular order.')
      + `<h3 class="sec">The pinboard</h3><div class="grid">${ENTRIES.filter(e=>e.category!=='about').slice(0,6).map(e=>card(e)).join('')}</div>`;
  }
  const key = a==='entry' ? 'entry/'+b : (CATS[a] ? a : 'home');
  view.insertAdjacentHTML('beforeend', `<section class="comments" id="comments" data-key="${esc(key)}"></section>`);
  loadComments(key);
}

async function bump(){
  const {supabaseUrl:u, supabaseKey:k} = window.CONFIG;
  if (!u || !k) return null;
  try{
    const r = await fetch(`${u}/rest/v1/rpc/bump_entries`,{method:'POST',headers:{apikey:k,Authorization:'Bearer '+k,'Content-Type':'application/json'},body:'{}'});
    return r.ok ? await r.json() : null;
  }catch{ return null; }
}
async function peek(){
  const {supabaseUrl:u, supabaseKey:k} = window.CONFIG;
  if (!u || !k) return null;
  try{ const r = await fetch(`${u}/rest/v1/counter?id=eq.1&select=n`,{headers:{apikey:k,Authorization:'Bearer '+k}}); return (await r.json())[0]?.n ?? null; }catch{ return null; }
}
const showSite = () => { document.body.classList.remove('dark'); $('#splash').hidden = true; $('#site').hidden = false; render(); };
const showSplash = () => { document.body.classList.add('dark'); $('#site').hidden = true; $('#splash').hidden = false; };

(async function init(){
  $('#heroArt').innerHTML = '<img src="images/splash.png" alt="">';
  const half = `<span>${esc(TICKER)}${TICKER_SEP}</span>`.repeat(8);
  $('#track').innerHTML = half + half;
  try { ENTRIES = await (await fetch('entries.json')).json(); } catch { ENTRIES = []; }
  window.addEventListener('hashchange', render);
  $('#enter').onclick = async () => {
    const n = sessionStorage.entered ? null : await bump(); // one count per browser session
    sessionStorage.entered = '1';
    location.hash = '#/'; showSite();
  };
  $('#back').onclick = e => { e.preventDefault(); sessionStorage.removeItem('entered'); showSplash(); };
  const n = await peek();
  if (n !== null) $('#count').textContent = `Entries so far: ${n}`;
  sessionStorage.entered ? showSite() : showSplash();
})();

/* ---------- comments (Supabase table "comments") ---------- */
let COMMENTS = [];
const API = () => { const {supabaseUrl:u, supabaseKey:k} = window.CONFIG; return u && k ? {u, h:{apikey:k, Authorization:'Bearer '+k, 'Content-Type':'application/json'}} : null; };
const cform = (parent) => `<form class="cform" data-parent="${parent||''}"><input name="name" placeholder="Your name" maxlength="40" required value="${esc(localStorage.cname||'')}"><textarea name="body" placeholder="${parent?'Write a reply':'Leave a comment'}" maxlength="1000" required></textarea><input class="hp" name="site" tabindex="-1" autocomplete="off"><button class="btn">${parent?'Post reply':'Post comment'}</button><span class="cmsg"></span></form>`;
const when = d => new Date(d).toLocaleDateString(undefined,{day:'numeric',month:'short',year:'numeric'});
function tree(parent){
  return COMMENTS.filter(c => (c.parent_id||null) === parent).map(c => `<div class="cm" id="c-${c.id}"><p class="mono">${esc(c.name)} / ${when(c.created_at)}</p><p>${esc(c.body)}</p><button class="reply" data-id="${c.id}">Reply</button><div class="slot"></div><div class="kids">${tree(c.id)}</div></div>`).join('');
}
async function loadComments(key){
  const api = API(), box = $('#comments');
  if (!api || !box) { if (box) box.remove(); return; }
  box.innerHTML = '<h3 class="sec">Comments</h3><div id="thread"></div>' + cform(null);
  try { const r = await fetch(`${api.u}/rest/v1/comments?page=eq.${encodeURIComponent(key)}&select=*&order=created_at.asc`, {headers:api.h}); COMMENTS = r.ok ? await r.json() : []; } catch { COMMENTS = []; }
  if ($('#comments')?.dataset.key !== key) return; // user navigated away
  $('#thread').innerHTML = tree(null) || '<p class="mono">No comments yet. Be the first.</p>';
}
document.addEventListener('click', e => {
  const b = e.target.closest('.reply'); if (!b) return;
  const slot = b.nextElementSibling;
  slot.innerHTML = slot.innerHTML ? '' : cform(b.dataset.id);
});
document.addEventListener('submit', async e => {
  const f = e.target.closest('.cform'); if (!f) return;
  e.preventDefault();
  const api = API(), msg = f.querySelector('.cmsg'), key = $('#comments').dataset.key;
  if (!api || f.site.value) return; // honeypot
  localStorage.cname = f.name.value.trim();
  msg.textContent = 'Posting...';
  const r = await fetch(`${api.u}/rest/v1/comments`, {method:'POST', headers:{...api.h, Prefer:'return=minimal'},
    body: JSON.stringify({page:key, parent_id:f.dataset.parent||null, name:f.name.value.trim(), body:f.body.value.trim()})});
  if (!r.ok) { msg.textContent = 'Could not post. Try again in a moment.'; return; }
  loadComments(key);
});
async function trackView(slug){
  const api = API(); if (!api || sessionStorage['v:' + slug]) return;
  try {
    const r = await fetch(`${api.u}/rest/v1/rpc/bump_view`, {method:'POST', headers:api.h, body:JSON.stringify({p:'entry/' + slug})});
    if (r.ok) sessionStorage['v:' + slug] = '1';
  } catch {}
}
