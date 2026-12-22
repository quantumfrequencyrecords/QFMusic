import {loadData, esc, asset, safeExternalUrl, getRecord, resolveRef, formatDate, pageHero, emptyState, recordImage, showToast} from './core.js?v=20261222b';
import {initPlayer, playSong, playVideo} from './player.js?v=20261222b';
import {renderAdmin, handleAdminSubmit, handleAdminAction} from './admin.js?v=20261222b';

let state;
let trendPeriod = 'weekly';
const app = document.getElementById('app');
const headerRoot = document.getElementById('siteHeader');
const footerRoot = document.getElementById('siteFooter');

const pageCopy = (id, title, subtitle='') => state.site.pages?.[id] || {title,subtitle};
const artistFor = (id) => getRecord(state,'artists',id);
const imageTag = (path, alt='') => path ? `<img src="${esc(asset(path))}" alt="${esc(alt)}" loading="lazy">` : '';
const routeFor = (type,id) => {
  const routeMap = {artists:'artist',albums:'album',songs:'song',videos:'video',news:'news',gallery:'gallery-item'};
  return `#/${routeMap[type] || type}/${encodeURIComponent(id)}`;
};
const routeForRecord = (type,record) => routeFor(type,record.id);
const socialNames = {instagram:'IG',facebook:'FB',youtube:'YT',tiktok:'TT',spotify:'SP',appleMusic:'AM',x:'X',email:'@',youtubePlaylist:'YT'};

function renderHeader(route) {
  const nav = state.site.navigation || [];
  const isActive = item => route === item.path.slice(1) || route.startsWith(item.path.slice(1) + '/');
  const links = nav.map(item => `<a href="#${esc(item.path)}" class="${isActive(item)?'active':''}">${esc(item.label)}</a>`).join('');
  headerRoot.innerHTML = `
    <header class="site-header" id="siteHeaderBar">
      <div class="header-inner">
        <div class="header-left">
          <button class="icon-button menu-button" id="menuButton" type="button" aria-label="Open navigation" aria-expanded="false"><span class="menu-glyph"><i></i><i></i><i></i></span></button>
          <a class="header-brand" href="#/home" aria-label="QFR Home"><img class="header-logo" src="assets/qfr-mark.svg" alt=""><span class="header-wordmark">${esc(state.footer.labelName || state.site.brand?.name || 'Quantum Frequency Records')}</span></a>
        </div>
        <nav class="header-nav" aria-label="Main navigation">${links}</nav>
        <div class="header-right"><a class="icon-button header-search" href="#/search" aria-label="Search QFR">⌕</a><a class="store-button ${route==='store'?'active':''}" href="#/store">Store ↗</a></div>
      </div>
    </header>
    <div class="drawer-backdrop" id="drawerBackdrop" hidden></div>
    <aside class="drawer" id="siteDrawer" aria-label="Main navigation">
      <div class="drawer-top"><div class="drawer-brand"><img src="assets/qfr-mark.svg" alt=""><span>${esc(state.site.brand?.shortName || 'QFR')} / MENU</span></div><button class="icon-button" id="drawerClose" type="button" aria-label="Close navigation">×</button></div>
      <nav>${links}<a href="#/search">Search</a><a href="#/store">Store</a><a href="#/admin">Label Studio</a></nav>
      <div class="drawer-bottom">${esc(state.site.brand?.tagline || '')}</div>
    </aside>`;
  const menuButton = document.getElementById('menuButton');
  const drawer = document.getElementById('siteDrawer');
  const backdrop = document.getElementById('drawerBackdrop');
  const closeDrawer = () => { drawer.classList.remove('open'); backdrop.hidden = true; menuButton.setAttribute('aria-expanded','false'); };
  menuButton.addEventListener('click',()=>{drawer.classList.add('open');backdrop.hidden=false;menuButton.setAttribute('aria-expanded','true');});
  document.getElementById('drawerClose').addEventListener('click',closeDrawer);
  backdrop.addEventListener('click',closeDrawer);
  drawer.querySelectorAll('a').forEach(link=>link.addEventListener('click',closeDrawer));
}

function newsletterBand() {
  const n = state.site.newsletter || {};
  return `<section class="newsletter-band"><div class="wrap newsletter-inner">
    <div class="newsletter-copy">
      <span class="newsletter-icon" aria-hidden="true">✉</span>
      <div><h2>Stay Connected.</h2><p>Get the latest music, news &amp; exclusive updates delivered to your inbox.</p></div>
    </div>
    <form class="newsletter-form" id="newsletterForm">
      <label class="sr-only" for="newsletterEmail">Email address</label>
      <input id="newsletterEmail" name="email" type="email" required placeholder="Enter your email address" autocomplete="email">
      <button class="btn primary" type="submit">${esc(n.buttonLabel || 'Subscribe')}</button>
    </form>
  </div></section>`;
}

function renderFooter() {
  const socialLinks = Object.entries(state.footer.socials || {}).filter(([,url])=>safeExternalUrl(url)).map(([name,url])=>`<a href="${esc(safeExternalUrl(url))}" target="_blank" rel="noopener noreferrer" aria-label="${esc(name)}">${esc(socialNames[name] || name.slice(0,2).toUpperCase())}</a>`).join('');
  const nav = (state.site.navigation || []).map(item=>`<a href="#${esc(item.path)}">${esc(item.label)}</a>`).join('');
  const legal = (state.footer.bottomLinks || []).map(item=>`<a href="#${esc(item.path)}">${esc(item.label)}</a>`).join('');
  const email = safeExternalUrl(state.footer.email ? `mailto:${state.footer.email}` : '');
  footerRoot.innerHTML = `
    ${newsletterBand()}
    <footer class="site-footer">
      <div class="footer-main">
        <div>
          <div class="footer-brand"><img src="assets/qfr-mark.svg" alt=""><div><strong>${esc(state.footer.labelName || 'Quantum Frequency Records')}</strong><span>${esc(state.footer.tagline || '')}</span></div></div>
          <p class="footer-copy">${esc(state.footer.description || '')}</p>
          ${email ? `<p class="footer-copy"><a href="${esc(email)}">${esc(state.footer.email)}</a></p>` : ''}
        </div>
        <div><div class="footer-heading">Navigation</div><nav class="footer-links footer-links-col">${nav}</nav></div>
        <div><div class="footer-heading">Shop</div><nav class="footer-links footer-links-col"><a href="#/store">Store</a><a href="#/store">New Arrivals</a><a href="#/store">Merchandise</a><a href="#/store">Vinyl</a><a href="#/store">Accessories</a></nav></div>
        <div><div class="footer-heading">Connect</div><div class="social-links">${socialLinks || '<span class="muted" style="font-size:.75rem">Social links coming soon.</span>'}</div>
        <div class="footer-heading" style="margin-top:1.2rem">Legal</div><nav class="footer-links footer-links-col">${legal}</nav></div>
      </div>
      <div class="footer-bottom"><span>${esc(state.footer.copyright || '')}</span><span>${esc(state.footer.location || 'Independent · Worldwide')}</span>${email ? `<a href="${esc(email)}">${esc(state.footer.email)}</a>` : '<span>INDEPENDENT · ARTIST-FIRST · BEYOND GENRE</span>'}</div>
    </footer>`;
  document.getElementById('newsletterForm')?.addEventListener('submit', handleNewsletterSubmit);
}

