# Featured Artist home section (saved 2026-12-22)

Removed from the home page at Shaun's request; kept here in case he wants it back.
To restore: paste this block back into renderHome() in js/site.js and add
featuredSection to the returned section array.

```js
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

```
