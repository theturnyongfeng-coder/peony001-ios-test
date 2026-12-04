(() => {
  'use strict';

  const $ = id => document.getElementById(id);
  const stage = $('stage');
  const pageThree = $('page-three');
  const layers = [...document.querySelectorAll('#page-four [data-box]')];
  const params = new URLSearchParams(window.location.search);
  const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  const showMotion = !reducedMotion || params.get('motion') === 'on';
  const fadeOutDuration = 650;
  const dividerIndices = new Set([4, 7]);
  const dividerStart = 520;
  const dividerDuration = 520;
  const bouquetStart = 570;
  const bouquetDuration = 680;
  const letteringStart = 1120;
  const letteringDuration = 1180;
  const letteringOffsets = [0, 0, 90, 130, 0, 180, 220, 0, 270, 310];
  const totalDuration = letteringStart + letteringOffsets[9] + letteringDuration;
  let generation = 0;
  let loadingFourth = false;

  for (const layer of layers) {
    const [x1, y1, x2, y2] = layer.dataset.box.split(',').map(Number);
    const [cx, cy, scale] = layer.dataset.target.split(',').map(Number);
    const dx = cx - scale * (x1 + x2) / 2;
    const dy = cy - scale * (y1 + y2) / 2;
    layer.style.transform = `translate(${dx}px, ${dy}px) scale(${scale})`;
    layer.revealBounds = { x1, x2 };
  }

  let fourthReady;
  function loadFourth() {
    return fourthReady ||= window.PeonyAssets.ensure(layers);
  }

  // Warm this page during the third-page reveal, after the opening has finished.
  const fourthPrefetch = new MutationObserver(() => {
    if (['third-reveal', 'third-hold'].includes(stage.dataset.state)) {
      loadFourth();
      fourthPrefetch.disconnect();
    }
  });
  fourthPrefetch.observe(stage, { attributes: true, attributeFilter: ['data-state'] });

  function ease(value) {
    const p = Math.max(0, Math.min(1, value));
    return p * p * (3 - 2 * p);
  }

  function revealFromLeft(layer, progress) {
    const { x1, x2 } = layer.revealBounds;
    const feather = 42;
    const edge = x1 - feather + (x2 - x1 + 2 * feather) * progress;
    const start = edge - feather;
    const end = edge + feather;
    const mask = `linear-gradient(to right, #000 ${start}px, transparent ${end}px)`;
    layer.style.maskImage = mask;
    layer.style.webkitMaskImage = mask;
    layer.style.opacity = String(progress);
  }

  function showAllFourthLayers() {
    for (const layer of layers) {
      layer.style.opacity = '1';
      layer.style.maskImage = 'none';
      layer.style.webkitMaskImage = 'none';
    }
  }

  function hideAllFourthLayers() {
    for (const layer of layers) {
      layer.style.opacity = '0';
      layer.style.maskImage = 'none';
      layer.style.webkitMaskImage = 'none';
    }
  }

  async function beginFourth() {
    if (stage.dataset.state !== 'third-hold' || loadingFourth) return;
    loadingFourth = true;
    const run = ++generation;
    const ready = await Promise.race([
      loadFourth(),
      new Promise(resolve => setTimeout(() => resolve(false), 5000)),
    ]);
    if (run !== generation || stage.dataset.state !== 'third-hold') return;
    loadingFourth = false;
    if (!ready) {
      const loading = $('loading');
      loading.textContent = '第四页图片暂时无法显示';
      loading.hidden = false;
      return;
    }

    stage.dataset.state = 'fourth-transition';
    if (!showMotion) {
      pageThree.style.opacity = '0';
      showAllFourthLayers();
      stage.dataset.state = 'fourth-hold';
      return;
    }

    hideAllFourthLayers();
    const start = performance.now();
    function frame(now) {
      if (run !== generation) return;
      const elapsed = now - start;
      pageThree.style.opacity = String(1 - ease(elapsed / fadeOutDuration));
      layers.forEach((layer, index) => {
        if (dividerIndices.has(index)) {
          layer.style.opacity = String(ease((elapsed - dividerStart) / dividerDuration));
        } else if (index === 0) {
          layer.style.opacity = String(ease((elapsed - bouquetStart) / bouquetDuration));
        } else {
          const progress = ease((elapsed - letteringStart - letteringOffsets[index]) / letteringDuration);
          revealFromLeft(layer, progress);
        }
      });
      if (elapsed < totalDuration) requestAnimationFrame(frame);
      else {
        pageThree.style.opacity = '0';
        showAllFourthLayers();
        stage.dataset.state = 'fourth-hold';
      }
    }
    requestAnimationFrame(frame);
  }

  if (params.get('page') === '4') {
    stage.dataset.state = 'fourth-static';
    $('letter').classList.add('show-letter');
    $('opening').pause();
    $('seal').disabled = true;
    loadFourth();
    showAllFourthLayers();
  } else {
    $('viewport').addEventListener('click', event => {
      if (!event.target.closest('button')) beginFourth();
    });
    $('replay').addEventListener('click', () => {
      ++generation;
      loadingFourth = false;
      pageThree.style.opacity = '1';
      hideAllFourthLayers();
      $('loading').hidden = true;
      $('loading').textContent = '正在开启邀请函…';
    });
  }
})();