async function handleNewsletterSubmit(event) {
  event.preventDefault();
  const form = event.target;
  const data = new FormData(form);
  const endpoint = state.site.newsletter?.formEndpoint || '';
  if (endpoint) {
    try {
      const response = await fetch(endpoint, {method:'POST', body:data, headers:{Accept:'application/json'}});
      if (!response.ok) throw new Error('Signup endpoint returned an error.');
      form.reset(); showToast('Welcome to the frequency. Check your inbox to confirm.');
      return;
    } catch (error) { showToast(error.message || 'Unable to subscribe right now.'); return; }
  }
  if (state.footer.email) {
    const subject = encodeURIComponent('Join The Frequency — QFR Newsletter');
    const body = encodeURIComponent(`Please subscribe ${data.get('email')} to the Quantum Frequency Records newsletter.${data.get('genre') ? ` Favorite genre: ${data.get('genre')}.` : ''}`);
    window.location.href = `mailto:${state.footer.email}?subject=${subject}&body=${body}`;
    return;
  }
  showToast('Newsletter signup is not configured yet.');
}

function homeSlotCard(slotId,slot) {
  const record = resolveRef(state,slot.current);
  if (!record) return '';
  const type = slot.current.type;
  const artist = record.artistId ? artistFor(record.artistId) : null;
  const image = recordImage(record) || recordImage(artist);
  const title = record.title || record.name || 'Untitled';
  const subtitle = artist?.name || record.category || '';
  const href = routeFor(type,record.id);
  return `<article class="content-card"><a href="${href}"><div class="card-art">${imageTag(image,title)}</div><div class="card-body"><p class="card-kicker">${esc(slot.label)}</p><h3 class="card-title">${esc(title)}</h3><p class="card-subtitle">${esc(subtitle)}</p><p class="card-excerpt">${esc(record.excerpt || record.description || '')}</p><span class="card-action">Discover more ↗</span></div></a></article>`;
}

function renderHistory() {
  const groups = Object.entries(state.homeFeed.slots || {}).filter(([,slot])=>(slot.history||[]).length);
  if (!groups.length) return '';
  return `<details class="archive-details"><summary>Explore previous New section highlights</summary><div class="news-list">${groups.map(([key,slot])=>(slot.history||[]).map(ref=>{
    const rec=resolveRef(state,ref); if(!rec) return '';
    return `<article class="news-row"><span class="date">${esc(slot.label)}</span><h3>${esc(rec.title||rec.name||'Archived item')}</h3><p>${esc(rec.excerpt||rec.description||'')}</p><a class="card-action" href="${routeFor(ref.type,ref.id)}">Open archived item ↗</a></article>`;
  }).join('')).join('')}</div></details>`;
}

function waveSeparator() {
  return `<div class="wave-separator" aria-hidden="true"><svg viewBox="0 0 1200 60" preserveAspectRatio="none"><path class="wave-line" d="M0 32 L180 32 Q 215 30 240 32 T 300 31 Q 330 24 355 31 T 415 32 Q 445 36 470 31 T 530 30 Q 552 14 568 30 Q 582 46 596 26 Q 610 4 624 28 Q 640 40 668 31 T 740 32 Q 775 26 805 32 T 880 31 Q 915 36 950 31 T 1200 32"/></svg></div>`;
}

function streamCount(record) {
  const v = record?.stats?.month ?? record?.streamsMonth ?? record?.stats?.streamsMonth ?? record?.viewsMonth ?? record?.stats?.viewsMonth;
  return Number.isFinite(Number(v)) && Number(v) > 0 ? Number(v) : 0;
}
function formatCount(n) {
  if (!n) return '';
  if (n >= 1e6) return `${(n/1e6).toFixed(n >= 1e7 ? 0 : 1).replace(/\.0$/,'')}M`;
  if (n >= 1e3) return `${(n/1e3).toFixed(n >= 1e4 ? 0 : 1).replace(/\.0$/,'')}K`;
  return String(n);
}

// Hottest & Trending: most streamed artist, most streamed song and most
// viewed video of the last month (vault spec). Falls back to the curated
// monthly trending list when counts are not recorded yet.
function trendingCards() {
  const byCount = list => (list || []).filter(r => streamCount(r) > 0).sort((a,b)=>streamCount(b)-streamCount(a))[0];
  const picks = [
    ['MOST STREAMED ARTIST', byCount(state.records.artists), 'artists', 'streams'],
    ['MOST STREAMED SONG', byCount(state.records.songs), 'songs', 'streams'],
    ['MOST VIEWED VIDEO', byCount(state.records.videos), 'videos', 'views']
  ].filter(([,rec]) => rec);
  if (picks.length) {
    return picks.map(([label,rec,type,unit])=>{
      const artist = rec.artistId ? artistFor(rec.artistId) : null;
      const image = recordImage(rec) || recordImage(artist);
      return `<article class="content-card trend-card"><a href="${routeFor(type,rec.id)}"><div class="card-art">${imageTag(image,rec.title||rec.name)}</div><div class="card-body"><p class="card-kicker">${label}</p><h3 class="card-title">${esc(rec.title||rec.name)}</h3><p class="card-subtitle">${esc(artist?.name || (rec.genres||[]).join(' · ') || '')}</p><p class="trend-count">${formatCount(streamCount(rec))} ${unit} last month</p><span class="card-action">Explore ↗</span></div></a></article>`;
    }).join('');
  }
  const curated = (state.trending.monthly || []).slice().sort((a,b)=>a.rank-b.rank).slice(0,3);
  return curated.map(ref=>{
    const rec = resolveRef(state,ref); if (!rec) return '';
    const artist = rec.artistId ? artistFor(rec.artistId) : null;
    const image = recordImage(rec) || recordImage(artist);
    return `<article class="content-card trend-card"><a href="${routeFor(ref.type,rec.id)}"><div class="card-art">${imageTag(image,rec.title||rec.name)}</div><div class="card-body"><p class="card-kicker">TRENDING #${esc(ref.rank || '')}</p><h3 class="card-title">${esc(rec.title||rec.name)}</h3><p class="card-subtitle">${esc(artist?.name || '')}</p><span class="card-action">Explore ↗</span></div></a></article>`;
  }).join('');
}

function releaseLinks(record) {
  const links = record?.links || {};
  const labels = {spotify:'Spotify',appleMusic:'Apple Music',youtube:'YouTube',amazonMusic:'Amazon Music',tidal:'Tidal',deezer:'Deezer',bandcamp:'Bandcamp',buy:'Buy',store:'Buy'};
  return Object.entries(links).map(([key,url])=>{
    const safe = safeExternalUrl(url);
    return safe ? `<a class="release-link" href="${esc(safe)}" target="_blank" rel="noopener noreferrer">${esc(labels[key] || key)} ↗</a>` : '';
  }).join('');
}

