const CATS = {
  art:{t:'Art',b:'Color, form, and other things worth looking at twice.'},
  music:{t:'Music',b:'Records for particular hours, rooms, and moods.'},
  film:{t:'Film',b:'Films I kept thinking about long after the credits.'},
  books:{t:'Books',b:'Underlined passages, dog-eared pages, and books I\'d lend you.'},
  photos:{t:'Photos',b:'A digital album of rooms, walks, and the light in between.'},
  thoughts:{t:'Thoughts',b:'Notes from ordinary days, plus a few things I\'m still figuring out.'},
  about:{t:'About me',b:'A little context for this ever-growing collection of things.'}
};
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
let ENTRIES = [];

const FLOWER = `<svg viewBox="0 0 200 200"><circle cx="100" cy="100" r="92" fill="#050401"/><g fill="#FC5130">${[0,45,90,135].map(a=>`<ellipse cx="100" cy="100" rx="14" ry="48" transform="rotate(${a} 100 100)"/>`).join('')}</g><circle cx="100" cy="100" r="9" fill="#FFFAFF"/></svg>`;
const SHAPE = `<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="38" fill="#050401"/><circle cx="62" cy="38" r="12" fill="#FC5130"/></svg>`;

function md(src){
  const inline = t => esc(t)
    .replace(/!\[([^\]]*)\]\(([^)]+)\)/g,'<img alt="$1" src="$2">')
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g,'<a href="$2">$1</a>')
    .replace(/\*\*(.+?)\*\*/g,'<strong>$1</strong>').replace(/\*(.+?)\*/g,'<em>$1</em>');
  return src.split(/\n\s*\n/).filter(Boolean).map(p=>`<p>${inline(p.trim())}</p>`).join('');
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
      + `<h3 class="sec">The pinboard</h3><div class="grid">${ENTRIES.filter(e=>!['about','thoughts'].includes(e.category)).slice(0,6).map(e=>card(e)).join('')}</div>`;
  }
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
const showSite = () => { $('#splash').hidden = true; $('#site').hidden = false; render(); };
const showSplash = () => { $('#site').hidden = true; $('#splash').hidden = false; };

(async function init(){
  $('#heroArt').innerHTML = FLOWER;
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
