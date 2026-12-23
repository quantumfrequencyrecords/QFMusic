import {asset, showToast} from './core.js';

// Bottom pinned audio-style player. YouTube songs play through the YouTube
// IFrame API with a small video window in the bar (toggleable); direct audio
// files use a native <audio> element behind the same controls. The bar stays
// pinned across navigation; minimize to a pill, unpin to a floating card,
// or close it.

let root, bar, audioEl, ytWrap, ytPlayer = null, ytReady = false, ytPending = null;
let mode = 'none', seeking = false;

function youtubeIdFrom(value = '', id = '') {
  if (id) return id;
  try {
    const url = new URL(value);
    return url.searchParams.get('v') || (url.hostname.includes('youtu.be') ? url.pathname.slice(1) : '');
  } catch { return ''; }
}
function fmt(sec) {
  if (!Number.isFinite(sec) || sec < 0) return '0:00';
  return `${Math.floor(sec / 60)}:${String(Math.floor(sec % 60)).padStart(2, '0')}`;
}
function $(sel) { return root.querySelector(sel); }

function loadYtApi() {
  if (window.YT?.Player) { ytReady = true; return; }
  if (document.querySelector('script[src*="youtube.com/iframe_api"]')) return;
  const prev = window.onYouTubeIframeAPIReady;
  window.onYouTubeIframeAPIReady = () => {
    ytReady = true; prev?.();
    if (ytPending) { const p = ytPending; ytPending = null; startYoutube(p); }
  };
  const tag = document.createElement('script');
  tag.src = 'https://www.youtube.com/iframe_api';
  document.head?.append(tag);
}

export function initPlayer(el) {
  root = el;
  root.innerHTML = `
  <aside id="qfrPlayer" class="qfr-player pinned" aria-label="Music player">
    <div class="qfr-player-video" id="qfrPlayerVideo" hidden><div id="qfrYtMount"></div></div>
    <img class="qfr-player-cover" id="qfrPlayerCover" src="assets/qfr-mark.svg" alt="">
    <div class="qfr-eq" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></div>
    <div class="qfr-player-meta">
      <span class="tiny">NOW PLAYING</span>
      <strong id="qfrPlayerTitle">Pick a song to play</strong>
      <span id="qfrPlayerArtist">Quantum Frequency Records</span>
    </div>
    <div class="qfr-player-controls">
      <button type="button" class="qfr-play-btn" id="qfrPlayBtn" aria-label="Play or pause">▶</button>
      <span class="qfr-time" id="qfrTimeCur">0:00</span>
      <input type="range" id="qfrSeek" min="0" max="1000" value="0" aria-label="Seek">
      <span class="qfr-time" id="qfrTimeDur">0:00</span>
      <input type="range" id="qfrVol" min="0" max="100" value="90" aria-label="Volume">
    </div>
    <div class="qfr-player-tools">
      <button type="button" id="qfrVideoBtn" title="Expand to see the video" aria-label="Show or hide video">▣</button>
      <button type="button" id="qfrPinBtn" title="Unpin player" aria-label="Pin or unpin player">📌</button>
      <button type="button" id="qfrMinBtn" title="Minimize player" aria-label="Minimize player">—</button>
      <button type="button" id="qfrCloseBtn" title="Close player" aria-label="Close player">×</button>
    </div>
    <audio id="qfrAudio" preload="metadata" hidden></audio>
  </aside>
  <button type="button" id="qfrPlayerPill" class="qfr-player-pill" hidden aria-label="Expand player">▶ <span id="qfrPillTitle">Player</span></button>`;
  bar = $('#qfrPlayer'); audioEl = $('#qfrAudio'); ytWrap = $('#qfrPlayerVideo'); document.body.classList.add('qfr-player-open');
  loadYtApi();
  $('#qfrPlayBtn').addEventListener('click', togglePlay);
  $('#qfrCloseBtn').addEventListener('click', () => {
    stopAll(); bar.hidden = true; $('#qfrPlayerPill').hidden = true;
    document.body.classList.remove('qfr-player-open');
  });
  $('#qfrMinBtn').addEventListener('click', () => { bar.hidden = true; $('#qfrPlayerPill').hidden = false; });
  $('#qfrPlayerPill').addEventListener('click', () => { bar.hidden = false; $('#qfrPlayerPill').hidden = true; });
  $('#qfrPinBtn').addEventListener('click', () => {
    const pinned = bar.classList.toggle('pinned');
    bar.classList.toggle('unpinned', !pinned);
    $('#qfrPinBtn').title = pinned ? 'Unpin player' : 'Pin player to bottom';
    $('#qfrPinBtn').style.opacity = pinned ? '1' : '.45';
  });
  $('#qfrVideoBtn').addEventListener('click', () => { ytWrap.hidden = !ytWrap.hidden; });
  const seek = $('#qfrSeek');
  seek.addEventListener('input', () => { seeking = true; $('#qfrTimeCur').textContent = fmt(duration() * seek.value / 1000); });
  seek.addEventListener('change', () => { seekTo(duration() * seek.value / 1000); seeking = false; });
  $('#qfrVol').addEventListener('input', e => setVolume(Number(e.target.value)));
  audioEl.addEventListener('play', () => setPlayIcon(true));
  audioEl.addEventListener('pause', () => setPlayIcon(false));
  audioEl.addEventListener('ended', () => setPlayIcon(false));
  setInterval(tick, 500);
}