function latestCards() {
  const slots = state.homeFeed.slots || {};
  const order = ['newestArtist','newestSingle','newestAlbum','labelAnnouncement','newestVideo'];
  const cards = order.map(key=>homeSlotCard(key, slots[key] || {label:key,current:null})).filter(Boolean);
  if (cards.length) return cards.join('');
  // Derive from the catalog when slots have not been curated yet.
  const newest = (list, dateKey) => (list || []).slice().sort((a,b)=>String(b[dateKey]||b.createdAt||'').localeCompare(String(a[dateKey]||a.createdAt||'')))[0];
  const derived = [
    ['NEWEST SIGNED ARTIST', newest(state.records.artists,'signedDate'), 'artists'],
    ['NEWEST SINGLE', newest((state.records.songs||[]).filter(x=>x.releaseType==='single'),'releaseDate'), 'songs'],
    ['NEWEST ALBUM', newest(state.records.albums,'releaseDate'), 'albums'],
    ['LATEST NEWS', newest(state.records.news,'publishDate'), 'news']
  ].filter(([,rec])=>rec);
  return derived.map(([label,rec,type])=>{
    const artist = rec.artistId ? artistFor(rec.artistId) : null;
    const image = recordImage(rec) || recordImage(artist);
    return `<article class="content-card"><a href="${routeFor(type,rec.id)}"><div class="card-art">${imageTag(image,rec.title||rec.name)}</div><div class="card-body"><p class="card-kicker">${label}</p><h3 class="card-title">${esc(rec.title||rec.name)}</h3><p class="card-subtitle">${esc(artist?.name || rec.category || '')}</p><p class="card-excerpt">${esc(rec.excerpt || rec.description || rec.bio || '')}</p><span class="card-action">Discover more ↗</span></div></a></article>`;
  }).join('');
}

