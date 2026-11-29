'use strict';

globalThis.DFArt = (() => {
  const sprites = new Map();

  function draw(ctx, id, x, y, {frame = 0, scale = 1, flipX = false, alpha = 1} = {}) {
    const sprite = sprites.get(id);
    if (!sprite || !Number.isInteger(frame)) return false;
    const {frames, image} = sprite;
    const {x: sx, y: sy, w, h} = frames[((frame % frames.length) + frames.length) % frames.length];
    ctx.save();
    ctx.translate(x, y);
    if (flipX) ctx.scale(-1, 1);
    ctx.globalAlpha *= alpha;
    ctx.drawImage(image, sx, sy, w, h, -w * scale / 2, -h * scale, w * scale, h * scale);
    ctx.restore();
    return true;
  }

  async function load(manifestUrl) {
    const response = await fetch(manifestUrl);
    if (!response.ok) return false;
    const manifest = await response.json();
    const image = new Image();
    image.src = new URL(manifest.atlas, manifestUrl).href;
    await image.decode();
    for (const [id, spec] of Object.entries(manifest.sprites)) {
      if (spec.frames?.length) sprites.set(id, {frames:spec.frames, image});
    }
    return true;
  }

  const params = globalThis.DF_HEADLESS ? null : new URLSearchParams(location.search);
  const current = params?.has('debug') ? params.get('art') : null;
  const ready = params && current !== 'old' ? (() => {
    const root = new URL('assets/art/', document.currentScript.src);
    const packs = current === 'new' ? ['manifest.json','enemy-expansion.json'] : ['enemy-expansion.json'];
    packs.push('boss-markers.json');
    return Promise.all(packs.map(name=>load(new URL(name,root)).catch(()=>false))).then(results=>results.some(Boolean));
  })() : null;
  return {draw, ready};
})();
