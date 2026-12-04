(() => {
  'use strict';

  // 前两页时间轴沿用已确认版本；第二页淡出后第三页整体淡入，文字分批错序出现。
  const CONFIG = Object.freeze({
    width: 1170,
    height: 2532,
    videoStartTimeout: 8000,
    videoStallTimeout: 9000,
    pageCrossfade: 280,
    firstRevealDuration: 1000,
    firstReveal: { xi: 0, ornament1: 320, invitation: 800, ornament2: 1440, welcome: 1760 },
    firstExitDuration: 850,
    firstExit: { welcome: 0, ornament1: 230, invitation: 480, xi: 710, ornament2: 920 },
    secondBegin: 690,
    secondRevealDuration: 1050,
    secondReveal: { ampersand: 0, were: 250, xiong: 410, getting: 620, kai: 810, married: 1040, yang: 1290, yang2: 1480 },
    secondExitDuration: 650,
    thirdEnterDelay: 180,
    thirdEnterDuration: 750,
    thirdTextDelay: 720,
    thirdRevealDuration: 420,
    thirdRevealBatchSize: 4,
    thirdRevealOrder: [
      'titleWedding', 'venueYi', 'dateDay1', 'addrA01', 'titleBanquet', 'hallQian',
      'divider2', 'dateYear', 'addrB04', 'venueDong', 'dateLiu', 'addrA12',
      'divider1', 'hallJin', 'dateMonth12', 'venueZhou', 'addrA05', 'hall2',
      'dateNian', 'addrB01', 'venueYan', 'addrA09', 'dateDay2', 'hallXi',
      'addrA16', 'dateYue', 'divider3', 'venueZheng', 'addrB07', 'hallSe',
      'dateRi', 'addrA03', 'venueLi', 'addrA14', 'dateWeekday', 'hallHao',
      'addrB02', 'venueYan2', 'addrA07', 'hallTing', 'addrA02', 'addrB06',
      'addrA11', 'addrB03', 'addrA04', 'addrA08', 'addrB08', 'addrA06',
      'addrA10', 'addrA13', 'addrA15', 'addrB05',
    ],
    thirdRevealGaps: [0, 170, 130, 205, 115, 185, 140, 210, 125, 165, 195, 120, 180],
  });

  const $ = id => document.getElementById(id);
  const stage = $('stage');
  const video = $('opening');
  const openingSource = video.querySelector('source');
  const letter = $('letter');
  const seal = $('seal');
  const loading = $('loading');
  const error = $('error');
  const errorText = $('error-text');
  const replay = $('replay');
  const videoFallback = $('video-fallback');
  const fallbackPoster = $('opening-fallback-poster');
  const music = $('music');
  const musicToggle = $('music-toggle');
  const first = Object.fromEntries([...document.querySelectorAll('[data-first]')].map(el => [el.dataset.first, el]));
  const second = Object.fromEntries([...document.querySelectorAll('[data-second]')].map(el => [el.dataset.second, el]));
  const third = Object.fromEntries([...document.querySelectorAll('[data-third]')].map(el => [el.dataset.third, el]));
  // 同一整行原图被重复引用，并用像素坐标裁切为独立字/词层；原图本身不改动。
  const textSegments = {
    titleWedding: ['title', 295, 1359, 591, 1407],
    titleBanquet: ['title', 591, 1359, 875, 1407],
    dateYear: ['date', 248, 1492, 379, 1569],
    dateNian: ['date', 379, 1492, 440, 1569],
    dateMonth12: ['date', 440, 1492, 516, 1569],
    dateYue: ['date', 516, 1492, 573, 1569],
    dateDay1: ['date', 573, 1492, 630, 1569],
    dateDay2: ['date', 630, 1492, 691, 1569],
    dateRi: ['date', 691, 1492, 751, 1569],
    dateWeekday: ['date', 751, 1492, 870, 1569],
    dateLiu: ['date', 870, 1492, 924, 1569],
    venueYi: ['venue', 322, 1663, 394, 1740],
    venueZhou: ['venue', 394, 1663, 467, 1740],
    venueYan: ['venue', 467, 1663, 555, 1740],
    venueDong: ['venue', 555, 1663, 641, 1740],
    venueZheng: ['venue', 641, 1663, 715, 1740],
    venueLi: ['venue', 715, 1663, 788, 1740],
    venueYan2: ['venue', 788, 1663, 860, 1740],
    hallQian: ['hall', 405, 1753, 457, 1806],
    hallXi: ['hall', 457, 1753, 512, 1806],
    hallJin: ['hall', 512, 1753, 566, 1806],
    hallSe: ['hall', 566, 1753, 622, 1806],
    hall2: ['hall', 622, 1753, 660, 1806],
    hallHao: ['hall', 660, 1753, 715, 1806],
    hallTing: ['hall', 715, 1753, 767, 1806],
    addrA01: ['address', 261, 1888, 301, 1944],
    addrA02: ['address', 301, 1888, 342, 1944],
    addrA03: ['address', 342, 1888, 381, 1944],
    addrA04: ['address', 381, 1888, 423, 1944],
    addrA05: ['address', 423, 1888, 463, 1944],
    addrA06: ['address', 463, 1888, 504, 1944],
    addrA07: ['address', 504, 1888, 543, 1944],
    addrA08: ['address', 543, 1888, 584, 1944],
    addrA09: ['address', 584, 1888, 626, 1944],
    addrA10: ['address', 626, 1888, 666, 1944],
    addrA11: ['address', 666, 1888, 706, 1944],
    addrA12: ['address', 706, 1888, 747, 1944],
    addrA13: ['address', 747, 1888, 788, 1944],
    addrA14: ['address', 788, 1888, 827, 1944],
    addrA15: ['address', 827, 1888, 868, 1944],
    addrA16: ['address', 868, 1888, 909, 1944],
    addrB01: ['address', 419, 1944, 460, 2003],
    addrB02: ['address', 460, 1944, 501, 2003],
    addrB03: ['address', 501, 1944, 543, 2003],
    addrB04: ['address', 543, 1944, 584, 2003],
    addrB05: ['address', 584, 1944, 626, 2003],
    addrB06: ['address', 626, 1944, 669, 2003],
    addrB07: ['address', 669, 1944, 711, 2003],
    addrB08: ['address', 711, 1944, 938, 2003],
  };
  const textPieces = Object.fromEntries(Object.entries(textSegments).map(([name, [source, left, top, right, bottom]]) => {
    const piece = third[source].cloneNode(false);
    piece.removeAttribute('data-third');
    piece.dataset.thirdPiece = name;
    piece.alt = '';
    piece.setAttribute('aria-hidden', 'true');
    const clip = `inset(${top}px ${CONFIG.width - right}px ${CONFIG.height - bottom}px ${left}px)`;
    piece.style.clipPath = clip;
    piece.style.webkitClipPath = clip;
    $('page-three').appendChild(piece);
    return [name, piece];
  }));
  const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  const forceThirdMotion = new URLSearchParams(window.location.search).get('motion') === 'on';
  const pendingTimers = new Set();
  let state = 'cover';
  let generation = 0;
  let startTimer = 0;
  let stallTimer = 0;
  let lastVideoTime = 0;

  let fitFrame = 0;
  let lastFit = '';
  function fit() {
    const w = $('viewport').clientWidth;
    const h = $('viewport').clientHeight;
    // Phone webviews often reserve tall toolbars. Fill the available width
    // without stretching art; only crop the decorative top and bottom edges.
    const phonePortrait = h > w && w <= 600 && w / h <= .62;
    const scale = phonePortrait
      ? Math.max(w / CONFIG.width, h / CONFIG.height)
      : Math.min(w / CONFIG.width, h / CONFIG.height);
    const x = (w - CONFIG.width * scale) / 2;
    const y = (h - CONFIG.height * scale) / 2;
    const signature = `${w},${h},${x},${y},${scale}`;
    if (signature === lastFit) return;
    lastFit = signature;
    stage.style.transform = `translate(${x}px,${y}px) scale(${scale})`;
    stage.style.setProperty('--crop-top', `${Math.max(0, -y / scale)}px`);
    stage.style.setProperty('--crop-bottom', `${Math.max(0, -y / scale)}px`);
  }
  function scheduleFit() {
    if (fitFrame) return;
    fitFrame = requestAnimationFrame(() => { fitFrame = 0; fit(); });
  }
  window.addEventListener('resize', scheduleFit, { passive: true });
  window.visualViewport?.addEventListener('resize', scheduleFit, { passive: true });
  window.addEventListener('orientationchange', scheduleFit, { passive: true });
  fit();

  let firstReady;
  function loadFirst() {
    return firstReady ||= window.PeonyAssets.ensure([$('paper'), ...Object.values(first).map(layer => layer.firstElementChild)]);
  }
  if (['4', '5', '6'].includes(new URLSearchParams(location.search).get('page'))) {
    window.PeonyAssets.ensure([$('paper')]);
  }
  let secondReady;
  let thirdReady;
  function loadSecond() {
    return secondReady ||= window.PeonyAssets.ensure(Object.values(second));
  }
  function loadThird() {
    return thirdReady ||= window.PeonyAssets.ensure([...Object.values(third), ...Object.values(textPieces)]);
  }

  function setState(next) { state = next; stage.dataset.state = next; }
  function syncMusicButton() {
    const playing = !music.paused;
    musicToggle.textContent = playing ? '♫ 音乐开' : '♫ 音乐关';
    musicToggle.setAttribute('aria-pressed', String(playing));
  }
  function playMusic() {
    musicToggle.hidden = false;
    try {
      const attempt = music.play();
      attempt?.then(syncMusicButton, syncMusicButton);
    } catch (_) { /* 浏览器可能限制播放，音乐按钮仍可再次点击。 */ }
    syncMusicButton();
  }
  function clearTimers() {
    clearTimeout(startTimer);
    clearTimeout(stallTimer);
    for (const timer of pendingTimers) clearTimeout(timer);
    pendingTimers.clear();
  }
  function later(ms, run, fn) {
    const timer = setTimeout(() => {
      pendingTimers.delete(timer);
      if (generation === run) fn();
    }, ms);
    pendingTimers.add(timer);
  }
  function resetLayers() {
    for (const el of Object.values(first)) {
      el.style.opacity = '0';
      el.style.filter = 'blur(1.5px)';
      el.style.maskImage = '';
      el.style.webkitMaskImage = '';
    }
    for (const el of Object.values(second)) {
      el.style.opacity = '0';
      el.style.filter = 'none';
    }
    for (const el of Object.values(third)) {
      el.style.opacity = '0';
      el.style.filter = 'none';
    }
    for (const el of Object.values(textPieces)) el.style.opacity = '0';
  }
  function playOpening() {
    if (!openingSource.parentNode) {
      video.append(openingSource);
      video.load();
    }
    return video.play();
  }
  function releaseOpening() {
    video.pause();
    video.classList.remove('show-video');
    if (openingSource.parentNode) {
      openingSource.remove();
      video.load();
    }
  }
  function resetPresentation() {
    ++generation;
    clearTimers();
    if (state !== 'cover') releaseOpening();
    music.pause();
    try { music.currentTime = 0; } catch (_) { /* 音频元数据尚未就绪 */ }
    musicToggle.hidden = true;
    syncMusicButton();
    lastVideoTime = 0;
    resetLayers();
    video.style.transition = 'none';
    letter.style.transition = 'none';
    video.classList.remove('show-video');
    letter.classList.remove('show-letter');
    void letter.offsetWidth;
    video.style.transition = '';
    letter.style.transition = '';
    loading.hidden = true;
    loading.textContent = '正在开启邀请函…';
    error.hidden = true;
    videoFallback.hidden = true;
    fallbackPoster.hidden = true;
    replay.hidden = true;
    seal.disabled = false;
    setState('cover');
  }
  function showVideoFallback() {
    if (state !== 'starting' && state !== 'video') return;
    clearTimers();
    video.pause();
    try { video.currentTime = 0; } catch (_) { /* 元数据未就绪时保持 poster */ }
    video.classList.add('show-video');
    loading.hidden = true;
    error.hidden = true;
    videoFallback.hidden = false;
    setState('video-fallback');
    window.PeonyAssets.ensure([fallbackPoster]).then(ready => {
      if (ready && state === 'video-fallback') fallbackPoster.hidden = false;
    });
  }
  function showError(message) {
    if (state.startsWith('first') || state.startsWith('second') || state.startsWith('third')) return;
    ++generation;
    clearTimers();
    video.pause();
    music.pause();
    musicToggle.hidden = true;
    video.classList.remove('show-video');
    loading.hidden = true;
    errorText.textContent = message;
    error.hidden = false;
    seal.disabled = true;
    setState('error');
  }
  function armStallTimer() {
    clearTimeout(stallTimer);
    if (state !== 'video') return;
    const at = video.currentTime;
    stallTimer = setTimeout(() => {
      if (state === 'video' && video.currentTime <= at + .05) {
        showVideoFallback();
      }
    }, CONFIG.videoStallTimeout);
  }

  function start() {
    if (state !== 'cover' && state !== 'error') return;
    resetPresentation();
    const run = generation;
    seal.disabled = true;
    loading.hidden = false;
    setState('starting');
    startTimer = setTimeout(() => {
      if (generation === run && state === 'starting') showVideoFallback();
    }, CONFIG.videoStartTimeout);
    // 直接在点击回调内调用 play，保留移动端用户手势权限。
    let playResult;
    try { playResult = playOpening(); }
    catch (_) { showVideoFallback(); return; }
    // 与视频 play() 一样，必须直接在火漆点击回调中请求音频播放。
    playMusic();
    playResult?.catch?.(() => {
      if (generation === run && state === 'starting') showVideoFallback();
    });
  }

  function revealFirst(el, offset, duration, run) {
    const centers = { xi: [49, 31], ornament1: [50, 41], invitation: [50, 50], ornament2: [50, 56], welcome: [50, 63] };
    const [cx, cy] = centers[el.dataset.first];
    // Draw the same gradient in this layer's smaller coordinate space.
    const x = parseFloat(el.style.getPropertyValue('--ink-x'));
    const y = parseFloat(el.style.getPropertyValue('--ink-y'));
    const percentX = CONFIG.width / 100;
    const percentY = CONFIG.height / 100;
    const leftCenter = ((cx - 5) * percentX - x) + 'px ' + ((cy - 1) * percentY - y) + 'px';
    const rightCenter = ((cx + 7) * percentX - x) + 'px ' + ((cy + 2) * percentY - y) + 'px';
    const begins = performance.now() + offset;
    function frame(now) {
      if (generation !== run) return;
      if (now < begins) {
        requestAnimationFrame(frame);
        return;
      }
      const p = Math.min(1, (now - begins) / duration);
      const eased = p * p * (3 - 2 * p);
      el.style.opacity = String(eased);
      el.style.filter = `blur(${(1.5 * (1 - eased)).toFixed(2)}px)`;
      if (p < 1) {
        const rx = (12 + eased * 170) * percentX;
        const ry = (8 + eased * 210) * percentY;
        const leftMask = `radial-gradient(ellipse ${rx}px ${ry}px at ${leftCenter},#000 42%,transparent 70%)`;
        const rightMask = `radial-gradient(ellipse ${rx * .9}px ${ry * 1.1}px at ${rightCenter},#000 43%,transparent 72%)`;
        const mask = leftMask + ',' + rightMask;
        el.style.maskImage = mask;
        el.style.webkitMaskImage = mask;
        requestAnimationFrame(frame);
      } else {
        el.style.opacity = '1';
        el.style.filter = 'none';
        el.style.maskImage = 'none';
        el.style.webkitMaskImage = 'none';
      }
    }
    requestAnimationFrame(frame);
  }

  function fade(el, from, to, offset, duration, run, blur) {
    const begins = performance.now() + offset;
    function frame(now) {
      if (generation !== run) return;
      const p = Math.max(0, Math.min(1, (now - begins) / duration));
      const eased = p * p * (3 - 2 * p);
      el.style.opacity = String(from + (to - from) * eased);
      if (blur) el.style.filter = `blur(${(blur * (1 - eased)).toFixed(2)}px)`;
      if (p < 1) requestAnimationFrame(frame);
      else if (blur) el.style.filter = 'none';
    }
    requestAnimationFrame(frame);
  }

  function firstHold(run) {
    if (generation !== run) return;
    setState('first-hold');
    replay.hidden = false;
    loadSecond();
  }
  async function beginSecond() {
    if (state !== 'first-hold') return;
    setState('second-loading');
    const run = generation;
    const ready = await Promise.race([loadSecond(), new Promise(resolve => setTimeout(() => resolve(false), 5000))]);
    if (generation !== run || state !== 'second-loading') return;
    if (!ready) {
      loading.textContent = '下一页暂时无法显示';
      loading.hidden = false;
      setState('first-hold');
      return;
    }
    loadThird();
    setState('second-transition');
    if (reducedMotion) {
      for (const el of Object.values(first)) el.style.opacity = '0';
      for (const [name, el] of Object.entries(second)) el.style.opacity = name === 'ampersand' ? '.55' : '1';
      setState('second-hold');
      return;
    }
    for (const [name, offset] of Object.entries(CONFIG.firstExit)) {
      fade(first[name], 1, 0, offset, CONFIG.firstExitDuration, run, 0);
    }
    for (const [name, offset] of Object.entries(CONFIG.secondReveal)) {
      fade(second[name], 0, name === 'ampersand' ? .55 : 1, CONFIG.secondBegin + offset, CONFIG.secondRevealDuration, run, .8);
    }
    const firstEnd = Math.max(...Object.values(CONFIG.firstExit)) + CONFIG.firstExitDuration;
    const secondEnd = CONFIG.secondBegin + Math.max(...Object.values(CONFIG.secondReveal)) + CONFIG.secondRevealDuration;
    later(Math.max(firstEnd, secondEnd) + 50, run, () => setState('second-hold'));
  }

  async function beginThird() {
    if (state !== 'second-hold') return;
    setState('third-loading');
    const run = generation;
    const ready = await Promise.race([loadThird(), new Promise(resolve => setTimeout(() => resolve(false), 5000))]);
    if (generation !== run || state !== 'third-loading') return;
    if (!ready) {
      loading.textContent = '第三页图片暂时无法显示';
      loading.hidden = false;
      setState('second-hold');
      return;
    }
    loading.hidden = true;
    // 采用用户提供的照片与拱框合成图，按原图全画布坐标显示。
    setState('third-reveal');
    if (reducedMotion && !forceThirdMotion) {
      for (const el of Object.values(second)) el.style.opacity = '0';
      third.composite.style.opacity = '1';
      for (const el of Object.values(textPieces)) el.style.opacity = '1';
      for (const name of ['divider1', 'divider2', 'divider3']) third[name].style.opacity = '1';
      setState('third-hold');
      return;
    }
    for (const el of Object.values(second)) {
      fade(el, Number(el.style.opacity) || 0, 0, 0, CONFIG.secondExitDuration, run, 0);
    }
    fade(third.composite, 0, 1, CONFIG.thirdEnterDelay, CONFIG.thirdEnterDuration, run, 0);
    let offset = CONFIG.thirdTextDelay;
    CONFIG.thirdRevealOrder.forEach((name, index) => {
      if (index % CONFIG.thirdRevealBatchSize === 0) {
        offset += CONFIG.thirdRevealGaps[Math.floor(index / CONFIG.thirdRevealBatchSize)];
      }
      const el = textPieces[name] || third[name];
      fade(el, 0, 1, offset, CONFIG.thirdRevealDuration, run, 0);
    });
    const last = Math.max(offset + CONFIG.thirdRevealDuration, CONFIG.thirdEnterDelay + CONFIG.thirdEnterDuration, CONFIG.secondExitDuration) + 50;
    later(last, run, () => setState('third-hold'));
  }

  function showFirst() {
    if (state.startsWith('first') || state.startsWith('second') || state.startsWith('third')) return;
    const run = ++generation;
    clearTimers();
    loading.hidden = true;
    error.hidden = true;
    videoFallback.hidden = true;
    letter.classList.add('show-letter');
    setState('first-enter');
    // Keep the final video frame under the paper for the original crossfade.
    // Once covered, release the decoder before loading any following page.
    later(CONFIG.pageCrossfade + 50, run, () => {
      releaseOpening();
      fallbackPoster.hidden = true;
    });
    if (reducedMotion) {
      for (const el of Object.values(first)) {
        el.style.opacity = '1'; el.style.filter = 'none';
        el.style.maskImage = 'none'; el.style.webkitMaskImage = 'none';
      }
      later(CONFIG.pageCrossfade, run, () => firstHold(run));
      return;
    }
    for (const [name, offset] of Object.entries(CONFIG.firstReveal)) {
      revealFirst(first[name], offset, CONFIG.firstRevealDuration, run);
    }
    const last = Math.max(...Object.values(CONFIG.firstReveal)) + CONFIG.firstRevealDuration + 50;
    later(last, run, () => firstHold(run));
  }
  async function finishVideo() {
    if (state !== 'video' && state !== 'starting') return;
    clearTimers();
    const run = generation;
    const ready = await Promise.race([loadFirst(), new Promise(resolve => setTimeout(() => resolve(false), 5000))]);
    if (generation !== run || (state !== 'video' && state !== 'starting')) return;
    if (!ready) { showError('邀请函图片未能载入，请刷新页面'); return; }
    showFirst();
  }

  seal.addEventListener('click', start);
  $('retry').addEventListener('click', start);
  async function enterWithoutVideo() {
    const run = ++generation;
    clearTimers();
    releaseOpening();
    playMusic();
    const ready = await Promise.race([loadFirst(), new Promise(resolve => setTimeout(() => resolve(false), 5000))]);
    if (generation !== run) return;
    if (!ready) { showError('邀请函图片尚未载入，请刷新页面'); return; }
    showFirst();
  }
  $('skip').addEventListener('click', enterWithoutVideo);
  $('video-tap-skip').addEventListener('click', enterWithoutVideo);
  $('video-tap-play').addEventListener('click', () => {
    if (state !== 'video-fallback') return;
    const run = generation;
    videoFallback.hidden = true;
    fallbackPoster.hidden = true;
    loading.hidden = false;
    setState('starting');
    startTimer = setTimeout(() => {
      if (generation === run && state === 'starting') showVideoFallback();
    }, CONFIG.videoStartTimeout);
    // Reset a failed network/decoder attempt before the new user gesture.
    releaseOpening();
    try { playOpening().catch(() => { if (generation === run && state === 'starting') showVideoFallback(); }); }
    catch (_) { showVideoFallback(); }
    playMusic();
  });
  replay.addEventListener('click', event => { event.stopPropagation(); resetPresentation(); });
  musicToggle.addEventListener('click', event => {
    event.stopPropagation();
    if (music.paused) playMusic();
    else music.pause();
  });
  music.addEventListener('play', syncMusicButton);
  music.addEventListener('pause', syncMusicButton);
  music.addEventListener('error', syncMusicButton);
  $('viewport').addEventListener('click', event => {
    if (state === 'first-hold' && !event.target.closest('button')) beginSecond();
    else if (state === 'second-hold' && !event.target.closest('button')) beginThird();
  });
  video.addEventListener('playing', () => {
    if (state !== 'starting' && state !== 'video') return;
    clearTimeout(startTimer);
    loading.hidden = true;
    video.classList.add('show-video');
    setState('video');
    armStallTimer();
    loadFirst();
  });
  video.addEventListener('timeupdate', () => {
    if (state === 'video' && video.currentTime > lastVideoTime + .05) {
      lastVideoTime = video.currentTime;
      armStallTimer();
    }
  });
  video.addEventListener('ended', finishVideo);
  function onVideoError() {
    if (state === 'starting' || state === 'video') showVideoFallback();
  }
  video.addEventListener('error', onVideoError);
  openingSource.addEventListener('error', onVideoError);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && state === 'video' && video.paused && !video.ended) {
      video.play().catch(() => showVideoFallback());
    }
  });
})();