function renderHome() {
  const home = state.site.home || {};
  const artists = state.records.artists || [];
  const songs = state.records.songs || [];
  const albums = state.records.albums || [];
  const videos = (state.records.videos || []).slice().sort((a,b)=>(b.releaseDate||'').localeCompare(a.releaseDate||''));
  const news = (state.records.news || []).slice().sort((a,b)=>(b.publishDate||'').localeCompare(a.publishDate||'')).slice(0,4);
  const featured = artistFor(home.featuredArtistId) || artists[0] || null;
  const featuredSong = featured ? songs.filter(x=>x.artistId===featured.id).sort((a,b)=>(b.releaseDate||'').localeCompare(a.releaseDate||''))[0] : null;
  const heroImage = home.heroImage || featured?.banner?.src || recordImage(featured) || '';
  const latest = latestCards();
  const trending = trendingCards();
  const releases = [...albums.map(r=>({...r,_type:'albums'})), ...songs.map(r=>({...r,_type:'songs'}))]
    .sort((a,b)=>(b.releaseDate||'').localeCompare(a.releaseDate||'')).slice(0,6);
  const values = (state.values || []).slice(0,3);
  const streaming = state.site.streaming || {};
  const platforms = (streaming.platforms || []).map(pl=>{
    const safe = safeExternalUrl(pl.url || '');
    return safe
      ? `<a class="platform-chip" href="${esc(safe)}" target="_blank" rel="noopener noreferrer">${esc(pl.name)}</a>`
      : `<span class="platform-chip">${esc(pl.name)}</span>`;
  }).join('');
  const store = state.site.store || {};

  const hero = `
    <section class="studio-hero">
      ${heroImage ? `<img class="hero-bg" src="${esc(asset(heroImage))}" alt="" fetchpriority="high">` : '<div class="studio-visual"><div class="studio-bars">' + Array.from({length:38},()=>'<i></i>').join('') + '</div></div>'}
      <div class="studio-content">
        <p class="hero-brand">${esc(state.site.brand?.name || 'Quantum Frequency Records')}</p>
        <span class="kicker">${esc(home.eyebrow || 'A NEW WAVE OF SOUND')}</span>
        <h1>${esc(home.headline || 'A New Frequency Of Creation.')}</h1>
        <p>${esc(home.subheadline || '')}</p>
        <div class="hero-actions">
          <a class="btn primary" href="#/artists">Explore Artists ↗</a>
          ${videos[0] ? `<button class="btn" type="button" data-action="play-video" data-id="${esc(videos[0].id)}">▶ Watch Showreel</button>` : '<a class="btn" href="#/videos">▶ Watch Showreel</a>'}
          ${featuredSong ? `<button class="btn" type="button" data-action="play-song" data-id="${esc(featuredSong.id)}">▶ Play Latest Single</button>` : ''}
        </div>
      </div>
    </section>`;

  const latestSection = latest ? `
    <section class="section"><div class="wrap">
      <div class="section-heading"><div><span class="kicker">THE LATEST SIGNALS</span><h2>${esc(home.newTitle || 'Latest At QFR')}</h2><p>${esc(home.newSubtitle || '')}</p></div></div>
      <div class="card-grid">${latest}</div>${renderHistory()}
    </div></section>` : '';

  const featuredSection = featured ? `
    <section class="section featured-artist"><div class="wrap featured-grid">
      <div class="featured-art">${imageTag(featured.banner?.src || recordImage(featured), featured.name)}</div>
      <div class="featured-copy">
        <span class="kicker">FEATURED ARTIST · SIGNED TO QFR</span>
        <h2>${esc(featured.name)}</h2>
        <p class="featured-meta">${esc([(featured.genres||[]).join(' · '), featured.hometown, featured.signedDate ? `Signed ${formatDate(featured.signedDate)}` : ''].filter(Boolean).join(' · '))}</p>
        <p>${esc(featured.description || featured.bio || '')}</p>
        ${featuredSong ? `<p class="featured-release">Latest release: <strong>${esc(featuredSong.title)}</strong>${featuredSong.releaseDate ? ` · ${esc(formatDate(featuredSong.releaseDate))}` : ''}</p>` : ''}
        <div class="hero-actions">
          ${featuredSong ? `<button class="btn primary" type="button" data-action="play-song" data-id="${esc(featuredSong.id)}">▶ Play Latest Release</button>` : ''}
          <a class="btn" href="${routeFor('artists',featured.id)}">Visit Artist Page ↗</a>
        </div>
        ${releaseLinks(featuredSong || featured) ? `<div class="release-links">${releaseLinks(featuredSong || featured)}</div>` : ''}
      </div>
    </div></section>` : '';

  const releasesSection = releases.length ? `
    <section class="section"><div class="wrap">
      <div class="section-heading"><div><span class="kicker">HEAR WHAT'S NEW</span><h2>Latest Releases</h2><p>Singles and albums from across the Quantum Frequency Records catalog.</p></div><a class="text-link" href="#/music">All music ↗</a></div>
      <div class="release-rail">${releases.map(rec=>{
        const artist = artistFor(rec.artistId);
        const image = recordImage(rec) || recordImage(artist);
        return `<article class="content-card release-card"><div class="card-art">${imageTag(image,rec.title)}</div><div class="card-body">
          <p class="card-kicker">${esc(rec._type==='albums' ? (rec.releaseType||'Album') : (rec.releaseType==='single'?'Single':'Track'))}${rec.releaseDate ? ` · ${esc(formatDate(rec.releaseDate))}` : ''}</p>
          <h3 class="card-title">${esc(rec.title)}</h3><p class="card-subtitle">${esc(artist?.name || '')}${rec.genre ? ` · ${esc(rec.genre)}` : ''}</p>
          <div class="release-actions">${rec._type==='songs' ? `<button class="btn small primary" type="button" data-action="play-song" data-id="${esc(rec.id)}">▶ Play</button>` : ''}<a class="text-link" href="${routeFor(rec._type,rec.id)}">Details ↗</a></div>
          ${releaseLinks(rec) ? `<div class="release-links">${releaseLinks(rec)}</div>` : ''}
        </div></article>`;
      }).join('')}</div>
    </div></section>` : '';

  const trendingSection = trending ? `
    <section class="section"><div class="wrap">
      <div class="section-heading"><div><span class="kicker">LABEL PULSE</span><h2>${esc(home.trendingTitle || 'Hottest & Trending')}</h2><p>${esc(home.trendingSubtitle || '')}</p></div></div>
      <div class="card-grid">${trending}</div>
    </div></section>` : '';

  const rosterSection = artists.length ? `
    <section class="section"><div class="wrap">
      <div class="section-heading"><div><span class="kicker">THE ROSTER</span><h2>${esc(home.featuredArtistsTitle || 'The Artists')}</h2><p>${esc(home.featuredArtistsText || '')}</p></div><a class="text-link" href="#/artists">View all artists ↗</a></div>
      <div class="card-grid">${artists.slice(0,6).map(artist=>`<article class="content-card"><a href="${routeFor('artists',artist.id)}"><div class="card-art">${imageTag(artist.banner?.src || recordImage(artist),artist.name)}</div><div class="card-body"><p class="card-kicker">${esc((artist.genres||[]).join(' · ') || 'QFR ARTIST')}</p><h3 class="card-title">${esc(artist.name)}</h3><p class="card-subtitle">${esc([artist.hometown, artist.signedDate ? `Signed ${formatDate(artist.signedDate)}` : ''].filter(Boolean).join(' · '))}</p><span class="card-action">Artist profile ↗</span></div></a></article>`).join('')}</div>
    </div></section>` : '';

  const newsSection = news.length ? `
    <section class="section"><div class="wrap">
      <div class="section-heading"><div><span class="kicker">FROM THE LABEL</span><h2>${esc(home.newsTitle || 'Latest News')}</h2><p>${esc(home.newsSubtitle || '')}</p></div><a class="text-link" href="#/news">View all news ↗</a></div>
      <div class="news-magazine">
        <article class="news-feature">${recordImage(news[0]) ? `<div class="card-art">${imageTag(recordImage(news[0]),news[0].title)}</div>` : ''}<span class="date">${esc((news[0].category||'NEWS').toUpperCase())} · ${esc(formatDate(news[0].publishDate))}</span><h3>${esc(news[0].title)}</h3><p>${esc(news[0].excerpt||'')}</p><a class="card-action" href="${routeFor('news',news[0].id)}">Read story ↗</a></article>
        <div class="news-side">${news.slice(1).map(item=>`<article class="news-row"><span class="date">${esc((item.category||'NEWS').toUpperCase())} · ${esc(formatDate(item.publishDate))}</span><h3>${esc(item.title)}</h3><p>${esc(item.excerpt||'')}</p><a class="card-action" href="${routeFor('news',item.id)}">Read story ↗</a></article>`).join('')}</div>
      </div>
    </div></section>` : '';

  const watchSection = videos.length ? `
    <section class="section"><div class="wrap">
      <div class="section-heading"><div><span class="kicker">EXPERIENCE THE MUSIC</span><h2>Video Spotlight</h2><p>Music videos, visualizers, live performances and behind-the-scenes footage.</p></div><a class="text-link" href="#/videos">All videos ↗</a></div>
      <div class="card-grid">${videos.slice(0,3).map(videoCard).join('')}</div>
    </div></section>` : '';

  const aboutSection = `
    <section class="section values-section"><div class="wrap">
      <div class="section-heading"><div><span class="kicker">WHAT WE STAND FOR</span><h2>9 Values. One Label.</h2><p>${esc(home.missionText || '')}</p></div><a class="text-link" href="#/about">Our story ↗</a></div>
      <div class="values-boxes" role="tablist" aria-label="Quantum Frequency Records values">
        ${(state.values || []).map((value,i)=>`<button class="value-box ${i===0?'active':''}" type="button" role="tab" aria-selected="${i===0}" data-value-index="${i}"><span class="value-number">${String(value.number).padStart(2,'0')}</span><span class="value-word">${esc(value.word || value.title)}</span><span class="value-label">Quantum Frequency Records</span></button>`).join('')}
      </div>
      <div class="value-detail" id="valueDetail" aria-live="polite">
        ${(state.values || []).map((value,i)=>`<article class="value-detail-panel ${i===0?'active':''}" data-value-panel="${i}" ${i===0?'':'hidden'}><span class="kicker">VALUE ${String(value.number).padStart(2,'0')} / 09</span><h3>${esc(value.title)}</h3><p>${esc(value.detail || value.description)}</p></article>`).join('')}
        <div class="value-progress" aria-hidden="true"><span id="valueProgressBar"></span></div>
      </div>
    </div></section>`;

  // Announcements: label news merged with signings and releases, newest
  // first, latest five, horizontal scroll. New signings/releases appear
  // here automatically once their records are added.
  const announcementItems = [
    ...news.map(item=>({date:item.publishDate||'',kicker:(item.category||'NEWS').toUpperCase(),title:item.title,excerpt:item.excerpt||'',image:recordImage(item),href:routeFor('news',item.id),action:'Read announcement'})),
    ...artists.filter(a=>a.signedDate).map(a=>({date:a.signedDate,kicker:'NEW SIGNING',title:`${a.name} Signs To Quantum Frequency Records`,excerpt:[(a.genres||[]).join(' · '),a.hometown].filter(Boolean).join(' · ') + (a.description?` — ${a.description}`:''),image:a.logo?.src||a.banner?.src||recordImage(a),href:routeFor('artists',a.id),action:'Meet the artist'})),
    ...songs.filter(x=>x.releaseDate).map(x=>({date:x.releaseDate,kicker:x.releaseType==='single'?'NEW SINGLE':'NEW RELEASE',title:x.title,excerpt:[artistFor(x.artistId)?.name,x.genre].filter(Boolean).join(' · '),image:recordImage(x)||recordImage(artistFor(x.artistId)),href:routeFor('songs',x.id),action:'Listen now'})),
    ...albums.filter(x=>x.releaseDate).map(x=>({date:x.releaseDate,kicker:'NEW ALBUM',title:x.title,excerpt:[artistFor(x.artistId)?.name,x.genre].filter(Boolean).join(' · '),image:recordImage(x)||recordImage(artistFor(x.artistId)),href:routeFor('albums',x.id),action:'Explore the album'}))
  ].sort((a,b)=>String(b.date).localeCompare(String(a.date))).slice(0,5);
  const announcementsSection = announcementItems.length ? `
    <section class="section announcements-section"><div class="wrap">
      <div class="section-heading"><div><span class="kicker">FROM THE LABEL</span><h2>Latest News &amp; Announcements</h2><p>Signings, releases and label announcements — newest first.</p></div><a class="text-link" href="#/news">All news ↗</a></div>
      <div class="announcement-rail">
        ${announcementItems.map(item=>`<article class="content-card announcement-card"><a href="${item.href}"><div class="card-art">${imageTag(item.image,item.title)}</div><div class="card-body"><p class="card-kicker">${esc(item.kicker)}${item.date?` · ${esc(formatDate(item.date))}`:''}</p><h3 class="card-title">${esc(item.title)}</h3><p class="card-excerpt">${esc(item.excerpt)}</p><span class="card-action">${esc(item.action)} ↗</span></div></a></article>`).join('')}
      </div>
    </div></section>` : '';

  const storeSection = `
    <section class="section compact"><div class="wrap store-preview">
      <div><span class="kicker">SUPPORT THE ARTISTS</span><h2>${esc(store.title || 'The QFR Store')}</h2><p>${esc(store.subtitle || '')}</p></div>
      <div class="store-preview-actions"><span class="store-status">${esc(store.status || 'COMING SOON')}</span><a class="btn primary" href="#/store">Visit The Store ↗</a></div>
    </div></section>
    ${platforms ? `<section class="section compact streaming-row"><div class="wrap"><span class="kicker">${esc(streaming.title || 'Listen Everywhere')}</span><p class="muted">${esc(streaming.text || '')}</p><div class="platform-row">${platforms}</div></div></section>` : ''}`;

  return [hero, latestSection, featuredSection, releasesSection, trendingSection, rosterSection, watchSection, aboutSection, announcementsSection, storeSection].filter(Boolean).join(waveSeparator());
}

