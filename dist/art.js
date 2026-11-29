'use strict';

globalThis.DFArt = (() => {
  let sprites, atlas;

  function draw(ctx, id, x, y, {frame = 0, scale = 1, flipX = false, alpha = 1} = {}) {
    const frames = sprites?.[id]?.frames;
    if (!frames?.length || !Number.isInteger(frame)) return false;
    const {x: sx, y: sy, w, h} = frames[((frame % frames.length) + frames.length) % frames.length];
    ctx.save();
    ctx.translate(x, y);
    if (flipX) ctx.scale(-1, 1);
    ctx.globalAlpha *= alpha;
    ctx.drawImage(atlas, sx, sy, w, h, -w * scale / 2, -h * scale, w * scale, h * scale);
    ctx.restore();
    return true;
  }

  async function load() {
    const manifestUrl = new URL('assets/art/manifest.json', document.currentScript.src);
    const response = await fetch(manifestUrl);
    if (!response.ok) return false;
    const manifest = await response.json();
    const image = new Image();
    image.src = new URL(manifest.atlas, manifestUrl).href;
    await image.decode();
    atlas = image;
    sprites = manifest.sprites;
    return true;
  }

  const params = globalThis.DF_HEADLESS ? null : new URLSearchParams(location.search);
  const ready = params?.has('debug') && params.get('art') === 'new'
    ? load().catch(() => false)
    : null;
  return {draw, ready};
})();
