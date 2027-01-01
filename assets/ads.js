// Ads for the store and game pages (everything ad-related lives in this file; load it after common.js).
// To switch off all ads set ADS.enabled to false; to drop one kind, empty its value.
(() => {
  const ADS = {
    enabled: true,
    native: { src: 'https://bauval.org/21/f58e10238de4d99616c7d0a25fec1267', container: 'container-f58e10238de4d99616c7d0a25fec1267' },
    socialBar: 'https://bauval.org/14/6763b1240d12b7c56a2df87b2064a52d',
    socialBarDelay: 4000,                      // ms: let the page settle before the floating ad appears
    listPosition: 6,                           // in category / search lists: after this many games (6 fills whole rows at 1, 2 or 3 columns)
  };

  // The iOS app sends every outside frame to Safari, so an ad there could throw people out of the app.
  if (!ADS.enabled || IN_APP) return;

  function addScript(src) {
    const s = document.createElement('script');
    s.async = true;
    s.dataset.cfasync = 'false';
    s.src = src;
    document.body.append(s);
  }

  // ---------- Native banner: one slot, moved into whichever view is on screen ----------
  // The pages rebuild their content with innerHTML; keeping the same element means the ad survives that.
  function mountNative() {
    const style = document.createElement('style');
    style.textContent = `
      .ad-slot { grid-column: 1 / -1; min-width: 0; max-width: 100%; overflow: hidden; color: var(--text); }
      .ad-slot.filled { margin: 24px 0; padding: 10px 12px 12px; background: var(--surface); border: 1px solid var(--border); border-radius: var(--radius); }
      .ad-slot .ad-label { display: none; margin-bottom: 8px; color: var(--muted); font-size: 11px; line-height: 1.3; }
      .ad-slot.filled .ad-label { display: block; }
      /* The network stacks its pictures full-width (over a screen tall on phones): show them as one swipeable row instead. */
      .ad-slot [class$="__stand"] { flex-wrap: nowrap !important; justify-content: flex-start !important; gap: 12px; overflow-x: auto; scrollbar-width: none; }
      .ad-slot [class$="__stand"]::-webkit-scrollbar { display: none; }
      .ad-slot [class$="__bn-container"] { flex: 1 0 150px !important; width: 150px; padding: 0 !important; }
      .ad-slot [class$="__img-container"] { border-radius: 10px; }
      .ad-slot [class$="__title"] { padding: 6px 2px 0 !important; min-height: 0 !important; font-size: 13px !important; font-weight: 600 !important; line-height: 1.35; text-align: left !important;
        display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; overflow: hidden; }`;
    document.head.append(style);

    const slot = document.createElement('aside');
    slot.className = 'ad-slot';
    slot.setAttribute('aria-label', 'Advertisement');
    slot.innerHTML = `<div class="ad-label">Advertisement</div><div id="${ADS.native.container}"></div>`;
    const box = slot.lastElementChild;

    // No frame or empty gap until an ad has really rendered (no fill, ad blocker).
    new ResizeObserver(() => slot.classList.toggle('filled', box.offsetHeight > 20)).observe(box);

    const putAfter = el => { if (el && el.nextElementSibling !== slot) el.after(slot); };

    function place() {
      const content = document.getElementById('content');
      if (content) {                           // game page: below the screenshots, well away from the Download buttons
        putAfter(content.querySelector('.hero h1') && (content.querySelector('.shots-box') || content.querySelector('.stats')));
        return;
      }
      for (const id of ['today', 'shelves']) { // Home / Games / Apps: after the first row of games
        const el = document.getElementById(id);
        if (!el.hidden && el.querySelector('a.app-card')) return putAfter(el.querySelector('a.app-card').closest('.shelf'));
      }
      if (!document.getElementById('listSection').hidden) {
        const cards = document.querySelectorAll('#list > a.app-card');
        putAfter(cards[Math.min(ADS.listPosition, cards.length) - 1]);
      }
    }

    const watch = new MutationObserver(place);
    ['content', 'today', 'shelves', 'list'].forEach(id => {
      const el = document.getElementById(id);
      if (el) watch.observe(el, { childList: true });
    });
    place();

    // Fetch the ad shortly before it scrolls into view, so its arrival doesn't push what is being read.
    const near = new IntersectionObserver(entries => {
      if (!entries.some(e => e.isIntersecting)) return;
      near.disconnect();
      addScript(ADS.native.src);
    }, { rootMargin: '600px 0px' });
    near.observe(slot);
  }

  // The social bar blinks "(1) New Message!" in the browser tab: put the page's own title back at once.
  // A page that changes its title later must also store it in window.PAGE_TITLE (see game.html).
  function guardTitle() {
    const original = document.title;
    const restore = () => {
      const want = window.PAGE_TITLE || original;
      if (document.title !== want) document.title = want;
    };
    new MutationObserver(restore).observe(document.head, { childList: true, subtree: true, characterData: true });
  }

  // VIP members see no ads; if we can't tell who is asking, show none.
  api('me').then(r => {
    if (r.vip || !(r.user || r.guest)) return;
    if (ADS.native.src) mountNative();
    if (ADS.socialBar) guardTitle();
    if (ADS.socialBar) setTimeout(() => addScript(ADS.socialBar), ADS.socialBarDelay);
  }).catch(() => {});
})();