function renderArtists() {
  const copy=pageCopy('artists','Artists','');
  const artists=state.records.artists||[];
  const cards=artists.map(item=>`<article class="content-card" data-search="${esc([item.name,...(item.genres||[]),item.hometown].join(' ').toLowerCase())}"><a href="${routeFor('artists',item.id)}"><div class="card-art">${imageTag(recordImage(item),item.name)}</div><div class="card-body"><p class="card-kicker">${esc((item.genres||[]).join(' · '))}</p><h2 class="card-title">${esc(item.name)}</h2><p class="card-subtitle">${esc(item.hometown||'')}</p><p class="card-excerpt">${esc(item.bio||'')}</p><span class="card-action">Explore artist ↗</span></div></a></article>`).join('');
  return `${pageHero(copy.kicker||'THE QFR ROSTER',copy.title,copy.subtitle)}<section class="section"><div class="wrap"><div class="filter-bar"><input id="artistSearch" type="search" placeholder="Search artists or genres..." aria-label="Search artists"></div><div class="card-grid" id="artistGrid">${cards || emptyState(state.site.emptyStates?.artists||'',true)}</div></div></section>`;
}

function renderArtistDetail(id) {
  const artist=getRecord(state,'artists',id);
  if(!artist) return `${pageHero('ARTIST PROFILE','Artist Not Found','This artist profile may have moved or has not been added yet.')}<section class="section"><div class="wrap">${emptyState('No artist record is connected to this address.',true)}</div></section>`;
  const songs=(state.records.songs||[]).filter(s=>s.artistId===id);
  const albums=(state.records.albums||[]).filter(a=>a.artistId===id);
  const videos=(state.records.videos||[]).filter(v=>v.artistId===id);
  const img=recordImage(artist);
  return `${pageHero((artist.genres||[]).join(' · ')||'QFR ARTIST',artist.name,artist.hometown||'Quantum Frequency Records')}
    <section class="section"><div class="wrap detail-layout"><div>${img?`<img class="detail-art" src="${esc(asset(img))}" alt="${esc(artist.name)}">`:'<div class="detail-art"></div>'}</div><div><span class="kicker">ARTIST PROFILE</span><h2 class="page-title" style="font-size:3rem">${esc(artist.name)}</h2><p class="detail-copy">${esc(artist.bio||'Artist biography coming soon.')}</p>${artist.hometown?`<p class="muted">Based in ${esc(artist.hometown)}</p>`:''}<div class="social-links">${Object.entries(artist.socials||{}).filter(([,url])=>safeExternalUrl(url)).map(([key,url])=>`<a href="${esc(safeExternalUrl(url))}" target="_blank" rel="noopener">${esc(socialNames[key]||key)}</a>`).join('')}</div></div></div></section>
    <section class="section"><div class="wrap"><div class="section-heading"><div><span class="kicker">DISCOGRAPHY</span><h2>Music</h2></div></div>${albums.length?`<div class="card-grid">${albums.map(a=>albumCard(a)).join('')}</div>`:''}${songs.length?`<div class="admin-record-list">${songs.map(song=>songRow(song)).join('')}</div>`:''}${(!albums.length&&!songs.length)?emptyState('Releases for this artist will appear here when added.',true):''}</div></section>
    <section class="section"><div class="wrap"><div class="section-heading"><div><span class="kicker">WATCH</span><h2>Videos</h2></div></div>${videos.length?`<div class="card-grid">${videos.map(videoCard).join('')}</div>`:emptyState('No videos have been added for this artist yet.',true)}</div></section>`;
}

function albumCard(album) {
  const artist=artistFor(album.artistId);
  const art=recordImage(album)||recordImage(artist);
  return `<article class="content-card" data-artist="${esc(album.artistId||'')}"><a href="${routeFor('albums',album.id)}"><div class="card-art">${imageTag(art,album.title)}</div><div class="card-body"><p class="card-kicker">${esc(album.releaseType||'ALBUM')} · ${esc(formatDate(album.releaseDate))}</p><h3 class="card-title">${esc(album.title)}</h3><p class="card-subtitle">${esc(artist?.name||'')}</p><span class="card-action">View album ↗</span></div></a></article>`;
}
function songRow(song) {
  const artist=artistFor(song.artistId);
  return `<div class="admin-record"><div><strong>${esc(song.title)}</strong><br><span>${esc(artist?.name||'')} · ${esc(song.genre||'')} · ${esc(formatDate(song.releaseDate))}</span></div><button class="btn small" type="button" data-action="play-song" data-id="${esc(song.id)}">▶ Play</button><a class="text-link" href="${routeFor('songs',song.id)}">Details ↗</a></div>`;
}
function videoCard(video) {
  const artist=artistFor(video.artistId);
  const art=recordImage(video)||recordImage(artist);
  return `<article class="content-card"><div class="card-art">${imageTag(art,video.title)}</div><div class="card-body"><p class="card-kicker">${esc(video.category||'VIDEO')} · ${esc(formatDate(video.releaseDate))}</p><h3 class="card-title">${esc(video.title)}</h3><p class="card-subtitle">${esc(artist?.name||'QFR')}</p><p class="card-excerpt">${esc(video.description||'')}</p><button class="card-action" type="button" data-action="play-video" data-id="${esc(video.id)}">Play video ▶</button></div></article>`;
}

function renderMusic() {
  const copy=pageCopy('music','Music','');
  const albums=state.records.albums||[];
  const songs=state.records.songs||[];
  const artists=state.records.artists||[];
  const artistFilter=`<option value="">All artists</option>${artists.map(a=>`<option value="${esc(a.id)}">${esc(a.name)}</option>`).join('')}`;
  const albumCards=albums.map(albumCard).join('');
  const songRows=songs.map(songRow).join('');
  return `${pageHero(copy.kicker||'THE CATALOG',copy.title,copy.subtitle)}<section class="section"><div class="wrap"><div class="filter-bar"><input id="musicSearch" type="search" placeholder="Search songs, albums or genres..." aria-label="Search music"><select id="musicArtistFilter" aria-label="Filter by artist">${artistFilter}</select></div><div class="section-heading"><div><span class="kicker">ALBUMS & EPS</span><h2>Albums</h2></div></div><div class="card-grid" id="albumGrid">${albumCards||emptyState(state.site.emptyStates?.music||'',true)}</div><div class="section-heading" style="margin-top:3rem"><div><span class="kicker">SINGLES & TRACKS</span><h2>All Songs</h2></div></div><div class="admin-record-list" id="songList">${songRows||emptyState(state.site.emptyStates?.music||'',true)}</div></div></section>`;
}