function duration() {
  if (mode === 'youtube' && ytPlayer?.getDuration) return ytPlayer.getDuration() || 0;
  if (mode === 'audio') return audioEl.duration || 0;
  return 0;
}
function currentTime() {
  if (mode === 'youtube' && ytPlayer?.getCurrentTime) return ytPlayer.getCurrentTime() || 0;
  if (mode === 'audio') return audioEl.currentTime || 0;
  return 0;
}
function tick() {
  if (!bar || bar.hidden) return;
  const d = duration(), c = currentTime();
  if (!seeking && d > 0) $('#qfrSeek').value = Math.round(c / d * 1000);
  $('#qfrTimeCur').textContent = fmt(c);
  $('#qfrTimeDur').textContent = fmt(d);
}
function setPlayIcon(playing) { const b = $('#qfrPlayBtn'); if (b) b.textContent = playing ? '❚❚' : '▶'; document.body.classList.toggle('qfr-playing', !!playing); }
function isPlaying() {
  if (mode === 'youtube' && ytPlayer?.getPlayerState) return ytPlayer.getPlayerState() === 1;
  if (mode === 'audio') return !audioEl.paused;
  return false;
}
function togglePlay() {
  if (mode === 'youtube' && ytPlayer) { isPlaying() ? ytPlayer.pauseVideo() : ytPlayer.playVideo(); }
  else if (mode === 'audio') { audioEl.paused ? audioEl.play().catch(() => {}) : audioEl.pause(); }
}
function seekTo(sec) {
  if (mode === 'youtube' && ytPlayer?.seekTo) ytPlayer.seekTo(sec, true);
  else if (mode === 'audio') audioEl.currentTime = sec;
}
function setVolume(v) {
  if (ytPlayer?.setVolume) ytPlayer.setVolume(v);
  audioEl.volume = v / 100;
}
function stopAll() {
  if (ytPlayer?.pauseVideo) ytPlayer.pauseVideo();
  audioEl.pause(); setPlayIcon(false);
}
function showBar(title, artistName, cover) {
  bar.hidden = false;
  $('#qfrPlayerPill').hidden = true;
  document.body.classList.add('qfr-player-open');
  $('#qfrPlayerTitle').textContent = title;
  $('#qfrPlayerArtist').textContent = artistName;
  $('#qfrPillTitle').textContent = title;
  $('#qfrPlayerCover').src = cover ? asset(cover) : 'assets/qfr-mark.svg';
  $('#qfrSeek').value = 0;
}
function startYoutube(videoId) {
  mode = 'youtube';
  audioEl.pause();
  ytWrap.hidden = true; // audio-first: video only when listener expands it
  if (!ytReady || !window.YT?.Player) { ytPending = videoId; loadYtApi(); return; }
  if (ytPlayer?.loadVideoById) { ytPlayer.loadVideoById(videoId); return; }
  ytPlayer = new window.YT.Player('qfrYtMount', {
    videoId,
    playerVars: {autoplay: 1, rel: 0, playsinline: 1},
    events: {
      onReady: e => { e.target.setVolume(Number($('#qfrVol').value)); e.target.playVideo(); },
      onStateChange: e => setPlayIcon(e.data === 1),
    },
  });
}

export function playSong(song, artist) {
  const title = song?.title || 'Untitled song';
  const artistName = artist?.name || song?.artistName || 'Quantum Frequency Records';
  const cover = song?.artwork?.src || artist?.image?.src || '';
  const vid = youtubeIdFrom(song?.youtubeUrl || '', song?.youtubeId || '');
  if (vid) { showBar(title, artistName, cover); startYoutube(vid); return; }
  const source = song?.audio?.src || song?.audioUrl || '';
  if (!source) { showToast('This song is in the catalog, but no audio has been attached yet.'); return; }
  mode = 'audio';
  if (ytPlayer?.pauseVideo) ytPlayer.pauseVideo();
  ytWrap.hidden = true;
  showBar(title, artistName, cover);
  const url = asset(source);
  if (audioEl.src !== url) audioEl.src = url;
  audioEl.volume = Number($('#qfrVol').value) / 100;
  audioEl.play().catch(() => showToast('Press play in the player to begin listening.'));
}

export function playVideo(video) {
  const vid = youtubeIdFrom(video?.youtubeUrl || video?.url || video?.videoSrc || '', video?.youtubeId || '');
  if (vid) { showBar(video?.title || 'Video', 'Quantum Frequency Records', video?.thumbnail?.src || ''); startYoutube(vid); return; }
  const source = video?.videoSrc || video?.url || '';
  if (!source) { showToast('This video is listed, but its URL has not been added yet.'); return; }
  playSong({title: video?.title, audio: {src: source}, artwork: video?.thumbnail}, null);
}
