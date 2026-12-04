(() => {
  'use strict';

  const $ = id => document.getElementById(id);
  const stage = $('stage');
  const pageFour = $('page-four');
  const pageFive = $('page-five');
  const pageSix = $('page-six');
  const groups = [...pageFive.querySelectorAll('.fifth-group')];
  const title = pageFive.querySelector('.fifth-title');
  const frame = pageFive.querySelector('.fifth-frame');
  const photoWindow = pageFive.querySelector('.fifth-photo-window');
  const main = $('fifth-main-photo');
  const previous = $('fifth-prev-photo');
  const next = $('fifth-next-photo');
  const counter = $('fifth-counter');
  const progress = $('fifth-progress-fill');
  const params = new URLSearchParams(location.search);
  const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  const showMotion = !reducedMotion || params.get('motion') === 'on';
  const photoCount = 11;
  const photos = Array.from({ length: photoCount }, (_, i) =>
    `./assets/page5/photos/${String(i + 1).padStart(2, '0')}.jpg`);
  const originals = Array.from({ length: photoCount }, (_, i) =>
    `./assets/page5/photos/hd/${String(i + 1).padStart(2, '0')}.jpg`);
  const loadedPhotos = new Map();
  const loadedOriginals = new Map();
  // Keep only nearby decode requests; iOS Safari has a much smaller image memory budget.
  function remember(cache, key, promise, limit) {
    cache.delete(key);
    cache.set(key, promise);
    while (cache.size > limit) cache.delete(cache.keys().next().value);
    return promise;
  }
  let index = 0;
  let desiredIndex = 0;
  let navGeneration = 0;
  let transitionGeneration = 0;
  let loadingFifth = false;
  let pointerStart = null;
  let photoGeneration = 0;
  let photoAnimations = [];
  let lastPageGeneration = 0;
  let finishEntranceUpgrade = null;

  function ease(value) {
    const p = Math.max(0, Math.min(1, value));
    return p * p * (3 - 2 * p);
  }

  let firstPageReady;
  let finalPageReady;
  function loadFirstPage() {
    return firstPageReady ||= window.PeonyAssets.ensure([title, frame, main, previous, next]);
  }
  function loadFinalPage() {
    return finalPageReady ||= window.PeonyAssets.ensure([...pageSix.querySelectorAll('img')]);
  }

  // Fetch only the next page while the current page's animation is playing.
  const laterPagePrefetch = new MutationObserver(() => {
    const state = stage.dataset.state;
    if (state === 'fourth-transition' || state === 'fourth-hold') loadFirstPage();
    if (state === 'fifth-hold' || state === 'fifth-static') loadFinalPage();
  });
  laterPagePrefetch.observe(stage, { attributes: true, attributeFilter: ['data-state'] });

  function loadPhoto(number) {
    if (loadedPhotos.has(number)) return remember(loadedPhotos, number, loadedPhotos.get(number), 4);
    const promise = new Promise((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve();
      image.onerror = () => reject(new Error(`Photo ${number + 1} failed to load`));
      image.src = photos[number];
      if (image.complete && image.naturalWidth > 0) resolve();
    }).catch(error => {
      loadedPhotos.delete(number);
      throw error;
    });
    return remember(loadedPhotos, number, promise, 4);
  }

  function preloadNeighbors() {
    for (const neighbor of [(index + photoCount - 1) % photoCount, (index + 1) % photoCount]) {
      loadPhoto(neighbor).catch(() => {});
    }
  }

  function loadOriginal(number) {
    if (loadedOriginals.has(number)) return remember(loadedOriginals, number, loadedOriginals.get(number), 2);
    const promise = new Promise(resolve => {
      const image = new Image();
      image.onload = () => resolve(true);
      image.onerror = () => resolve(false);
      image.src = originals[number];
    });
    return remember(loadedOriginals, number, promise, 2);
  }

  function renderIndex(upgradeReady = Promise.resolve()) {
    const current = index;
    const generation = ++photoGeneration;
    main.src = photos[index];
    main.alt = `婚纱照第 ${index + 1} 张，共 ${photoCount} 张`;
    main.classList.toggle('landscape', index === 3);
    previous.src = photos[(index + photoCount - 1) % photoCount];
    next.src = photos[(index + 1) % photoCount];
    counter.textContent = `${String(index + 1).padStart(2, '0')} / ${photoCount}`;
    progress.style.width = `${(index + 1) / photoCount * 100}%`;
    preloadNeighbors();
    Promise.resolve(upgradeReady).then(() => loadOriginal(current)).then(ok => {
      if (ok && generation === photoGeneration && index === current) main.src = originals[current];
    });
  }

  function clearPhotoMotion() {
    for (const animation of photoAnimations) animation.cancel();
    photoAnimations = [];
    photoWindow.querySelectorAll('.fifth-photo.outgoing').forEach(photo => photo.remove());
    main.style.opacity = '1';
    main.style.transform = '';
  }

  async function go(delta) {
    if (stage.dataset.state !== 'fifth-hold' && stage.dataset.state !== 'fifth-static') return;
    desiredIndex = (desiredIndex + delta + photoCount) % photoCount;
    const target = desiredIndex;
    const run = ++navGeneration;
    try {
      await loadPhoto(target);
    } catch (_) {
      if (run === navGeneration) {
        desiredIndex = index;
      }
      return;
    }
    if (run !== navGeneration) return;
    clearPhotoMotion();
    if (!showMotion || !main.animate) {
      index = target;
      renderIndex();
      return;
    }

    const outgoing = main.cloneNode(true);
    outgoing.removeAttribute('id');
    outgoing.classList.add('outgoing');
    photoWindow.append(outgoing);
    let releaseUpgrade;
    const upgradeReady = new Promise(resolve => { releaseUpgrade = resolve; });
    index = target;
    renderIndex(upgradeReady);
    const distance = delta > 0 ? 210 : -210;
    const timing = { duration: 480, easing: 'cubic-bezier(.22,.72,.18,1)', fill: 'both' };
    const entering = main.animate([
      { transform: `translateX(${distance}px)`, opacity: 0 },
      { transform: 'translateX(0)', opacity: 1 },
    ], timing);
    const leaving = outgoing.animate([
      { transform: 'translateX(0)', opacity: 1 },
      { transform: `translateX(${-distance}px)`, opacity: 0 },
    ], timing);
    photoAnimations = [entering, leaving];
    await Promise.allSettled(photoAnimations.map(animation => animation.finished));
    if (run === navGeneration) clearPhotoMotion();
    releaseUpgrade();
  }

  async function crossfadeTo(destination) {
    const forward = destination === 'sixth-hold';
    if (forward && stage.dataset.state !== 'fifth-hold' && stage.dataset.state !== 'fifth-static') return;
    if (!forward && stage.dataset.state !== 'sixth-hold') return;
    if (forward) {
      const requestedAt = lastPageGeneration;
      $('fifth-next-page').disabled = true;
      const ready = await Promise.race([
        loadFinalPage(),
        new Promise(resolve => setTimeout(() => resolve(false), 5000)),
      ]);
      $('fifth-next-page').disabled = false;
      if (requestedAt !== lastPageGeneration ||
          (stage.dataset.state !== 'fifth-hold' && stage.dataset.state !== 'fifth-static')) return;
      if (!ready) {
        const loading = $('loading');
        loading.textContent = '最后一页图片暂时无法显示';
        loading.hidden = false;
        return;
      }
      $('loading').hidden = true;
    }
    ++navGeneration;
    clearPhotoMotion();
    const run = ++lastPageGeneration;
    const outgoing = forward ? pageFive : pageSix;
    const incoming = forward ? pageSix : pageFive;
    stage.dataset.state = 'sixth-transition';
    if (forward) {
      pageSix.classList.remove('sixth-playing', 'sixth-complete');
      void pageSix.offsetWidth;
      pageSix.classList.add(showMotion ? 'sixth-playing' : 'sixth-complete');
    }
    outgoing.style.opacity = '1';
    incoming.style.opacity = '0';
    const finish = () => {
      if (run !== lastPageGeneration) return;
      stage.dataset.state = destination;
      pageFive.style.opacity = '';
      pageSix.style.opacity = '';
      if (!forward) pageSix.classList.remove('sixth-playing', 'sixth-complete');
    };
    if (!showMotion) { finish(); return; }
    const start = performance.now();
    function frameAnimation(now) {
      if (run !== lastPageGeneration) return;
      const opacity = ease((now - start) / 680);
      outgoing.style.opacity = String(1 - opacity);
      incoming.style.opacity = String(opacity);
      if (opacity < 1) requestAnimationFrame(frameAnimation);
      else finish();
    }
    requestAnimationFrame(frameAnimation);
  }

  function setGroupOpacity(value) {
    for (const group of groups) group.style.opacity = String(value);
  }

  async function beginFifth() {
    if (!['fourth-hold', 'fourth-static'].includes(stage.dataset.state) || loadingFifth) return;
    loadingFifth = true;
    const run = ++transitionGeneration;
    const ready = await Promise.race([
      loadFirstPage(),
      new Promise(resolve => setTimeout(() => resolve(false), 5000)),
    ]);
    if (run !== transitionGeneration || !['fourth-hold', 'fourth-static'].includes(stage.dataset.state)) return;
    loadingFifth = false;
    if (!ready) {
      const loading = $('loading');
      loading.textContent = '第五页图片暂时无法显示';
      loading.hidden = false;
      return;
    }

    $('loading').hidden = true;
    let releaseUpgrade;
    const entranceReady = new Promise(resolve => { releaseUpgrade = resolve; });
    finishEntranceUpgrade = releaseUpgrade;
    renderIndex(entranceReady);
    stage.dataset.state = 'fifth-transition';
    pageFour.style.opacity = '1';
    setGroupOpacity(0);
    if (!showMotion) {
      pageFour.style.opacity = '0';
      setGroupOpacity(1);
      stage.dataset.state = 'fifth-hold';
      finishEntranceUpgrade = null;
      releaseUpgrade();
      return;
    }

    const start = performance.now();
    const offsets = [150, 375, 720];
    const durations = [720, 885, 780];
    const totalDuration = 1500;
    function frameAnimation(now) {
      if (run !== transitionGeneration) return;
      const elapsed = now - start;
      pageFour.style.opacity = String(1 - ease(elapsed / 720));
      groups.forEach((group, i) => {
        group.style.opacity = String(ease((elapsed - offsets[i]) / durations[i]));
      });
      if (elapsed < totalDuration) requestAnimationFrame(frameAnimation);
      else {
        pageFour.style.opacity = '0';
        setGroupOpacity(1);
        stage.dataset.state = 'fifth-hold';
        finishEntranceUpgrade = null;
        releaseUpgrade();
      }
    }
    requestAnimationFrame(frameAnimation);
  }

  $('fifth-previous').addEventListener('click', () => go(-1));
  $('fifth-next').addEventListener('click', () => go(1));
  $('fifth-next-page').addEventListener('click', () => crossfadeTo('sixth-hold'));
  $('sixth-back').addEventListener('click', () => crossfadeTo('fifth-hold'));
  pageFive.addEventListener('pointerdown', event => {
    if (event.target.closest('button')) return;
    pointerStart = { id: event.pointerId, x: event.clientX, y: event.clientY };
    try { pageFive.setPointerCapture(event.pointerId); } catch (_) {}
  });
  pageFive.addEventListener('pointerup', event => {
    if (!pointerStart || pointerStart.id !== event.pointerId) return;
    const dx = event.clientX - pointerStart.x;
    const dy = event.clientY - pointerStart.y;
    pointerStart = null;
    if (Math.abs(dx) > 35 && Math.abs(dx) > Math.abs(dy) * 1.2) {
      event.preventDefault();
      go(dx < 0 ? 1 : -1);
    }
  });
  pageFive.addEventListener('pointercancel', () => { pointerStart = null; });
  window.addEventListener('keydown', event => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    if (stage.dataset.state !== 'fifth-hold' && stage.dataset.state !== 'fifth-static') return;
    event.preventDefault();
    go(event.key === 'ArrowRight' ? 1 : -1);
  });

  if (params.get('page') === '5' || params.get('page') === '6') {
    const isLastPage = params.get('page') === '6';
    stage.dataset.state = isLastPage ? 'sixth-hold' : 'fifth-static';
    $('letter').classList.add('show-letter');
    $('opening').pause();
    $('seal').disabled = true;
    setGroupOpacity(1);
    if (isLastPage) {
      loadFinalPage().then(ready => {
        if (ready && stage.dataset.state === 'sixth-hold') {
          pageSix.classList.add(showMotion ? 'sixth-playing' : 'sixth-complete');
        }
      });
    } else loadFirstPage().then(ready => { if (ready) renderIndex(); });
  } else {
    $('viewport').addEventListener('click', event => {
      if (!event.target.closest('button')) beginFifth();
    });
  }

  $('replay').addEventListener('click', () => {
    ++transitionGeneration;
    finishEntranceUpgrade?.();
    finishEntranceUpgrade = null;
    ++navGeneration;
    ++lastPageGeneration;
    $('fifth-next-page').disabled = false;
    clearPhotoMotion();
    loadingFifth = false;
    pageFour.style.opacity = '1';
    setGroupOpacity(0);
    pageFive.style.opacity = '';
    pageSix.style.opacity = '';
    pageSix.classList.remove('sixth-playing', 'sixth-complete');
    main.style.opacity = '1';
    index = 0;
    desiredIndex = 0;
    renderIndex();
  });
})();