function renderAlbumDetail(id) {
  const album=getRecord(state,'albums',id);
  if(!album) return `${pageHero('ALBUM','Album Not Found','This release may not be available yet.')}<section class="section"><div class="wrap">${emptyState('No album record is connected to this address.',true)}</div></section>`;
  const artist=artistFor(album.artistId);
  const tracks=(album.trackIds||[]).map(trackId=>getRecord(state,'songs',trackId)).filter(Boolean);
  const art=recordImage(album)||recordImage(artist);
  return `${pageHero(album.releaseType||'ALBUM',album.title,artist?.name||'') }<section class="section"><div class="wrap detail-layout"><div>${art?`<img class="detail-art" src="${esc(asset(art))}" alt="${esc(album.title)}">`:'<div class="detail-art"></div>'}</div><div><span class="kicker">${esc(formatDate(album.releaseDate))}</span><h2 class="page-title" style="font-size:3rem">${esc(album.title)}</h2><p class="muted">${esc(artist?.name||'')}</p><p class="detail-copy">${esc(album.description||'')}</p><div class="metadata-grid"><div class="metadata-cell"><span>Genre</span><strong>${esc(album.genre||'—')}</strong></div><div class="metadata-cell"><span>Tracks</span><strong>${tracks.length||album.trackIds?.length||0}</strong></div></div>${releaseLinks(album)?`<div class="release-links" style="margin-top:1.2rem">${releaseLinks(album)}</div>`:''}</div></div></section><section class="section"><div class="wrap"><h2 class="page-title" style="font-size:2.8rem">Track Listing</h2><div class="admin-record-list">${tracks.map(songRow).join('')||emptyState('Stream the full album on the Quantum Frequency Records YouTube channel using the link above.',false)}</div></div></section>`;
}

function renderSongDetail(id) {
  const song=getRecord(state,'songs',id);
  if(!song) return `${pageHero('SONG','Song Not Found','This track may not be available yet.')}<section class="section"><div class="wrap">${emptyState('No song record is connected to this address.',true)}</div></section>`;
  const artist=artistFor(song.artistId);
  const art=recordImage(song)||recordImage(artist);
  return `${pageHero(song.releaseType==='single'?'SINGLE':'TRACK',song.title,artist?.name||'') }<section class="section"><div class="wrap detail-layout"><div>${art?`<img class="detail-art" src="${esc(asset(art))}" alt="${esc(song.title)}">`:'<div class="detail-art"></div>'}<button class="btn primary" style="margin-top:1rem;width:100%" data-action="play-song" data-id="${esc(song.id)}" type="button">▶ Play Track</button></div><div><span class="kicker">${esc(formatDate(song.releaseDate))}</span><h2 class="page-title" style="font-size:3rem">${esc(song.title)}</h2><p class="muted">${esc(artist?.name||'')} · ${esc(song.genre||'')}</p><p class="detail-copy">${esc(song.description||'')}</p><div class="metadata-grid"><div class="metadata-cell"><span>Release type</span><strong>${esc(song.releaseType||'Track')}</strong></div><div class="metadata-cell"><span>Duration</span><strong>${song.durationSec?`${Math.floor(song.durationSec/60)}:${String(song.durationSec%60).padStart(2,'0')}`:'—'}</strong></div><div class="metadata-cell"><span>Artist</span><strong>${esc(artist?.name||'—')}</strong></div><div class="metadata-cell"><span>Released</span><strong>${esc(formatDate(song.releaseDate)||'—')}</strong></div></div></div></div></section>${song.lyrics?`<section class="section"><div class="wrap"><div class="section-heading"><div><span class="kicker">THE WORDS</span><h2>Lyrics</h2><p class="muted">${esc(song.title)} — ${esc(artist?.name||'')}</p></div></div><div class="lyrics">${esc(song.lyrics)}</div></div></section>`:''}`;
}

function renderVideos() {
  const copy=pageCopy('videos','Videos','');
  const videos=state.records.videos||[];
  return `${pageHero(copy.kicker||'WATCH & LISTEN',copy.title,copy.subtitle)}<section class="section"><div class="wrap"><div class="card-grid">${videos.map(videoCard).join('')||emptyState(state.site.emptyStates?.videos||'',true)}</div></div></section>`;
}

function renderNews() {
  const copy=pageCopy('news','News','');
  const news=(state.records.news||[]).slice().sort((a,b)=>(b.publishDate||'').localeCompare(a.publishDate||''));
  return `${pageHero(copy.kicker||'THE LATEST',copy.title,copy.subtitle)}<section class="section"><div class="wrap"><div class="filter-bar"><input id="newsSearch" type="search" placeholder="Search news and announcements..." aria-label="Search news"><select id="newsCategory" aria-label="Filter news"><option value="">All categories</option><option value="label">Label</option><option value="artist">Artist</option><option value="release">Releases</option><option value="industry">Editorial</option></select></div><div class="news-list" id="newsList">${news.map(item=>`<article class="news-row" data-category="${esc(item.category||'')}" data-search="${esc([item.title,item.excerpt,item.body].join(' ').toLowerCase())}"><span class="date">${esc((item.category||'NEWS').toUpperCase())} · ${esc(formatDate(item.publishDate))}</span><h3>${esc(item.title)}</h3><p>${esc(item.excerpt||'')}</p><a class="card-action" href="${routeFor('news',item.id)}">Read story ↗</a></article>`).join('')||emptyState(state.site.emptyStates?.news||'',true)}</div></div></section>`;
}

function renderNewsDetail(id) {
  const item=getRecord(state,'news',id);
  if(!item) return `${pageHero('QFR NEWS','Story Not Found','This story may have moved.')}<section class="section"><div class="wrap">${emptyState('No news record is connected to this address.',true)}</div></section>`;
  const img=recordImage(item);
  return `${pageHero((item.category||'NEWS').toUpperCase(),item.title,formatDate(item.publishDate))}<section class="section"><div class="wrap" style="max-width:850px">${img?`<img class="detail-art" style="aspect-ratio:16/8;max-width:none;margin-bottom:1.5rem" src="${esc(asset(img))}" alt="${esc(item.title)}">`:''}<p class="detail-copy">${esc(item.body||item.excerpt||'')}</p><a class="text-link" href="#/news">← Back to News</a></div></section>`;
}

function renderAbout() {
  const copy=state.site.aboutPage||{};
  const values=(state.values||[]).map(value=>`<article class="value-card"><span class="value-number">${String(value.number).padStart(2,'0')}</span><h3>${esc(value.title)}</h3><p>${esc(value.description)}</p></article>`).join('');
  return `${pageHero('OUR STORY',copy.title||'About Quantum Frequency Records',copy.subtitle||'')}<section class="section"><div class="wrap"><div class="detail-copy" style="max-width:850px;font-size:1.1rem">${esc(copy.intro||'')}</div><div class="admin-grid" style="margin-top:2rem"><article class="prose-panel"><span class="kicker">01 / PURPOSE</span><h2>${esc(copy.missionTitle||'The Mission')}</h2><p>${esc(copy.mission||'')}</p></article><article class="prose-panel"><span class="kicker">02 / PROCESS</span><h2>${esc(copy.approachTitle||'How We Work')}</h2><p>${esc(copy.approach||'')}</p></article><article class="prose-panel wide"><span class="kicker">03 / CREATION</span><h2>${esc(copy.aiTitle||'Technology With Intention')}</h2><p>${esc(copy.ai||'')}</p></article></div></div></section><section class="section"><div class="wrap"><div class="section-heading"><div><span class="kicker">OUR FOUNDATION</span><h2>9 Values. One Label.</h2></div></div><div class="values-grid">${values}</div></div></section><section class="section"><div class="wrap"><div class="quote-panel"><p>${esc(copy.closingQuote||'Every artist has a frequency.')}</p></div></div></section>`;
}

function renderGallery() {
  const copy=pageCopy('gallery','Gallery','');
  const items=state.records.gallery||[];
  return `${pageHero(copy.kicker||'VISUAL ARCHIVE',copy.title,copy.subtitle)}<section class="section"><div class="wrap"><div class="card-grid">${items.map(item=>`<article class="content-card"><div class="card-art">${imageTag(recordImage(item),item.title||'Gallery image')}</div><div class="card-body"><h3 class="card-title">${esc(item.title||'Untitled image')}</h3><p class="card-subtitle">${esc(item.category||'')}</p></div></article>`).join('')||emptyState(state.site.emptyStates?.gallery||'',true)}</div></div></section>`;
}

function renderContact() {
  const copy=pageCopy('contact','Get In Touch','');
  const types=state.contact.inquiryTypes||[];
  const labelSocials=Object.entries(state.footer.socials||{}).filter(([,url])=>safeExternalUrl(url));
  const directory=[
    {name:state.footer.labelName||'Quantum Frequency Records',email:state.contact.email,socials:labelSocials},
    ...(state.records.artists||[]).map(a=>({name:a.name,email:a.email,socials:Object.entries(a.socials||{}).filter(([k,url])=>k!=='email'&&safeExternalUrl(url)),href:routeFor('artists',a.id)}))
  ];
  const socialLabel={youtube:'YouTube',youtubePlaylist:'YouTube Playlist',x:'X',instagram:'Instagram',facebook:'Facebook',tiktok:'TikTok',spotify:'Spotify',appleMusic:'Apple Music'};
  return `${pageHero(copy.kicker||'CONNECT WITH QFR',copy.title,copy.subtitle)}
  <section class="section"><div class="wrap contact-layout">
    <div class="contact-info"><span class="kicker">START A CONVERSATION</span><h2 class="page-title" style="font-size:3rem">${esc(copy.sideTitle||'Let’s Connect.')}</h2><p>${esc(copy.sideText||'For general questions, artist submissions, licensing, collaborations, feedback or press inquiries, send a note.')}</p>
      <div class="contact-directory">${directory.map(d=>`<div class="contact-card"><h3>${d.href?`<a href="${d.href}">${esc(d.name)}</a>`:esc(d.name)}</h3>${d.email?`<p><a class="text-link" href="mailto:${esc(d.email)}">${esc(d.email)}</a></p>`:''}<div class="release-links">${d.socials.map(([k,url])=>`<a class="release-link" href="${esc(safeExternalUrl(url))}" target="_blank" rel="noopener noreferrer">${esc(socialLabel[k]||k)} ↗</a>`).join('')}</div></div>`).join('')}</div>
      <p class="form-note">${esc(state.contact.notice||'')}</p>
    </div>
    <form class="form-stack" id="contactForm"><div class="form-grid"><label>Your name<input name="name" required></label><label>Email address<input name="email" type="email" required></label></div><label>Reason for reaching out<select name="reason">${types.map(t=>`<option value="${esc(t.id)}">${esc(t.label)}</option>`).join('')}</select></label><label>Artist / song / subject<input name="subject" placeholder="Optional"></label><label>Message<textarea name="message" required placeholder="Tell us what is on your mind..."></textarea></label><button class="btn primary" type="submit">Send Inquiry ↗</button><p class="form-note">Submitting opens your email app addressed to Quantum Frequency Records.</p></form>
  </div></section>`;
}

function renderStore() {
  const store=state.site.store||{};
  return `${pageHero('QFR MERCHANDISE',store.title||'The QFR Store',store.subtitle||'')}<section class="section"><div class="wrap"><div class="store-panel"><div><strong>${esc(store.status||'COMING SOON')}</strong><h2>${esc(store.title||'The QFR Store')}</h2><p>${esc(store.subtitle||'')}</p><a class="btn" href="#/contact">Contact The Label ↗</a></div></div></div></section>`;
}

function renderLegal(kind) {
  const legal=state.site.legal||{};
  const pages={
    privacy:[legal.privacyTitle||'Privacy Policy',legal.privacyText||''],
    terms:[legal.termsTitle||'Terms Of Use',legal.termsText||''],
    cookies:[legal.cookieTitle||'Cookie Policy',legal.cookieText||''],
    returns:[legal.returnTitle||'Return Policy',legal.returnText||'']
  };
  const [title,text]=pages[kind]||pages.privacy;
  return `${pageHero('QFR INFORMATION',title,'')}<section class="section"><div class="wrap" style="max-width:850px"><div class="prose-panel"><p>${esc(text)}</p></div></div></section>`;
}

function renderSearch() {
  const groups = [
    ['Artists','artists',state.records.artists||[]],
    ['Songs','songs',state.records.songs||[]],
    ['Albums','albums',state.records.albums||[]],
    ['Videos','videos',state.records.videos||[]],
    ['News','news',state.records.news||[]]
  ];
  const results = groups.flatMap(([label,type,records])=>records.map(rec=>{
    const artist = rec.artistId ? artistFor(rec.artistId) : null;
    const haystack = [rec.title,rec.name,artist?.name,rec.genre,(rec.genres||[]).join(' '),rec.hometown,rec.category,rec.description,rec.excerpt].join(' ').toLowerCase();
    return `<article class="content-card" data-search="${esc(haystack)}"><a href="${routeFor(type,rec.id)}"><div class="card-art">${imageTag(recordImage(rec)||recordImage(artist),rec.title||rec.name)}</div><div class="card-body"><p class="card-kicker">${esc(label.replace(/s$/,'').toUpperCase())}</p><h3 class="card-title">${esc(rec.title||rec.name)}</h3><p class="card-subtitle">${esc(artist?.name || rec.hometown || rec.category || '')}</p><span class="card-action">Open ↗</span></div></a></article>`;
  })).join('');
  return `${pageHero('SEARCH QFR','Search','Find artists, songs, albums, videos and news across Quantum Frequency Records.')}
    <section class="section"><div class="wrap">
      <div class="filter-bar"><input id="globalSearch" type="search" placeholder="Search artists, songs, albums..." aria-label="Search QFR" autofocus></div>
      <div class="card-grid" id="searchGrid">${results || emptyState('The catalog is being tuned. Search will light up as artists and releases are added.',false)}</div>
      <p class="muted" id="searchNoResults" hidden>No matches in the QFR catalog.</p>
    </div></section>`;
}

function renderRoute() {
  const route=(decodeURIComponent(location.hash.replace(/^#\/?/,''))||'home').split('/');
  const page=route[0]; const id=route[1]||'';
  if(page==='home') app.innerHTML=renderHome();
  else if(page==='artists') app.innerHTML=renderArtists();
  else if(page==='artist') app.innerHTML=renderArtistDetail(id);
  else if(page==='music') app.innerHTML=renderMusic();
  else if(page==='album') app.innerHTML=renderAlbumDetail(id);
  else if(page==='song') app.innerHTML=renderSongDetail(id);
  else if(page==='videos') app.innerHTML=renderVideos();
  else if(page==='video') {
    const video=getRecord(state,'videos',id);
    app.innerHTML=video?`${pageHero('VIDEO',video.title,video.description||'')}<section class="section"><div class="wrap">${videoCard(video)}</div></section>`:`${pageHero('VIDEO','Video Not Found','')}<section class="section"><div class="wrap">${emptyState('No video record is connected to this address.',true)}</div></section>`;
    if(video) window.setTimeout(()=>playVideo(video),0);
  }
  else if(page==='news') app.innerHTML=id?renderNewsDetail(id):renderNews();
  else if(page==='about') app.innerHTML=renderAbout();
  else if(page==='gallery') app.innerHTML=renderGallery();
  else if(page==='contact') app.innerHTML=renderContact();
  else if(page==='store') app.innerHTML=renderStore();
  else if(page==='search') app.innerHTML=renderSearch();
  else if(['privacy','terms','cookies','returns'].includes(page)) app.innerHTML=renderLegal(page);
  else if(page==='admin') app.innerHTML=`${pageHero('QFR MANAGEMENT','Label Studio','A practical workspace for adding and organizing the label catalog.')}${renderAdmin(state)}`;
  else app.innerHTML=`${pageHero('QFR','Page Not Found','The page you requested is not part of this site.')}<section class="section"><div class="wrap"><a class="btn primary" href="#/home">Return Home</a></div></section>`;
  renderHeader(page);
  renderFooter();
  document.title = `${page==='home'?'Home':page.charAt(0).toUpperCase()+page.slice(1)} — ${state.site.brand?.name||'Quantum Frequency Records'}`;
  attachPageFilters();
  app.focus({preventScroll:true});
}

function initValuesCarousel() {
  const boxes=[...document.querySelectorAll('.value-box')];
  const panels=[...document.querySelectorAll('[data-value-panel]')];
  const bar=document.getElementById('valueProgressBar');
  if(!boxes.length||!panels.length) return;
  if(window.__qfValuesTimer) { clearInterval(window.__qfValuesTimer); window.__qfValuesTimer=null; }
  let index=0, paused=false;
  const DURATION=4500;
  const show=i=>{
    index=(i+boxes.length)%boxes.length;
    boxes.forEach((b,j)=>{b.classList.toggle('active',j===index);b.setAttribute('aria-selected',j===index?'true':'false');});
    panels.forEach((panel,j)=>{panel.hidden=j!==index;panel.classList.toggle('active',j===index);});
    if(bar){bar.style.transition='none';bar.style.width='0%';void bar.offsetWidth;
      if(!paused&&!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches){bar.style.transition=`width ${DURATION}ms linear`;bar.style.width='100%';}}
  };
  boxes.forEach((box,i)=>box.addEventListener('click',()=>{paused=true;show(i);}));
  const section=document.querySelector('.values-section');
  section?.addEventListener('mouseenter',()=>{paused=true;show(index);});
  section?.addEventListener('mouseleave',()=>{paused=false;show(index);});
  section?.addEventListener('focusin',()=>{paused=true;});
  show(0);
  if(!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches){
    window.__qfValuesTimer=setInterval(()=>{if(!paused&&document.querySelector('.value-box'))show(index+1);},DURATION);
  }
}

function attachPageFilters() {
  initValuesCarousel();
  const globalSearch=document.getElementById('globalSearch');
  globalSearch?.addEventListener('input',()=>{
    const value=globalSearch.value.trim().toLowerCase();
    let visible=0;
    document.querySelectorAll('#searchGrid [data-search]').forEach(card=>{card.hidden=!!value&&!card.dataset.search.includes(value); if(!card.hidden) visible++;});
    const none=document.getElementById('searchNoResults'); if(none) none.hidden=visible>0;
  });
  const artistSearch=document.getElementById('artistSearch');
  artistSearch?.addEventListener('input',()=>{
    const value=artistSearch.value.toLowerCase();
    document.querySelectorAll('#artistGrid [data-search]').forEach(card=>{card.hidden=!card.dataset.search.includes(value);});
  });
  const musicSearch=document.getElementById('musicSearch');
  const musicArtist=document.getElementById('musicArtistFilter');
  const filterMusic=()=>{
    const q=(musicSearch?.value||'').toLowerCase(); const artist=musicArtist?.value||'';
    document.querySelectorAll('#albumGrid .content-card').forEach(card=>{card.hidden=(!!q&&!card.textContent.toLowerCase().includes(q))||(!!artist&&card.dataset.artist!==artist);});
    document.querySelectorAll('#songList .admin-record').forEach(row=>{const id=row.querySelector('[data-id]')?.dataset.id;const song=getRecord(state,'songs',id);row.hidden=(!!q&&!row.textContent.toLowerCase().includes(q))||(!!artist&&song?.artistId!==artist);});
  };
  musicSearch?.addEventListener('input',filterMusic);
  musicArtist?.addEventListener('change',filterMusic);
  const newsSearch=document.getElementById('newsSearch'); const newsCategory=document.getElementById('newsCategory');
  const filterNews=()=>{
    const q=(newsSearch?.value||'').toLowerCase();const category=newsCategory?.value||'';
    document.querySelectorAll('#newsList [data-search]').forEach(item=>{item.hidden=(!!q&&!item.dataset.search.includes(q))||(!!category&&item.dataset.category!==category);});
  };
  newsSearch?.addEventListener('input',filterNews);newsCategory?.addEventListener('change',filterNews);
}

async function handleContactSubmit(form) {
  const formData=new FormData(form);
  if (!state.contact.formEndpoint) {
    if (state.contact.email) {
      const subject=encodeURIComponent(`QFR Inquiry: ${formData.get('reason')||'General'}`);
      const body=encodeURIComponent(`Name: ${formData.get('name')}\nEmail: ${formData.get('email')}\nSubject: ${formData.get('subject')}\n\n${formData.get('message')}`);
      window.location.href=`mailto:${state.contact.email}?subject=${subject}&body=${body}`;
      return;
    }
    showToast('Contact delivery is not configured yet. Add a secure form endpoint or label email in data/contact.json.');
    return;
  }
  try {
    const response=await fetch(state.contact.formEndpoint,{method:'POST',body:formData,headers:{Accept:'application/json'}});
    if(!response.ok) throw new Error('Form endpoint returned an error.');
    form.reset();showToast('Your inquiry has been submitted.');
  } catch(error) { showToast(error.message||'Unable to submit your inquiry.'); }
}

app.addEventListener('click', async event => {
  const routeLink=event.target.closest('a[href^="#/"]');
  if(routeLink) return;
  const action=event.target.closest('[data-action]');
  if(!action) return;
  const actionName=action.dataset.action;
  if(actionName==='play-song') {
    const song=getRecord(state,'songs',action.dataset.id);if(song)playSong(song,artistFor(song.artistId));
  } else if(actionName==='play-video') {
    const video=getRecord(state,'videos',action.dataset.id);if(video)playVideo(video);
  } else if(actionName==='trend-tab') {
    trendPeriod=action.dataset.period||'weekly';renderRoute();
  }
});

app.addEventListener('submit', async event => {
  const form=event.target;
  if(form.matches('#contactForm')) {event.preventDefault();await handleContactSubmit(form);return;}
  if(form.matches('form[data-admin-form]')) {await handleAdminSubmit(event,state,renderRoute);}
});
app.addEventListener('click', async event => {
  if(event.target.closest('[data-admin-action]')) await handleAdminAction(event,state,renderRoute);
});

window.addEventListener('hashchange',renderRoute);
window.addEventListener('popstate',renderRoute);

state=await loadData();
initPlayer(document.getElementById('playerRoot'));
if(!location.hash) location.hash='/home';
renderRoute();
