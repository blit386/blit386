function Eo(e, t) {
  return `This ${e} must use whole-number pixel dimensions greater than 0 (got ${t}). Check the image file or width and height values and try again`;
}
function Po(e, t, i, r) {
  return `This ${e} is too large (got ${t}). Use an image no larger than ${i}x${r} pixels on each side`;
}
function Co(e, t, i) {
  return `This ${e} uses too many pixels (got ${t}). Use an image with ${i.toLocaleString("en-US")} total pixels or fewer`;
}
function Ro(e, t, i, r) {
  return `The pixel data has ${e} values, but a ${t}x${i} sheet needs exactly ${r}. Make sure indexedPixels has one entry per pixel`;
}
function oi(e) {
  const t = e.indexOf("#"), i = t === -1 ? e : e.slice(0, t), r = t === -1 ? "" : e.slice(t);
  return `${i}${i.includes("?") ? "&" : "?"}blit386-hmr=${Date.now()}${r}`;
}
function me(e) {
  return Fe(e).pathname;
}
function Fe(e) {
  return new URL(e, typeof document > "u" ? "http://localhost/" : document.baseURI);
}
var Bo = [
  "//",
  "data:",
  "blob:"
], Ao = ["/", "./"];
function Io(e) {
  const t = e.toLowerCase();
  return t.includes("://") || Bo.some((i) => t.startsWith(i)) || Ao.some((i) => e.startsWith(i));
}
var Mo = /* @__PURE__ */ new Set([
  "http:",
  "https:",
  "file:"
]), Oo = "null", Do = "If the address is right, this image is on another site, which must send CORS headers (Access-Control-Allow-Origin). Otherwise put the image on your page's own site, or embed it as a data: URL", _o = "This page has no web address of its own (opened from a file, or in a sandboxed frame). Serve it from a local web server, or embed the image as a data: URL";
function Ms(e) {
  let t;
  try {
    t = Fe(e);
  } catch {
    return "";
  }
  return Mo.has(t.protocol) ? globalThis.origin === Oo ? _o : t.origin === Fe("/").origin ? "" : Do : "";
}
function Sr(e, t) {
  let i = "";
  return Io(e) || (i = `Did you mean '/${t}/${e}' or './${t}/${e}'?`), i;
}
function br(e) {
  const t = e.split(/[?#]/)[0] ?? e, i = t.slice(t.lastIndexOf("/") + 1), r = i.lastIndexOf(".");
  return r >= 0 ? i.slice(r).toLowerCase() : "";
}
function Fo(e, t) {
  return `audioVoices must be a whole number from 1 to ${t} (got ${e}). Update configure() to return a valid voice count`;
}
var ko = /* @__PURE__ */ new Set([
  ".mp3",
  ".ogg",
  ".wav",
  ".m4a",
  ".webm",
  ".aac",
  ".flac"
]);
function Lo(e) {
  const t = br(e);
  let i = "";
  return t !== "" && !ko.has(t) && (i = `The extension '${t}' does not look like an audio file. Try .mp3, .ogg, or .wav`), i;
}
function Os(e) {
  const t = [], i = Sr(e, "audio"), r = Lo(e);
  return i && t.push(i), r && t.push(r), t.length > 0 ? ` ${t.join(" ")}` : "";
}
function mi(e) {
  return `Couldn't reach the audio file '${e}'. Check your internet connection and confirm the path is correct. If it's hosted on another domain, make sure that server allows cross-origin (CORS) requests` + Os(e);
}
function Uo(e, t) {
  return (t === 404 ? `Can't find the audio file '${e}'. Check that the file exists and the path is spelled correctly` : `The server had a problem loading the audio file '${e}' (status ${t}). Try refreshing the page`) + Os(e);
}
function No(e) {
  return `Couldn't decode the audio file '${e}'. Your browser probably doesn't support this container or codec (well-supported formats are MP3, OGG Vorbis, and WAV). Try re-exporting to one of those, or pass an array of URLs to AudioClip.load() so it can fall back to another format`;
}
var ln = "Audio isn't ready yet. Make sure the engine has finished starting (BT.init() has resolved) before loading an AudioClip";
function Go(e, t, i) {
  return `BT.musicPlay() got an invalid loop region (loopStart=${e}, loopEnd=${t}) for a ${i}s track. Provide both loopStart and loopEnd together, with 0 <= loopStart < loopEnd <= the track duration, or omit both and use loop instead`;
}
function xt(e, t) {
  return `${e}() needs a finite number such as 0.5, but got ${t}. Pass a number between 0 and 1`;
}
function Ie(e, t, i) {
  return `${e}() needs a finite number for ${t}, but got ${i}. Pass a number such as 1, or leave ${t} out for the default`;
}
function zo(e) {
  return `BT.soundPlay() needs atTime to be a finite number that is 0 or more, but got ${e}. Pass a time on the audio clock such as 0.5, or leave atTime out to start now`;
}
function ze(e) {
  return `The audio fade time needs to be a finite number of milliseconds, but got ${e}. Pass a number such as 300, or leave fadeMs out for an immediate change`;
}
function Vo(e) {
  return `Can't find the canvas on the page. Make sure your HTML has a <canvas id='${e}'> element.`;
}
var hn = "Something went wrong starting the engine. Check the browser console (press F12) for details.";
function $o(e) {
  try {
    const t = JSON.stringify(e);
    if (t !== void 0) return t;
  } catch {
  }
  return `<${typeof e}>`;
}
function Ho(e, t) {
  return `keyboardLayout must be ${t.map((i) => `'${i}'`).join(" or ")} (got ${$o(e)}). Falling back to '${t[0]}'`;
}
function cn(e, t) {
  return `This font file is too large to load safely (${e.toLocaleString("en-US")} bytes). Use a .btfont file of ${t.toLocaleString("en-US")} bytes or fewer, or move large textures to a separate PNG file`;
}
var Yo = "Embedded font textures must use a PNG data URI (data:image/png;base64,...). Use a relative PNG path in the texture field, or re-export the font with --embed";
function Xo(e, t) {
  return `The embedded font texture is too large (${e.toLocaleString("en-US")} characters of base64 data). Keep embedded textures under ${t.toLocaleString("en-US")} bytes, or save the atlas as a separate PNG file and reference it by path`;
}
function Wo(e) {
  return `The font texture '${e}' is on a different site than the font file, so it was not loaded. Put the PNG next to the .btfont file and use a relative path in the texture field`;
}
function un(e, t) {
  return `This font defines too many glyphs (${e.toLocaleString("en-US")}). Use ${t.toLocaleString("en-US")} glyphs or fewer`;
}
function qo(e) {
  switch (e) {
    case "adv":
      return "advance width (adv)";
    case "h":
      return "height (h)";
    case "ox":
      return "horizontal offset (ox)";
    case "oy":
      return "vertical offset (oy)";
    case "w":
      return "width (w)";
    case "x":
      return "horizontal position (x)";
    case "y":
      return "vertical position (y)";
    default:
      return e;
  }
}
function Ko(e) {
  return `The '${e}' glyph in this font file is invalid. Each glyph must be an object with x, y, w, h, ox, oy, and adv fields`;
}
function jo(e, t, i) {
  return `The '${e}' glyph has an invalid ${qo(t)} (got ${i}). Use a whole number for every glyph metric in the .btfont file`;
}
function Qo(e) {
  return `The '${e}' glyph has a negative position in the texture atlas. Use 0 or greater for x and y in the .btfont file`;
}
function Zo(e) {
  return `The '${e}' glyph has a negative width or height. Use 0 or greater for w and h in the .btfont file`;
}
function Jo(e) {
  return `The '${e}' glyph has a negative advance width. Use 0 or greater for adv in the .btfont file`;
}
function el(e, t, i, r, n) {
  return `The '${e}' glyph is too large (${t}x${i}). Use a glyph size no larger than ${r}x${n} pixels`;
}
function tl(e, t, i, r, n, s, a) {
  return `The '${e}' glyph rectangle (${t}, ${i}, ${r}x${n}) is outside the ${s}x${a} font texture. Move the glyph inside the atlas image`;
}
function il(e) {
  return `The '${e}' glyph covers too many pixels to render safely. Use a smaller glyph rectangle`;
}
var rl = "BT.systemFont isn't ready yet. Make sure the engine has finished starting (BT.init() has resolved) before reading it.";
function er(e) {
  return `Can't divide by zero. Use a non-zero number for Vector2i.${e}.`;
}
var j = "No palette set yet. Call BT.paletteSet(somePalette) before drawing or running palette effects.";
function tr(e) {
  return `The color number must be a whole number that's 0 or higher (got ${e}).`;
}
function Ds(e, t) {
  return `The color number ${e} is too big for this palette. The palette has ${t} colors, so use a number from 0 to ${t - 1}.`;
}
var _s = "Palette effects can't use color number 0, because slot 0 is always transparent. Start your range at 1.";
function nl(e, t) {
  return `The color number ${e} is too big for this palette. The palette has ${t} colors, so end your range at ${t - 1} or lower.`;
}
function sl(e, t) {
  return `The range start (${e}) must be a whole number that isn't greater than the range end (${t}).`;
}
function al(e) {
  return `BT.paletteFlash() needs a Color32 for the flash color, like Color32.white (got ${String(e)}).`;
}
function ol(e) {
  return `BT.paletteFadeExposure() needs highlightLead to be a number from 0 to 1 (got ${e}). Leave it out for the default, or pass a value like 0.5.`;
}
function ll(e) {
  return `HUD preset slots start from 1 (slot 0 is always transparent). Got ${e}.`;
}
function hl(e, t, i) {
  return `HUD preset needs ${t} slots starting at ${e}, but this palette only has ${i} entries (max slot: ${i - 1}).`;
}
function cl(e, t, i) {
  return `fillBlock needs ${t} slots starting at ${e}, but this palette only has ${i} entries (max slot: ${i - 1}).`;
}
function Zt(e, t) {
  return `Can't seed ${e} with ${String(t)}: it must be a finite number. Pass a whole number such as 1234; only its lower 32 bits are used`;
}
var ul = "Can't pick from an empty array. Pass an array with at least one element";
function dl(e, t) {
  return `Random.weighted() needs the same number of items and weights (got ${e} items and ${t} weights). Match the two arrays`;
}
var fl = "Can't pick a weighted item from an empty list. Pass at least one item and weight";
function pl(e) {
  return `Random.weighted() needs a positive total weight (got ${e}). Give each item a weight of 0 or more, with at least one greater than 0`;
}
function gl(e, t) {
  return `Random.${e}() works with whole numbers from -2147483648 to 2147483647 (got ${t}). Use a smaller bound, or scale random.next() yourself for a wider range`;
}
function ml(e, t) {
  return `Random.weighted() needs finite weights (got ${t} at index ${e}). Give each item a weight of 0 or more`;
}
function yl(e, t) {
  return `Random.int() needs maxExclusive > min (got min=${e}, maxExclusive=${t}). Use a larger exclusive upper bound`;
}
function vl(e, t) {
  return `Random.intInclusive() needs max >= min (got min=${e}, max=${t}). Use a max that is at least as large as min`;
}
var wl = "Your computer's graphics card couldn't start WebGPU. Try updating your browser, or check that hardware acceleration is enabled.", xl = "Couldn't connect to the graphics card. Try closing other tabs or restarting the browser.";
function Sl(e) {
  return `The graphics card stopped responding, so the game can't draw anymore${e === "" ? "" : ` (${e})`}. Reload the page to start it again`;
}
var bl = "Couldn't start the software renderer because WebGPU is already using this canvas. Start with backend: 'software' in configure(), or add ?backend=software to the URL, on a fresh page load", Tl = "Couldn't start the overlay because the rendering backend isn't ready yet. Try initializing the engine before creating the overlay.";
function dn(e, t, i) {
  return `${e} must be ${i} (got ${String(t)}). Update configure() to return a valid value`;
}
function El(e, t) {
  return `${e} must use whole-number pixel dimensions greater than 0 (got ${t}). Update configure() to return a positive integer width and height`;
}
function Pl(e, t, i, r) {
  return `${e} is too large (got ${t}). Use a size no larger than ${i}x${r} in configure()`;
}
function Cl(e, t, i) {
  return `${e} uses too many pixels (got ${t}). Use a size with ${i.toLocaleString("en-US")} total pixels or fewer`;
}
function Rl(e, t, i) {
  return `${e} is too large for this graphics card (got ${t}). Use a width and height of ${i} pixels or fewer`;
}
function Bl(e) {
  return `responsiveDisplay picks the display size itself, so it can't be combined with ${e}. Remove ${e} from configure(), or remove responsiveDisplay to use a fixed size`;
}
function Al(e, t, i) {
  return `${e} must be a whole number from 1 to ${i} (got ${String(t)}). Update configure() to return a valid value`;
}
function Il(e, t) {
  return `responsiveDisplay.minWidth (${e}) is larger than responsiveDisplay.maxWidth (${t}). Make minWidth the smaller of the two`;
}
var Ml = "responsiveDisplay needs the canvas's parent element to have a size of its own, but without the canvas it measured 0. Give the parent a fixed height in CSS (for example height: 300px or height: 100dvh)", Ol = "Display-tier effects (CRT and similar) are not available with responsiveDisplay: the drawing buffer always matches the logical size. Use pixel-tier effects, or a fixed displaySize with drawingBufferSize", Dl = "responsiveDisplay sizes the canvas from its parent element, but the canvas has none. Put the canvas inside an element with a fixed height before BT.init()", Fs = "Can't capture frame: renderer was reset before the frame rendered. Call BT.captureFrame() again once BT.init() has resolved", _l = "Can't seek with BT.renderAt() because the game loop hasn't started yet. Call it after init() has finished and the splash is gone", Fl = "BT.renderAt() re-ran your game's init() to start the seek from the beginning, and init() failed. A class game keeps its previous state and BT.resume() continues it (an object-literal game keeps any fields init() wrote before it failed), but palette and post-process effects the seek cleared are gone. Check the console for the init() error", kl = "BT.renderAt() builds a fresh copy of your game class to start the seek from the beginning, and its constructor threw. Nothing was reset, so your game is as it was. Check the console for the constructor error";
function Ll(e) {
  return `BT.renderAt() needs a time in seconds that is zero or more (and small enough to count in ticks). Got: ${String(e)}`;
}
function Ul(e) {
  return `BT.renderAt() takes its options as an object, like { from: 'current' }. Got: ${String(e)}`;
}
function Nl(e) {
  return `BT.renderAt() option 'from' must be 'start' or 'current'. Got: ${String(e)}`;
}
function Gl(e, t) {
  return `BT.renderAt() can't seek backwards with from: 'current' (asked for tick ${e}, the game is on tick ${t}). Use from: 'start' to replay from the beginning`;
}
function zl(e, t, i, r) {
  return `The pixel at (${e}, ${t}) in ${i} has the color ${r}, but that color isn't in your palette. Either add ${r} to the palette, or change that pixel in the image.`;
}
var ks = "This sprite sheet hasn't been prepared yet. Use SpriteSheet.loadIndexed(...) for one-step setup, or call sheet.indexize(palette) after BT.paletteSet.", Vl = "The browser wouldn't give the engine a canvas to read this image's pixels. This usually means the page has too many canvases open or canvas access is blocked. Close unused canvases or allow canvas access for this page, then load the sprite again.";
function $l(e) {
  return `The browser won't let the engine read the pixels of ${e}, an image on another site, which must send CORS headers (Access-Control-Allow-Origin). Otherwise put the image on your page's own site, or embed it as a data: URL`;
}
var Hl = "This sprite sheet has no tile size, so it cannot find a tile by its grid position. Load it with SpriteSheet.load(url, { tileSize: 16 }) or loadIndexed(url, palette, slot, { tileSize: 16 }), or set sheet.tileSize = 16. To pass the size yourself, put it before the position: BT.drawTile(sheet, col, row, tileSize, destPos).";
function Yl(e, t) {
  return `Tile size must be a positive whole number of pixels, at most ${t}, on both axes. Got: ${e}.`;
}
function Xl(e, t) {
  return `Tile ${e} must be a whole number of 0 or more. Got: ${t}.`;
}
function Ls(e, t, i) {
  return `Tile ${e} is outside this sheet's grid of ${t} x ${i} whole tiles. A partial tile at the right or bottom edge does not count.`;
}
var Us = [
  "sine",
  "square",
  "triangle",
  "sawtooth",
  "noise"
];
var Wl = Us.join(", ");
function ql(e) {
  return `AudioClip.synth() got an unsupported waveform '${e}'. Use one of: ${Wl}`;
}
function Kl(e) {
  return `AudioClip.synth() needs duration greater than 0 seconds (got ${e}). Set duration to a finite, positive number.`;
}
function jl(e, t) {
  return `AudioClip.synth() duration is too short (got ${e}s, which rounds to 0 samples at ${t} Hz). Use at least one full sample (${(1 / t).toPrecision(3)} seconds); the shortest accepted duration is half of that.`;
}
function Ql(e, t) {
  return `AudioClip.synth() duration is too long (got ${e}s). Use ${t} seconds or fewer, or split the clip into shorter synthesized pieces.`;
}
function Zl(e) {
  return `AudioClip.synth() needs a finite, positive sample rate (got ${e}). Make sure the engine has finished starting before calling AudioClip.synth().`;
}
function Jl(e) {
  return `AudioClip.synth() needs frequency greater than 0 Hz (got ${e}). Set frequency to a finite, positive number.`;
}
function Me(e, t) {
  return `AudioClip.synth() needs ${e} to be 0 or greater (got ${t}). Use a finite, non-negative number.`;
}
function eh(e) {
  return `AudioClip.synth() needs envelope.sustain between 0 and 1 (got ${e}). Use a finite value in that range.`;
}
function fn(e, t) {
  return `AudioClip.synth() needs ${e} between 0 and 1 (got ${t}). Use a finite value in that range.`;
}
function th(e) {
  return `AudioClip.synth() needs a finite number for seed (got ${String(e)}). Set seed to a finite number; the same seed always renders the same sound.`;
}
function ih(e) {
  return `AudioClip.synth() needs pitch sweep toFrequency greater than 0 Hz (got ${e}). Set pitchSweep.toFrequency to a finite, positive number.`;
}
var ut = 8192, Tr = 16777216, ye = {
  maxWidth: ut,
  maxHeight: ut,
  maxPixels: Tr
}, ir = class extends Error {
  constructor(e) {
    super(e), this.name = "RenderDimensionLimitError";
  }
};
function $t(e) {
  return e === void 0 ? "missing" : e === null ? "null" : `${e.x}x${e.y}`;
}
function yi(e, t) {
  const i = Ns(t?.x ?? NaN, t?.y ?? NaN);
  return i === "invalid" ? El(e, $t(t)) : i === "too-large" ? Pl(e, $t(t), ye.maxWidth, ye.maxHeight) : i === "area" ? Cl(e, $t(t), ye.maxPixels) : null;
}
function Ns(e, t) {
  return !Number.isInteger(e) || !Number.isInteger(t) || e <= 0 || t <= 0 ? "invalid" : e > ye.maxWidth || t > ye.maxHeight ? "too-large" : e * t > ye.maxPixels ? "area" : null;
}
function rh(e) {
  const t = yi("displaySize", e.displaySize);
  if (t) return t;
  if (e.drawingBufferSize !== void 0) {
    const i = yi("drawingBufferSize", e.drawingBufferSize);
    if (i) return i;
  }
  if (e.maxCanvasSize !== void 0) {
    const i = yi("maxCanvasSize", e.maxCanvasSize);
    if (i) return i;
  }
  return null;
}
function Ct(e, t, i) {
  return i === void 0 || !Number.isInteger(i) || i <= 0 ? null : t.x > i || t.y > i ? Rl(e, $t(t), i) : null;
}
var nh = Tr, ue = ye, pn = 1048576;
var sh = 524288, gn = 8192, Gs = nh, W = class extends Error {
  constructor(e) {
    super(e), this.name = "AssetLimitError";
  }
};
function vi(e, t) {
  return `${e}x${t}`;
}
function zs(e, t, i) {
  const r = Ns(t, i);
  return r === "invalid" ? Eo(e, vi(t, i)) : r === "too-large" ? Po(e, vi(t, i), ue.maxWidth, ue.maxHeight) : r === "area" ? Co(e, vi(t, i), ue.maxPixels) : null;
}
function Er(e, t, i) {
  const r = zs(e, t, i);
  if (r) throw new W(r);
}
function at(e) {
  return {
    width: e.naturalWidth ?? e.width,
    height: e.naturalHeight ?? e.height
  };
}
function Ae(e, t) {
  const { width: i, height: r } = at(t);
  Er(e, i, r);
}
function ah(e, t, i) {
  const r = zs("indexed sprite sheet", e, t);
  if (r) return r;
  const n = e * t;
  return i !== void 0 && i !== n ? Ro(i, e, t, n) : null;
}
function oh(e, t, i) {
  const r = ah(e, t, i);
  if (r) throw new W(r);
}
function wi(e) {
  return !Number.isInteger(e) || e < 0 || e > 1048576 ? cn(e, pn) : null;
}
function lh(e) {
  return !Number.isInteger(e) || e < 0 || e > 8192 ? un(e, gn) : null;
}
function hh(e) {
  const t = e.toLowerCase();
  if (!t.startsWith("data:")) return null;
  if (!t.startsWith("data:image/png;base64,")) return Yo;
  const i = e.length - 22;
  return i > 524288 ? Xo(i, sh) : null;
}
function ch(e, t) {
  return Fe(e).origin === Fe(t).origin ? null : Wo(e);
}
function uh(e, t) {
  const i = [
    ["x", e.x],
    ["y", e.y],
    ["w", e.w],
    ["h", e.h],
    ["ox", e.ox],
    ["oy", e.oy],
    ["adv", e.adv]
  ];
  for (const [r, n] of i) if (!Number.isInteger(n)) return jo(t, r, n);
  return e.x < 0 || e.y < 0 ? Qo(t) : e.w < 0 || e.h < 0 ? Zo(t) : e.adv < 0 ? Jo(t) : null;
}
function dh(e, t) {
  const i = uh(e, t);
  if (i) return i;
  if (e.w > ue.maxWidth || e.h > ue.maxHeight) return el(t, e.w, e.h, ue.maxWidth, ue.maxHeight);
  const r = e.w * e.h;
  return e.w > 0 && e.h > 0 && (!Number.isSafeInteger(r) || r > Gs) ? il(t) : null;
}
function fh(e, t, i, r) {
  return e.x + e.w > t || e.y + e.h > i ? tl(r, e.x, e.y, e.w, e.h, t, i) : null;
}
function ph(e, t, i, r, n, s) {
  return Number.isInteger(e) && Number.isInteger(t) && Number.isInteger(i) && Number.isInteger(r) && Number.isInteger(n) && Number.isInteger(s);
}
function mn(e, t, i, r, n, s, a) {
  if (!ph(e, t, i, r, n, s) || i <= 0 || r <= 0 || n <= 0 || s <= 0) return !1;
  const o = Math.max(0, e), l = Math.max(0, t), h = Math.min(n, e + i), c = Math.min(s, t + r), u = h - o, d = c - l;
  if (u <= 0 || d <= 0) return !1;
  const p = u * d;
  return !Number.isSafeInteger(p) || p > Gs ? !1 : (a.x = o, a.y = l, a.width = u, a.height = d, !0);
}
var le = /* @__PURE__ */ new Map(), he = /* @__PURE__ */ new Map(), gh = /* @__PURE__ */ new Set([
  ".png",
  ".jpg",
  ".jpeg",
  ".gif",
  ".webp",
  ".bmp"
]);
function mh(e) {
  let t = "";
  return e === ".btfont" ? t = "This looks like a font file. For images, use a file that ends with '.png'." : e !== "" && !gh.has(e) && (t = `The extension '${e}' does not look like an image file. Did you mean '.png'?`), t;
}
function yh(e) {
  const t = [
    Sr(e, "images"),
    mh(br(e)),
    Ms(e)
  ].filter((i) => i !== "");
  return t.length > 0 ? ` ${t.join(" ")}` : "";
}
function vh(e) {
  return /* @__PURE__ */ new Error(`Can't find the image '${e}'. Make sure it's in your project folder and the path is correct. Check for typos, wrong letter casing, or a missing file extension.` + yh(e));
}
function yn(e) {
  he.delete(e);
}
var Jt = /* @__PURE__ */ new Map();
function rr(e) {
  const t = (Jt.get(e) ?? 0) + 1;
  return Jt.set(e, t), t;
}
function vn(e, t) {
  return Jt.get(e) === t;
}
function wn(e, t = e) {
  const i = rr(t), r = new Promise((n, s) => {
    const a = new Image();
    a.onload = () => {
      const o = vn(t, i);
      o && yn(t);
      try {
        Ae("image", a), o && le.set(t, a), n(a);
      } catch (l) {
        s(l);
      }
    }, a.onerror = () => {
      vn(t, i) && yn(t), s(vh(t));
    }, a.crossOrigin = "anonymous", a.src = e;
  });
  return he.set(t, r), r;
}
var dt = class nr {
  static get loadingCount() {
    return he.size;
  }
  static async loadImage(t) {
    return le.get(t) ?? he.get(t) ?? await wn(t);
  }
  static async loadImages(t) {
    return Promise.all(t.map((i) => nr.loadImage(i)));
  }
  static isLoaded(t) {
    return le.has(t);
  }
  static getImage(t) {
    return le.get(t) ?? null;
  }
  static evict(t) {
    rr(t);
    const i = le.delete(t);
    return he.delete(t), i;
  }
  static async hotReloadImage(t, i) {
    const r = me(t), [n, ...s] = [.../* @__PURE__ */ new Set([...le.keys(), ...he.keys()])].filter((o) => me(o) === r);
    if (n === void 0 && !i?.isForced) return null;
    const a = n ?? t;
    for (const o of s) nr.evict(o);
    return wn(oi(t), a);
  }
  static clear() {
    for (const t of Jt.keys()) rr(t);
    le.clear(), he.clear();
  }
}, Vs = Object.freeze({
  context: null,
  onUnload: () => {
  },
  onHotReplace: () => !1
}), Z = { ...Vs };
function wh() {
  Object.assign(Z, Vs);
}
async function $s(e, t) {
  const i = e.getReader(), r = [];
  let n = 0;
  for (; ; ) {
    const { done: o, value: l } = await i.read();
    if (o) break;
    n += l.byteLength;
    try {
      t(n);
    } catch (h) {
      throw await i.cancel(), h;
    }
    r.push(l);
  }
  const s = new Uint8Array(n);
  let a = 0;
  for (const o of r)
    s.set(o, a), a += o.byteLength;
  return s;
}
var Pr = 15e3, Cr = class extends Error {
  constructor() {
    super(`No data received for ${Pr} ms`), this.name = "StallTimeoutError";
  }
};
async function Hs(e) {
  const t = new AbortController();
  let i, r = () => {
  };
  const n = new Promise((a, o) => {
    r = o;
  }), s = () => {
    clearTimeout(i), i = setTimeout(() => {
      t.abort(), r(new Cr());
    }, Pr);
  };
  s();
  try {
    return await Promise.race([e(t.signal, s), n]);
  } finally {
    clearTimeout(i);
  }
}
var St = 1 / 4294967296, sr = 0.5;
function F(e) {
  return e * St * 2 - 1;
}
function V(e) {
  return e * e * e * (e * (e * 6 - 15) + 10);
}
function B(e, t, i) {
  return e + i * (t - e);
}
var xh = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
  [1, 1],
  [-1, 1],
  [1, -1],
  [-1, -1]
], Sh = [
  [
    1,
    1,
    0
  ],
  [
    -1,
    1,
    0
  ],
  [
    1,
    -1,
    0
  ],
  [
    -1,
    -1,
    0
  ],
  [
    1,
    0,
    1
  ],
  [
    -1,
    0,
    1
  ],
  [
    1,
    0,
    -1
  ],
  [
    -1,
    0,
    -1
  ],
  [
    0,
    1,
    1
  ],
  [
    0,
    -1,
    1
  ],
  [
    0,
    1,
    -1
  ],
  [
    0,
    -1,
    -1
  ]
];
function de(e, t, i) {
  const r = xh[e & 7];
  return r[0] * t + r[1] * i;
}
function G(e, t, i, r) {
  const n = Sh[e % 12];
  return n[0] * t + n[1] * i + n[2] * r;
}
var bh = class {
  addTo(e, t) {
    return t.x = this.x + e.x, t.y = this.y + e.y, t;
  }
  subTo(e, t) {
    return t.x = this.x - e.x, t.y = this.y - e.y, t;
  }
  mulTo(e, t) {
    return t.x = this.x * e | 0, t.y = this.y * e | 0, t;
  }
  divTo(e, t) {
    if (e === 0) throw new Error(er("divTo"));
    return t.x = this.x / e | 0, t.y = this.y / e | 0, t;
  }
  cloneTo(e) {
    return e.x = this.x, e.y = this.y, e;
  }
  negateTo(e) {
    return e.x = -this.x, e.y = -this.y, e;
  }
  absTo(e) {
    return e.x = Math.abs(this.x), e.y = Math.abs(this.y), e;
  }
  minTo(e, t) {
    return t.x = Math.min(this.x, e.x), t.y = Math.min(this.y, e.y), t;
  }
  maxTo(e, t) {
    return t.x = Math.max(this.x, e.x), t.y = Math.max(this.y, e.y), t;
  }
  clampTo(e, t, i) {
    const r = e | 0, n = t | 0;
    return i.x = Math.max(r, Math.min(n, this.x)), i.y = Math.max(r, Math.min(n, this.y)), i;
  }
  addInPlace(e) {
    return this.x += e.x, this.y += e.y, this;
  }
  addXYInPlace(e, t) {
    return this.x += e | 0, this.y += t | 0, this;
  }
  subInPlace(e) {
    return this.x -= e.x, this.y -= e.y, this;
  }
  subXYInPlace(e, t) {
    return this.x -= e | 0, this.y -= t | 0, this;
  }
  mulInPlace(e) {
    return this.x = this.x * e | 0, this.y = this.y * e | 0, this;
  }
  mulVecInPlace(e) {
    return this.x *= e.x, this.y *= e.y, this;
  }
  divInPlace(e) {
    if (e === 0) throw new Error(er("divInPlace"));
    return this.x = this.x / e | 0, this.y = this.y / e | 0, this;
  }
  negateInPlace() {
    return this.x = -this.x, this.y = -this.y, this;
  }
  absInPlace() {
    return this.x = Math.abs(this.x), this.y = Math.abs(this.y), this;
  }
  minInPlace(e) {
    return this.x = Math.min(this.x, e.x), this.y = Math.min(this.y, e.y), this;
  }
  maxInPlace(e) {
    return this.x = Math.max(this.x, e.x), this.y = Math.max(this.y, e.y), this;
  }
  clampInPlace(e, t) {
    const i = e | 0, r = t | 0;
    return this.x = Math.max(i, Math.min(r, this.x)), this.y = Math.max(i, Math.min(r, this.y)), this;
  }
  clampVecInPlace(e, t) {
    return this.x = Math.max(e.x, Math.min(t.x, this.x)), this.y = Math.max(e.y, Math.min(t.y, this.y)), this;
  }
  set(e, t) {
    return this.x = e | 0, this.y = t | 0, this;
  }
  copyFrom(e) {
    return this.x = e.x, this.y = e.y, this;
  }
  magnitude() {
    return Math.sqrt(this.x * this.x + this.y * this.y);
  }
  sqrMagnitude() {
    return this.x * this.x + this.y * this.y;
  }
  distanceTo(e) {
    const t = e.x - this.x, i = e.y - this.y;
    return Math.sqrt(t * t + i * i);
  }
  distanceToXY(e, t) {
    const i = (e | 0) - this.x, r = (t | 0) - this.y;
    return Math.sqrt(i * i + r * r);
  }
  sqrDistanceTo(e) {
    const t = e.x - this.x, i = e.y - this.y;
    return t * t + i * i;
  }
  sqrDistanceToXY(e, t) {
    const i = (e | 0) - this.x, r = (t | 0) - this.y;
    return i * i + r * r;
  }
  manhattanDistanceTo(e) {
    return Math.abs(e.x - this.x) + Math.abs(e.y - this.y);
  }
  manhattanDistanceToXY(e, t) {
    return Math.abs((e | 0) - this.x) + Math.abs((t | 0) - this.y);
  }
  chebyshevDistanceTo(e) {
    return Math.max(Math.abs(e.x - this.x), Math.abs(e.y - this.y));
  }
  chebyshevDistanceToXY(e, t) {
    return Math.max(Math.abs((e | 0) - this.x), Math.abs((t | 0) - this.y));
  }
}, y = class T extends bh {
  x;
  y;
  static _zero = Object.freeze(T.fromXYUnchecked(0, 0));
  static _one = Object.freeze(T.fromXYUnchecked(1, 1));
  static _up = Object.freeze(T.fromXYUnchecked(0, -1));
  static _down = Object.freeze(T.fromXYUnchecked(0, 1));
  static _left = Object.freeze(T.fromXYUnchecked(-1, 0));
  static _right = Object.freeze(T.fromXYUnchecked(1, 0));
  constructor(t = 0, i = 0) {
    super(), this.x = t, this.y = i, this.x = t | 0, this.y = i | 0;
  }
  get width() {
    return this.x;
  }
  set width(t) {
    this.x = t | 0;
  }
  get height() {
    return this.y;
  }
  set height(t) {
    this.y = t | 0;
  }
  static zero() {
    return T._zero;
  }
  static one() {
    return T._one;
  }
  static up() {
    return T._up;
  }
  static down() {
    return T._down;
  }
  static left() {
    return T._left;
  }
  static right() {
    return T._right;
  }
  static fromXYUnchecked(t, i) {
    const r = new T();
    return r.x = t, r.y = i, r;
  }
  static fromFloat(t, i) {
    return new T(t | 0, i | 0);
  }
  static distance(t, i) {
    const r = i.x - t.x, n = i.y - t.y;
    return Math.sqrt(r * r + n * n);
  }
  static sqrDistance(t, i) {
    const r = i.x - t.x, n = i.y - t.y;
    return r * r + n * n;
  }
  static dotProduct(t, i) {
    return t.x * i.x + t.y * i.y;
  }
  static lerp(t, i, r) {
    const n = Math.max(0, Math.min(1, r));
    return new T(t.x + (i.x - t.x) * n, t.y + (i.y - t.y) * n);
  }
  static lerpTo(t, i, r, n) {
    const s = Math.max(0, Math.min(1, r));
    return n.x = t.x + (i.x - t.x) * s | 0, n.y = t.y + (i.y - t.y) * s | 0, n;
  }
  add(t) {
    return T.fromXYUnchecked(this.x + t.x, this.y + t.y);
  }
  addXY(t, i) {
    return T.fromXYUnchecked(this.x + (t | 0), this.y + (i | 0));
  }
  sub(t) {
    return T.fromXYUnchecked(this.x - t.x, this.y - t.y);
  }
  subXY(t, i) {
    return T.fromXYUnchecked(this.x - (t | 0), this.y - (i | 0));
  }
  mul(t) {
    return new T(this.x * t, this.y * t);
  }
  mulVec(t) {
    return T.fromXYUnchecked(this.x * t.x, this.y * t.y);
  }
  div(t) {
    if (t === 0) throw new Error(er("div"));
    return new T(this.x / t | 0, this.y / t | 0);
  }
  negate() {
    return T.fromXYUnchecked(-this.x, -this.y);
  }
  abs() {
    return T.fromXYUnchecked(Math.abs(this.x), Math.abs(this.y));
  }
  min(t) {
    return T.fromXYUnchecked(Math.min(this.x, t.x), Math.min(this.y, t.y));
  }
  max(t) {
    return T.fromXYUnchecked(Math.max(this.x, t.x), Math.max(this.y, t.y));
  }
  clamp(t, i) {
    const r = t | 0, n = i | 0;
    return T.fromXYUnchecked(Math.max(r, Math.min(n, this.x)), Math.max(r, Math.min(n, this.y)));
  }
  clampVec(t, i) {
    return T.fromXYUnchecked(Math.max(t.x, Math.min(i.x, this.x)), Math.max(t.y, Math.min(i.y, this.y)));
  }
  dot(t) {
    return this.x * t.x + this.y * t.y;
  }
  cross(t) {
    return this.x * t.y - this.y * t.x;
  }
  perpendicular() {
    return T.fromXYUnchecked(-this.y, this.x);
  }
  perpendicularCW() {
    return T.fromXYUnchecked(this.y, -this.x);
  }
  normalized() {
    const t = this.x * this.x + this.y * this.y;
    if (t === 0) return T.fromXYUnchecked(0, 0);
    const i = Math.sqrt(t);
    return new T(Math.round(this.x / i), Math.round(this.y / i));
  }
  isEqual(t) {
    return this.x === t.x && this.y === t.y;
  }
  equals(t) {
    return this.isEqual(t);
  }
  isEqualXY(t, i) {
    return this.x === (t | 0) && this.y === (i | 0);
  }
  isZero() {
    return this.x === 0 && this.y === 0;
  }
  clone() {
    return T.fromXYUnchecked(this.x, this.y);
  }
  toString() {
    return `(${this.x}, ${this.y})`;
  }
}, Th = -(2 ** 31), Eh = 2 ** 31 - 1, xn = Math.PI * 2, Sn = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
  [1, 1],
  [1, -1],
  [-1, 1],
  [-1, -1]
], Rr = class ar {
  state;
  lastSeed;
  constructor(t = Date.now()) {
    if (!Number.isFinite(t)) throw new RangeError(Zt("Random", t));
    this.state = t >>> 0, this.lastSeed = this.state;
  }
  get seedValue() {
    return this.lastSeed;
  }
  seed(t) {
    if (!Number.isFinite(t)) throw new RangeError(Zt("Random", t));
    this.state = t >>> 0, this.lastSeed = this.state;
  }
  getState() {
    return this.state >>> 0;
  }
  setState(t) {
    this.state = t >>> 0, this.lastSeed = void 0;
  }
  clone() {
    const t = new ar(0);
    return t.state = this.state, t.lastSeed = this.lastSeed, t;
  }
  fork() {
    const t = new ar(this.nextUint32());
    return t.lastSeed = void 0, t;
  }
  next() {
    return this.nextUint32() * St;
  }
  float(t, i) {
    return t + this.next() * (i - t);
  }
  int(t, i) {
    let r, n;
    if (i === void 0 ? (r = 0, n = Ke("int", t)) : (r = Ke("int", t), n = Ke("int", i)), n <= r) throw new RangeError(yl(r, n));
    return r + Math.floor(this.next() * (n - r)) | 0;
  }
  intInclusive(t, i) {
    const r = Ke("intInclusive", t), n = Ke("intInclusive", i);
    if (n < r) throw new RangeError(vl(r, n));
    return r + Math.floor(this.next() * (n - r + 1)) | 0;
  }
  bool(t = 0.5) {
    return this.next() < t;
  }
  sign() {
    return this.next() < 0.5 ? -1 : 1;
  }
  pick(t) {
    if (t.length === 0) throw new RangeError(ul);
    return t[this.int(t.length)];
  }
  shuffle(t) {
    const i = t.slice();
    return this.shuffleInPlace(i), i;
  }
  shuffleInPlace(t) {
    for (let i = t.length - 1; i > 0; i--) {
      const r = this.int(i + 1), n = t[i];
      t[i] = t[r], t[r] = n;
    }
    return t;
  }
  weighted(t, i) {
    if (t.length === 0) throw new RangeError(fl);
    if (t.length !== i.length) throw new RangeError(dl(t.length, i.length));
    let r = 0;
    for (let s = 0; s < i.length; s++) {
      const a = i[s];
      if (!Number.isFinite(a)) throw new RangeError(ml(s, a));
      r += a > 0 ? a : 0;
    }
    if (!(r > 0)) throw new RangeError(pl(r));
    let n = this.next() * r;
    for (let s = 0; s < t.length; s++) {
      const a = i[s];
      if (a > 0 && (n -= a, n < 0))
        return t[s];
    }
    return t[t.length - 1];
  }
  angle() {
    return this.next() * xn;
  }
  gaussian(t = 0, i = 1) {
    let r;
    do
      r = this.next();
    while (r === 0);
    const n = this.next();
    return t + Math.sqrt(-2 * Math.log(r)) * Math.cos(xn * n) * i;
  }
  insideRect(t) {
    return this.insideRectTo(t, new y());
  }
  insideRectTo(t, i) {
    return i.x = this.int(t.x, t.right), i.y = this.int(t.y, t.bottom), i;
  }
  pointInRange(t, i) {
    return this.pointInRangeTo(t, i, new y());
  }
  pointInRangeTo(t, i, r) {
    return r.x = this.int(t.x, i.x), r.y = this.int(t.y, i.y), r;
  }
  direction4() {
    const [t, i] = Sn[this.int(4)];
    return y.fromXYUnchecked(t, i);
  }
  direction8() {
    const [t, i] = Sn[this.int(8)];
    return y.fromXYUnchecked(t, i);
  }
  nextUint32() {
    this.state = this.state + 1831565813 | 0;
    let t = this.state;
    return t = Math.imul(t ^ t >>> 15, t | 1), t ^= t + Math.imul(t ^ t >>> 7, t | 61), (t ^ t >>> 14) >>> 0;
  }
};
function Ke(e, t) {
  if (!(t >= Th && t <= Eh)) throw new RangeError(gl(e, t));
  return t | 0;
}
function Ph(e) {
  return {
    attack: e?.attack ?? 0.01,
    decay: e?.decay ?? 0.1,
    sustain: e?.sustain ?? 0.7,
    release: e?.release ?? 0.1
  };
}
function bn(e, t, i) {
  const { decay: r, sustain: n } = i;
  if (t > 0 && e < t) return e / t;
  const s = t + r;
  return r > 0 && e < s ? 1 - (1 - n) * ((e - t) / r) : n;
}
function Ch(e, t, i) {
  const r = i.attack + i.release, n = r > t && i.release > 0, s = n ? i.attack * t / r : i.attack, a = n ? i.release * t / r : i.release, o = Math.max(t - a, 0);
  if (e < o) return bn(e, s, i);
  if (a <= 0) return 0;
  const l = Math.min((e - o) / a, 1);
  return bn(o, s, i) * (1 - l);
}
function Rh(e, t, i, r) {
  if (r === void 0 || t <= 0) return i;
  const n = Math.min(Math.max(e / t, 0), 1);
  return i + (r.toFrequency - i) * n;
}
function Bh(e, t) {
  return t === void 0 ? 0 : (t.depth ?? 0) * Math.sin(2 * Math.PI * (t.rate ?? 5) * e);
}
function Ah(e, t, i, r, n) {
  const s = Rh(e, t, i, r);
  return Math.max(s + Bh(e, n), 0);
}
function Ih(e, t, i) {
  switch (e) {
    case "sine":
      return Math.sin(2 * Math.PI * t);
    case "square":
      return t < i ? 1 : -1;
    case "triangle":
      return 1 - 4 * Math.abs(t - 0.5);
    case "sawtooth":
      return 2 * t - 1;
    default:
      throw new Error(`Unsupported synth waveform: ${e}`);
  }
}
function Tn(e) {
  return e.next() * 2 - 1;
}
var Mh = -1, Oh = 1;
function Ys(e, t) {
  return Math.round(e * t);
}
function Dh(e, t) {
  const i = Ys(e.duration, t), r = new Float32Array(i), n = Ph(e.envelope), s = e.volume ?? 1, a = e.noiseMix ?? 0, o = e.dutyCycle ?? 0.5, l = new Rr(e.seed);
  let h = 0;
  for (let c = 0; c < i; c++) {
    const u = c / t, d = Ah(u, e.duration, e.frequency, e.pitchSweep, e.vibrato);
    h += d / t, h -= Math.floor(h);
    const p = _h(e.waveform, h, o, a, l), g = Ch(u, e.duration, n) * s;
    r[c] = Fh(p * g, Mh, Oh);
  }
  return r;
}
function _h(e, t, i, r, n) {
  if (e === "noise") return Tn(n);
  const s = Ih(e, t, i);
  return r > 0 ? s * (1 - r) + Tn(n) * r : s;
}
function Fh(e, t, i) {
  return Math.min(Math.max(e, t), i);
}
var kh = new Set(Us);
function Oe(e) {
  return Number.isFinite(e) && e >= 0;
}
function or(e) {
  return Number.isFinite(e) && e >= 0 && e <= 1;
}
function Lh(e, t) {
  if (!kh.has(e.waveform)) throw new Error(ql(e.waveform));
  if (Uh(e.duration, t), !(Number.isFinite(e.frequency) && e.frequency > 0)) throw new Error(Jl(e.frequency));
  if (!Number.isFinite(e.seed)) throw new Error(th(e.seed));
  if (e.volume !== void 0 && !Oe(e.volume)) throw new Error(Me("volume", e.volume));
  if (Gh(e.envelope), e.pitchSweep !== void 0) {
    const i = e.pitchSweep?.toFrequency ?? NaN;
    if (!(Number.isFinite(i) && i > 0)) throw new Error(ih(i));
  }
  e.vibrato !== void 0 && zh(e.vibrato), Nh(e);
}
function Uh(e, t) {
  if (!(e > 0)) throw new Error(Kl(e));
  if (e > 60) throw new Error(Ql(e, 60));
  if (!(Number.isFinite(t) && t > 0)) throw new Error(Zl(t));
  if (Ys(e, t) < 1) throw new Error(jl(e, t));
}
function Nh(e) {
  if (e.noiseMix !== void 0 && !or(e.noiseMix)) throw new Error(fn("noiseMix", e.noiseMix));
  if (e.dutyCycle !== void 0 && !or(e.dutyCycle)) throw new Error(fn("dutyCycle", e.dutyCycle));
}
function Gh(e) {
  if (e !== void 0) {
    if (e.attack !== void 0 && !Oe(e.attack)) throw new Error(Me("envelope.attack", e.attack));
    if (e.decay !== void 0 && !Oe(e.decay)) throw new Error(Me("envelope.decay", e.decay));
    if (e.release !== void 0 && !Oe(e.release)) throw new Error(Me("envelope.release", e.release));
    if (e.sustain !== void 0 && !or(e.sustain)) throw new Error(eh(e.sustain));
  }
}
function zh(e) {
  if (e.rate !== void 0 && !Oe(e.rate)) throw new Error(Me("vibrato.rate", e.rate));
  if (e.depth !== void 0 && !Oe(e.depth)) throw new Error(Me("vibrato.depth", e.depth));
}
var te = /* @__PURE__ */ new Map(), be = /* @__PURE__ */ new Map(), xi = 0, Xs = class N {
  url;
  duration;
  sampleRate;
  decodedBuffer;
  constructor(t, i) {
    this.url = t, this.duration = i.duration, this.sampleRate = i.sampleRate, this.decodedBuffer = i;
  }
  static get loadingCount() {
    return be.size;
  }
  get buffer() {
    return this.decodedBuffer;
  }
  static async load(t, i) {
    return Array.isArray(t) ? N.loadFallbackList(t, i) : N.loadSingle(t, i);
  }
  static async loadAll(t, i) {
    return Promise.all(t.map((r) => N.load(r, i)));
  }
  static async synth(t) {
    const i = Z.context;
    if (i === null) throw new Error(ln);
    Lh(t, i.sampleRate);
    const r = Dh(t, i.sampleRate), n = i.createBuffer(1, r.length, i.sampleRate);
    return n.copyToChannel(r, 0), new N(`synth:${t.waveform}`, n);
  }
  static isLoaded(t) {
    return te.has(t);
  }
  static getClip(t) {
    return te.get(t) ?? null;
  }
  static clear() {
    xi++, te.clear(), be.clear();
  }
  static async hotReload(t) {
    const i = me(t), r = [...te].filter(([a, o]) => o.decodedBuffer !== null && me(a) === i);
    if (r.length === 0) return !1;
    const n = await N.fetchAndDecode(oi(t));
    let s = !1;
    for (const [, a] of r) {
      const o = a.decodedBuffer;
      o !== null && (a.decodedBuffer = n, s = !0, Z.onUnload(o), Z.onHotReplace(o, n));
    }
    return s;
  }
  static async loadSingle(t, i) {
    const r = te.get(t);
    if (r) return r;
    const n = be.get(t);
    if (n) return n;
    const s = xi, a = N.fetchAndDecode(t, i?.onProgress).then((o) => {
      const l = new N(t, o);
      return s === xi && te.set(t, l), l;
    });
    be.set(t, a);
    try {
      return await a;
    } finally {
      be.get(t) === a && be.delete(t);
    }
  }
  static async loadFallbackList(t, i) {
    let r = /* @__PURE__ */ new Error("AudioClip.load() received an empty URL list");
    for (const n of t) try {
      return await N.loadSingle(n, i);
    } catch (s) {
      r = s;
    }
    throw r;
  }
  static async fetchAndDecode(t, i) {
    const r = Z.context;
    if (r === null) throw new Error(ln);
    const n = await N.download(t, i);
    i?.({
      phase: "decoding",
      ratio: null
    });
    try {
      return await r.decodeAudioData(n);
    } catch (s) {
      throw new Error(No(t), { cause: s });
    }
  }
  static async download(t, i) {
    try {
      return await Hs(async (r, n) => {
        let s;
        try {
          s = await fetch(t, { signal: r });
        } catch {
          throw new Error(mi(t));
        }
        if (!s.ok) throw new Error(Uo(t, s.status));
        n();
        try {
          return await N.readResponseBody(s, n, i);
        } catch {
          throw new Error(mi(t));
        }
      });
    } catch (r) {
      throw r instanceof Cr ? new Error(mi(t)) : r;
    }
  }
  static knownTotalBytes(t) {
    const i = t.headers.get("content-length"), r = i === null ? NaN : Number(i), n = t.headers.get("content-encoding")?.toLowerCase() ?? null;
    return !(n !== null && n !== "identity") && Number.isFinite(r) && r > 0 ? r : null;
  }
  static async readResponseBody(t, i, r) {
    const n = N.knownTotalBytes(t);
    return (n === null || t.body === null) && r?.({
      phase: "download",
      ratio: null
    }), t.body === null ? t.arrayBuffer() : (await $s(t.body, (s) => {
      i(), n !== null && r?.({
        phase: "download",
        ratio: s / n
      });
    })).buffer;
  }
  unload() {
    if (this.decodedBuffer === null) return;
    const t = this.decodedBuffer;
    this.decodedBuffer = null, te.get(this.url) === this && te.delete(this.url), Z.onUnload(t);
  }
}, Ws = ut;
function Br(e, t) {
  if (!En(e) || !En(t)) throw new RangeError(Yl(`${e} x ${t}`, Ws));
}
function En(e) {
  return Number.isInteger(e) && e > 0 && e <= Ws;
}
function ft(e, t) {
  if (!Number.isInteger(t) || t < 0) throw new RangeError(Xl(e, t));
}
var w = class X {
  x;
  y;
  width;
  height;
  static _zero = Object.freeze(X.fromValuesUnchecked(0, 0, 0, 0));
  constructor(t = 0, i = 0, r = 0, n = 0) {
    this.x = t, this.y = i, this.width = r, this.height = n, this.x = t | 0, this.y = i | 0, this.width = r | 0, this.height = n | 0;
  }
  get right() {
    return this.x + this.width;
  }
  get bottom() {
    return this.y + this.height;
  }
  get centerX() {
    return this.x + (this.width >> 1);
  }
  get centerY() {
    return this.y + (this.height >> 1);
  }
  get min() {
    return y.fromXYUnchecked(this.x, this.y);
  }
  get max() {
    return y.fromXYUnchecked(this.x + this.width, this.y + this.height);
  }
  get center() {
    return y.fromXYUnchecked(this.x + (this.width >> 1), this.y + (this.height >> 1));
  }
  get position() {
    return y.fromXYUnchecked(this.x, this.y);
  }
  set position(t) {
    this.x = t.x | 0, this.y = t.y | 0;
  }
  get size() {
    return y.fromXYUnchecked(this.width, this.height);
  }
  set size(t) {
    this.width = t.x | 0, this.height = t.y | 0;
  }
  static zero() {
    return X._zero;
  }
  static fromMinMax(t, i) {
    return X.fromValuesUnchecked(t.x, t.y, i.x - t.x, i.y - t.y);
  }
  static fromMinMaxXY(t, i, r, n) {
    const s = t | 0, a = i | 0;
    return X.fromValuesUnchecked(s, a, (r | 0) - s, (n | 0) - a);
  }
  static fromCenterSize(t, i) {
    const r = i.x / 2 | 0, n = i.y / 2 | 0;
    return X.fromValuesUnchecked(t.x - r, t.y - n, i.x, i.y);
  }
  static fromCenterSizeXY(t, i, r, n) {
    const s = r | 0, a = n | 0, o = s / 2 | 0, l = a / 2 | 0;
    return X.fromValuesUnchecked((t | 0) - o, (i | 0) - l, s, a);
  }
  static fromTile(t, i, r) {
    const n = typeof r == "number" ? r : r.x, s = typeof r == "number" ? r : r.y;
    return Br(n, s), ft("column", t), ft("row", i), X.fromValuesUnchecked(t * n, i * s, n, s);
  }
  static fromValuesUnchecked(t, i, r, n) {
    const s = new X();
    return s.x = t, s.y = i, s.width = r, s.height = n, s;
  }
  minTo(t) {
    return t.x = this.x, t.y = this.y, t;
  }
  maxTo(t) {
    return t.x = this.x + this.width, t.y = this.y + this.height, t;
  }
  centerTo(t) {
    return t.x = this.x + (this.width >> 1), t.y = this.y + (this.height >> 1), t;
  }
  positionTo(t) {
    return t.x = this.x, t.y = this.y, t;
  }
  sizeTo(t) {
    return t.x = this.width, t.y = this.height, t;
  }
  isContaining(t) {
    return t.x >= this.x && t.x < this.x + this.width && t.y >= this.y && t.y < this.y + this.height;
  }
  contains(t) {
    return this.isContaining(t);
  }
  isContainingXY(t, i) {
    return t >= this.x && t < this.x + this.width && i >= this.y && i < this.y + this.height;
  }
  containsXY(t, i) {
    return this.isContainingXY(t, i);
  }
  isIntersecting(t) {
    return !(t.x >= this.x + this.width || t.x + t.width <= this.x || t.y >= this.y + this.height || t.y + t.height <= this.y);
  }
  intersects(t) {
    return this.isIntersecting(t);
  }
  intersection(t) {
    if (!this.isIntersecting(t)) return null;
    const i = Math.max(this.x, t.x), r = Math.max(this.y, t.y), n = Math.min(this.x + this.width, t.x + t.width), s = Math.min(this.y + this.height, t.y + t.height);
    return X.fromValuesUnchecked(i, r, n - i, s - r);
  }
  intersectTo(t, i) {
    if (!this.isIntersecting(t)) return !1;
    const r = Math.max(this.x, t.x), n = Math.max(this.y, t.y);
    return i.x = r, i.y = n, i.width = Math.min(this.x + this.width, t.x + t.width) - r, i.height = Math.min(this.y + this.height, t.y + t.height) - n, !0;
  }
  intersectionTo(t, i) {
    return this.intersectTo(t, i);
  }
  intersectionDepth(t) {
    const i = 2 * this.x + this.width, r = 2 * t.x + t.width, n = 2 * this.y + this.height, s = 2 * t.y + t.height, a = i < r ? this.x + this.width - t.x : t.x + t.width - this.x, o = n < s ? this.y + this.height - t.y : t.y + t.height - this.y;
    return y.fromXYUnchecked(a, o);
  }
  intersectionDepthTo(t, i) {
    const r = 2 * this.x + this.width, n = 2 * t.x + t.width, s = 2 * this.y + this.height, a = 2 * t.y + t.height;
    return i.x = r < n ? this.x + this.width - t.x : t.x + t.width - this.x, i.y = s < a ? this.y + this.height - t.y : t.y + t.height - this.y, i;
  }
  isEqual(t) {
    return this.x === t.x && this.y === t.y && this.width === t.width && this.height === t.height;
  }
  equals(t) {
    return this.isEqual(t);
  }
  clone() {
    return X.fromValuesUnchecked(this.x, this.y, this.width, this.height);
  }
  cloneTo(t) {
    return t.x = this.x, t.y = this.y, t.width = this.width, t.height = this.height, t;
  }
  toString() {
    return `Rect2i(${this.x}, ${this.y}, ${this.width}, ${this.height})`;
  }
  set(t, i, r, n) {
    return this.x = t | 0, this.y = i | 0, this.width = r | 0, this.height = n | 0, this;
  }
  setPosition(t, i) {
    return this.x = t | 0, this.y = i | 0, this;
  }
  setSize(t, i) {
    return this.width = t | 0, this.height = i | 0, this;
  }
  copyFrom(t) {
    return this.x = t.x, this.y = t.y, this.width = t.width, this.height = t.height, this;
  }
  translate(t, i) {
    return this.x += t | 0, this.y += i | 0, this;
  }
  expand(t) {
    const i = t | 0;
    return this.x -= i, this.y -= i, this.width += i * 2, this.height += i * 2, this;
  }
  expandXY(t, i) {
    const r = t | 0, n = i | 0;
    return this.x -= r, this.y -= n, this.width += r * 2, this.height += n * 2, this;
  }
}, qs = class {
  buckets = /* @__PURE__ */ new Map();
  add(e, t) {
    const i = me(e), r = this.buckets.get(i) ?? /* @__PURE__ */ new Set();
    r.add(t), this.buckets.set(i, r);
  }
  get(e) {
    return this.buckets.get(me(e));
  }
  delete(e, t) {
    const i = me(e), r = this.buckets.get(i);
    r?.delete(t), r?.size === 0 && this.buckets.delete(i);
  }
}, P = 1 / 255, Vh = 0.04045, $h = 31308e-7, Ks = 12.92, js = 0.055, Qs = 1.055, Zs = 2.4, tt = new Array(256), Hh = /^[0-9A-Fa-f]+$/;
for (let e = 0; e < 256; e++) tt[e] = e.toString(16).padStart(2, "0");
function D(e) {
  return e < 0 ? 0 : e > 255 ? 255 : e | 0;
}
function ke(e) {
  return e < 0 ? 0 : e > 1 ? 1 : e;
}
function lr(e) {
  return e <= Vh ? e / Ks : ((e + js) / Qs) ** Zs;
}
function Js(e) {
  return e <= $h ? e * Ks : Qs * e ** (1 / Zs) - js;
}
function Te(e) {
  return D(Math.round(lr(e * P) * 255));
}
function Ee(e) {
  return D(Math.round(Js(e * P) * 255));
}
function ea(e) {
  throw new Error(`The color '${e}' isn't a valid hex color. Use a format like '#FF0000' (red), '#00FF00' (green), or '#0000FF' (blue). You can also use short form like '#F00'.`);
}
function Rt(e, t, i) {
  const r = e.substring(t, t + i);
  return (r.length !== i || !Hh.test(r)) && ea(e), parseInt(r, 16);
}
function Si(e, t, i) {
  let r = i;
  return r < 0 && (r += 1), r > 1 && (r -= 1), r < 1 / 6 ? e + (t - e) * 6 * r : r < 0.5 ? t : r < 2 / 3 ? e + (t - e) * (2 / 3 - r) * 6 : e;
}
var Yh = [
  [
    "black",
    0,
    0,
    0
  ],
  [
    "white",
    255,
    255,
    255
  ],
  [
    "red",
    255,
    0,
    0
  ],
  [
    "green",
    0,
    255,
    0
  ],
  [
    "blue",
    0,
    0,
    255
  ],
  [
    "yellow",
    255,
    255,
    0
  ],
  [
    "cyan",
    0,
    255,
    255
  ],
  [
    "magenta",
    255,
    0,
    255
  ],
  [
    "gray",
    128,
    128,
    128
  ],
  [
    "orange",
    255,
    165,
    0
  ],
  [
    "pink",
    255,
    192,
    203
  ],
  [
    "purple",
    128,
    0,
    128
  ],
  [
    "brown",
    165,
    42,
    42
  ],
  [
    "lime",
    0,
    255,
    0
  ],
  [
    "navy",
    0,
    0,
    128
  ],
  [
    "teal",
    0,
    128,
    128
  ],
  [
    "maroon",
    128,
    0,
    0
  ],
  [
    "olive",
    128,
    128,
    0
  ],
  [
    "coral",
    255,
    127,
    80
  ],
  [
    "gold",
    255,
    215,
    0
  ],
  [
    "silver",
    192,
    192,
    192
  ],
  [
    "indigo",
    75,
    0,
    130
  ],
  [
    "violet",
    238,
    130,
    238
  ],
  [
    "turquoise",
    64,
    224,
    208
  ],
  [
    "salmon",
    250,
    128,
    114
  ],
  [
    "khaki",
    240,
    230,
    140
  ],
  [
    "plum",
    221,
    160,
    221
  ],
  [
    "crimson",
    220,
    20,
    60
  ],
  [
    "tomato",
    255,
    99,
    71
  ],
  [
    "cornflowerblue",
    100,
    149,
    237
  ]
], Xh = [["grey", "gray"]], Wh = class {
  freeze;
  colors = /* @__PURE__ */ new Map();
  constructor(e) {
    this.freeze = e;
    for (const [t, i, r, n] of Yh) this.colors.set(t, e(i, r, n, 255));
    for (const [t, i] of Xh) {
      const r = this.colors.get(i);
      if (r === void 0) throw new Error(`Named color alias target '${i}' is not registered.`);
      this.colors.set(t, r);
    }
  }
  register(e, t) {
    const i = bi(e);
    if (this.colors.has(i)) throw new Error(`Named color '${i}' is already registered.`);
    this.colors.set(i, this.copy(t));
  }
  update(e, t) {
    const i = this.require(e), r = this.copy(t);
    for (const [n, s] of this.colors) s === i && this.colors.set(n, r);
  }
  unregister(e) {
    const t = this.require(e), i = [];
    for (const [r, n] of this.colors) n === t && i.push(r);
    for (const r of i) this.colors.delete(r);
  }
  resolve(e) {
    return this.colors.get(bi(e));
  }
  copy(e) {
    return this.freeze(e.r, e.g, e.b, e.a);
  }
  require(e) {
    const t = bi(e), i = this.colors.get(t);
    if (i === void 0) throw new Error(`Named color '${t}' is not registered.`);
    return i;
  }
};
function bi(e) {
  const t = e.trim().toLowerCase();
  if (t.length === 0) throw new Error("Color name cannot be empty.");
  return t;
}
var R = class S {
  static _white = Object.freeze(S.fromRGBAUnchecked(255, 255, 255, 255));
  static _black = Object.freeze(S.fromRGBAUnchecked(0, 0, 0, 255));
  static _transparent = Object.freeze(S.fromRGBAUnchecked(0, 0, 0, 0));
  static _red = Object.freeze(S.fromRGBAUnchecked(255, 0, 0, 255));
  static _green = Object.freeze(S.fromRGBAUnchecked(0, 255, 0, 255));
  static _blue = Object.freeze(S.fromRGBAUnchecked(0, 0, 255, 255));
  static _yellow = Object.freeze(S.fromRGBAUnchecked(255, 255, 0, 255));
  static _cyan = Object.freeze(S.fromRGBAUnchecked(0, 255, 255, 255));
  static _magenta = Object.freeze(S.fromRGBAUnchecked(255, 0, 255, 255));
  static namedColors = new Wh((t, i, r, n) => Object.freeze(S.fromRGBAUnchecked(t, i, r, n)));
  r;
  g;
  b;
  a;
  constructor(t = 255, i = 255, r = 255, n = 255) {
    this.r = D(t), this.g = D(i), this.b = D(r), this.a = D(n);
  }
  static get white() {
    return S._white;
  }
  static get black() {
    return S._black;
  }
  static get transparent() {
    return S._transparent;
  }
  static get red() {
    return S._red;
  }
  static get green() {
    return S._green;
  }
  static get blue() {
    return S._blue;
  }
  static get yellow() {
    return S._yellow;
  }
  static get cyan() {
    return S._cyan;
  }
  static get magenta() {
    return S._magenta;
  }
  get luminance() {
    return this.r * 0.299 + this.g * 0.587 + this.b * 0.114;
  }
  static gray(t) {
    return new S(t, t, t, 255);
  }
  static lerp(t, i, r) {
    return t.lerp(i, r);
  }
  static registerColor(t, i) {
    S.namedColors.register(t, i);
  }
  static updateColor(t, i) {
    S.namedColors.update(t, i);
  }
  static unregisterColor(t) {
    S.namedColors.unregister(t);
  }
  static resolveNamedColor(t) {
    return S.namedColors.resolve(t);
  }
  static fromRGBAUnchecked(t, i, r, n) {
    const s = new S();
    return s.r = t, s.g = i, s.b = r, s.a = n, s;
  }
  static fromUint32(t) {
    return S.fromRGBAUnchecked(t & 255, t >>> 8 & 255, t >>> 16 & 255, t >>> 24 & 255);
  }
  static fromHex(t) {
    const i = t.charCodeAt(0) === 35 ? 1 : 0, r = t.length - i;
    let n, s, a, o = 255;
    if (r === 6 || r === 8) {
      const l = Rt(t, i, 6);
      n = l >> 16 & 255, s = l >> 8 & 255, a = l & 255, r === 8 && (o = Rt(t, i + 6, 2));
    } else if (r === 3 || r === 4) {
      const l = Rt(t, i, 3);
      n = (l >> 8 & 15) * 17, s = (l >> 4 & 15) * 17, a = (l & 15) * 17, r === 4 && (o = Rt(t, i + 3, 1) * 17);
    } else ea(t);
    return S.fromRGBAUnchecked(n, s, a, o);
  }
  static fromFloat(t, i, r, n = 1) {
    return new S(t * 255, i * 255, r * 255, n * 255);
  }
  static fromHSL(t, i, r, n = 255) {
    const s = t / 360, a = i / 100, o = r / 100;
    let l, h, c;
    if (a === 0) l = h = c = o;
    else {
      const u = o < 0.5 ? o * (1 + a) : o + a - o * a, d = 2 * o - u;
      l = Si(d, u, s + 1 / 3), h = Si(d, u, s), c = Si(d, u, s - 1 / 3);
    }
    return new S(Math.floor(l * 255), Math.floor(h * 255), Math.floor(c * 255), n);
  }
  toFloat32Array() {
    return new Float32Array([
      this.r * P,
      this.g * P,
      this.b * P,
      this.a * P
    ]);
  }
  writeToFloat32Array(t, i = 0) {
    const r = i | 0;
    t[r] = this.r * P, t[r + 1] = this.g * P, t[r + 2] = this.b * P, t[r + 3] = this.a * P;
  }
  toFloatRGBA() {
    return {
      r: this.r * P,
      g: this.g * P,
      b: this.b * P,
      a: this.a * P
    };
  }
  toUint32() {
    return (this.a << 24 | this.b << 16 | this.g << 8 | this.r) >>> 0;
  }
  toHex() {
    return `#${tt[this.r]}${tt[this.g]}${tt[this.b]}${tt[this.a]}`;
  }
  toCSS() {
    return `rgba(${this.r}, ${this.g}, ${this.b}, ${(this.a * P).toFixed(3)})`;
  }
  toString() {
    return `Color32(${this.r}, ${this.g}, ${this.b}, ${this.a})`;
  }
  isEqual(t) {
    return t != null && this.r === t.r && this.g === t.g && this.b === t.b && this.a === t.a;
  }
  equals(t) {
    return this.isEqual(t);
  }
  clone() {
    return S.fromRGBAUnchecked(this.r, this.g, this.b, this.a);
  }
  withAlpha(t) {
    return S.fromRGBAUnchecked(this.r, this.g, this.b, D(t));
  }
  withRGB(t, i, r) {
    return new S(t, i, r, this.a);
  }
  invert() {
    return S.fromRGBAUnchecked(255 - this.r, 255 - this.g, 255 - this.b, this.a);
  }
  lerp(t, i) {
    const r = ke(i), n = 1 - r;
    return S.fromRGBAUnchecked(this.r * n + t.r * r | 0, this.g * n + t.g * r | 0, this.b * n + t.b * r | 0, this.a * n + t.a * r | 0);
  }
  lerpInPlace(t, i) {
    const r = ke(i), n = 1 - r;
    return this.r = this.r * n + t.r * r | 0, this.g = this.g * n + t.g * r | 0, this.b = this.b * n + t.b * r | 0, this.a = this.a * n + t.a * r | 0, this;
  }
  multiply(t) {
    return S.fromRGBAUnchecked(this.r * t.r * P | 0, this.g * t.g * P | 0, this.b * t.b * P | 0, this.a * t.a * P | 0);
  }
  multiplyInPlace(t) {
    return this.r = this.r * t.r * P | 0, this.g = this.g * t.g * P | 0, this.b = this.b * t.b * P | 0, this.a = this.a * t.a * P | 0, this;
  }
  add(t) {
    return new S(this.r + t.r, this.g + t.g, this.b + t.b, this.a + t.a);
  }
  addInPlace(t) {
    return this.r = D(this.r + t.r), this.g = D(this.g + t.g), this.b = D(this.b + t.b), this.a = D(this.a + t.a), this;
  }
  premultiplyAlpha() {
    const t = this.a * P;
    return S.fromRGBAUnchecked(this.r * t | 0, this.g * t | 0, this.b * t | 0, this.a);
  }
  toLinear() {
    return S.fromRGBAUnchecked(Te(this.r), Te(this.g), Te(this.b), this.a);
  }
  toSrgb() {
    return S.fromRGBAUnchecked(Ee(this.r), Ee(this.g), Ee(this.b), this.a);
  }
  toLinearInPlace() {
    return this.r = Te(this.r), this.g = Te(this.g), this.b = Te(this.b), this;
  }
  toSrgbInPlace() {
    return this.r = Ee(this.r), this.g = Ee(this.g), this.b = Ee(this.b), this;
  }
  setRGBA(t, i, r, n) {
    return this.r = D(t), this.g = D(i), this.b = D(r), this.a = D(n), this;
  }
  setRGBAUnchecked(t, i, r, n) {
    return this.r = t, this.g = i, this.b = r, this.a = n, this;
  }
  copyFrom(t) {
    return this.r = t.r, this.g = t.g, this.b = t.b, this.a = t.a, this;
  }
}, Ti = [
  {
    hex: "ffffff",
    name: "hud_white"
  },
  {
    hex: "1e1428",
    name: "hud_bg"
  },
  {
    hex: "c8c8c8",
    name: "hud_label"
  },
  {
    hex: "ffdc64",
    name: "hud_header"
  },
  {
    hex: "646464",
    name: "hud_dim"
  },
  {
    hex: "6496c8",
    name: "hud_code"
  }
], qh = 255;
function ta(e, t, i) {
  return [
    e,
    t,
    i
  ].map((r) => (r & qh).toString(16).padStart(2, "0")).join("");
}
var Kh = [
  "000000",
  "800000",
  "008000",
  "808000",
  "000080",
  "800080",
  "008080",
  "c0c0c0",
  "808080",
  "ff0000",
  "00ff00",
  "ffff00",
  "0000ff",
  "ff00ff",
  "00ffff",
  "ffffff"
], Ei = [
  0,
  95,
  135,
  175,
  215,
  255
], jh = 24, Qh = 10, Zh = 8, Jh = Ei.flatMap((e) => Ei.flatMap((t) => Ei.map((i) => ta(e, t, i)))), ec = Array.from({ length: jh }, (e, t) => {
  const i = Zh + t * Qh;
  return ta(i, i, i);
}), tc = [
  ...Kh,
  ...Jh,
  ...ec
], ic = [
  "000000",
  "ffffff",
  "813338",
  "75cec8",
  "8e3c97",
  "56ac4d",
  "2e2c9b",
  "edf171",
  "8e5029",
  "553800",
  "c46c71",
  "4a4a4a",
  "7b7b7b",
  "a9ff9f",
  "706deb",
  "b2b2b2"
], rc = [
  "000000",
  "0000aa",
  "00aa00",
  "00aaaa",
  "aa0000",
  "aa00aa",
  "aa5500",
  "aaaaaa",
  "555555",
  "5555ff",
  "55ff55",
  "55ffff",
  "ff5555",
  "ff55ff",
  "ffff55",
  "ffffff"
], nc = [
  "0f380f",
  "306230",
  "8bac0f",
  "9bbc0f"
], sc = [
  "7c7c7c",
  "0000fc",
  "0000bc",
  "4428bc",
  "940084",
  "a80020",
  "a81000",
  "881400",
  "503000",
  "007800",
  "006800",
  "005800",
  "004058",
  "000000",
  "000000",
  "000000",
  "bcbcbc",
  "0078f8",
  "0058f8",
  "6844fc",
  "d800cc",
  "e40058",
  "f83800",
  "e45c10",
  "ac7c00",
  "00b800",
  "00a800",
  "00a844",
  "008888",
  "000000",
  "000000",
  "000000",
  "f8f8f8",
  "3cbcfc",
  "6888fc",
  "9878f8",
  "f878f8",
  "f85898",
  "f87858",
  "fca044",
  "f8b800",
  "b8f818",
  "58d854",
  "58f898",
  "00e8d8",
  "787878",
  "000000",
  "000000",
  "fcfcfc",
  "a4e4fc",
  "b8b8f8",
  "d8b8f8",
  "f8b8f8",
  "f8a4c0",
  "f0d0b0",
  "fce0a8",
  "f8d878",
  "d8f878",
  "b8f8b8",
  "b8f8d8",
  "00fcfc",
  "f8d8f8",
  "000000",
  "000000"
], ac = [
  "000000",
  "1d2b53",
  "7e2553",
  "008751",
  "ab5236",
  "5f574f",
  "c2c3c7",
  "fff1e8",
  "ff004d",
  "ffa300",
  "ffec27",
  "00e436",
  "29adff",
  "83769c",
  "ff77a8",
  "ffccaa"
];
var Pn = 4, Bt = 3;
function oc(e) {
  return [
    2,
    4,
    16,
    32,
    64,
    128,
    256
  ].includes(e);
}
function Cn(e) {
  if (!oc(e)) throw new Error(`A palette can hold 2, 4, 16, 32, 64, 128, or 256 colors. Got ${e}.`);
}
function ia(e, t, i) {
  const r = e[t];
  if (r === void 0) throw new Error(`${i} color ${t} is missing`);
  return r;
}
function Pi(e, t) {
  const i = e[t];
  if (i === void 0) throw new Error(`Palette byte ${t} is missing`);
  return i;
}
function Pe(e, t) {
  const i = new pt(t);
  for (let r = 1; r < Math.min(t, e.length); r++) i.set(r, R.fromHex(ia(e, r, "Palette preset")));
  return i;
}
var pt = class Ht {
  size;
  colors;
  namedIndices = /* @__PURE__ */ new Map();
  _isDirty = !1;
  constructor(t = 256) {
    Cn(t), this.size = t, this.colors = [R.transparent, ...Array.from({ length: t - 1 }, () => R.black.clone())];
  }
  get isDirty() {
    return this._isDirty;
  }
  static fromJSON(t) {
    const { colors: i, names: r, size: n } = t;
    if (Array.isArray(i) && typeof n == "number") {
      if (i.length === n) {
        const s = new Ht(n);
        for (let a = 1; a < i.length; a++) s.set(a, R.fromHex(ia(i, a, "Palette JSON")));
        for (const [a, o] of r ? Object.entries(r) : []) s.setNamed(a, o);
        return s;
      }
      throw new Error(`Palette JSON color count ${i.length} does not match size ${n}`);
    }
    throw new Error("This doesn't look like a valid palette file. It needs 'colors' and 'size' fields.");
  }
  static fromUint8Array(t, i) {
    if (t.length % Bt !== 0) throw new Error(`Palette byte array length ${t.length} is not divisible by 3`);
    const r = t.length / Bt, n = i ?? r;
    if (Cn(n), t.length !== n * Bt) throw new Error(`Palette byte array length ${t.length} does not match palette size ${n}`);
    const s = new Ht(n);
    for (let a = 1; a < n; a++) {
      const o = a * Bt;
      s.set(a, R.fromRGBAUnchecked(Pi(t, o), Pi(t, o + 1), Pi(t, o + 2), 255));
    }
    return s;
  }
  static vga() {
    return Pe(tc, 256);
  }
  static cga() {
    return Pe(rc, 16);
  }
  static c64() {
    return Pe(ic, 16);
  }
  static gameboy() {
    return Pe(nc, 4);
  }
  static pico8() {
    return Pe(ac, 16);
  }
  static nes() {
    return Pe(sc, 64);
  }
  applyHUD(t = 1) {
    if (!Number.isInteger(t) || t < 1) throw new Error(ll(t));
    if (t + Ti.length > this.size) throw new Error(hl(t, Ti.length, this.size));
    for (const [i, { hex: r, name: n }] of Ti.entries()) {
      const s = t + i;
      this.set(s, R.fromHex(r)), this.setNamed(n, s);
    }
  }
  fillBlock(t, i, r) {
    if (!Number.isInteger(t) || t < 0) throw new Error(tr(t));
    if (t + i.length > this.size) throw new Error(cl(t, i.length, this.size));
    for (const [n, s] of i.entries()) this.set(t + n, r(s, n));
    return t + i.length;
  }
  set(t, i) {
    if (this.assertIndexInRange(t), t === 0) {
      if (i.a !== 0) throw new Error("Slot 0 is always see-through (transparent). Put solid colors in slot 1 or higher.");
      this.colors[0] = R.transparent;
    } else
      this.colorAt(t).copyFrom(i), this._isDirty = !0;
  }
  get(t) {
    return this.assertIndexInRange(t), this.colorAt(t).clone();
  }
  getRef(t) {
    return this.assertIndexInRange(t), this.colorAt(t);
  }
  setNamed(t, i) {
    this.assertIndexInRange(i), this.namedIndices.set(t, i);
  }
  getNamed(t) {
    const i = this.namedIndices.get(t);
    if (i === void 0) throw new Error(`There's no color named '${t}' in this palette. Did you call palette.setNamed('${t}', someIndex) first?`);
    return i;
  }
  getNamedColor(t) {
    return this.get(this.getNamed(t));
  }
  clone() {
    const t = new Ht(this.size);
    return t.copyFrom(this), t.clearDirty(), t;
  }
  copyFrom(t) {
    const i = Math.min(this.size, t.size);
    this.colors[0] = R.transparent;
    for (let r = 1; r < this.size; r++) this.colors[r] = r < i ? t.colorAt(r).clone() : R.transparent.clone();
    this.copyNamedIndices(t), this._isDirty = !0;
  }
  clearDirty() {
    this._isDirty = !1;
  }
  markDirty() {
    this._isDirty = !0;
  }
  toJSON() {
    return {
      colors: this.colors.map((t) => t.toHex()),
      names: Object.fromEntries(this.namedIndices.entries()),
      size: this.size
    };
  }
  toUint8Array() {
    return new Uint8Array(this.colors.flatMap((t) => [
      t.r,
      t.g,
      t.b
    ]));
  }
  toFloat32Array() {
    const t = new Float32Array(256 * Pn);
    return this.toFloat32ArrayInto(t), t;
  }
  toFloat32ArrayInto(t) {
    for (let i = 0; i < this.size; i++) this.colorAt(i).writeToFloat32Array(t, i * Pn);
  }
  findColor(t) {
    return this.colors.findIndex((i) => i.isEqual(t));
  }
  toString() {
    return `Palette(size=${this.size}, colors=${this.size}, names=${this.namedIndices.size})`;
  }
  copyNamedIndices(t) {
    this.namedIndices.clear();
    for (const [i, r] of t.namedIndices.entries()) r < this.size && this.namedIndices.set(i, r);
  }
  assertIndexInRange(t) {
    if (!Number.isInteger(t) || t < 0) throw new Error(tr(t));
    if (t >= this.size) throw new Error(Ds(t, this.size));
  }
  colorAt(t) {
    const i = this.colors[t];
    if (i === void 0) throw new Error(`Palette color ${t} is not initialized`);
    return i;
  }
}, lc = 256;
function hc(e) {
  e.fill(0);
}
function ra(e, t) {
  !Number.isInteger(t) || t <= 0 || t >= e.length || (e[t] = 1);
}
var cc = new Uint8Array(256), uc = 1, na = 4, De = /* @__PURE__ */ new Set(), ei = /* @__PURE__ */ new WeakMap();
function dc(e) {
  if (ei.has(e)) return;
  for (const i of De) i.deref() || De.delete(i);
  const t = new WeakRef(e);
  ei.set(e, t), De.add(t);
}
function fc(e) {
  const t = ei.get(e);
  t && (De.delete(t), ei.delete(e));
}
function pc() {
  const e = [];
  for (const t of De) {
    const i = t.deref();
    i ? e.push(i) : De.delete(t);
  }
  return e;
}
function Ci(e) {
  return Number.isInteger(e) && e >= 0 && e <= 255;
}
function Ri(e, t, i, r, n) {
  const s = new Uint8Array(e * t), a = e * t, o = /* @__PURE__ */ new Map();
  for (let l = r.size - 1; l >= 0; l--) {
    const h = r.getRef(l);
    h.a === 255 && Ci(h.r) && Ci(h.g) && Ci(h.b) && o.set(h.r << 16 | h.g << 8 | h.b, l);
  }
  for (let l = 0; l < a; l++) {
    const h = l * na;
    if (i[h + 3] === 0) {
      s[l] = 0;
      continue;
    }
    const c = i[h] ?? 0, u = i[h + 1] ?? 0, d = i[h + 2] ?? 0, p = o.get(c << 16 | u << 8 | d) ?? -1;
    if (p === -1) {
      const g = "#" + c.toString(16).padStart(2, "0") + u.toString(16).padStart(2, "0") + d.toString(16).padStart(2, "0"), m = l % e, v = Math.floor(l / e);
      throw new Error(zl(m, v, n, g));
    }
    s[l] = p;
  }
  return s;
}
function gc(e) {
  const t = /* @__PURE__ */ new Set(), i = [];
  for (let r = 0; r < e.length; r += na) {
    if ((e[r + 3] ?? 0) === 0) continue;
    const n = e[r] ?? 0, s = e[r + 1] ?? 0, a = e[r + 2] ?? 0, o = n << 16 | s << 8 | a;
    t.has(o) || (t.add(o), i.push(new R(n, s, a, 255)));
  }
  return i;
}
function mc(e, t, i) {
  if (e.length > 0) {
    if (i < 1) throw new RangeError(`loadColorsIntoPalette: startSlot ${i} is invalid (slot 0 is reserved for transparency).`);
    if (i + e.length - 1 >= t.size) throw new RangeError(`loadColorsIntoPalette: ${e.length} colors do not fit in palette size ${t.size} starting at slot ${i}.`);
  }
}
function yc(e, t, i) {
  e.forEach((r, n) => {
    t.set(i + n, r);
  });
}
function vc(e, t, i, r, n, s) {
  const a = Math.max(0, r.x), o = Math.max(0, r.y), l = Math.min(t, r.x + r.width), h = Math.min(i, r.y + r.height);
  if (l <= a || h <= o) return;
  const c = cc;
  c.fill(0);
  const u = l - a, d = (h - o) * u;
  for (let p = 0; p < d; p++) {
    const g = o + Math.floor(p / u), m = a + p % u, v = e[g * t + m] ?? 0;
    v !== 0 && c[v] !== 1 && (c[v] = 1, ra(s, v + n));
  }
}
function Bi(e, t, i) {
  const r = new OffscreenCanvas(t, i).getContext("2d");
  if (r === null) throw new Error(Vl);
  r.imageSmoothingEnabled = !1, r.drawImage(e, 0, 0);
  let n;
  try {
    n = r.getImageData(0, 0, t, i);
  } catch (s) {
    throw s instanceof DOMException && s.name === "SecurityError" ? new Error($l(hr(e)), { cause: s }) : s;
  }
  return new Uint8Array(n.data.buffer);
}
function wc(e, t, i, r) {
  Er("sprite sheet texture", t, i);
  const n = [
    t,
    i,
    uc
  ], s = e.createTexture({
    label: "Sprite Sheet Indexed Texture",
    size: n,
    format: "r8uint",
    usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST
  });
  return e.queue.writeTexture({ texture: s }, r, { bytesPerRow: t }, n), s;
}
function xc(e, t, i, r) {
  const n = gc(e);
  return r === "luminance" && n.sort((s, a) => s.luminance - a.luminance), mc(n, t, i), yc(n, t, i), n;
}
function hr(e) {
  return e?.src ? `'${e.src}'` : "(unnamed)";
}
function Ai(e) {
  const t = typeof e == "number" ? e : e.x, i = typeof e == "number" ? e : e.y;
  return Br(t, i), Object.freeze(new y(t, i));
}
function cr(e, t, i, r, n, s) {
  Br(n, s), ft("column", i), ft("row", r);
  const a = Math.floor(t.width / n), o = Math.floor(t.height / s);
  if (i >= a || r >= o) throw new RangeError(Ls(`(${i}, ${r})`, a, o));
  return e.x = i * n, e.y = r * s, e.width = n, e.height = s, e;
}
function sa(e, t, i, r) {
  const n = t.tileSize;
  if (n === null) throw new Error(Hl);
  if (r !== void 0) return cr(e, t, i, r, n.x, n.y);
  ft("index", i);
  const s = Math.floor(t.width / n.x), a = Math.floor(t.height / n.y);
  if (i >= s * a) throw new RangeError(Ls(`index ${i}`, s, a));
  return cr(e, t, i % s, Math.floor(i / s), n.x, n.y);
}
var ur = new qs();
function Sc(e) {
  return ur.get(e);
}
var li = class it {
  image;
  _size;
  sourceUrl = null;
  texture = null;
  textureDevice = null;
  rgbaPixels = null;
  indexedPixels = null;
  _status = "ready";
  _progress = 1;
  _tileSize = null;
  constructor(t, i) {
    if (this.image = t, t) {
      Ae("sprite sheet", t);
      const r = at(t);
      this._size = Object.freeze(new y(r.width, r.height));
    } else if (i)
      Er("sprite sheet", i.x, i.y), this._size = Object.freeze(new y(i.x, i.y));
    else throw new Error("Either an image or explicit size must be provided.");
  }
  get size() {
    return this._size;
  }
  get width() {
    return this.size.x;
  }
  get height() {
    return this.size.y;
  }
  get status() {
    return this._status;
  }
  get progress() {
    return this._progress;
  }
  get tileSize() {
    return this._tileSize;
  }
  set tileSize(t) {
    this._tileSize = t === null ? null : Ai(t);
  }
  get sourceName() {
    return hr(this.image);
  }
  static async load(t, i) {
    const r = i?.tileSize === void 0 ? null : Ai(i.tileSize), n = await dt.loadImage(t), s = new it(n);
    return s._tileSize = r, s.sourceUrl = t, pi() && ur.add(t, s), s;
  }
  static async loadIndexed(t, i, r, n) {
    const s = n?.tileSize === void 0 ? null : Ai(n.tileSize), a = await it.loadColorsIntoPalette(t, i, r, n), o = await it.load(t);
    return o.indexize(i), o._tileSize = s, {
      sheet: o,
      srcRect: new w(0, 0, o.size.x, o.size.y),
      colors: a
    };
  }
  static async loadColorsIntoPalette(t, i, r, n) {
    const s = await dt.loadImage(t);
    Ae("sprite sheet", s);
    const { width: a, height: o } = at(s);
    return xc(Bi(s, a, o), i, r, n?.sort ?? "luminance");
  }
  static fromIndexedPixels(t, i, r) {
    oh(t, i, r.length);
    const n = new it(null, new y(t, i));
    return n.indexedPixels = r, n;
  }
  indexize(t) {
    if (!this.image) throw new Error("indexize: not available for sheets created from raw indexed data.");
    Ae("sprite sheet", this.image);
    const i = this.size.x, r = this.size.y;
    this.rgbaPixels = Bi(this.image, i, r), this.indexedPixels = Ri(i, r, this.rgbaPixels, t, this.sourceName), this.invalidateTexture(), dc(this);
  }
  reindexize(t) {
    if (!this.image) throw new Error("reindexize: not available for sheets created from raw indexed data.");
    if (this.rgbaPixels === null) throw new Error("reindexize: indexize() must be called before reindexize().");
    const i = this.size.x, r = this.size.y;
    this.indexedPixels = Ri(i, r, this.rgbaPixels, t, this.sourceName), this.invalidateTexture();
  }
  beginHotReplace() {
    this._status = "loading", this._progress = 0;
  }
  failHotReplace() {
    this._status = "failed";
  }
  hotReplaceImage(t, i) {
    if (!this.image) {
      console.warn("[BT] Hot reload: sprite sheet has no source image (raw indexed data); skipping."), this._status = "failed";
      return;
    }
    if (this.indexedPixels !== null && i === null) {
      console.warn(`[BT] Hot reload: ${this.sourceName} is indexized but no active palette is set; skipping.`), this._status = "failed";
      return;
    }
    try {
      Ae("sprite sheet", t);
      const { width: r, height: n } = at(t);
      let { rgbaPixels: s, indexedPixels: a } = this;
      a !== null && i !== null && (s = Bi(t, r, n), a = Ri(r, n, s, i, hr(t))), this.image = t, this._size = Object.freeze(new y(r, n)), this.rgbaPixels = s, this.indexedPixels = a, this.invalidateTexture(), this._status = "ready", this._progress = 1;
    } catch (r) {
      throw this._status = "failed", r;
    }
  }
  isIndexed() {
    return this.indexedPixels !== null;
  }
  isIndexized() {
    return this.isIndexed();
  }
  getIndexedPixels() {
    if (this.indexedPixels === null) throw new Error("This sprite sheet hasn't been converted to palette indices yet. Call sheet.indexize(palette) first.");
    return this.indexedPixels.slice();
  }
  getIndexedPixelsRef() {
    if (this.indexedPixels === null) throw new Error("This sprite sheet hasn't been converted to palette indices yet. Call sheet.indexize(palette) first.");
    return this.indexedPixels;
  }
  markPaletteIndicesInRect(t, i, r) {
    this.indexedPixels !== null && vc(this.indexedPixels, this.size.x, this.size.y, t, i, r);
  }
  getImage() {
    if (!this.image) throw new Error("getImage: not available for sheets created from raw indexed data.");
    return this.image;
  }
  fullRect() {
    return new w(0, 0, this.width, this.height);
  }
  tileRect(t, i) {
    return sa(new w(), this, t, i);
  }
  getTexture(t) {
    if (this.indexedPixels === null) throw new Error(ks);
    return this.textureDevice !== t && (this.texture = null, this.textureDevice = t), this.texture === null && (this.texture = wc(t, this.size.x, this.size.y, this.indexedPixels)), this.texture;
  }
  getUVs(t) {
    return this.getUVsTo(t, {
      u0: 0,
      v0: 0,
      u1: 0,
      v1: 0
    });
  }
  getUVsTo(t, i) {
    return i.u0 = t.x / this.size.x, i.v0 = t.y / this.size.y, i.u1 = (t.x + t.width) / this.size.x, i.v1 = (t.y + t.height) / this.size.y, i;
  }
  destroy() {
    this.invalidateTexture(), this.sourceUrl !== null && ur.delete(this.sourceUrl, this), fc(this), this.rgbaPixels = null, this.indexedPixels = null;
  }
  invalidateTexture() {
    this.texture && (this.texture.destroy(), this.texture = null);
  }
}, bc = class {
  start;
  end;
  speed;
  accumulator = 0;
  temp = new R(0, 0, 0, 0);
  constructor(e, t, i) {
    this.start = e, this.end = t, this.speed = i;
  }
  update(e, t) {
    if (this.speed !== 0 && this.start < this.end) {
      this.accumulator += this.speed * t / 1e3;
      const r = Math.trunc(this.accumulator);
      this.accumulator -= r;
      const n = r % (this.end - this.start + 1);
      for (let s = 0; s < Math.abs(n); s++) n > 0 ? this.rotateForward(e) : this.rotateBackward(e);
      n !== 0 && e.markDirty();
    }
    return !0;
  }
  rotateForward(e) {
    this.temp.copyFrom(e.getRef(this.start));
    for (let t = this.start; t < this.end; t++) e.getRef(t).copyFrom(e.getRef(t + 1));
    e.getRef(this.end).copyFrom(this.temp);
  }
  rotateBackward(e) {
    this.temp.copyFrom(e.getRef(this.end));
    for (let t = this.end; t > this.start; t--) e.getRef(t).copyFrom(e.getRef(t - 1));
    e.getRef(this.start).copyFrom(this.temp);
  }
}, Re = Math.PI, Ce = Re / 2;
function At(e) {
  return e < 4 / 11 ? 121 * e * e / 16 : e < 8 / 11 ? 9.075 * e * e - 9.9 * e + 3.4 : e < 0.9 ? 4356 / 361 * e * e - 35442 / 1805 * e + 16061 / 1805 : 10.8 * e * e - 20.52 * e + 10.72;
}
var Tc = {
  linear: (e) => e,
  "ease-in": (e) => e * e,
  "ease-out": (e) => e * (2 - e),
  "ease-in-out": (e) => e < 0.5 ? 2 * e * e : -1 + (4 - 2 * e) * e,
  "sine-in": (e) => Math.sin((e - 1) * Ce) + 1,
  "sine-out": (e) => Math.sin(e * Ce),
  "sine-in-out": (e) => 0.5 * (1 - Math.cos(e * Re)),
  "cubic-in": (e) => e * e * e,
  "cubic-out": (e) => {
    const t = e - 1;
    return t * t * t + 1;
  },
  "cubic-in-out": (e) => {
    if (e < 0.5) return 4 * e * e * e;
    const t = 2 * e - 2;
    return 0.5 * t * t * t + 1;
  },
  "quartic-in": (e) => e * e * e * e,
  "quartic-out": (e) => {
    const t = e - 1;
    return t * t * t * (1 - e) + 1;
  },
  "quartic-in-out": (e) => {
    if (e < 0.5) return 8 * e * e * e * e;
    const t = e - 1;
    return -8 * t * t * t * t + 1;
  },
  "quintic-in": (e) => e * e * e * e * e,
  "quintic-out": (e) => {
    const t = e - 1;
    return t * t * t * t * t + 1;
  },
  "quintic-in-out": (e) => {
    if (e < 0.5) return 16 * e * e * e * e * e;
    const t = 2 * e - 2;
    return 0.5 * t * t * t * t * t + 1;
  },
  "expo-in": (e) => e === 0 ? e : 2 ** (10 * (e - 1)),
  "expo-out": (e) => e === 1 ? e : 1 - 2 ** (-10 * e),
  "expo-in-out": (e) => e === 0 || e === 1 ? e : e < 0.5 ? 0.5 * 2 ** (20 * e - 10) : -0.5 * 2 ** (-20 * e + 10) + 1,
  "circ-in": (e) => 1 - Math.sqrt(1 - e * e),
  "circ-out": (e) => Math.sqrt((2 - e) * e),
  "circ-in-out": (e) => e < 0.5 ? 0.5 * (1 - Math.sqrt(1 - 4 * (e * e))) : 0.5 * (Math.sqrt(-((2 * e - 3) * (2 * e - 1))) + 1),
  "back-in": (e) => e * e * e - e * Math.sin(e * Re),
  "back-out": (e) => {
    const t = 1 - e;
    return 1 - (t * t * t - t * Math.sin(t * Re));
  },
  "back-in-out": (e) => {
    if (e < 0.5) {
      const i = 2 * e;
      return 0.5 * (i * i * i - i * Math.sin(i * Re));
    }
    const t = 1 - (2 * e - 1);
    return 0.5 * (1 - (t * t * t - t * Math.sin(t * Re))) + 0.5;
  },
  "elastic-in": (e) => Math.sin(13 * Ce * e) * 2 ** (10 * (e - 1)),
  "elastic-out": (e) => Math.sin(-13 * Ce * (e + 1)) * 2 ** (-10 * e) + 1,
  "elastic-in-out": (e) => e < 0.5 ? 0.5 * Math.sin(13 * Ce * (2 * e)) * 2 ** (10 * (2 * e - 1)) : 0.5 * (Math.sin(-13 * Ce * (2 * e - 1 + 1)) * 2 ** (-10 * (2 * e - 1)) + 2),
  "bounce-in": (e) => 1 - At(1 - e),
  "bounce-out": At,
  "bounce-in-out": (e) => e < 0.5 ? 0.5 * (1 - At(1 - e * 2)) : 0.5 * At(e * 2 - 1) + 0.5
};
function Ar(e, t) {
  const i = Tc[t];
  if (i === void 0) throw new Error(`Unsupported easing: ${t}`);
  return e === 0 || e === 1 ? e : i(e);
}
function $p(e, t, i, r) {
  const n = Ar(r, e);
  if (typeof t == "number" && typeof i == "number") return t + (i - t) * n;
  if (t instanceof y && i instanceof y) return new y(Math.round(t.x + (i.x - t.x) * n), Math.round(t.y + (i.y - t.y) * n));
  if (t instanceof R && i instanceof R) return new R(Math.round(t.r + (i.r - t.r) * n), Math.round(t.g + (i.g - t.g) * n), Math.round(t.b + (i.b - t.b) * n), Math.round(t.a + (i.a - t.a) * n));
  if (t instanceof w && i instanceof w) return new w(Math.round(t.x + (i.x - t.x) * n), Math.round(t.y + (i.y - t.y) * n), Math.round(t.width + (i.width - t.width) * n), Math.round(t.height + (i.height - t.height) * n));
  throw new Error("interpolate() start and end must be the same type (number, Vector2i, Color32, or Rect2i)");
}
function we(e, t, i) {
  return Array.from({ length: i - t + 1 }, (r, n) => e.get(t + n));
}
function Ir(e, t, i) {
  const r = t <= 0 ? 1 : e / t, n = ke(r);
  return {
    t: n,
    easedT: Ar(n, i),
    isRunning: n < 1
  };
}
function Ec(e, t, i, r, n, s) {
  n >= 1 ? e.getRef(t).copyFrom(r) : e.getRef(t).copyFrom(i).lerpInPlace(r, s);
}
function aa(e, t, i, r, n, s, a, o) {
  for (let l = r; l <= n; l++) {
    const h = l - s, c = t[h], u = i[h];
    !c || !u || Ec(e, l, c, u, a, o);
  }
}
var Pc = 0.5, Rn = 0.95;
function Cc(e) {
  if (e === void 0) return Pc;
  if (Number.isNaN(e)) throw new Error(ol(e));
  return e < 0 ? 0 : e > Rn ? Rn : e;
}
function Rc(e, t, i) {
  const r = e.luminance * P, n = t.luminance * P, s = n >= r, a = s ? n : r;
  return i * (s ? 1 - a : a);
}
function Ii(e, t, i) {
  const r = lr(e * P), n = r + (lr(t * P) - r) * i;
  return D(Math.round(Js(n) * 255));
}
function Bc(e, t, i, r, n, s, a) {
  if (n >= 1) {
    e.getRef(t).copyFrom(r);
    return;
  }
  const o = Rc(i, r, a), l = ke((s - o) / (1 - o)), h = D(Math.round(i.a + (r.a - i.a) * l));
  e.getRef(t).setRGBAUnchecked(Ii(i.r, r.r, l), Ii(i.g, r.g, l), Ii(i.b, r.b, l), h);
}
var ot = class {
  durationMs;
  elapsed = 0;
  snapshotColors;
  targetColors;
  size;
  highlightLead;
  easing;
  constructor(e, t, i, r = {}) {
    this.durationMs = i, this.size = e.size, this.highlightLead = Cc(r.highlightLead), this.easing = r.easing ?? "linear", this.snapshotColors = we(e, 0, this.size - 1), this.targetColors = we(t, 0, t.size - 1);
  }
  update(e, t) {
    this.elapsed += t;
    const { t: i, easedT: r, isRunning: n } = Ir(this.elapsed, this.durationMs, this.easing), s = Math.min(this.size, e.size);
    for (let a = 1; a < s; a++) {
      const o = this.snapshotColors[a], l = this.targetColors[a];
      o && l && Bc(e, a, o, l, i, r, this.highlightLead);
    }
    return e.markDirty(), n;
  }
}, Ac = class {
  durationMs;
  easing;
  elapsed = 0;
  snapshotColors;
  targetColors;
  size;
  constructor(e, t, i, r = "linear") {
    this.durationMs = i, this.easing = r, this.size = e.size, this.snapshotColors = we(e, 0, this.size - 1), this.targetColors = we(t, 0, t.size - 1);
  }
  update(e, t) {
    this.elapsed += t;
    const { t: i, easedT: r, isRunning: n } = Ir(this.elapsed, this.durationMs, this.easing), s = Math.min(this.size, e.size);
    return aa(e, this.snapshotColors, this.targetColors, 1, s - 1, 0, i, r), e.markDirty(), n;
  }
}, Ic = class {
  start;
  end;
  durationMs;
  easing;
  elapsed = 0;
  snapshotColors;
  targetColors;
  constructor(e, t, i, r, n, s = "linear") {
    this.start = e, this.end = t, this.durationMs = n, this.easing = s, this.snapshotColors = we(i, e, t), this.targetColors = we(r, e, t);
  }
  update(e, t) {
    this.elapsed += t;
    const { t: i, easedT: r, isRunning: n } = Ir(this.elapsed, this.durationMs, this.easing);
    return aa(e, this.snapshotColors, this.targetColors, this.start, this.end, this.start, i, r), e.markDirty(), n;
  }
};
function Mc(e, t) {
  for (let i = 1; i < e.size; i++) e.getRef(i).copyFrom(t);
}
function Oc(e, t) {
  for (let i = 1; i < e.size; i++) {
    const r = t[i];
    r && e.getRef(i).copyFrom(r);
  }
}
var Dc = class {
  color;
  durationMs;
  elapsed = 0;
  snapshotColors = null;
  constructor(e, t) {
    this.color = e, this.durationMs = t;
  }
  update(e, t) {
    let i = !0;
    return this.snapshotColors === null ? (this.snapshotColors = we(e, 0, e.size - 1), Mc(e, this.color), e.markDirty()) : (this.elapsed += t, this.elapsed >= this.durationMs && (Oc(e, this.snapshotColors), e.markDirty(), i = !1)), i;
  }
}, oa = class {
  effects = [];
  lastTime = 0;
  timeProvider;
  constructor(e) {
    this.timeProvider = e;
  }
  get activeCount() {
    return this.effects.length;
  }
  add(e) {
    this.effects.length === 0 && (this.lastTime = this.timeProvider()), this.effects.push(e);
  }
  update(e) {
    const t = this.timeProvider(), i = Math.max(0, t - this.lastTime);
    if (this.lastTime = t, this.effects.length > 0) {
      let r = 0;
      for (let n = 0; n < this.effects.length; n++) {
        const s = this.effects[n];
        s?.update(e, i) && (this.effects[r] = s, r++);
      }
      this.effects.length = r;
    }
  }
  clear() {
    this.effects.length = 0;
  }
};
function _c(e, t, i) {
  if (t === 0 || i === 0) throw new Error(_s);
  if (t !== i) {
    const r = e.getRef(t), n = e.getRef(i), s = r.r, a = r.g, o = r.b, l = r.a;
    r.copyFrom(n), n.setRGBA(s, a, o, l), e.markDirty();
  }
}
var bt = 1024, Tt = 2048, Mr = 4096, la = 8192, ha = 16384, ca = 32768, hi = 65536, ci = 1 << 17;
var Fc = 196608, Yt = 61440, fe = [
  1,
  2,
  4,
  8,
  16,
  32,
  64,
  128,
  256,
  512,
  bt,
  Tt
], Xt = 4095, Mi = [
  Mr,
  la,
  ha,
  ca
], Oi = [hi, ci], Bn = 0.75, kc = 0, Lc = 1, Uc = 2, Nc = 3, Gc = 4, zc = 5, ua = 6, da = 7, Vc = [
  [12, 1],
  [13, 2],
  [14, 4],
  [15, 8],
  [kc, 16],
  [Lc, 32],
  [Uc, 64],
  [Nc, 128],
  [Gc, 256],
  [zc, 512],
  [9, bt],
  [8, Tt]
], $c = 0, Hc = 1, Yc = 2, Xc = 3;
var Di = [
  ...fe,
  hi,
  ci
], It = Xt, fa = [
  0,
  1,
  2,
  3,
  4,
  5
], Wc = fa.length, pa = 0.5;
function Mt(e, t) {
  const i = e.axes[t] ?? 0;
  return Number.isFinite(i) ? Math.max(-1, Math.min(1, i)) : 0;
}
function dr(e, t) {
  const i = e.buttons[t];
  return i ? Math.max(0, Math.min(1, Number.isFinite(i.value) ? i.value : i.pressed ? 1 : 0)) : 0;
}
function An(e, t) {
  return dr(e, t) >= pa;
}
function qc(e, t) {
  const i = e.buttons[t];
  return i ? i.pressed || i.value >= pa : !1;
}
function Kc(e) {
  let t = 0;
  for (const [i, r] of Vc) qc(e, i) && (t |= r);
  return An(e, ua) && (t |= hi), An(e, da) && (t |= ci), t;
}
function jc(e, t) {
  t[0] = Ot(Mt(e, $c)), t[1] = Ot(Mt(e, Hc)), t[2] = Ot(Mt(e, Yc)), t[3] = Ot(Mt(e, Xc)), t[4] = dr(e, ua), t[5] = dr(e, da);
}
function Ot(e) {
  const t = Math.abs(e);
  if (t <= Bn) return 0;
  const i = (t - Bn) / 0.25;
  return Math.sign(e) * Math.min(1, i);
}
var Wt = (e, t, i) => {
  if (e === void 0) return !1;
  const r = i - e;
  return r > 0 && r % t === 0;
};
var Y = -1, Qc = class {
  current;
  previous;
  firstPressTick;
  padSlots = [
    Y,
    Y,
    Y,
    Y
  ];
  onConnected;
  onDisconnected;
  isBlocked = !1;
  constructor() {
    this.current = [
      this.createEmptySnapshot(),
      this.createEmptySnapshot(),
      this.createEmptySnapshot(),
      this.createEmptySnapshot()
    ], this.previous = [
      this.createEmptySnapshot(),
      this.createEmptySnapshot(),
      this.createEmptySnapshot(),
      this.createEmptySnapshot()
    ], this.firstPressTick = [
      /* @__PURE__ */ new Map(),
      /* @__PURE__ */ new Map(),
      /* @__PURE__ */ new Map(),
      /* @__PURE__ */ new Map()
    ], this.onConnected = () => this.poll(), this.onDisconnected = () => this.poll();
  }
  attach() {
    typeof globalThis.window < "u" && (globalThis.window.addEventListener("gamepadconnected", this.onConnected), globalThis.window.addEventListener("gamepaddisconnected", this.onDisconnected)), this.poll();
  }
  detach() {
    typeof globalThis.window < "u" && (globalThis.window.removeEventListener("gamepadconnected", this.onConnected), globalThis.window.removeEventListener("gamepaddisconnected", this.onDisconnected)), this.clearAllState();
  }
  endFrame() {
    this.poll();
  }
  endUpdate(e) {
    for (let t = 0; t < 4; t++) {
      const i = this.current[t], r = this.previous[t];
      if (!i || !r) continue;
      const n = i.buttons & ~r.buttons;
      i.isConnected && n !== 0 && this.recordNewPressTicks(t, n, e), r.isConnected = i.isConnected, r.buttons = i.buttons;
      for (let s = 0; s < Wc; s++) r.axes[s] = i.axes[s] ?? 0;
    }
  }
  isButtonDown(e, t) {
    const i = this.normalizePlayer(t);
    if (i === null || e <= 0) return !1;
    const r = this.current[i];
    return r?.isConnected ? (r.buttons & e) !== 0 : !1;
  }
  isButtonPressed(e, t, i, r) {
    const n = this.normalizePlayer(t);
    if (n === null || e <= 0) return !1;
    const s = this.current[n], a = this.previous[n];
    if (!s?.isConnected || !a) return !1;
    if ((this.getPressedMask(n) & e) !== 0) return !0;
    if (i === void 0 || i <= 0) return !1;
    const o = s.buttons & e;
    if (o === 0) return !1;
    const l = this.getMinFirstPressTick(n, o);
    return Wt(l, i, r);
  }
  isButtonReleased(e, t) {
    return e > 0 && (this.getReleasedMask(t) & e) !== 0;
  }
  getPressedMask(e) {
    const t = this.normalizePlayer(e), i = t === null ? void 0 : this.current[t], r = t === null ? void 0 : this.previous[t];
    return !i?.isConnected || !r ? 0 : i.buttons & ~r.buttons;
  }
  getReleasedMask(e) {
    const t = this.normalizePlayer(e), i = t === null ? void 0 : this.current[t], r = t === null ? void 0 : this.previous[t];
    return r ? i?.isConnected ? ~i.buttons & r.buttons : r.isConnected ? r.buttons : 0 : 0;
  }
  isAnyButtonDown(e) {
    return this.isButtonDown(It, e);
  }
  isAnyButtonPressed(e, t, i) {
    return this.isButtonPressed(It, e, t, i);
  }
  isAnyButtonReleased(e) {
    const t = this.normalizePlayer(e);
    if (t === null) return !1;
    const i = this.current[t], r = this.previous[t];
    return !i || !r || (r.buttons & It) === 0 ? !1 : (i.buttons & It) === 0;
  }
  getAxis(e, t) {
    const i = this.normalizePlayer(t);
    if (i === null || !fa.includes(e)) return 0;
    const r = this.current[i];
    return r?.isConnected ? r.axes[e] ?? 0 : 0;
  }
  isConnected(e) {
    const t = this.normalizePlayer(e);
    return t === null ? !1 : this.current[t]?.isConnected ?? !1;
  }
  connectedCount() {
    let e = 0;
    for (let t = 0; t < 4; t++) this.current[t]?.isConnected && e++;
    return e;
  }
  createEmptySnapshot() {
    return {
      isConnected: !1,
      buttons: 0,
      axes: [
        0,
        0,
        0,
        0,
        0,
        0
      ]
    };
  }
  poll() {
    const e = this.read();
    this.seatPads(e);
    for (let t = 0; t < 4; t++) {
      const i = this.current[t];
      if (!i) continue;
      const r = this.padSlots[t] ?? Y, n = r === Y ? null : e[r];
      if (!n?.connected) {
        i.isConnected = !1, i.buttons = 0, i.axes.fill(0), this.firstPressTick[t]?.clear();
        continue;
      }
      i.isConnected = !0, i.buttons = Kc(n), jc(n, i.axes), this.dropReleasedTickAnchors(t, i.buttons);
    }
  }
  seatPads(e) {
    for (let t = 0; t < 4; t++) {
      const i = this.padSlots[t] ?? Y;
      i !== Y && !e[i]?.connected && (this.padSlots[t] = Y);
    }
    for (let t = 0; t < e.length; t++) {
      if (!e[t]?.connected || this.padSlots.includes(t)) continue;
      const i = this.padSlots.indexOf(Y);
      if (i === -1) break;
      this.padSlots[i] = t;
      const r = this.previous[i];
      r && (r.buttons = 0), this.firstPressTick[i]?.clear();
    }
  }
  read() {
    if (this.isBlocked || typeof globalThis.navigator > "u" || typeof globalThis.navigator.getGamepads != "function") return [];
    try {
      return globalThis.navigator.getGamepads();
    } catch (e) {
      if (e?.name !== "SecurityError") throw e;
      return this.isBlocked = !0, console.warn("[BT] Gamepads are blocked by this page (Permissions Policy). Keyboard and pointer still work."), [];
    }
  }
  normalizePlayer(e) {
    return !Number.isInteger(e) || e < 0 || e >= 4 ? null : e;
  }
  recordNewPressTicks(e, t, i) {
    const r = this.firstPressTick[e];
    if (r)
      for (const n of Di) (t & n) !== 0 && !r.has(n) && r.set(n, i);
  }
  getMinFirstPressTick(e, t) {
    const i = this.firstPressTick[e];
    if (!i) return;
    let r;
    for (const n of Di) {
      if ((t & n) === 0) continue;
      const s = i.get(n);
      s !== void 0 && (r === void 0 || s < r) && (r = s);
    }
    return r;
  }
  dropReleasedTickAnchors(e, t) {
    const i = this.firstPressTick[e];
    if (i)
      for (const r of Di) (t & r) === 0 && i.delete(r);
  }
  clearAllState() {
    for (let e = 0; e < 4; e++) {
      const t = this.current[e], i = this.previous[e];
      t && (t.isConnected = !1, t.buttons = 0, t.axes.fill(0)), i && (i.isConnected = !1, i.buttons = 0, i.axes.fill(0)), this.firstPressTick[e]?.clear();
    }
    this.padSlots.fill(Y);
  }
};
function ga(e, t, i, r, n) {
  if (i.width === 0 || i.height === 0 || !Number.isFinite(e) || !Number.isFinite(t)) return null;
  const s = Math.floor((e - i.left) / i.width * r.x), a = Math.floor((t - i.top) / i.height * r.y);
  return n.set(Math.max(0, Math.min(s, r.x - 1)), Math.max(0, Math.min(a, r.y - 1))), n;
}
var Zc = 21, Jc = 22;
var lt = [
  20,
  Zc,
  Jc,
  23
], In = (e) => e >= 20 && e <= 23 ? 1 << e - 20 : 0, Or = lt.length, ma = [
  1,
  2,
  4,
  24
], ya = [
  0,
  2,
  1,
  3,
  3
], _i = () => new Array(Or).fill(!1), ne = (e) => va(e.down), va = (e) => (e[0] ? 1 : 0) | (e[1] ? 2 : 0) | (e[2] ? 4 : 0) | (e[3] ? 8 : 0), Mn = (e, t) => va(t ? e.updatePrevDown : e.prevDown), On = (e, t) => {
  for (let i = 0; i < Or; i++) t[i] = e[i] ?? !1;
};
function Dt() {
  return {
    pointerId: null,
    isActive: !1,
    pos: new y(0, 0),
    clientX: 0,
    clientY: 0,
    prevPos: new y(0, 0),
    down: _i(),
    prevDown: _i(),
    updatePrevPos: new y(0, 0),
    updatePrevDown: _i(),
    updatePendingPress: 0,
    updatePendingRelease: 0,
    framePendingPress: 0,
    framePendingRelease: 0
  };
}
function eu(e) {
  e.pointerId = null, e.isActive = !1, e.pos.set(0, 0), e.clientX = 0, e.clientY = 0, e.prevPos.set(0, 0), e.down.fill(!1), e.prevDown.fill(!1), e.updatePrevPos.set(0, 0), e.updatePrevDown.fill(!1), e.updatePendingPress = 0, e.updatePendingRelease = 0, e.framePendingPress = 0, e.framePendingRelease = 0;
}
function Le(e, t) {
  const i = ne(e), r = i & ~t, n = t & ~i;
  e.updatePendingPress |= r, e.framePendingPress |= r, e.updatePendingRelease |= n, e.framePendingRelease |= n;
}
function wa(e, t, i) {
  const r = ya[t];
  r !== void 0 && (e.down[r] = i);
}
var Fi = 3, ui = (e) => e.pointerType === "mouse" || e.pointerType === "";
function tu(e, t) {
  if (ui(t)) {
    const r = e.slots[0], n = r.isActive;
    r.isActive = !0, e.place(r, t.clientX, t.clientY);
    const s = ne(r);
    for (let a = 0; a < Or; a++) r.down[a] = (t.buttons & (ma[a] ?? 0)) !== 0;
    Le(r, s), n || (r.prevPos.copyFrom(r.pos), r.updatePrevPos.copyFrom(r.pos));
    return;
  }
  const i = ou(e, t.pointerId);
  i !== null && e.place(i, t.clientX, t.clientY);
}
function iu(e, t) {
  if (ui(t)) {
    const n = e.slots[0], s = n.isActive;
    n.isActive = !0, e.place(n, t.clientX, t.clientY);
    const a = ne(n);
    wa(n, t.button, !0), Le(n, a), s || (n.prevPos.copyFrom(n.pos), n.updatePrevPos.copyFrom(n.pos));
    return;
  }
  if (e.idToSlot.has(t.pointerId)) return;
  const i = su(e);
  if (i === -1) return;
  const r = e.slots[i];
  if (r !== void 0) {
    r.pointerId = t.pointerId, r.isActive = !0, r.down[0] = !0, Le(r, 0), e.place(r, t.clientX, t.clientY), r.prevPos.copyFrom(r.pos), r.updatePrevPos.copyFrom(r.pos), e.idToSlot.set(t.pointerId, i);
    try {
      e.getCanvas()?.setPointerCapture(t.pointerId);
    } catch {
    }
  }
}
function ru(e, t) {
  if (ui(t)) {
    const n = e.slots[0];
    e.place(n, t.clientX, t.clientY);
    const s = ne(n);
    wa(n, t.button, !1), ya[t.button] === Fi && (n.down[Fi] = (t.buttons & (ma[Fi] ?? 0)) !== 0), Le(n, s);
    return;
  }
  const i = e.idToSlot.get(t.pointerId);
  if (i === void 0) return;
  const r = e.slots[i];
  r !== void 0 && e.place(r, t.clientX, t.clientY), xa(e, i);
}
function nu(e, t) {
  if (ui(t)) {
    au(e);
    return;
  }
  const i = e.idToSlot.get(t.pointerId);
  i !== void 0 && xa(e, i);
}
function su(e) {
  for (let t = 1; t < e.slots.length; t++) if (e.slots[t]?.pointerId === null) return t;
  return -1;
}
function xa(e, t) {
  const i = e.slots[t];
  if (i === void 0) return;
  if (i.pointerId !== null) {
    const n = e.getCanvas();
    n?.hasPointerCapture(i.pointerId) && n.releasePointerCapture(i.pointerId), e.idToSlot.delete(i.pointerId);
  }
  const r = ne(i);
  i.pointerId = null, i.isActive = !1, i.down.fill(!1), Le(i, r);
}
function au(e) {
  const t = e.slots[0], i = ne(t);
  t.isActive = !1, t.down.fill(!1), Le(t, i);
}
function ou(e, t) {
  const i = e.idToSlot.get(t);
  return i === void 0 ? null : e.slots[i] ?? null;
}
var lu = 16, hu = class {
  slots;
  idToSlot = /* @__PURE__ */ new Map();
  scrollDeltaY = 0;
  updateScrollDeltaY = 0;
  hasUpdatedThisFrame = !1;
  canvas = null;
  displaySize = null;
  originalTouchAction = null;
  originalCursor = null;
  cachedRect = null;
  isRectDirty = !0;
  resizeObserver = null;
  canvasWindow = null;
  isCapturingScroll = !1;
  isScrollCaptureForced = !1;
  onMove;
  onDown;
  onUp;
  onPointerExit;
  onWheel;
  onContextMenu;
  onWindowResize;
  onWindowScroll;
  constructor() {
    this.slots = [
      Dt(),
      Dt(),
      Dt(),
      Dt()
    ];
    const e = {
      slots: this.slots,
      idToSlot: this.idToSlot,
      getCanvas: () => this.canvas,
      place: (t, i, r) => this.updateSlotPosition(t, i, r)
    };
    this.onMove = (t) => tu(e, t), this.onDown = (t) => iu(e, t), this.onUp = (t) => ru(e, t), this.onPointerExit = (t) => nu(e, t), this.onWheel = (t) => this.handleWheel(t), this.onContextMenu = (t) => t.preventDefault(), this.onWindowResize = () => {
      this.isRectDirty = !0;
    }, this.onWindowScroll = () => {
      this.isRectDirty = !0;
    };
  }
  attach(e, t) {
    this.detach(), this.canvas = e, this.displaySize = t, this.isRectDirty = !0, this.originalTouchAction = e.style.touchAction, this.originalCursor = e.style.cursor, this.updateTouchAction(), e.addEventListener("pointermove", this.onMove), e.addEventListener("pointerdown", this.onDown), e.addEventListener("pointerup", this.onUp), e.addEventListener("pointercancel", this.onPointerExit), e.addEventListener("pointerleave", this.onPointerExit), e.addEventListener("wheel", this.onWheel, { passive: !1 }), e.addEventListener("contextmenu", this.onContextMenu), typeof ResizeObserver < "u" && (this.resizeObserver = new ResizeObserver(() => {
      this.isRectDirty = !0;
    }), this.resizeObserver.observe(e)), this.canvasWindow = e.ownerDocument?.defaultView ?? null, this.canvasWindow !== null && (this.canvasWindow.addEventListener("resize", this.onWindowResize), this.canvasWindow.addEventListener("scroll", this.onWindowScroll, {
      capture: !0,
      passive: !0
    }));
  }
  detach() {
    const e = this.canvas;
    if (e !== null) {
      for (const [t] of this.idToSlot) try {
        e.hasPointerCapture(t) && e.releasePointerCapture(t);
      } catch {
      }
      e.removeEventListener("pointermove", this.onMove), e.removeEventListener("pointerdown", this.onDown), e.removeEventListener("pointerup", this.onUp), e.removeEventListener("pointercancel", this.onPointerExit), e.removeEventListener("pointerleave", this.onPointerExit), e.removeEventListener("wheel", this.onWheel), e.removeEventListener("contextmenu", this.onContextMenu), this.originalTouchAction !== null && (e.style.touchAction = this.originalTouchAction), this.originalCursor !== null && (e.style.cursor = this.originalCursor);
    }
    this.resizeObserver?.disconnect(), this.resizeObserver = null, this.canvasWindow !== null && (this.canvasWindow.removeEventListener("resize", this.onWindowResize), this.canvasWindow.removeEventListener("scroll", this.onWindowScroll, { capture: !0 })), this.canvasWindow = null, this.canvas = null, this.displaySize = null, this.originalTouchAction = null, this.originalCursor = null, this.isCapturingScroll = !1, this.isScrollCaptureForced = !1, this.cachedRect = null, this.isRectDirty = !0, this.idToSlot.clear(), this.scrollDeltaY = 0, this.updateScrollDeltaY = 0, this.hasUpdatedThisFrame = !1;
    for (const t of this.slots) eu(t);
  }
  endFrame() {
    for (const e of this.slots)
      e.prevPos.copyFrom(e.pos), On(e.down, e.prevDown), e.framePendingPress = 0, e.framePendingRelease = 0;
    this.scrollDeltaY = 0, this.hasUpdatedThisFrame = !1, this.isRectDirty = !0;
  }
  endUpdate() {
    for (const e of this.slots)
      e.updatePrevPos.copyFrom(e.pos), On(e.down, e.updatePrevDown), e.updatePendingPress = 0, e.updatePendingRelease = 0;
    this.updateScrollDeltaY = 0, this.hasUpdatedThisFrame = !0;
  }
  remapAfterResize() {
    this.isRectDirty = !0;
    for (const e of this.slots)
      e.isActive && (this.updateSlotPosition(e, e.clientX, e.clientY), e.prevPos.copyFrom(e.pos), e.updatePrevPos.copyFrom(e.pos));
  }
  getPos(e) {
    const t = this.getSlotOrNull(e);
    return t === null ? new y() : t.pos.clone();
  }
  getPosTo(e, t) {
    const i = this.getSlotOrNull(e);
    return i === null ? (t.x = 0, t.y = 0, t) : i.pos.cloneTo(t);
  }
  getDelta(e, t = "frame") {
    const i = this.getSlotOrNull(e);
    if (i === null) return new y();
    const r = t === "update" ? i.updatePrevPos : i.prevPos;
    return new y(i.pos.x - r.x, i.pos.y - r.y);
  }
  getDeltaTo(e, t, i = "frame") {
    const r = this.getSlotOrNull(e);
    if (r === null)
      return t.x = 0, t.y = 0, t;
    const n = i === "update" ? r.updatePrevPos : r.prevPos;
    return t.x = r.pos.x - n.x, t.y = r.pos.y - n.y, t;
  }
  isActive(e) {
    return this.getSlotOrNull(e)?.isActive ?? !1;
  }
  isSlotInRect(e, t) {
    const i = this.getSlotOrNull(e);
    return i?.isActive === !0 && t.isContainingXY(i.pos.x, i.pos.y);
  }
  getScrollDelta(e = "frame") {
    return e === "update" ? this.updateScrollDeltaY : this.scrollDeltaY;
  }
  consumeScrollDelta() {
    this.hasUpdatedThisFrame || (this.updateScrollDeltaY -= this.scrollDeltaY), this.scrollDeltaY = 0;
  }
  setIsCapturingScroll(e) {
    this.isCapturingScroll = e, this.updateTouchAction();
  }
  setIsScrollCaptureForced(e) {
    this.isScrollCaptureForced = e, this.updateTouchAction();
  }
  isButtonDown(e, t) {
    const i = this.getSlotOrNull(t);
    return i === null || !i.isActive ? !1 : e >= 20 && e <= 23 && i.down[e - 20] === !0;
  }
  isButtonPressed(e, t, i = "frame") {
    const r = this.getSlotOrNull(t), n = In(e);
    if (r === null || n === 0) return !1;
    const s = i === "update";
    return ((s ? r.updatePendingPress : r.framePendingPress) & n) !== 0 ? !0 : (ne(r) & ~Mn(r, s) & n) !== 0;
  }
  isButtonReleased(e, t, i = "frame") {
    const r = this.getSlotOrNull(t), n = In(e);
    if (r === null || n === 0) return !1;
    const s = i === "update";
    return ((s ? r.updatePendingRelease : r.framePendingRelease) & n) !== 0 ? !0 : (~ne(r) & Mn(r, s) & n) !== 0;
  }
  hideCursor() {
    this.canvas !== null && (this.canvas.style.cursor = "none");
  }
  showCursor() {
    this.canvas !== null && (this.canvas.style.cursor = this.originalCursor ?? "");
  }
  handleWheel(e) {
    if (!this.isCapturingScroll && !this.isScrollCaptureForced) return;
    e.preventDefault();
    let t = e.deltaY;
    e.deltaMode === 1 ? t *= lu : e.deltaMode === 2 && (t *= (this.canvasWindow ?? window).innerHeight), this.scrollDeltaY += t, this.updateScrollDeltaY += t;
  }
  updateTouchAction() {
    this.canvas !== null && (this.canvas.style.touchAction = this.isCapturingScroll || this.isScrollCaptureForced ? "none" : "pan-y");
  }
  updateSlotPosition(e, t, i) {
    e.clientX = t, e.clientY = i;
    const r = this.displaySize;
    if (r === null) return;
    const n = this.getCanvasRect();
    n !== null && ga(t, i, n, r, e.pos);
  }
  getCanvasRect() {
    const e = this.canvas;
    return e === null ? null : ((this.isRectDirty || this.cachedRect === null) && (this.cachedRect = e.getBoundingClientRect(), this.isRectDirty = !1), this.cachedRect);
  }
  getSlotOrNull(e) {
    return !Number.isInteger(e) || e < 0 || e >= 4 ? null : this.slots[e] ?? null;
  }
}, Dn = 1e4, _n = 1e6, cu = class {
  isRecording = !1;
  entries = [];
  maxEntries = Dn;
  isTruncated = !1;
  frame = 0;
  delta = new y(0, 0);
  start(e = {}) {
    const t = e.maxEntries ?? Dn;
    if (!Number.isSafeInteger(t) || t < 1 || t > _n) throw new RangeError(`Input trace maxEntries must be an integer from 1 to ${String(_n)}, got ${String(t)}.`);
    this.entries = [], this.maxEntries = t, this.isTruncated = !1, this.frame = 0, this.isRecording = !0;
  }
  stop() {
    return this.isRecording = !1, {
      entries: this.entries,
      isTruncated: this.isTruncated
    };
  }
  record(e, t, i, r, n) {
    if (!this.isRecording) return;
    const s = e === "update" ? "update" : "frame", a = {
      clock: e,
      tick: t,
      frame: this.frame,
      pointer: [],
      wheel: i?.getScrollDelta(s) ?? 0,
      keys: {
        pressed: [],
        released: []
      },
      gamepad: []
    };
    if (i && this.recordPointer(i, s, a.pointer), r?.collectEdges(a.keys.pressed, a.keys.released), n) for (let o = 0; o < 4; o++) {
      const l = n.getPressedMask(o), h = n.getReleasedMask(o);
      (l !== 0 || h !== 0) && a.gamepad.push({
        player: o,
        pressed: l,
        released: h
      });
    }
    e === "render" && this.frame++, this.entries.push(a), this.entries.length >= this.maxEntries && (this.isTruncated = !0, this.isRecording = !1);
  }
  recordPointer(e, t, i) {
    for (let r = 0; r < 4; r++) {
      let n = 0, s = 0, a = Mr;
      for (const o of lt)
        e.isButtonPressed(o, r, t) && (n |= a), e.isButtonReleased(o, r, t) && (s |= a), a <<= 1;
      e.getDeltaTo(r, this.delta, t), (n !== 0 || s !== 0 || this.delta.x !== 0 || this.delta.y !== 0) && i.push({
        slot: r,
        pressed: n,
        released: s,
        dx: this.delta.x,
        dy: this.delta.y
      });
    }
  }
};
function uu(e) {
  return e.override !== void 0 ? e.override : e.globalDevFlag ? !0 : e.hotActive;
}
function Ve(e) {
  return uu({
    override: e,
    globalDevFlag: globalThis.__BLIT386_DEV__ === !0,
    hotActive: pi()
  });
}
var Fn = 32;
function J(e, t, i, r, n) {
  if (r !== void 0 && !Number.isFinite(r)) throw new Error(ze(r));
  if (r === void 0 || r <= 0) {
    e.cancelScheduledValues(t), e.value = i;
    return;
  }
  const s = e.value, a = r / 1e3;
  if (e.cancelScheduledValues(t), e.setValueAtTime(s, t), n === "linear") {
    e.linearRampToValueAtTime(i, t + a);
    return;
  }
  e.setValueCurveAtTime(du(s, i, n), t, a);
}
function du(e, t, i) {
  const r = new Float32Array(Fn);
  for (let n = 0; n < Fn; n++) {
    const s = n / 31, a = Ar(s, i);
    r[n] = e + (t - e) * a;
  }
  return r;
}
var fu = 0, pu = !1, ve = {
  voiceIndex: -1,
  generation: -1
}, gu = class {
  audioManager;
  slots;
  nextStartOrder = 0;
  dropCount = 0;
  stealCount = 0;
  constructor(e, t) {
    this.audioManager = e, this.slots = Array.from({ length: t }, () => mu());
  }
  play(e, t = {}) {
    yu(t);
    const i = this.audioManager.getContext(), r = this.audioManager.getSfxBus();
    if (i === null || r === null) return ve;
    const n = t.priority ?? fu, s = this.allocateSlot(n);
    if (s === null)
      return this.dropCount += 1, ve;
    const a = this.slots.at(s);
    return a === void 0 ? ve : (a.isActive && (this.stealCount += 1, this.disconnectVoice(a)), this.startVoice(a, s, e, t, n, i, r), {
      voiceIndex: s,
      generation: a.generation
    });
  }
  stop(e, t) {
    if (t !== void 0 && !Number.isFinite(t)) throw new Error(ze(t));
    const i = this.getActiveSlot(e);
    if (i === null) return;
    const r = this.currentTime();
    t !== void 0 && t > 0 && i.gain !== null ? (J(i.gain.gain, r, 0, t, "linear"), i.source?.stop(r + t / 1e3)) : i.source?.stop(), this.resetSlot(i);
  }
  isPlaying(e) {
    return this.getActiveSlot(e) !== null;
  }
  volumeGet(e) {
    return this.getActiveSlot(e)?.gain?.gain.value ?? 1;
  }
  volumeSet(e, t, i) {
    if (!Number.isFinite(t)) throw new Error(xt("BT.soundVolumeSet", t));
    const r = this.getActiveSlot(e);
    r === null || r.gain === null || J(r.gain.gain, this.currentTime(), t, i, "linear");
  }
  pitchGet(e) {
    return this.getActiveSlot(e)?.source?.playbackRate.value ?? 1;
  }
  pitchSet(e, t, i) {
    if (!Number.isFinite(t)) throw new Error(Ie("BT.soundPitchSet", "pitch", t));
    const r = this.getActiveSlot(e);
    r === null || r.source === null || J(r.source.playbackRate, this.currentTime(), t, i, "linear");
  }
  panGet(e) {
    return this.getActiveSlot(e)?.panner?.pan.value ?? 0;
  }
  panSet(e, t, i) {
    if (!Number.isFinite(t)) throw new Error(Ie("BT.soundPanSet", "pan", t));
    const r = this.getActiveSlot(e);
    r === null || r.panner === null || J(r.panner.pan, this.currentTime(), t, i, "linear");
  }
  stopAll() {
    for (const e of this.slots) e.isActive && this.forceStopSlot(e);
  }
  stopVoicesUsingBuffer(e) {
    for (const t of this.slots) t.isActive && t.buffer === e && this.forceStopSlot(t);
  }
  getDropCount() {
    return this.dropCount;
  }
  getStealCount() {
    return this.stealCount;
  }
  getActiveVoiceCount() {
    let e = 0;
    for (const t of this.slots) t.isActive && e++;
    return e;
  }
  getVoiceCount() {
    return this.slots.length;
  }
  allocateSlot(e) {
    const t = this.slots.findIndex((i) => !i.isActive);
    return t !== -1 ? t : this.findStealCandidate(e);
  }
  findStealCandidate(e) {
    let t = null, i = Number.POSITIVE_INFINITY, r = Number.POSITIVE_INFINITY;
    for (let n = 0; n < this.slots.length; n++) {
      const s = this.slots.at(n);
      s === void 0 || !s.isActive || s.priority > e || (t === null || s.priority < i || s.priority === i && s.startOrder < r) && (t = n, i = s.priority, r = s.startOrder);
    }
    return t;
  }
  startVoice(e, t, i, r, n, s, a) {
    const o = s.createBufferSource(), l = s.createGain(), h = s.createStereoPanner();
    o.buffer = i, o.loop = r.loop ?? pu, o.playbackRate.value = r.pitch ?? 1, h.pan.value = r.pan ?? 0, o.connect(l), l.connect(h), h.connect(a);
    const c = e.generation + 1, u = this.nextStartOrder++;
    e.source = o, e.gain = l, e.panner = h, e.buffer = i, e.isActive = !0, e.priority = n, e.startOrder = u, e.generation = c, o.onended = () => {
      o.disconnect(), l.disconnect(), h.disconnect(), this.handleVoiceEnded(t, c);
    };
    const d = r.volume ?? 1, p = r.atTime ?? s.currentTime;
    r.fadeInMs !== void 0 && r.fadeInMs > 0 ? (l.gain.value = 0, J(l.gain, p, d, r.fadeInMs, "linear")) : l.gain.value = d, o.start(p);
  }
  disconnectVoice(e) {
    e.source !== null && (e.source.stop(), e.source.disconnect()), e.gain?.disconnect(), e.panner?.disconnect();
  }
  forceStopSlot(e) {
    this.disconnectVoice(e), this.resetSlot(e);
  }
  getActiveSlot(e) {
    if (e.voiceIndex < 0 || e.voiceIndex >= this.slots.length) return null;
    const t = this.slots.at(e.voiceIndex);
    return t === void 0 || t.generation !== e.generation ? null : t;
  }
  currentTime() {
    return this.audioManager.getContext()?.currentTime ?? 0;
  }
  resetSlot(e) {
    e.source = null, e.gain = null, e.panner = null, e.buffer = null, e.isActive = !1, e.generation += 1;
  }
  handleVoiceEnded(e, t) {
    const i = this.slots.at(e);
    i === void 0 || i.generation !== t || this.resetSlot(i);
  }
};
function mu() {
  return {
    source: null,
    gain: null,
    panner: null,
    buffer: null,
    isActive: !1,
    priority: 0,
    startOrder: 0,
    generation: 0
  };
}
function yu(e) {
  const { volume: t, pitch: i, pan: r, priority: n, fadeInMs: s, atTime: a } = e;
  if (t !== void 0 && !Number.isFinite(t)) throw new Error(xt("BT.soundPlay", t));
  if (i !== void 0 && !Number.isFinite(i)) throw new Error(Ie("BT.soundPlay", "pitch", i));
  if (r !== void 0 && !Number.isFinite(r)) throw new Error(Ie("BT.soundPlay", "pan", r));
  if (n !== void 0 && !Number.isFinite(n)) throw new Error(Ie("BT.soundPlay", "priority", n));
  if (s !== void 0 && !Number.isFinite(s)) throw new Error(ze(s));
  if (a !== void 0 && !(Number.isFinite(a) && a >= 0)) throw new Error(zo(a));
}
var vu = 0, wu = 1, xu = -1, Su = 1, bu = !0, _t = "linear", Tu = class {
  context;
  musicBus;
  current = null;
  previous = null;
  volume = 1;
  lastOptions = {};
  constructor(e, t) {
    this.context = e, this.musicBus = t;
  }
  play(e, t = {}) {
    Sa(t, e.duration), Ue(t.fadeMs, t.volume, "BT.musicPlay", t.overlap), this.lastOptions = t;
    const i = this.context.currentTime, r = Math.max(0, t.fadeMs ?? vu) / 1e3, n = Eu(t.overlap ?? wu), s = this.current === null ? i : i + r * (1 - n);
    this.fadeOutCurrent(i, r, t.easeOut ?? _t), this.volume = t.volume ?? 1, this.current = this.startVoice(e, t, this.volume, s, r, t.easeIn ?? _t);
  }
  stop(e) {
    Ue(e, void 0, "BT.musicStop");
    const t = this.context.currentTime, i = Math.max(0, e ?? 0) / 1e3;
    this.fadeOutCurrent(t, i, _t);
  }
  volumeSet(e, t) {
    if (!Number.isFinite(e)) throw new Error(xt("BT.musicVolumeSet", e));
    if (t !== void 0 && !Number.isFinite(t)) throw new Error(ze(t));
    this.volume = e, this.current !== null && J(this.current.gain.gain, this.context.currentTime, e, t, _t);
  }
  volumeGet() {
    return this.volume;
  }
  isPlaying() {
    return this.current !== null;
  }
  hotReplaceCurrentBuffer(e, t) {
    if (this.currentBuffer() !== e) return !1;
    const i = Cu(this.lastOptions, t.duration);
    return this.play(t, {
      ...i,
      fadeMs: 0
    }), !0;
  }
  startVoice(e, t, i, r, n, s) {
    const a = this.context.createGain();
    a.connect(this.musicBus);
    const o = this.context.createBufferSource();
    o.buffer = e, Pu(o, t), o.connect(a);
    const l = n > 0 ? n * 1e3 : void 0;
    l !== void 0 && (a.gain.value = 0), J(a.gain, r, i, l, s);
    const h = {
      gain: a,
      source: o
    };
    return o.onended = () => {
      o.disconnect(), this.handleVoiceSourceEnded(h);
    }, o.start(r), h;
  }
  fadeOutCurrent(e, t, i) {
    this.previous !== null && (this.forceStopVoice(this.previous), this.previous = null), this.current !== null && (this.previous = this.current, this.current = null, this.scheduleFadeOutAndStop(this.previous, e, t, i));
  }
  scheduleFadeOutAndStop(e, t, i, r) {
    const n = i > 0 ? i * 1e3 : void 0;
    J(e.gain.gain, t, 0, n, r);
    const s = t + i;
    e.source.stop(s);
  }
  forceStopVoice(e) {
    e.source.stop(), e.source.disconnect(), e.gain.disconnect();
  }
  handleVoiceSourceEnded(e) {
    e.gain.disconnect(), this.current === e && (this.current = null), this.previous === e && (this.previous = null);
  }
  currentBuffer() {
    return this.current?.source.buffer ?? null;
  }
};
function Ue(e, t, i, r) {
  if (e !== void 0 && !Number.isFinite(e)) throw new Error(ze(e));
  if (t !== void 0 && !Number.isFinite(t)) throw new Error(xt(i, t));
  if (r !== void 0 && !Number.isFinite(r)) throw new Error(Ie(i, "overlap", r));
}
function Eu(e) {
  return Math.min(Su, Math.max(xu, e));
}
function Pu(e, t) {
  const { loopStart: i, loopEnd: r } = t;
  if (i !== void 0 && r !== void 0) {
    e.loop = !0, e.loopStart = i, e.loopEnd = r;
    return;
  }
  e.loop = t.loop ?? bu;
}
function Cu(e, t) {
  const { loopStart: i, loopEnd: r, ...n } = e;
  return i !== void 0 && r !== void 0 && i >= 0 && i < r && r <= t ? e : n;
}
function Sa(e, t) {
  const { loopStart: i, loopEnd: r } = e;
  if (!(i === void 0 && r === void 0) && (i === void 0 || r === void 0 || !(i >= 0 && i < r && r <= t)))
    throw new Error(Go(i, r, t));
}
var Ru = 0, Bu = 1, kn = [
  "pointerdown",
  "pointerup",
  "touchend",
  "keydown"
], Au = class {
  context = null;
  busNodes = null;
  analyzerNodes = null;
  analyzerBuffers = null;
  busLevels = {
    main: 0,
    music: 0,
    sfx: 0
  };
  voicePool = null;
  musicPlayer = null;
  target = null;
  unlocked = !1;
  isParked = !1;
  logicalVolume;
  mutedState;
  sfxDroppedCount = 0;
  pendingMusicRequest = null;
  onUnlockGesture;
  constructor() {
    this.logicalVolume = {
      main: 1,
      music: 1,
      sfx: 1
    }, this.mutedState = {
      main: !1,
      music: !1,
      sfx: !1
    }, this.onUnlockGesture = () => this.unlock();
  }
  get voices() {
    return this.voicePool;
  }
  get music() {
    return this.musicPlayer;
  }
  attach(e, t) {
    this.detach();
    let i;
    try {
      this.context = new AudioContext(), i = this.buildBusGraph(this.context), this.busNodes = i;
    } catch (r) {
      console.error("[BT] Failed to create the audio context", r), this.context?.close().catch(() => {
      }), this.context = null, this.busNodes = null;
      return;
    }
    this.voicePool = new gu(this, t), this.musicPlayer = new Tu(this.context, i.music), Z.context = this.context, Z.onUnload = (r) => this.voicePool?.stopVoicesUsingBuffer(r), Z.onHotReplace = (r, n) => this.musicPlayer?.hotReplaceCurrentBuffer(r, n) ?? !1, this.target = e;
    for (const r of kn) e.addEventListener(r, this.onUnlockGesture);
  }
  detach() {
    this.removeUnlockListeners(), this.voicePool?.stopAll(), this.voicePool = null, this.musicPlayer?.stop(), this.musicPlayer = null, this.analyzerNodes = null, this.analyzerBuffers = null, this.context !== null && this.context.close().catch(() => {
    }), wh(), this.context = null, this.busNodes = null, this.target = null, this.unlocked = !1, this.isParked = !1, this.logicalVolume = {
      main: 1,
      music: 1,
      sfx: 1
    }, this.mutedState = {
      main: !1,
      music: !1,
      sfx: !1
    }, this.sfxDroppedCount = 0, this.pendingMusicRequest = null;
  }
  isUnlocked() {
    return this.unlocked;
  }
  async park() {
    if (!this.isParked) {
      this.isParked = !0;
      try {
        await this.context?.suspend();
      } catch (e) {
        console.error("[BT] Audio: failed to suspend the context for a seek:", e);
      }
    }
  }
  unpark() {
    this.isParked && (this.isParked = !1, this.unlocked && this.context?.resume().catch((e) => {
      console.error("[BT] Audio: failed to resume the context after a seek:", e);
    }));
  }
  getContext() {
    return this.context;
  }
  getSfxBus() {
    return this.busNodes?.sfx ?? null;
  }
  volumeGet(e) {
    return this.logicalVolume[e];
  }
  volumeSet(e, t, i, r = "linear") {
    if (!Number.isFinite(t)) throw new Error(xt("BT.audioVolumeSet", t));
    if (i !== void 0 && !Number.isFinite(i)) throw new Error(ze(i));
    const n = Iu(t);
    if (this.logicalVolume[e] = n, this.mutedState[e]) return;
    const s = this.busNodes?.[e];
    s !== void 0 && J(s.gain, this.context?.currentTime ?? 0, n, i, r);
  }
  isMuted(e) {
    return this.mutedState[e];
  }
  muteSet(e, t) {
    const i = this.busNodes?.[e];
    i === void 0 || this.mutedState[e] === t || (i.gain.cancelScheduledValues(this.context?.currentTime ?? 0), t ? i.gain.value = 0 : i.gain.value = this.logicalVolume[e], this.mutedState[e] = t);
  }
  getDroppedSfxCount() {
    return this.sfxDroppedCount;
  }
  hasRememberedMusicRequest() {
    return this.pendingMusicRequest !== null;
  }
  playSound(e, t) {
    return this.unlocked ? this.voicePool?.play(e, t) ?? ve : (this.sfxDroppedCount += 1, ve);
  }
  musicPlay(e, t) {
    if (Ue(t?.fadeMs, t?.volume, "BT.musicPlay", t?.overlap), !this.unlocked) {
      t !== void 0 && Sa(t, e.duration), this.pendingMusicRequest = {
        buffer: e,
        options: t
      };
      return;
    }
    this.musicPlayer?.play(e, t);
  }
  musicStop(e) {
    Ue(e, void 0, "BT.musicStop"), this.pendingMusicRequest = null, this.musicPlayer?.stop(e);
  }
  enableBusMetering() {
    if (this.analyzerNodes !== null || this.context === null || this.busNodes === null) return;
    const e = this.context, t = this.busNodes, i = {
      main: e.createAnalyser(),
      music: e.createAnalyser(),
      sfx: e.createAnalyser()
    };
    t.main.connect(i.main), t.music.connect(i.music), t.sfx.connect(i.sfx), this.analyzerNodes = i, this.analyzerBuffers = {
      main: new Float32Array(i.main.fftSize),
      music: new Float32Array(i.music.fftSize),
      sfx: new Float32Array(i.sfx.fftSize)
    };
  }
  getBusLevels() {
    return this.analyzerNodes === null || this.analyzerBuffers === null || !this.unlocked ? (this.busLevels.main = 0, this.busLevels.music = 0, this.busLevels.sfx = 0, this.busLevels) : (this.busLevels.main = ki(this.analyzerNodes.main, this.analyzerBuffers.main), this.busLevels.music = ki(this.analyzerNodes.music, this.analyzerBuffers.music), this.busLevels.sfx = ki(this.analyzerNodes.sfx, this.analyzerBuffers.sfx), this.busLevels);
  }
  buildBusGraph(e) {
    const t = e.createGain(), i = e.createGain(), r = e.createGain();
    return i.connect(t), r.connect(t), t.connect(e.destination), {
      main: t,
      music: i,
      sfx: r
    };
  }
  unlock() {
    this.unlocked || this.context === null || this.resumeAndUnlock(this.context);
  }
  async resumeAndUnlock(e) {
    try {
      await e.resume();
    } catch (t) {
      console.error("[BT] Failed to resume the audio context", t);
      return;
    }
    if (!(this.context !== e || this.unlocked)) {
      if (this.unlocked = !0, this.removeUnlockListeners(), this.isParked) try {
        await e.suspend();
      } catch (t) {
        console.error("[BT] Audio: failed to suspend the context after an unlock during a seek:", t);
      }
      this.startRememberedMusicRequest();
    }
  }
  startRememberedMusicRequest() {
    if (this.pendingMusicRequest === null) return;
    const { buffer: e, options: t } = this.pendingMusicRequest;
    this.pendingMusicRequest = null;
    try {
      this.musicPlayer?.play(e, t);
    } catch (i) {
      console.error("[BT] Failed to start the remembered music request", i);
    }
  }
  removeUnlockListeners() {
    if (this.target !== null)
      for (const e of kn) this.target.removeEventListener(e, this.onUnlockGesture);
  }
};
function Iu(e) {
  return Math.min(Bu, Math.max(Ru, e));
}
function ki(e, t) {
  e.getFloatTimeDomainData(t);
  let i = 0;
  for (const r of t) i += r * r;
  return Math.sqrt(i / t.length);
}
var Mu = class {
  engine;
  constructor(e) {
    this.engine = e;
  }
  isAudioUnlocked() {
    return this.engine.audio?.isUnlocked() ?? !1;
  }
  audioVolumeSet(e, t, i, r) {
    this.engine.audio?.volumeSet(e, t, i, r);
  }
  audioVolumeGet(e) {
    return this.engine.audio?.volumeGet(e) ?? 1;
  }
  audioMuteSet(e, t) {
    this.engine.audio?.muteSet(e, t);
  }
  isAudioMuted(e) {
    return this.engine.audio?.isMuted(e) ?? !1;
  }
  soundPlay(e, t) {
    return e.buffer === null || this.engine.isSeeking ? ve : this.engine.audio?.playSound(e.buffer, t) ?? ve;
  }
  soundStop(e, t) {
    this.engine.audio?.voices?.stop(e, t);
  }
  isSoundPlaying(e) {
    return this.engine.audio?.voices?.isPlaying(e) ?? !1;
  }
  soundVolumeSet(e, t, i) {
    this.engine.audio?.voices?.volumeSet(e, t, i);
  }
  soundVolumeGet(e) {
    return this.engine.audio?.voices?.volumeGet(e) ?? 1;
  }
  soundPitchSet(e, t, i) {
    this.engine.audio?.voices?.pitchSet(e, t, i);
  }
  soundPitchGet(e) {
    return this.engine.audio?.voices?.pitchGet(e) ?? 1;
  }
  soundPanSet(e, t, i) {
    this.engine.audio?.voices?.panSet(e, t, i);
  }
  soundPanGet(e) {
    return this.engine.audio?.voices?.panGet(e) ?? 0;
  }
  musicPlay(e, t) {
    Ue(t?.fadeMs, t?.volume, "BT.musicPlay", t?.overlap), e.buffer !== null && this.engine.audio?.musicPlay(e.buffer, t);
  }
  musicStop(e) {
    Ue(e, void 0, "BT.musicStop"), this.engine.audio?.musicStop(e);
  }
  isMusicPlaying() {
    return this.engine.audio?.music?.isPlaying() ?? !1;
  }
  musicVolumeSet(e, t) {
    this.engine.audio?.music?.volumeSet(e, t);
  }
  musicVolumeGet() {
    return this.engine.audio?.music?.volumeGet() ?? 1;
  }
}, Ou = ["stretch", "tile"], Du = class ba {
  sheet;
  outer;
  inner;
  edges;
  center;
  constructor(t, i, r, n, s) {
    this.sheet = t, this.outer = i, this.inner = r, this.edges = n, this.center = s, Object.freeze(this);
  }
  static fromSheet(t, i, r, n = {}) {
    if (!(t instanceof li)) throw new Error("NineSlice.fromSheet expects a SpriteSheet as its first argument");
    if (Un("outer", i), Un("inner", r), i.x < 0 || i.y < 0 || i.right > t.width || i.bottom > t.height) throw new Error(`NineSlice outer rect (${qt(i)}) must lie inside the ${t.width}x${t.height} sheet`);
    if (r.width < 1 || r.height < 1) throw new Error(`NineSlice inner rect must be at least 1x1, got ${r.width}x${r.height}`);
    if (r.x < i.x || r.y < i.y || r.right > i.right || r.bottom > i.bottom) throw new Error(`NineSlice inner rect (${qt(r)}) must lie inside the outer rect (${qt(i)})`);
    if (typeof n != "object" || n === null) throw new Error("NineSlice.fromSheet options must be an object like { edges: 'tile' }, or left out");
    return new ba(t, Object.freeze(i.clone()), Object.freeze(r.clone()), Nn("edges", n.edges), Nn("center", n.center));
  }
};
function Ln(e, t, i, r) {
  if (e <= 0) {
    r[0] = 0, r[1] = 0, r[2] = 0;
    return;
  }
  const n = t + i;
  if (e >= n) {
    r[0] = t, r[1] = e - n, r[2] = i;
    return;
  }
  const s = Math.floor(e * t / n);
  r[0] = s, r[1] = 0, r[2] = e - s;
}
function Un(e, t) {
  if (!(t instanceof w)) throw new Error(`NineSlice.fromSheet expects a Rect2i for ${e}`);
  if (!Number.isInteger(t.x) || !Number.isInteger(t.y) || !Number.isInteger(t.width) || !Number.isInteger(t.height)) throw new Error(`NineSlice ${e} rect fields must be integers, got (${qt(t)})`);
}
function Nn(e, t) {
  if (t === void 0) return "stretch";
  if (!Ou.includes(t)) throw new Error(`NineSlice ${e} must be 'stretch' or 'tile', got ${String(t)}`);
  return t;
}
function qt(e) {
  return `${e.x}, ${e.y}, ${e.width}x${e.height}`;
}
var _u = 31, ee = Object.freeze([
  {
    swap: !1,
    flipX: !1,
    flipY: !1
  },
  {
    swap: !1,
    flipX: !0,
    flipY: !1
  },
  {
    swap: !1,
    flipX: !1,
    flipY: !0
  },
  {
    swap: !1,
    flipX: !0,
    flipY: !0
  },
  {
    swap: !0,
    flipX: !0,
    flipY: !1
  },
  {
    swap: !0,
    flipX: !0,
    flipY: !0
  },
  {
    swap: !0,
    flipX: !1,
    flipY: !1
  },
  {
    swap: !0,
    flipX: !1,
    flipY: !0
  }
]);
function Dr(e, t, i, r, n, s) {
  const a = ee[e], o = a.swap ? n : r, l = a.swap ? r : n, h = a.swap ? i : t, c = a.swap ? t : i;
  return s.set(a.flipX ? o - h : h, a.flipY ? l - c : c);
}
var pe = 3, ge = 2, _e = new y(), Ft = 4;
function Fu(e) {
  let t = pe, i = ge, r = [
    [0, 0],
    [t, 0],
    [0, i]
  ];
  e & 1 && (r = r.map(([a, o]) => [t - a, o])), e & 2 && (r = r.map(([a, o]) => [a, i - o]));
  const n = ((e & 4 ? 1 : 0) + (e & 8 ? 2 : 0) + (e & 16 ? 3 : 0)) % 4;
  for (let a = 0; a < n; a++)
    r = r.map(([o, l]) => [i - l, o]), [t, i] = [i, t];
  const s = ee.findIndex((a, o) => r.every(([l, h], c) => (Dr(o, c === 1 ? pe : 0, c === 2 ? ge : 0, pe, ge, _e), _e.x === l && _e.y === h)));
  if (s < 0) throw new Error(`Sprite flags 0x${e.toString(16)} compose to no known orientation`);
  return s;
}
var ku = Uint8Array.from({ length: 32 }, (e, t) => Fu(t)), kt = Uint8Array.from({ length: ee.length * Ft }, (e, t) => {
  const i = Math.floor(t / Ft), r = ee[i], n = t % Ft, s = r.swap ? ge : pe, a = r.swap ? pe : ge, o = n & 1 ? s : 0, l = n & 2 ? a : 0;
  for (let h = 0; h < Ft; h++)
    if (Dr(i, h & 1 ? pe : 0, h & 2 ? ge : 0, pe, ge, _e), _e.x === o && _e.y === l) return h;
  throw new Error("Sprite orientation table is not a bijection on corners");
});
function Lu(e) {
  if (!Number.isInteger(e) || e < 0 || e > _u) throw new Error(`Invalid sprite flags ${String(e)}: use a combination of BT.FLIP_H, BT.FLIP_V, BT.ROT_90_CW, BT.ROT_180_CW, and BT.ROT_270_CW`);
  return ku[e];
}
function Gn(e, t, i) {
  return Math.floor(((2 * e + 1) * t - 1) / (2 * i));
}
function Li(e) {
  if (!Number.isInteger(e) || e < 1) throw new Error(`Invalid sprite scale ${String(e)}: scale takes positive integers; for an uneven size, pass a Rect2i destination instead`);
}
function Uu(e, t) {
  if (e === void 0) return t.set(1, 1);
  if (typeof e == "number")
    return Li(e), t.set(e, e);
  if (e instanceof y)
    return Li(e.x), Li(e.y), t.set(e.x, e.y);
  throw new Error(`Invalid sprite scale (${e === null ? "null" : typeof e}): use a positive integer or a Vector2i of positive integers`);
}
var Nu = class {
  engine;
  framePaletteUsageMask = new Uint8Array(lc);
  scratchTileRect = new w();
  scratchNineSliceSrc = new w();
  scratchNineSliceDest = new y();
  nineSliceColumns = /* @__PURE__ */ new Int32Array(3);
  nineSliceRows = /* @__PURE__ */ new Int32Array(3);
  nineSliceSrcX = /* @__PURE__ */ new Int32Array(3);
  nineSliceSrcY = /* @__PURE__ */ new Int32Array(3);
  nineSliceBoxX = /* @__PURE__ */ new Int32Array(3);
  nineSliceBoxY = /* @__PURE__ */ new Int32Array(3);
  spriteScaleScratch = new y(1, 1);
  spriteCornerScratch = new y();
  constructor(e) {
    this.engine = e;
  }
  setClearColor(e) {
    this.assertPaletteIndex(e), this.trackPaletteIndexUsed(e), this.engine.renderer?.setClearColor(e);
  }
  clearRect(e, t) {
    this.assertPaletteIndex(t), this.trackPaletteIndexUsed(t), this.markDrawCall(), this.engine.renderer?.clearRect(e, t);
  }
  drawPixel(e, t) {
    this.assertPaletteIndex(t), this.trackPaletteIndexUsed(t), this.markDrawCall(), this.engine.renderer?.drawPixelXY(e.x | 0, e.y | 0, t);
  }
  drawPixelXY(e, t, i) {
    this.assertPaletteIndex(i), this.trackPaletteIndexUsed(i), this.markDrawCall(), this.engine.renderer?.drawPixelXY(e | 0, t | 0, i);
  }
  drawLine(e, t, i) {
    this.assertPaletteIndex(i), this.trackPaletteIndexUsed(i), this.markDrawCall(), this.engine.renderer?.drawLine(e, t, i);
  }
  drawRect(e, t) {
    this.assertPaletteIndex(t), this.trackPaletteIndexUsed(t), this.markDrawCall(), this.engine.renderer?.drawRect(e, t);
  }
  drawRectFill(e, t) {
    this.assertPaletteIndex(t), this.trackPaletteIndexUsed(t), this.markDrawCall(), this.engine.renderer?.drawRectFill(e, t);
  }
  drawSystemText(e, t, i) {
    this.assertPaletteIndex(t), t !== 0 && this.engine.systemFont && (this.trackPaletteIndexUsed(t), this.markDrawCall(), this.engine.renderer?.drawBitmapText(this.engine.systemFont, e, i, t - 1));
  }
  drawSprite(e, t, i, r = 0) {
    if (this.engine.isDevGuardActive && i instanceof w) throw new Error("drawSprite with a Rect2i destination needs a params object: drawSprite(sheet, src, destRect, {})");
    this.submitSprite(e, t, i, r, 0);
  }
  drawSpriteWithParams(e, t, i, r) {
    if (r === null || Array.isArray(r)) throw new Error(`drawSprite params must be a SpriteDrawParams object like { flags: BT.FLIP_H }, got ${r === null ? "null" : "an array"}`);
    const n = Lu(r.flags ?? 0), s = r.paletteOffset ?? 0, a = Uu(r.scale, this.spriteScaleScratch), o = a.x === 1 && a.y === 1, l = r.pivot;
    if (i instanceof w) {
      if (l !== void 0) throw new Error("drawSprite with a Rect2i destination takes no pivot: the rectangle already places the sprite. Leave pivot undefined");
      if (!o) throw new Error("drawSprite with a Rect2i destination takes no scale: the rectangle already sets the size. Pass scale: 1 or leave it out");
      this.submitSpriteStretched(e, t, i.x | 0, i.y | 0, i.width | 0, i.height | 0, s, n);
      return;
    }
    if (!(i instanceof y)) throw new Error("drawSprite with params takes a Vector2i or Rect2i destination");
    const h = this.resolveSpriteCorner(i, l, n, t, a);
    if (o) {
      this.submitSprite(e, t, h, s, n);
      return;
    }
    const c = ee[n].swap, u = c ? t.height : t.width, d = c ? t.width : t.height;
    this.submitSpriteStretched(e, t, h.x, h.y, u * a.x, d * a.y, s, n);
  }
  drawTile(e, t, i, r, n = 0) {
    this.drawSprite(e, sa(this.scratchTileRect, e, t, i), r, n);
  }
  drawTileSized(e, t, i, r, n, s, a = 0) {
    this.drawSprite(e, cr(this.scratchTileRect, e, t, i, r, n), s, a);
  }
  drawNineSlice(e, t, i = 0) {
    if (!(e instanceof Du)) throw new Error("drawNineSlice expects a NineSlice; build one with NineSlice.fromSheet(sheet, outer, inner)");
    if (!(t instanceof w)) throw new Error("drawNineSlice expects a Rect2i destination box");
    const r = e.sheet;
    this.assertPaletteIndex(i), this.requireIndexizedSheet(r);
    const n = t.x | 0, s = t.y | 0, a = t.width | 0, o = t.height | 0;
    if (a <= 0 || o <= 0) return;
    this.markDrawCall();
    const { outer: l, inner: h } = e, c = this.nineSliceColumns, u = this.nineSliceRows;
    Ln(a, h.x - l.x, l.right - h.right, c), Ln(o, h.y - l.y, l.bottom - h.bottom, u);
    const d = c[2], p = u[2], g = this.nineSliceSrcX, m = this.nineSliceSrcY, v = this.nineSliceBoxX, x = this.nineSliceBoxY;
    g[0] = l.x, g[1] = h.x, g[2] = l.right - d, m[0] = l.y, m[1] = h.y, m[2] = l.bottom - p, v[0] = n, v[1] = n + c[0], v[2] = n + a - d, x[0] = s, x[1] = s + u[0], x[2] = s + o - p;
    for (let b = 0; b < 3; b++) {
      const E = u[b];
      if (E === 0) continue;
      const C = m[b], I = b === 1 ? h.height : E, _ = x[b];
      for (let M = 0; M < 3; M++) {
        const O = c[M];
        if (O === 0) continue;
        const se = g[M], ae = M === 1 ? h.width : O, Se = v[M], Pt = Gu(e, b, M);
        this.emitNineSliceRegion(r, se, C, ae, I, Se, _, O, E, Pt, i);
      }
    }
  }
  drawBitmapText(e, t, i, r = 0) {
    this.assertPaletteIndex(r), this.requireIndexizedSheet(e.getSpriteSheet()), this.engine.renderer && this.markBitmapTextPaletteUsage(e, i, r), this.markDrawCall(), this.engine.renderer?.drawBitmapText(e, t, i, r);
  }
  isTrackingFramePaletteUsage() {
    return this.engine.overlay?.isTrackingPaletteUsage ?? !1;
  }
  resolveSpriteCorner(e, t, i, r, n) {
    const s = this.spriteCornerScratch;
    if (t === void 0) return s.set(e.x | 0, e.y | 0);
    if (!(t instanceof y)) throw new Error("drawSprite params.pivot must be a Vector2i or undefined");
    return Dr(i, t.x | 0, t.y | 0, r.width, r.height, s), s.set((e.x | 0) - s.x * n.x, (e.y | 0) - s.y * n.y);
  }
  submitSprite(e, t, i, r, n) {
    this.assertPaletteIndex(r), this.requireIndexizedSheet(e), this.engine.renderer && this.isTrackingFramePaletteUsage() && e.markPaletteIndicesInRect(t, r, this.framePaletteUsageMask), this.markDrawCall(), n === 0 ? this.engine.renderer?.drawSprite(e, t, i, r) : this.engine.renderer?.drawSpriteOriented(e, t, i, r, n);
  }
  submitSpriteStretched(e, t, i, r, n, s, a, o) {
    this.assertPaletteIndex(a), this.requireIndexizedSheet(e), !(n <= 0 || s <= 0 || t.width <= 0 || t.height <= 0) && (this.engine.renderer && this.isTrackingFramePaletteUsage() && e.markPaletteIndicesInRect(t, a, this.framePaletteUsageMask), this.markDrawCall(), this.engine.renderer?.drawSpriteStretched(e, t, i, r, n, s, a, o));
  }
  emitNineSliceRegion(e, t, i, r, n, s, a, o, l, h, c) {
    const u = this.scratchNineSliceSrc, d = h === "stretch";
    if (u.x = t, u.y = i, u.width = d ? r : Math.min(r, o), u.height = d ? n : Math.min(n, l), this.engine.renderer && this.isTrackingFramePaletteUsage() && e.markPaletteIndicesInRect(u, c, this.framePaletteUsageMask), d) {
      this.engine.renderer?.drawSpriteStretched(e, u, s, a, o, l, c, 0);
      return;
    }
    const p = this.scratchNineSliceDest;
    for (let g = 0; g < l; g += n) for (let m = 0; m < o; m += r)
      u.width = Math.min(r, o - m), u.height = Math.min(n, l - g), p.x = s + m, p.y = a + g, this.engine.renderer?.drawSprite(e, u, p, c);
  }
  requireIndexizedSheet(e) {
    if (!e.isIndexed()) throw new Error(ks);
  }
  markDrawCall() {
    this.engine.pendingDrawCalls++;
  }
  trackPaletteIndexUsed(e) {
    !this.isTrackingFramePaletteUsage() || !this.engine.renderer || ra(this.framePaletteUsageMask, e);
  }
  markBitmapTextPaletteUsage(e, t, i) {
    if (!this.isTrackingFramePaletteUsage()) return;
    const r = e.getSpriteSheet();
    for (const n of t) {
      const s = e.getGlyph(n);
      s !== null && r.markPaletteIndicesInRect(s.rect, i, this.framePaletteUsageMask);
    }
  }
  assertPaletteIndex(e) {
    if (!Number.isInteger(e) || e < 0) throw new Error(tr(e));
    const t = this.engine.palettes.getPalette();
    if (t && e >= t.size) throw new Error(Ds(e, t.size));
  }
};
function Gu(e, t, i) {
  return t === 1 && i === 1 ? e.center : t === 1 || i === 1 ? e.edges : "tile";
}
var zn = 256, gt = 4;
function zu(e) {
  const t = e * gt;
  return Math.ceil(t / zn) * zn;
}
function Vu(e) {
  for (let t = 0; t < e.length; t += gt) {
    const i = e[t] ?? 0;
    e[t] = e[t + 2] ?? 0, e[t + 2] = i;
  }
}
function $u(e) {
  for (let t = 0; t < e.length; t += gt) {
    const i = e[t + 3] ?? 0;
    if (i === 0 || i === 255) continue;
    const r = 255 / i;
    e[t] = (e[t] ?? 0) * r, e[t + 1] = (e[t + 1] ?? 0) * r, e[t + 2] = (e[t + 2] ?? 0) * r;
  }
}
async function Hu(e, t, i, r, n) {
  const s = t * gt, a = new Uint8ClampedArray(t * i * gt), o = new Uint8Array(e);
  for (let u = 0; u < i; u++) {
    const d = u * r, p = u * s;
    a.set(o.subarray(d, d + s), p);
  }
  n && Vu(a), $u(a);
  const l = new ImageData(a, t, i), h = new OffscreenCanvas(t, i), c = h.getContext("2d");
  if (!c) throw new Error("Failed to create 2D context on OffscreenCanvas");
  return c.putImageData(l, 0, 0), await h.convertToBlob({ type: "image/png" });
}
function Ta(e, t) {
  const i = URL.createObjectURL(e), r = document.createElement("a");
  r.href = i, r.download = t, r.click(), URL.revokeObjectURL(i);
}
function Yu(e, t = "image/png") {
  const i = new ClipboardItem({ [t]: e });
  return navigator.clipboard.write([i]);
}
var Ui = class {
  pendingResolve = null;
  pendingReject = null;
  stagingBuffer = null;
  width = 0;
  height = 0;
  paddedBytesPerRow = 0;
  isBGRA = !1;
  hasPending() {
    return this.pendingResolve !== null;
  }
  request() {
    return this.pendingResolve && (this.pendingReject?.(/* @__PURE__ */ new Error("[FrameCapture] Capture superseded by a new request")), this.cleanup()), new Promise((e, t) => {
      this.pendingResolve = e, this.pendingReject = t;
    });
  }
  reject(e) {
    this.pendingReject?.(e), this.cleanup();
  }
  executeInEncoder(e, t, i) {
    this.width = t.width, this.height = t.height, this.paddedBytesPerRow = zu(this.width), this.isBGRA = t.format === "bgra8unorm";
    const r = this.paddedBytesPerRow * this.height;
    this.stagingBuffer = e.createBuffer({
      label: "Frame Capture Staging",
      size: r,
      usage: GPUBufferUsage.COPY_DST | GPUBufferUsage.MAP_READ
    }), i.copyTextureToBuffer({ texture: t }, {
      buffer: this.stagingBuffer,
      bytesPerRow: this.paddedBytesPerRow,
      rowsPerImage: this.height
    }, {
      width: this.width,
      height: this.height
    });
  }
  async resolve(e) {
    const t = this.pendingResolve, i = this.pendingReject, r = this.stagingBuffer;
    if (this.pendingResolve = null, this.pendingReject = null, this.stagingBuffer = null, !(!t || !i || !r))
      try {
        await e.queue.onSubmittedWorkDone(), await r.mapAsync(GPUMapMode.READ);
        const n = await Hu(r.getMappedRange(), this.width, this.height, this.paddedBytesPerRow, this.isBGRA);
        r.unmap(), r.destroy(), t(n);
      } catch (n) {
        r.destroy(), i(n instanceof Error ? n : new Error(String(n)));
      }
  }
  cleanup() {
    this.pendingResolve = null, this.pendingReject = null, this.stagingBuffer && (this.stagingBuffer.destroy(), this.stagingBuffer = null);
  }
};
function Xu(e) {
  return e.configureFlag !== void 0 ? e.configureFlag : e.devMode;
}
function Vn(e) {
  return Xu({
    configureFlag: e,
    devMode: Ve()
  });
}
function je(e) {
  return String(e).padStart(2, "0");
}
function Wu(e = /* @__PURE__ */ new Date()) {
  return `blit386-capture-${e.getFullYear()}-${je(e.getMonth() + 1)}-${je(e.getDate())}-${je(e.getHours())}-${je(e.getMinutes())}-${je(e.getSeconds())}.png`;
}
var $n = "F9", qu = ["ShiftLeft", "ShiftRight"], Ku = class {
  engine;
  isFrameCaptureShortcutInFlight = !1;
  frameCaptureShortcutGeneration = 0;
  constructor(e) {
    this.engine = e;
  }
  captureFrame(e = "output") {
    if (!this.engine.renderer) return Promise.reject(/* @__PURE__ */ new Error("Can't capture frame: renderer not initialized"));
    const t = e === "display" ? this.engine.renderer.captureFrameAtDisplaySize() : this.engine.renderer.captureFrame();
    return t.catch(() => {
    }), this.renderParkedFrame().then(() => t);
  }
  isShiftF9ShortcutPressed(e) {
    return Vn(this.engine.hwSettings?.isFrameCaptureShortcutEnabled) && qu.some((t) => this.engine.keyboard?.isKeyDown(t)) && this.engine.keyboard?.isKeyPressed($n, void 0, e) === !0;
  }
  handleClipboardShortcutKeydown = (e) => {
    e.code !== $n || e.shiftKey || e.repeat || this.isFrameCaptureShortcutInFlight || !Vn(this.engine.hwSettings?.isFrameCaptureShortcutEnabled) || this.copyFrameViaShortcut();
  };
  async captureFrameViaShortcut() {
    const e = this.frameCaptureShortcutGeneration;
    this.isFrameCaptureShortcutInFlight = !0;
    try {
      if (!this.engine.renderer) throw new Error("Can't capture frame: renderer not initialized");
      const t = await this.engine.renderer.captureFrameForShortcut(), i = Wu();
      Ta(t, i), console.log(`[BT] Frame captured: ${i}`);
    } catch (t) {
      console.error("[BT] Frame capture (Shift+F9) failed:", t);
    } finally {
      e === this.frameCaptureShortcutGeneration && (this.isFrameCaptureShortcutInFlight = !1);
    }
  }
  copyFrameViaShortcut() {
    if (!this.engine.renderer) {
      console.error("[BT] Frame copy (F9) failed: renderer not initialized");
      return;
    }
    if (!globalThis.navigator?.clipboard?.write || typeof ClipboardItem > "u") {
      console.error('[BT] Frame copy (F9) failed: Clipboard API unavailable (missing HTTPS/localhost, or a hosting iframe is missing allow="clipboard-write")');
      return;
    }
    const e = this.frameCaptureShortcutGeneration;
    this.isFrameCaptureShortcutInFlight = !0, this.settleFrameCopy(Yu(this.engine.renderer.captureFrameForShortcut()), e), this.renderParkedFrame().catch((t) => {
      console.error("[BT] Frame copy (F9) failed:", t);
    });
  }
  async renderParkedFrame() {
    await this.engine.seekChain, this.engine.isSeekParked && this.engine.loop?.step(0);
  }
  async settleFrameCopy(e, t) {
    try {
      await e, console.log("[BT] Frame copied to clipboard");
    } catch (i) {
      console.error("[BT] Frame copy (F9) failed:", i);
    } finally {
      t === this.frameCaptureShortcutGeneration && (this.isFrameCaptureShortcutInFlight = !1);
    }
  }
}, ju = /^BLIT386 Demo (?:(?:[0-9]{3}|00a) )?[-–]\s*(.+)$/, Qu = 1, Ea = 14, Hn = new w(0, 0, 1, 0), Ni = new y(0, 0), Lt = /* @__PURE__ */ new Map(), Zu = 32;
function Ju(e) {
  let t = Lt.get(e);
  return t === void 0 && (Lt.size >= Zu && Lt.clear(), t = e.split("|"), Lt.set(e, t)), t;
}
function ce(e, t) {
  return e.padStart(t, " ");
}
function e1(e) {
  const t = typeof e == "string" ? e.trim() : "";
  if (t.length === 0) return "Demo";
  const i = t.match(ju);
  return i ? `${i[1]} Demo` : t;
}
function rt(e, t, i, r, n, s, a) {
  if (!r.includes("|")) {
    e.drawLabel(t, i, r, s);
    return;
  }
  const o = Ju(r), l = o.length - 1;
  let h = i.x;
  Ni.y = i.y;
  for (let c = 0; c <= l; c++) {
    const u = o[c];
    if (Ni.x = h, e.drawLabel(t, Ni, u, s), c === l) break;
    const d = h + u.length * 6;
    Hn.set(d - Qu + 7, n.y, 1, n.height), e.drawBarFill(Hn, a), h = d + Ea;
  }
}
function t1(e) {
  let t = 0;
  for (let i = e.indexOf("|"); i !== -1; i = e.indexOf("|", i + 1)) t++;
  return (e.length - t) * 6 + t * Ea;
}
var Yn = 13;
function Pa(e, t, i) {
  return {
    displayWidth: e,
    displayHeight: t,
    lineHeight: i,
    toggleRect: new w(0, t - Yn, 17, Yn)
  };
}
function i1(e, t) {
  const i = e.length * 6;
  return Math.max(7, t - i - 7 + 1);
}
function r1(e, t) {
  const i = t1(e);
  return Math.max(7, t - i - 7 + 1);
}
function n1() {
  return 3;
}
function mt(e) {
  return e > 0 ? e - 1 : 0;
}
function s1(e, t) {
  return e - (t + 1) * 14;
}
var a1 = {
  cols: 0,
  rows: 0,
  visibleRows: 0,
  swatchSize: 0,
  gap: 0,
  totalHeight: 0
};
function Ca(e, t, i) {
  return e <= 0 ? 0 : e * t + (e - 1) * i;
}
function o1(e, t, i) {
  return e <= 0 ? 0 : e * t + (e - 1) * i;
}
function l1(e, t, i, r, n) {
  const s = e - 14;
  let a = Math.max(1, r);
  for (n !== void 0 && n > 0 && (a = Math.min(a, n)); a > 1; ) {
    if (Ca(a, t, i) <= s) return a;
    a = Math.floor(a / 2);
  }
  return 1;
}
function h1(e, t) {
  return e <= 0 ? 0 : t === void 0 || !Number.isFinite(t) ? e : Math.min(e, Math.max(1, Math.trunc(t)));
}
function c1(e, t = 7, i = 256, r = 1, n, s) {
  if (i <= 0) return {
    cols: 0,
    rows: 0,
    visibleRows: 0,
    swatchSize: t,
    gap: r,
    totalHeight: 0
  };
  const a = l1(e, t, r, i, n), o = Math.ceil(i / a), l = h1(o, s);
  return {
    cols: a,
    rows: o,
    visibleRows: l,
    swatchSize: t,
    gap: r,
    totalHeight: o1(l, t, r) + 6
  };
}
var u1 = 3, ti = {
  swatch: new w(),
  marker: new w()
};
function d1(e, t, i, r) {
  if (r <= 0) {
    e.set(t, i, 0, 0);
    return;
  }
  const n = Math.max(1, Math.min(u1, r - 4)), s = Math.floor((r - n) / 2);
  e.set(t + s, i + s, n, n);
}
function f1(e, t, i, r, n, s) {
  n <= 0 || (d1(t, i, r, n), !(t.width <= 0 || t.height <= 0) && e.drawBarFill(t, s));
}
function p1(e, t) {
  return t > 0 && t < e.length && e[t] === 1;
}
function g1(e, t, i, r, n, s, a, o, l) {
  p1(o, a) ? (t.set(r, n, s, s), e.drawBarFill(t, a)) : f1(e, i, r, n, s, l);
}
function Ra(e, t, i, r, n = 0) {
  const { cols: s, swatchSize: a, gap: o } = r;
  if (s === 0) {
    e.set(0, 0, 0, 0);
    return;
  }
  const l = t % s, h = Math.floor(t / s) - n, c = i.x + 7, u = i.y + 3, d = c + l * (a + o), p = u + h * (a + o);
  e.set(d, p, a, a);
}
function m1(e, t, i, r, n, s, a = 0) {
  const { cols: o, visibleRows: l, swatchSize: h } = r, c = ti.swatch, u = ti.marker, d = a * o, p = Math.min(i, (a + l) * o);
  for (let g = d; g < p; g++)
    Ra(c, g, t, r, a), g1(e, c, u, c.x, c.y, h, g, n, s);
}
function Ba(e, t) {
  const { rows: i, visibleRows: r } = t;
  if (i <= 0 || e <= 0) return 0;
  const n = Math.floor(r / i * e);
  return Math.min(e, Math.max(4, n));
}
function _r(e, t, i, r, n, s) {
  const a = Math.max(0, r.rows - r.visibleRows);
  if (a <= 0 || s <= 0 || r.visibleRows <= 0)
    return e.set(i.x, i.y, 0, 0), t.set(i.x, i.y, 0, 0), !1;
  const o = 1, l = i.x + i.width - s - o, h = i.y + o, c = i.height - 2;
  if (c <= 0)
    return e.set(i.x, i.y, 0, 0), t.set(i.x, i.y, 0, 0), !1;
  e.set(l, h, s, c);
  const u = Ba(c, r), d = Math.max(0, c - u), p = h + Math.floor(n / a * d);
  return t.set(l, p, s, u), !0;
}
function y1(e, t, i, r, n, s) {
  const a = ti.swatch, o = ti.marker;
  _r(a, o, t, i, r, n) && e.drawBarFill(o, s);
}
var v1 = class {
  #e;
  constructor(e = !1) {
    this.#e = e;
  }
  get isEnabled() {
    return this.#e;
  }
  draw(e, t, i, r, n, s, a = 0, o = 0, l = s) {
    !this.#e || i === null || r.cols <= 0 || (m1(e, t, i.size, r, n, s, a), y1(e, t, r, a, o, l));
  }
}, Fr = 13;
var fr = [
  "main",
  "music",
  "sfx"
], w1 = fr.length, x1 = 7;
function kr(e) {
  const t = e?.barPaletteIndex ?? 1;
  return {
    barIndex: t,
    textIndex: e?.textPaletteIndex ?? 2,
    gapIndex: e?.gapPaletteIndex ?? t
  };
}
function Lr(e, t, i) {
  return t <= 0 || e <= 0 || i <= 0 ? 0 : Math.min(t, Math.max(1, Math.floor(e * t / i)));
}
function S1(e, t) {
  const { textIndex: i, gapIndex: r } = kr(e);
  return {
    levelBarIndex: t?.levelBarPaletteIndex ?? i,
    trackIndex: t?.trackPaletteIndex ?? r,
    textIndex: i,
    gapIndex: r,
    warningIndex: t?.warningPaletteIndex ?? 3,
    clipIndex: t?.clipPaletteIndex ?? 4
  };
}
var b1 = Lr, T1 = {
  main: 0,
  music: 0,
  sfx: 0
}, E1 = class {
  #e;
  #r = new w(0, 0, 1, 1);
  #n = new w(0, 0, 1, 1);
  #t = new y(0, 0);
  #l = T1;
  #s = 0;
  #o = 0;
  #a = 0;
  #d = 0;
  #f = 0;
  #c = "";
  #i = -1;
  #u = -1;
  #h = -1;
  #m = -1;
  #p = -1;
  constructor(e = !1) {
    this.#e = e;
  }
  get isEnabled() {
    return this.#e;
  }
  sample(e) {
    this.#e && (this.#l = e.levels, this.#s = e.activeVoices, this.#o = e.totalVoices, this.#a = e.voiceStealCount, this.#d = e.voiceDropCount, this.#f = e.preUnlockDropCount);
  }
  draw(e, t, i, r) {
    !this.#e || t.width <= 0 || t.height <= 0 || (this.#w(e, t, i), this.#v(e, t, i, r));
  }
  #w(e, t, i) {
    for (let r = 0; r < fr.length; r++) {
      const n = fr[r];
      if (n === void 0) continue;
      const s = P1(t, r);
      this.#r.set(s, t.y, 3, t.height), e.drawBarFill(this.#r, i.trackIndex);
      const a = this.#l[n], o = b1(a, t.height, 1);
      if (o <= 0) continue;
      const l = t.y + t.height - o;
      this.#n.set(s, l, 3, o), e.drawBarFill(this.#n, this.#y(a, i));
    }
  }
  #v(e, t, i, r) {
    const n = Ca(w1, 3, 1);
    if (this.#t.x = t.x + 7 + n + x1, this.#t.y = t.y + 0, this.#s !== this.#i || this.#o !== this.#u || this.#a !== this.#h || this.#d !== this.#m || this.#f !== this.#p) {
      this.#i = this.#s, this.#u = this.#o, this.#h = this.#a, this.#m = this.#d, this.#p = this.#f;
      const a = this.#d + this.#f;
      this.#c = `${this.#s}/${this.#o} voices|steal ${this.#a}|drop ${a}`;
    }
    const s = this.#c;
    rt(e, r, this.#t, s, t, mt(i.textIndex), i.gapIndex);
  }
  #y(e, t) {
    return e >= 0.95 ? t.clipIndex : e >= 0.7 ? t.warningIndex : t.levelBarIndex;
  }
};
function P1(e, t) {
  return e.x + 7 + t * 4;
}
var C1 = class {
  #e = [];
  #r = [];
  #n = [];
  #t = 0;
  drawRowGaps(e, t, i) {
    for (const r of t.rowGapRects) e.drawBarFill(r, i);
  }
  drawClusterSeparators(e, t, i) {
    e.drawBarFill(t.topClusterSeparator, i), e.drawBarFill(t.bottomClusterSeparator, i);
  }
  drawTopBars(e, t, i) {
    e.drawBarFill(t.titleBar, i), t.timingChart.height > 0 && e.drawBarFill(t.timingChart, i), e.drawBarFill(t.metricsBar, i), e.drawBarFill(t.timingTextBar, i), t.rendererDiagnosticsBar.height > 0 && e.drawBarFill(t.rendererDiagnosticsBar, i), t.audioMeterBar.height > 0 && e.drawBarFill(t.audioMeterBar, i);
  }
  drawPaletteBandFill(e, t, i) {
    t.paletteBand.height > 0 && e.drawBarFill(t.paletteBand, i);
  }
  drawHintBarFill(e, t, i) {
    e.drawBarFill(t.hintBar, i);
  }
  drawTopLabels(e, t, i, r, n, s, a, o, l, h = "") {
    const c = mt(r.textIndex);
    e.drawLabel(t, i.topLeftPos, s, c), rt(e, t, i.topRightPos, a, i.titleBar, c, n), rt(e, t, i.topMetricsPos, o, i.metricsBar, c, n), rt(e, t, i.topTimingPos, l, i.timingTextBar, c, n), h.length > 0 && i.rendererDiagnosticsBar.height > 0 && rt(e, t, i.rendererDiagnosticsPos, h, i.rendererDiagnosticsBar, c, n);
  }
  drawCustomRowFills(e, t, i, r) {
    const n = i.length;
    for (let s = 0; s < n; s++) {
      const a = i[s], o = t.customBars[s];
      a === void 0 || o === void 0 || e.drawBarFill(o, a.barPaletteIndex ?? r.barIndex);
    }
  }
  drawCustomRowLabels(e, t, i, r, n) {
    const s = r.length;
    if (s === 0) return;
    this.#s(s), this.#t = 0;
    const a = i.titleBar.width;
    for (let o = 0; o < s; o++) {
      const l = r[o], h = i.customBars[o], c = this.#e[o], u = this.#r[o];
      if (l === void 0 || h === void 0 || c === void 0 || u === void 0) continue;
      const d = mt(l.textPaletteIndex ?? n.textIndex), p = h.y;
      c.y = p + 0, e.drawLabel(t, c, l.leftText, d);
      const g = this.#l();
      g.leftText = l.leftText, g.leftX = c.x, g.y = c.y, g.rightText = "";
      const m = l.rightText;
      m !== void 0 && m.length > 0 && (u.y = p + 0, u.x = i1(m, a), e.drawLabel(t, u, m, d), g.rightText = m, g.rightX = u.x);
    }
  }
  resetDrawnRows() {
    this.#t = 0;
  }
  drawnRows() {
    const e = [];
    for (let t = 0; t < this.#t; t++) {
      const i = this.#n[t];
      i !== void 0 && (i.leftText.length > 0 && e.push({
        side: "left",
        text: i.leftText,
        x: i.leftX,
        y: i.y
      }), i.rightText.length > 0 && e.push({
        side: "right",
        text: i.rightText,
        x: i.rightX,
        y: i.y
      }));
    }
    return e;
  }
  #l() {
    let e = this.#n[this.#t];
    return e === void 0 && (e = {
      leftText: "",
      leftX: 0,
      rightText: "",
      rightX: 0,
      y: 0
    }, this.#n.push(e)), this.#t++, e;
  }
  #s(e) {
    for (; this.#e.length < e; )
      this.#e.push(new y(7, 0)), this.#r.push(new y(0, 0));
  }
}, R1 = class {
  #e;
  #r;
  constructor(e = !1, t = !0) {
    this.#e = e, this.#r = t;
  }
  get isBodyVisible() {
    return this.#e;
  }
  handleInput(e, t, i, r = !1) {
    if (this.#r) {
      if (t) {
        this.#e = !this.#e;
        return;
      }
      if (!(!e || r))
        for (let n = 0; n < 4; n++) {
          if (!e.isButtonPressed(20, n)) continue;
          const s = e.getPos(n);
          if (i.isContaining(s)) {
            this.#e = !this.#e;
            return;
          }
        }
    }
  }
}, B1 = 5e4, A1 = 1 / 3, Xn = [
  5,
  10,
  33.33
];
function I1() {
  return {
    titleBar: new w(0, 0, 0, 13),
    timingChart: new w(0, 0, 0, 0),
    metricsBar: new w(0, 0, 0, 13),
    timingTextBar: new w(0, 0, 0, 13),
    rendererDiagnosticsBar: new w(0, 0, 0, 0),
    audioMeterBar: new w(0, 0, 0, 0),
    customBars: [],
    paletteBand: new w(0, 0, 0, 0),
    hintBar: new w(0, 0, 0, 13),
    toggleRect: new w(0, 0, 0, 0),
    topLeftPos: new y(7, 0),
    topRightPos: new y(0, 0),
    topMetricsPos: new y(7, 0),
    topTimingPos: new y(7, 0),
    rendererDiagnosticsPos: new y(7, 0),
    rowGapRects: [],
    topClusterSeparator: new w(0, 0, 0, 1),
    bottomClusterSeparator: new w(0, 0, 0, 1)
  };
}
function Aa(e) {
  return e - 13;
}
function M1(e, t) {
  return Aa(e) - 1 - t;
}
function O1(e, t) {
  const i = Aa(t);
  if (e.isOverlayPaletteEnabled && e.paletteGrid !== void 0) {
    const r = e.paletteGrid.totalHeight;
    return {
      paletteBandHeight: r,
      footerStackTopY: M1(t, r),
      hintBarTopY: i
    };
  }
  return {
    paletteBandHeight: 0,
    footerStackTopY: i,
    hintBarTopY: i
  };
}
function D1(e, t, i) {
  for (; e.customBars.length < t; ) e.customBars.push(new w(0, 0, i, 13));
}
function oe(e, t, i, r) {
  for (; e.rowGapRects.length <= r; ) e.rowGapRects.push(new w(0, 0, i, 1));
  const n = e.rowGapRects.at(r);
  return n === void 0 ? r : (n.x = 0, n.y = t.y + t.height, n.width = i, n.height = 1, r + 1);
}
function _1(e, t) {
  if (t > 0) {
    const i = e.customBars[t - 1];
    if (i !== void 0) return i.y;
  }
  return e.paletteBand.height > 0 ? e.paletteBand.y : e.hintBar.y;
}
var Gi = [new w(), new w()];
function F1(e, t, i) {
  let r = 0;
  r = oe(e, e.titleBar, i, r), e.timingChart.height > 0 && (r = oe(e, e.timingChart, i, r)), r = oe(e, e.metricsBar, i, r);
  let n = e.timingTextBar, s = !1;
  Gi[0] = e.rendererDiagnosticsBar, Gi[1] = e.audioMeterBar;
  for (const o of Gi) o.height > 0 && (r = oe(e, n, i, r), n = o, s = !0);
  s && (r = oe(e, n, i, r));
  for (let o = 0; o < t.customRowCount; o++) {
    const l = e.customBars[o];
    l !== void 0 && (r = oe(e, l, i, r));
  }
  e.paletteBand.height > 0 && (r = oe(e, e.paletteBand, i, r)), e.rowGapRects.length = r, e.topClusterSeparator.x = 0, e.topClusterSeparator.y = n.y + n.height, e.topClusterSeparator.width = i, e.topClusterSeparator.height = 1;
  const a = _1(e, t.customRowCount);
  e.bottomClusterSeparator.x = 0, e.bottomClusterSeparator.y = a - 1, e.bottomClusterSeparator.width = i, e.bottomClusterSeparator.height = 1;
}
function k1(e, t, i, r) {
  const { displayWidth: n, displayHeight: s } = e, { paletteBandHeight: a, footerStackTopY: o, hintBarTopY: l } = O1(e, s);
  t.hintBar.x = 0, t.hintBar.y = l, t.hintBar.width = n, t.hintBar.height = 13, t.paletteBand.x = 0, t.paletteBand.y = o, t.paletteBand.width = n, t.paletteBand.height = a, D1(t, e.customRowCount, n);
  for (let u = 0; u < e.customRowCount; u++) {
    const d = t.customBars[u];
    d !== void 0 && (d.x = 0, d.y = s1(o, u), d.width = n, d.height = 13);
  }
  let h = 0;
  if (t.titleBar.x = 0, t.titleBar.y = h, t.titleBar.width = n, t.titleBar.height = 13, h += 14, e.isOverlayTimingChartEnabled) {
    const u = e.timingChartHeight > 0 ? e.timingChartHeight : 22;
    t.timingChart.x = 0, t.timingChart.y = h, t.timingChart.width = n, t.timingChart.height = u, h += u + 1;
  } else
    t.timingChart.x = 0, t.timingChart.y = h, t.timingChart.width = n, t.timingChart.height = 0;
  if (t.metricsBar.x = 0, t.metricsBar.y = h, t.metricsBar.width = n, t.metricsBar.height = 13, h += 14, t.timingTextBar.x = 0, t.timingTextBar.y = h, t.timingTextBar.width = n, t.timingTextBar.height = 13, e.isOverlayRendererDiagnosticsBarEnabled) {
    const u = h + 13 + 1;
    t.rendererDiagnosticsBar.x = 0, t.rendererDiagnosticsBar.y = u, t.rendererDiagnosticsBar.width = n, t.rendererDiagnosticsBar.height = 13, t.rendererDiagnosticsPos.x = 7, t.rendererDiagnosticsPos.y = u + 0;
  } else
    t.rendererDiagnosticsBar.x = 0, t.rendererDiagnosticsBar.y = h, t.rendererDiagnosticsBar.width = n, t.rendererDiagnosticsBar.height = 0, t.rendererDiagnosticsPos.x = 7, t.rendererDiagnosticsPos.y = h + 0;
  const c = e.isOverlayRendererDiagnosticsBarEnabled ? t.rendererDiagnosticsBar.y + t.rendererDiagnosticsBar.height : t.timingTextBar.y + t.timingTextBar.height;
  if (e.isOverlayAudioMetersEnabled) {
    const u = e.audioMeterHeight > 0 ? e.audioMeterHeight : Fr, d = c + 1;
    t.audioMeterBar.x = 0, t.audioMeterBar.y = d, t.audioMeterBar.width = n, t.audioMeterBar.height = u;
  } else
    t.audioMeterBar.x = 0, t.audioMeterBar.y = c, t.audioMeterBar.width = n, t.audioMeterBar.height = 0;
  return t.toggleRect.x = r.x, t.toggleRect.y = r.y, t.toggleRect.width = r.width, t.toggleRect.height = r.height, t.topLeftPos.x = 7, t.topLeftPos.y = 0, t.topRightPos.x = r1(i, n), t.topRightPos.y = 0, t.topMetricsPos.x = 7, t.topMetricsPos.y = t.metricsBar.y + 0, t.topTimingPos.x = 7, t.topTimingPos.y = t.timingTextBar.y + 0, F1(t, e, n), t;
}
function L1(e, t, i, r) {
  return {
    displayWidth: e,
    displayHeight: t,
    lineHeight: i,
    customRowCount: r,
    isOverlayTimingChartEnabled: !1,
    timingChartHeight: 22,
    isOverlayRendererDiagnosticsBarEnabled: !1,
    isOverlayAudioMetersEnabled: !1,
    audioMeterHeight: Fr,
    isOverlayPaletteEnabled: !1
  };
}
var U1 = "blit386-canvas", Ia = "canvas-container", pr = "data-bt-error", gr = /* @__PURE__ */ new WeakMap(), Wn = /* @__PURE__ */ new Set(), Ur = Ia;
function qn(e, t) {
  const i = t.split(`
`);
  i.forEach((r, n) => {
    e.appendChild(document.createTextNode(r)), n < i.length - 1 && e.appendChild(document.createElement("br"));
  });
}
function Ma(e) {
  return typeof e == "string" ? e : `${e.text}
${e.code ?? ""}`;
}
function Oa(e, t) {
  const i = Ma(t), r = `${e}
${i}`;
  Wn.has(r) || (Wn.add(r), console.error(`[BT] ${e}: ${i}`));
}
function N1(e) {
  Ur = e;
}
function G1() {
  return Ur;
}
function z1() {
  const e = document.getElementById(Ur);
  e && (e.querySelector(`:scope > [${pr}]`)?.remove(), gr.delete(e));
}
function Da(e, t, i = Ia) {
  const r = document.getElementById(i);
  if (!r) {
    Oa(e, t);
    return;
  }
  const n = Ma(t), s = `${e}
${n}`;
  let a = gr.get(r);
  if (a || (a = /* @__PURE__ */ new Set(), gr.set(r, a)), a.has(s)) return;
  a.add(s), console.error(`[BT] ${e}: ${n}`);
  const o = document.createElement("div");
  o.setAttribute(pr, ""), o.style.cssText = `
        position: fixed;
        top: 16px;
        left: 16px;
        right: 16px;
        z-index: 2147483647;
        box-sizing: border-box;
        padding: 40px;
        text-align: center;
        color: white;
        background: oklch(44.4% 0.177 26.899);
        box-shadow: 0 0 0 4px black inset;
        max-width: 640px;
        margin: 0 auto;
        font-family: monospace;
    `;
  const l = document.createElement("h2"), h = document.createElement("p");
  if (l.style.cssText = "margin: 0 0 28px; font-size: 18px;", h.style.cssText = "margin: 0; line-height: 1.8; text-align: left; white-space: pre-wrap;", l.textContent = e, typeof t == "string") qn(h, t);
  else if (qn(h, t.text), t.code) {
    const c = document.createElement("code");
    c.style.cssText = "display: block; margin-top: 10px; padding: 10px; background: #1a0000; border: 1px solid #ff0000; font-family: monospace; font-size: 12px; text-align: left; overflow-x: auto; white-space: pre-wrap; word-break: break-all;", c.textContent = t.code, h.appendChild(c);
  }
  o.appendChild(l), o.appendChild(h), r.querySelector(`:scope > [${pr}]`)?.remove(), r.prepend(o);
}
function V1(e = U1) {
  const t = document.getElementById(e);
  let i = null;
  return t ? t instanceof HTMLCanvasElement ? i = t : console.error(`[BT] Element with id '${e}' is not a canvas element`) : console.error(`[BT] Canvas element with id '${e}' not found`), i;
}
var ii = {
  x: 960,
  y: 720
};
function $1(e) {
  const t = e.parentElement;
  return t?.id === "canvas-container" ? t : e;
}
function H1(e, t) {
  const i = t.drawingBufferSize ?? t.displaySize, r = $1(e);
  r.style.setProperty("--canvas-aspect-w", String(i.x)), r.style.setProperty("--canvas-aspect-h", String(i.y));
  const n = `${t.maxCanvasSize.x}px`, s = `${t.maxCanvasSize.y}px`;
  r.style.setProperty("--canvas-max-w", n), r.style.setProperty("--canvas-max-h", s), e.style.setProperty("max-width", n, "important"), e.style.setProperty("max-height", s, "important"), e.style.width = "", e.style.height = "", e.removeAttribute(_a);
}
var _a = "data-display-mode", Y1 = "responsive";
function Kn(e, t, i) {
  e.setAttribute(_a, Y1), e.style.setProperty("max-width", "none", "important"), e.style.setProperty("max-height", "none", "important"), e.style.setProperty("width", `${t}px`, "important"), e.style.setProperty("height", `${i}px`, "important");
}
var zi = ["versus", "single"];
function di() {
  return {
    displaySize: new y(320, 240),
    drawingBufferSize: new y(640, 480),
    maxCanvasSize: new y(ii.x, ii.y),
    targetFPS: 60,
    outputUpscaleFilter: "nearest",
    backend: "webgpu",
    audioVoices: 16,
    isCapturingPointerScroll: !1,
    isCapturingKeyboardScroll: !1,
    isWakeLockEnabled: !1,
    preferredOrientation: "any",
    keyboardLayout: "versus",
    isOverlayEnabled: !0,
    isOverlayVisibleAtStart: !1,
    isOverlayToggleHintVisible: !0,
    isOverlayToggleEnabled: !0,
    isOverlayToggleHitDebugVisible: !1,
    isOverlayPaletteEnabled: !1,
    isOverlayTimingChartEnabled: !1,
    isOverlayAudioMetersEnabled: !1
  };
}
function X1(e) {
  return new y(e.x, e.y);
}
var W1 = new y(0, 0), q1 = [
  {
    current: "isDetectingDroppedFrames",
    legacy: "detectDroppedFrames"
  },
  {
    current: "isOverlayEnabled",
    legacy: "overlayEnabled"
  },
  {
    current: "isOverlayVisibleAtStart",
    legacy: "overlayVisibleAtStart"
  },
  {
    current: "isOverlayToggleHintVisible",
    legacy: "overlayToggleHintVisible"
  },
  {
    current: "isOverlayToggleEnabled",
    legacy: "overlayToggleEnabled"
  },
  {
    current: "isOverlayPaletteEnabled",
    legacy: "overlayPaletteView"
  },
  {
    current: "isOverlayTimingChartEnabled",
    legacy: "overlayTimingChart"
  },
  {
    current: "isOverlayRendererDiagnosticsBarEnabled",
    legacy: "overlayRendererDiagnosticsBar"
  }
], Fa = {
  displaySize: "vector",
  drawingBufferSize: "vector",
  maxCanvasSize: "vector",
  responsiveDisplay: "record",
  outputUpscaleFilter: "value",
  targetFPS: "value",
  isDetectingDroppedFrames: "value",
  isCapturingPointerScroll: "value",
  isCapturingKeyboardScroll: "value",
  isWakeLockEnabled: "value",
  preferredOrientation: "value",
  keyboardLayout: "keyboardLayout",
  isSplashEnabled: "value",
  splashColorDark: "color",
  splashColorLight: "color",
  isFrameCaptureShortcutEnabled: "value",
  backend: "value",
  audioVoices: "value",
  isOverlayEnabled: "value",
  isOverlayVisibleAtStart: "value",
  isOverlayToggleHintVisible: "value",
  isOverlayToggleEnabled: "value",
  isOverlayToggleHitDebugVisible: "value",
  isOverlayPaletteEnabled: "value",
  overlayPaletteColumns: "value",
  overlayPaletteRowsVisible: "value",
  overlayStyle: "record",
  isOverlayTimingChartEnabled: "value",
  overlayTimingChartHeight: "value",
  overlayTimingChartStyle: "record",
  overlayTimingChartDiagnostics: "value",
  isOverlayRendererDiagnosticsBarEnabled: "value",
  isOverlayAudioMetersEnabled: "value",
  overlayAudioMeterHeight: "value",
  overlayAudioMeterStyle: "record"
}, K1 = Object.keys(Fa);
function j1(e) {
  return zi.includes(e) ? e : (console.warn(`[BT] ${Ho(e, zi)}`), zi[0]);
}
function Q1(e, t) {
  switch (e) {
    case "vector":
      return X1(t);
    case "color":
      return t.clone();
    case "record":
      return { ...t };
    case "keyboardLayout":
      return j1(t);
    default:
      return t;
  }
}
function Z1(e) {
  const t = {};
  for (const i of K1) {
    const r = Fa[i], n = e[i];
    n === null && r === "vector" ? t[i] = W1.clone() : n != null && (t[i] = Q1(r, n));
  }
  return t;
}
function J1(e) {
  const t = { ...e };
  for (const i of q1) {
    const r = t[i.current], n = e[i.legacy];
    r === void 0 && n !== void 0 && (t[i.current] = n);
  }
  return t;
}
var ed = [
  "isOverlayEnabled",
  "isOverlayVisibleAtStart",
  "isOverlayToggleHintVisible",
  "isOverlayToggleEnabled",
  "isOverlayPaletteEnabled",
  "backend"
];
function jn(e) {
  return {
    displaySize: e.displaySize,
    targetFPS: e.targetFPS,
    ...Object.fromEntries(ed.map((t) => [t, e[t]]))
  };
}
function Qn(e, t) {
  return e.keyboardLayout === "single" && t.isCapturingKeyboardScroll === void 0 && (e.isCapturingKeyboardScroll = !0), e;
}
function ka(e) {
  const t = di();
  if (e === void 0) return t;
  const i = J1(e), r = Z1(i), n = r.responsiveDisplay;
  if (n !== void 0) {
    const s = { displaySize: La(n) };
    return Qn({
      ...jn(t),
      ...s,
      ...r
    }, r);
  }
  return Qn({
    ...i.displaySize === void 0 ? t : jn(t),
    ...r
  }, r);
}
function La(e) {
  return new y(e.minWidth ?? 1, e.height);
}
function Ua(e) {
  return e.overlayTimingChartDiagnostics !== void 0 ? e.overlayTimingChartDiagnostics : e.isOverlayTimingChartEnabled === !0 ? "minimal" : !1;
}
function td(e) {
  return Ua(e) !== !1 || e.isOverlayRendererDiagnosticsBarEnabled === !0;
}
var Ut = new w();
function Na(e, t, i) {
  const { x: r, y: n, width: s, height: a } = t;
  e.drawBarFillOnTop(Ut.set(r, n, s, 1), i), e.drawBarFillOnTop(Ut.set(r, n + a - 1, s, 1), i), a > 2 && (e.drawBarFillOnTop(Ut.set(r, n + 1, 1, a - 2), i), e.drawBarFillOnTop(Ut.set(r + s - 1, n + 1, 1, a - 2), i));
}
var Nr = [
  "...........",
  "...........",
  "...##......",
  "..#..#..#..",
  "......##...",
  "...........",
  "..........."
], Vi = Nr[0].length, Ga = Nr.length, Zn = Nr.flatMap((e) => [...e].map((t) => t === "#" ? 1 : 0)), id = new w();
function rd(e) {
  return e + Math.floor((13 - Ga) / 2);
}
function nd(e, t, i, r = !1) {
  const n = n1(), s = rd(t), a = id, o = r ? 0 : 1;
  for (let l = 0; l < Ga; l++) {
    let h = 0;
    for (; h < Vi; ) {
      const c = l * Vi;
      if (Zn[c + h] !== o) {
        h++;
        continue;
      }
      const u = h;
      for (; h < Vi && Zn[c + h] === o; ) h++;
      a.set(n + u, s + l, h - u, 1), e.drawBarFillOnTop(a, i);
    }
  }
}
var z = {
  track: new w(),
  thumb: new w()
};
function sd(e, t, i, r) {
  return e < i.x || e >= r || t < i.y || t >= i.y + i.height;
}
function ad(e, t, i, r, n, s, a, o) {
  if (e < 0 || t < 0) return null;
  const l = r + n, h = Math.floor(e / l), c = Math.floor(t / l);
  if (h >= i || c >= s || e - h * l >= r || t - c * l >= r) return null;
  const u = (a + c) * i + h;
  return u < 0 || u >= o ? null : u;
}
function Jn(e, t, i, r, n, s = 0, a = 4) {
  const { cols: o, swatchSize: l, gap: h, visibleRows: c } = r;
  return o <= 0 || l <= 0 || n <= 0 || sd(e, t, i, i.x + i.width - a - 1) ? null : ad(e - (i.x + 7), t - (i.y + 3), o, l, h, c, s, n);
}
function Gr(e) {
  return Math.max(0, e.rows - e.visibleRows);
}
function Kt(e, t) {
  const i = Gr(t);
  return e <= 0 ? 0 : e >= i ? i : e;
}
function es(e, t, i) {
  return e >= i.x && e < i.x + i.width && t >= i.y && t < i.y + i.height;
}
function $i(e, t, i, r, n, s) {
  return _r(z.track, z.thumb, i, r, n, s) ? e >= z.track.x && e < z.track.x + z.track.width && t >= z.track.y && t < z.track.y + z.track.height : !1;
}
function od(e, t, i, r) {
  const n = Gr(i);
  if (n <= 0) return 0;
  _r(z.track, z.thumb, t, i, 0, r);
  const s = z.track.y, a = z.track.height, o = Ba(a, i), l = Math.max(1, a - o), h = (e - s - Math.floor(o / 2)) / l;
  return Kt(Math.round(h * n), i);
}
var ld = 1, hd = 7, cd = 4;
function ud(e, t, i, r, n) {
  const s = i.length * 6 + hd, a = 13;
  let o = t.x + Math.floor(t.width / 2) - Math.floor(s / 2), l = t.y - a - ld;
  return o < 0 && (o = 0), o + s > r && (o = Math.max(0, r - s)), l < 0 && (l = 0), l + a > n && (l = Math.max(0, n - a)), e.body.set(o, l, s, a), e.textPos.set(o + cd, l), e;
}
function dd(e, t, i, r) {
  e.drawBarFillOnTop(t.body, i), Na(e, t.body, r);
}
function fd(e, t, i, r, n) {
  if (r.length === 0) return;
  const s = mt(n);
  e.drawLabelOnTop(t, i.textPos, r, s);
}
async function pd(e) {
  const t = globalThis.navigator?.clipboard;
  if (!t?.writeText) throw new Error("Clipboard API unavailable");
  await t.writeText(String(e));
}
var gd = 8, md = 4, yd = 0.75, vd = class {
  #e;
  #r = {
    body: new w(),
    textPos: new y()
  };
  #n = new w();
  #t = null;
  #l = "idle";
  #s = -1;
  #o = 0;
  #a = "";
  #d = void 0;
  #f = void 0;
  #c = NaN;
  #i = 0;
  #u = 4;
  #h = null;
  #m = 0;
  #p = 0;
  #w = 0;
  constructor(e) {
    this.#e = e;
  }
  get scrollRowOffset() {
    return this.#i;
  }
  get scrollbarTrackWidth() {
    return this.#u;
  }
  syncScrollBounds(e) {
    this.#i = Kt(this.#i, e);
  }
  handleScroll(e, t, i, r) {
    if (t.paletteBand.height <= 0 || i.cols <= 0 || Gr(i) <= 0 || !e)
      return this.#h = null, !1;
    this.syncScrollBounds(i);
    let n = !1;
    for (let s = 0; s < 4; s++) {
      if (!e.isActive(s)) {
        this.#h === s && (this.#h = null);
        continue;
      }
      const a = e.getPos(s);
      e.isButtonPressed(20, s) && $i(a.x, a.y, t.paletteBand, i, this.#i, this.#u) && (this.#h = s, this.#m = a.y, this.#p = this.#i, n = !0);
    }
    return r ? this.#h = null : n = this.#y(e, t, i) || n, n = this.#v(e, t, i) || n, n;
  }
  tickCopyStatus(e) {
    const t = e >= this.#w ? e - this.#w : e;
    this.#w = e, this.#l !== "idle" && (this.#o -= t, this.#o <= 0 && (this.#l = "idle", this.#s = -1));
  }
  updateHover(e, t, i, r) {
    if (t.paletteBand.height <= 0 || i.cols <= 0) {
      this.#t = null;
      return;
    }
    if (!e) {
      this.#t = null;
      return;
    }
    let n = null;
    for (let s = 0; s < 4; s++) {
      if (!e.isActive(s)) continue;
      const a = e.getPos(s), o = Jn(a.x, a.y, t.paletteBand, i, r, this.#i, this.#u);
      if (o !== null) {
        n = o;
        break;
      }
    }
    this.#t = n;
  }
  handlePress(e, t, i, r, n) {
    if (i.paletteBand.height <= 0 || r.cols <= 0 || !e) return !1;
    this.tickCopyStatus(t);
    for (let s = 0; s < 4; s++) {
      if (!e.isButtonPressed(20, s)) continue;
      const a = e.getPos(s), o = Jn(a.x, a.y, i.paletteBand, r, n, this.#i, this.#u);
      if (o !== null)
        return (async () => {
          try {
            await pd(o), this.#T("copied", o);
          } catch {
            this.#T("failed", o);
          }
        })(), !0;
    }
    return !1;
  }
  drawTooltipChrome(e, t, i, r, n, s, a) {
    const o = this.#g(t, i, r, n);
    o !== null && dd(e, o, s, a);
  }
  drawTooltipLabel(e, t, i, r, n, s, a) {
    const o = this.#g(i, r, n, s);
    o !== null && fd(e, t, o, this.#a, a);
  }
  #v(e, t, i) {
    const r = e.getScrollDelta();
    if (r === 0) return !1;
    for (let n = 0; n < 4; n++) {
      if (!e.isActive(n)) continue;
      const s = e.getPos(n);
      if (!es(s.x, s.y, t.paletteBand)) continue;
      const a = Math.max(1, Math.trunc(Math.abs(r) / gd)), o = this.#i + (r > 0 ? a : -a);
      return this.#i = Kt(o, i), e.consumeScrollDelta(), !0;
    }
    return !1;
  }
  #y(e, t, i) {
    let r = !1;
    for (let n = 0; n < 4; n++) {
      if (!e.isButtonDown(20, n) || !e.isActive(n)) {
        this.#h === n && (this.#h = null);
        continue;
      }
      const s = e.getPos(n), a = es(s.x, s.y, t.paletteBand);
      if (!(!a && this.#h !== n)) {
        if ($i(s.x, s.y, t.paletteBand, i, this.#i, this.#u) && (r = !0), this.#h === n) {
          if ($i(s.x, s.y, t.paletteBand, i, this.#i, this.#u)) this.#i = od(s.y, t.paletteBand, i, this.#u);
          else {
            const o = s.y - this.#m, l = Math.trunc(o / md);
            this.#i = Kt(this.#p - l, i);
          }
          continue;
        }
        !a || this.#h !== null || (this.#h = n, this.#m = s.y, this.#p = this.#i);
      }
    }
    return r;
  }
  #g(e, t, i, r) {
    const n = this.#P();
    if (n.length === 0) return null;
    const s = this.#l === "idle" ? this.#t : this.#s;
    return s === null || s < 0 ? null : (Ra(this.#n, s, e.paletteBand, t, this.#i), ud(this.#r, this.#n, n, i, r));
  }
  #T(e, t) {
    this.#l = e, this.#s = t, this.#o = Math.ceil(yd * this.#e);
  }
  #P() {
    return this.#t === this.#d && this.#l === this.#f && this.#s === this.#c ? this.#a : (this.#d = this.#t, this.#f = this.#l, this.#c = this.#s, this.#l === "copied" ? this.#a = `Copied ${this.#s}` : this.#l === "failed" ? this.#a = "Copy failed" : this.#t !== null ? this.#a = String(this.#t) : this.#a = "", this.#a);
  }
};
var jt = 0.12, zr = 1e3, wd = class {
  #e = null;
  #r = null;
  #n;
  constructor(e) {
    this.#n = e;
  }
  get measuredFps() {
    return Math.round(this.#r ?? this.#n);
  }
  reset() {
    this.#e = null, this.#r = null;
  }
  sample() {
    const e = performance.now();
    if (this.#e === null) {
      this.#e = e, this.#r = this.#n;
      return;
    }
    const t = e - this.#e, i = t / zr;
    if (this.#e = e, t >= 1e3 || i <= 0) return;
    this.#r === null && (this.#r = this.#n);
    const r = 1 / i;
    this.#r += (r - this.#r) * jt;
  }
}, xd = class {
  #e = !1;
  #r = 0;
  #n = 0;
  #t = 0;
  #l = 0;
  #s = 0;
  #o = 0;
  #a = 0;
  #d = 0;
  #f = 0;
  #c = -1;
  #i = -1;
  #u = -1;
  #h = -1;
  #m = "";
  get frameMs() {
    return this.#r;
  }
  get updateMs() {
    return this.#n;
  }
  get renderMs() {
    return this.#t;
  }
  get updateSteps() {
    return this.#l;
  }
  get drawCalls() {
    return this.#s;
  }
  reset() {
    this.#e = !1, this.#r = 0, this.#n = 0, this.#t = 0;
  }
  sample(e) {
    const t = Math.max(0, e.frameMs), i = Math.max(0, e.updateMs), r = Math.max(0, e.renderMs);
    this.#e ? (this.#r += (t - this.#r) * jt, this.#n += (i - this.#n) * jt, this.#t += (r - this.#t) * jt) : (this.#r = t, this.#n = i, this.#t = r, this.#e = !0), this.#l = Math.max(0, Math.floor(e.updateSteps)), this.#s = Math.max(0, Math.floor(e.drawCalls)), this.#o = Math.max(0, Math.floor(e.primitiveOverflowCount)), this.#a = Math.max(0, Math.floor(e.spriteOverflowCount)), this.#d = Math.max(0, Math.floor(e.primitiveSubmittedVertices)), this.#f = Math.max(0, Math.floor(e.spriteSubmittedVertices));
  }
  formatRendererDiagnosticsLabel() {
    if (this.#d === this.#c && this.#o === this.#i && this.#f === this.#u && this.#a === this.#h) return this.#m;
    this.#c = this.#d, this.#i = this.#o, this.#u = this.#f, this.#h = this.#a;
    const e = this.#p(this.#d, this.#o), t = this.#p(this.#f, this.#a);
    return this.#m = `Prim ${e}|Spr ${t}`, this.#m;
  }
  #p(e, t) {
    return `${ce(String(e), 5)}v ov ${ce(String(t), 3)}`;
  }
};
function Sd(e, t) {
  const { barIndex: i, textIndex: r, gapIndex: n } = kr(e), s = t ?? {}, a = s.warningPaletteIndex ?? 3;
  return {
    updateBarIndex: s.updateBarPaletteIndex ?? i,
    renderBarIndex: s.renderBarPaletteIndex ?? r,
    warningBarIndex: a,
    errorBarIndex: s.errorPaletteIndex ?? 4,
    tagBarIndex: s.tagPaletteIndex ?? 5,
    gridBarIndex: s.gridPaletteIndex ?? n,
    overflowBarIndex: s.overflowPaletteIndex ?? a
  };
}
var ri = Lr, bd = Lr;
function Td(e, t, i = 16) {
  if (t.height <= 0 || e <= 0 || i <= 0) return null;
  const r = fi(t), n = ri(e, t.height, i);
  return n <= 0 ? null : Math.max(t.y, r - n + 1);
}
function Ed(e, t, i = 16) {
  if (t.height <= 0 || e <= 0 || i <= 0) return null;
  const r = fi(t), n = ri(e, t.height, i);
  if (n <= 0) return null;
  let s = Math.max(t.y, r - n + 1);
  return s === r - 1 && (s = r), s;
}
function fi(e) {
  return e.y + e.height - 1;
}
function Pd(e, t) {
  return e > t.y && e < t.y + t.height && e !== fi(t);
}
function Cd(e) {
  return zr / Math.max(1, e);
}
function Rd(e, t) {
  const i = Xn.length;
  for (let r = 0; r < i; r++) t[r] = Xn[r] ?? 0;
  return t[i] = Cd(e), i + 1;
}
function Bd(e) {
  return e >= 2 ? 2 : e >= 1 ? 1 : 0;
}
function Ad(e, t) {
  if (!Number.isFinite(e) || e <= 0 || !Number.isFinite(t) || t <= 0) return 0;
  const i = zr / t;
  if (i <= 0) return 0;
  const r = e / i;
  return r >= 1.5 ? 2 : r >= 1.1 ? 1 : 0;
}
function Id(e, t, i) {
  const r = Ad(e, t), n = Bd(i);
  return Math.max(r, n);
}
var Md = "Start", Od = 1e5;
function Dd() {
  return {
    groups: [],
    groupCount: 0
  };
}
function _d(e, t, i) {
  for (; e.groups.length <= t; ) e.groups.push({
    sampleIndex: 0,
    tags: []
  });
  const r = e.groups[t];
  return r.sampleIndex = i, r.tags.length = 0, r;
}
function Fd(e) {
  return e === void 0 || e.length === 0 ? "Untitled" : e;
}
function Vr(e, t, i) {
  if (i <= 0) return null;
  const r = e - Math.max(0, t - i);
  return r >= i ? null : r;
}
function za(e, t, i) {
  const r = Vr(t, e, i);
  return r === null || r <= -i;
}
function kd(e, t, i, r) {
  const n = Vr(i, r, t);
  return n === null ? null : e + n + 3;
}
function Ld(e, t, i, r) {
  const n = Vr(i, r, t);
  return n === null ? null : e + n;
}
function Va(e) {
  return e - 1;
}
function Ud(e, t) {
  return Va(e) + 9 + 9 * t;
}
function Nd(e, t, i, r) {
  if (e.length === 0)
    return r.groupCount = 0, r;
  let n = 0, s;
  for (const a of e)
    za(t, a.sampleIndex, i) || ((s === void 0 || s.sampleIndex !== a.sampleIndex) && (s = _d(r, n, a.sampleIndex), n++), s.tags.push(a));
  return r.groupCount = n, r;
}
function Gd(e, t) {
  const i = e - t;
  return String(Math.min(i, Od));
}
function zd(e, t, i) {
  let r = 0;
  for (let n = 0; n < e.length; n++) {
    const s = e[n];
    s === void 0 || za(t, s.sampleIndex, i) || (r !== n && (e[r] = s), r++);
  }
  e.length = r;
}
var Vd = class {
  #e;
  #r;
  #n;
  #t = 0;
  #l = 0;
  #s = 0;
  #o = /* @__PURE__ */ new Float32Array(0);
  #a = /* @__PURE__ */ new Float32Array(0);
  #d = /* @__PURE__ */ new Uint8Array(0);
  #f = /* @__PURE__ */ new Uint8Array(0);
  #c = /* @__PURE__ */ new Uint32Array(0);
  #i = /* @__PURE__ */ new Uint32Array(0);
  #u = new w(0, 0, 1, 1);
  #h = new w(0, 0, 1, 1);
  #m = /* @__PURE__ */ new Float32Array(8);
  #p = [];
  #w = 0;
  #v = 0;
  #y = new y(0, 0);
  #g = Dd();
  constructor(e = !1, t = 60, i = !1) {
    this.#e = e, this.#r = t, this.#n = e ? i : !1;
  }
  get isEnabled() {
    return this.#e;
  }
  assignTag(e, t) {
    this.#t <= 0 || this.#p.push({
      label: Fd(e),
      tick: t,
      sampleIndex: this.#v
    });
  }
  reset(e, t = 0) {
    if (e <= 0) {
      this.#t = 0, this.#l = 0, this.#s = 0, this.#p.length = 0, this.#v = 0;
      return;
    }
    e !== this.#t && (this.#t = e, this.#l = 0, this.#s = 0, this.#v = 0, this.#o = new Float32Array(e), this.#a = new Float32Array(e), this.#d = new Uint8Array(e), this.#f = new Uint8Array(e), this.#c = new Uint32Array(e), this.#i = new Uint32Array(e), this.#w = t, this.#p.length = 0, this.assignTag(Md, t));
  }
  clear(e) {
    const t = this.#t;
    this.reset(0), this.reset(t, e);
  }
  sample(e) {
    if (!this.#e || this.#t <= 0) return;
    const t = this.#l;
    this.#o[t] = Math.max(0, e.updateMs), this.#a[t] = Math.max(0, e.renderMs), this.#d[t] = Id(e.frameMs, this.#r, e.droppedFrames), this.#n !== !1 && (this.#f[t] = e.primitiveOverflowCount + e.spriteOverflowCount > 0 ? 1 : 0, this.#n === "rich" && (this.#c[t] = Math.max(0, Math.floor(e.primitiveSubmittedVertices)), this.#i[t] = Math.max(0, Math.floor(e.spriteSubmittedVertices)))), this.#l = (this.#l + 1) % this.#t, this.#s = Math.min(this.#s + 1, this.#t), this.#v++, zd(this.#p, this.#v, this.#t);
  }
  draw(e, t, i, r, n) {
    !this.#e || t.width <= 0 || t.height <= 0 || (this.reset(t.width, n), this.#E(e, t, i), Nd(this.#p, this.#v, this.#t, this.#g), this.#P(e, t, i, this.#g), this.#s > 0 && this.#T(e, t, i), this.#R(e, t, i, r, this.#g));
  }
  #T(e, t, i) {
    const r = fi(t);
    for (let n = 0; n < this.#s; n++) {
      const s = this.#s < this.#t ? n : (this.#l + n) % this.#t, a = this.#o[s], o = this.#a[s];
      let l = this.#d[s];
      const h = this.#n !== !1 && this.#f[s] > 0;
      h && l < 1 && (l = 1);
      const c = t.x + n, u = this.#b(l, i);
      if (u === null)
        this.#S(e, c, o, t, i.renderBarIndex), this.#S(e, c, a, t, i.updateBarIndex);
      else {
        const d = ri(o, t.height, 16), p = ri(a, t.height, 16);
        this.#S(e, c, o, t, u), this.#S(e, c, a, t, u), d <= 0 && p <= 0 && this.#x(e, c, r, u);
      }
      if (h && this.#x(e, c, r, i.overflowBarIndex), this.#n === "rich") {
        const d = this.#c[s], p = this.#i[s], g = Math.max(1, Math.floor(t.height * A1));
        this.#C(e, c, d, t, g, i.updateBarIndex), this.#C(e, c, p, t, g, i.renderBarIndex);
      }
    }
  }
  #P(e, t, i, r) {
    for (let n = 0; n < r.groupCount; n++) {
      const s = Ld(t.x, t.width, r.groups[n].sampleIndex, this.#v);
      s !== null && (this.#h.set(s, t.y, 1, t.height), e.drawBarFill(this.#h, i.gridBarIndex));
    }
  }
  #R(e, t, i, r, n) {
    const s = mt(i.tagBarIndex);
    for (let a = 0; a < n.groupCount; a++) {
      const o = n.groups[a], l = kd(t.x, t.width, o.sampleIndex, this.#v);
      if (l === null) continue;
      const h = o.tags[0];
      h !== void 0 && (this.#y.x = l, this.#y.y = Va(t.y), e.drawLabelOnTop(r, this.#y, Gd(h.tick, this.#w), s));
      for (let c = 0; c < o.tags.length; c++) {
        const u = o.tags[c];
        u !== void 0 && (this.#y.x = l, this.#y.y = Ud(t.y, c), e.drawLabelOnTop(r, this.#y, u.label, s));
      }
    }
  }
  #E(e, t, i) {
    const r = Rd(this.#r, this.#m);
    let n = -1;
    for (let s = 0; s < r; s++) {
      const a = this.#m[s], o = Td(a, t, 16);
      o === null || !Pd(o, t) || o === n || (n = o, this.#h.set(t.x, o, t.width, 1), e.drawBarFill(this.#h, i.gridBarIndex));
    }
  }
  #b(e, t) {
    return e === 2 ? t.errorBarIndex : e === 1 ? t.warningBarIndex : null;
  }
  #x(e, t, i, r) {
    this.#u.set(t, i, 1, 1), e.drawBarFill(this.#u, r);
  }
  #S(e, t, i, r, n) {
    const s = Ed(i, r, 16);
    s !== null && (this.#u.set(t, s, 1, 1), e.drawBarFill(this.#u, n));
  }
  #C(e, t, i, r, n, s) {
    const a = bd(i, n, B1);
    if (a <= 0) return;
    const o = r.y + r.height - a;
    this.#u.set(t, o, 1, 1), e.drawBarFill(this.#u, s);
  }
}, $d = /* @__PURE__ */ new Uint8Array(0), Hd = Object.freeze({
  frameMs: 0,
  updateMs: 0,
  renderMs: 0,
  updateSteps: 0,
  drawCalls: 0,
  droppedFrames: 0,
  primitiveOverflowCount: 0,
  spriteOverflowCount: 0,
  primitiveSubmittedVertices: 0,
  spriteSubmittedVertices: 0
}), Yd = Object.freeze({
  levels: Object.freeze({
    main: 0,
    music: 0,
    sfx: 0
  }),
  activeVoices: 0,
  totalVoices: 0,
  voiceStealCount: 0,
  voiceDropCount: 0,
  preUnlockDropCount: 0
});
function Xd(e, t, i, r) {
  const n = new Vd(t, i, t ? r : !1);
  return t && n.reset(e.displayWidth, 0), n;
}
var Wd = class {
  #e;
  #r;
  #n;
  #t;
  #l;
  #s;
  #o = new xd();
  #a;
  #d;
  #f;
  #c = new C1();
  #i;
  #u;
  #h;
  #m;
  #p;
  #w;
  #v;
  #y;
  #g;
  #T;
  #P;
  #R = I1();
  #E = {
    barIndex: 1,
    textIndex: 2
  };
  #b = 1;
  #x = 2;
  #S = 1;
  #C;
  #B = -1;
  #A = -1;
  #I = -1;
  #M = -1;
  #O = "";
  #D = "";
  #_ = "";
  #F = "";
  #k = -1;
  #L = "";
  constructor(e, t, i, r) {
    const n = r.targetFPS, s = r.overlayStyle;
    this.#e = e, this.#n = i, this.#r = t, this.#l = n, this.#s = new wd(n);
    const a = kr(s);
    this.#b = a.barIndex, this.#x = a.textIndex, this.#S = a.gapIndex, this.#t = `${i}|${e.displayWidth}x${e.displayHeight}`, this.#m = Sd(s, r.overlayTimingChartStyle), this.#u = r.overlayTimingChartHeight ?? 22, this.#i = Xd(e, r.isOverlayTimingChartEnabled === !0, n, Ua(r)), this.#h = r.isOverlayRendererDiagnosticsBarEnabled === !0, this.#v = S1(s, r.overlayAudioMeterStyle), this.#w = r.overlayAudioMeterHeight ?? Fr, this.#p = new E1(r.isOverlayAudioMetersEnabled === !0), this.#y = new v1(r.isOverlayPaletteEnabled === !0), this.#g = new vd(n), this.#T = r.overlayPaletteColumns, this.#P = r.overlayPaletteRowsVisible, this.#a = new R1(r.isOverlayVisibleAtStart === !0, r.isOverlayToggleEnabled !== !1), this.#d = r.isOverlayToggleHintVisible !== !1, this.#f = r.isOverlayToggleHitDebugVisible === !0;
  }
  get isBodyVisible() {
    return this.#a.isBodyVisible;
  }
  get isTrackingPaletteUsage() {
    return this.#y.isEnabled && this.#a.isBodyVisible;
  }
  setLayout(e, t) {
    this.#e = e, this.#t = `${this.#n}|${e.displayWidth}x${e.displayHeight}`, this.#i.isEnabled && this.#i.reset(e.displayWidth, t);
  }
  assignTag(e, t) {
    this.#i.isEnabled && this.#i.assignTag(e, t);
  }
  handleFrameInput(e, t, i, r, n) {
    let s = !1, a = !1;
    if (this.#y.isEnabled && this.#a.isBodyVisible) {
      const o = r?.(), { layoutConfig: l, plan: h } = this.#U(o?.length ?? 0, n), c = l.paletteGrid, u = n?.size ?? 256;
      c !== void 0 && h.paletteBand.height > 0 && (this.#g.syncScrollBounds(c), a = this.#N(e, h.paletteBand), s = this.#g.handlePress(e, i, h, c, u), s = this.#g.handleScroll(e, h, c, s) || s);
    }
    e?.setIsScrollCaptureForced(a), this.#a.handleInput(e, t, this.#e.toggleRect, s);
  }
  updateAndRender(e, t, i, r, n, s, a, o, l = $d, h, c = !1) {
    this.#c.resetDrawnRows(), c ? (this.#s.reset(), this.#o.reset(), this.#o.sample(Hd), this.#i.clear(n)) : (this.#G(a), this.#s.sample()), this.#z(c && h ? {
      ...Yd,
      totalVoices: h.totalVoices
    } : h);
    const u = this.#a.isBodyVisible;
    if (!u && !this.#d && !this.#f) return;
    const d = u ? s?.() : void 0, { layoutConfig: p, plan: g } = this.#U(d?.length ?? 0, o);
    this.#H(e, () => {
      this.#X(e, t, g, p, u, d, o, l, i, n);
    });
  }
  drawnCustomRows() {
    return this.#c.drawnRows();
  }
  #N(e, t) {
    if (!e || t.height <= 0) return !1;
    for (let i = 0; i < 4; i++) if (e.isSlotInRect(i, t)) return !0;
    return !1;
  }
  #G(e) {
    e && (this.#o.sample(e), this.#i.sample(e));
  }
  #z(e) {
    e && this.#p.sample(e);
  }
  #V(e, t) {
    const i = this.#y.isEnabled, r = t?.size ?? 256, n = i ? c1(this.#e.displayWidth, void 0, r, void 0, this.#T, this.#P) : void 0;
    return {
      ...L1(this.#e.displayWidth, this.#e.displayHeight, this.#e.lineHeight, e),
      isOverlayPaletteEnabled: i,
      isOverlayTimingChartEnabled: this.#i.isEnabled,
      timingChartHeight: this.#u,
      isOverlayRendererDiagnosticsBarEnabled: this.#h,
      isOverlayAudioMetersEnabled: this.#p.isEnabled,
      audioMeterHeight: this.#w,
      ...n === void 0 ? {} : { paletteGrid: n }
    };
  }
  #$(e, t) {
    const i = this.#V(e, t);
    return {
      layoutConfig: i,
      plan: k1(i, this.#R, this.#t, this.#e.toggleRect)
    };
  }
  #U(e, t) {
    const i = t?.size ?? 256;
    if (this.#C !== void 0 && this.#B === e && this.#A === i) return this.#C;
    const r = this.#$(e, t);
    return this.#B = e, this.#A = i, this.#C = r, r;
  }
  #H(e, t) {
    const i = e.getCameraOffset();
    e.resetCamera();
    try {
      t();
    } finally {
      e.setCameraOffset(i);
    }
  }
  #Y() {
    const e = this.#s.measuredFps, t = this.#o.drawCalls;
    if (e !== this.#I || t !== this.#M) {
      this.#I = e, this.#M = t;
      const a = ce(String(e), 3);
      this.#O = `Present ${a} FPS|Target ${this.#l} FPS|Draw Calls ${t}`;
    }
    const i = this.#o.frameMs.toFixed(1), r = this.#o.updateMs.toFixed(1), n = this.#o.renderMs.toFixed(1), s = this.#o.updateSteps;
    if (i !== this.#D || r !== this.#_ || n !== this.#F || s !== this.#k) {
      this.#D = i, this.#_ = r, this.#F = n, this.#k = s;
      const a = ce(i, 4), o = ce(r, 4), l = ce(n, 4), h = ce(s > 1 ? `x${s}` : "", 2);
      this.#L = `Frame ${a}ms|update() ${o}ms${h}|render() ${l}ms`;
    }
  }
  #X(e, t, i, r, n, s, a, o, l, h) {
    this.#E.barIndex = this.#b, this.#E.textIndex = this.#x;
    const c = r.paletteGrid ?? a1;
    if (n) {
      this.#Y();
      const u = this.#h ? this.#o.formatRendererDiagnosticsLabel() : "";
      this.#c.drawTopBars(e, i, this.#b), this.#i.draw(e, i.timingChart, this.#m, t, h), this.#p.draw(e, i.audioMeterBar, this.#v, t), s !== void 0 && s.length > 0 && this.#c.drawCustomRowFills(e, i, s, this.#E), this.#c.drawPaletteBandFill(e, i, this.#b), this.#y.draw(e, i.paletteBand, a ?? null, c, o, this.#x, this.#g.scrollRowOffset, this.#g.scrollbarTrackWidth, this.#x);
      const d = a?.size ?? 256;
      this.#g.tickCopyStatus(h), this.#g.updateHover(l, i, c, d), this.#c.drawRowGaps(e, i, this.#S), this.#c.drawClusterSeparators(e, i, this.#S), this.#c.drawHintBarFill(e, i, this.#b), s !== void 0 && s.length > 0 && this.#c.drawCustomRowLabels(e, t, i, s, this.#E), this.#c.drawTopLabels(e, t, i, this.#E, this.#S, this.#r, this.#t, this.#O, this.#L, u);
    }
    this.#W(e, i, n), n && (this.#g.drawTooltipChrome(e, i, c, this.#e.displayWidth, this.#e.displayHeight, this.#b, this.#x), this.#g.drawTooltipLabel(e, t, i, c, this.#e.displayWidth, this.#e.displayHeight, this.#x));
  }
  #W(e, t, i) {
    (i || this.#d) && nd(e, t.hintBar.y, this.#x, i), this.#f && Na(e, this.#e.toggleRect, this.#x);
  }
}, qd = [
  "overlayTimingChartHeight",
  "overlayAudioMeterHeight",
  "overlayPaletteColumns"
], Kd = [
  "overlayStyle",
  "overlayTimingChartStyle",
  "overlayAudioMeterStyle"
];
function jd(e) {
  if (e.isOverlayEnabled === !1) return null;
  for (const t of qd) {
    const i = e[t];
    if (i != null && !(Number.isInteger(i) && i >= 1)) return dn(t, i, "a whole number of at least 1");
  }
  for (const t of Kd) {
    const i = e[t];
    for (const [r, n] of Object.entries(i ?? {})) if (n != null && !(Number.isInteger(n) && n >= 0 && n < 256)) return dn(`${t}.${r}`, n, "a palette index from 0 to 255");
  }
  return null;
}
var Qd = class {
  engine;
  pendingOverlayTogglePress = !1;
  constructor(e) {
    this.engine = e;
  }
  update() {
    this.engine.responsive.applyPending();
    const e = performance.now();
    this.commitPendingCameraReset(), this.engine.updating = !0;
    try {
      this.engine.demo?.update();
    } finally {
      this.engine.updating = !1;
    }
    this.engine.pendingUpdateMs += Math.max(0, performance.now() - e), this.engine.pendingUpdateSteps++, this.engine.palette && this.engine.paletteEffects.activeCount > 0 && this.engine.paletteEffects.update(this.engine.palette);
    const t = this.engine.loop?.getTicks() ?? 0;
    this.engine.keyboard?.isKeyPressed("Backquote", void 0, t) && (this.pendingOverlayTogglePress = !0), !this.engine.capture.isFrameCaptureShortcutInFlight && this.engine.capture.isShiftF9ShortcutPressed(t) && this.engine.capture.captureFrameViaShortcut(), this.engine.inputTrace.isRecording && this.engine.inputTrace.record("update", t, this.engine.pointer, this.engine.keyboard, this.engine.gamepad), this.engine.keyboard?.endUpdate(), this.engine.gamepad?.endUpdate(t), this.engine.pointer?.endUpdate();
  }
  render() {
    this.engine.responsive.applyPending();
    const e = performance.now();
    let t = 0;
    if (this.engine.renderer) {
      this.beginRenderFrame(), this.engine.renderer.beginFrame(), this.engine.renderer.setCameraOffset(this.engine.lastCameraOffset);
      const i = performance.now();
      this.engine.demo?.render(), t = Math.max(0, performance.now() - i), this.engine.inputTrace.isRecording && this.engine.inputTrace.record("render", this.engine.loop?.getTicks() ?? 0, this.engine.pointer, this.engine.keyboard, this.engine.gamepad), this.engine.isSeekParked && this.engine.diagnostics.captureAudioDiagnostics(), this.engine.overlay && this.engine.systemFont && this.engine.overlay.updateAndRender(this.engine.renderer, this.engine.systemFont, this.engine.pointer, this.engine.keyboard, this.engine.loop?.getTicks() ?? 0, this.getDemoOverlayRows, this.engine.diagnostics.overlayTiming, this.engine.palette, this.engine.draw.framePaletteUsageMask, this.engine.diagnostics.audioSnapshot, this.engine.isSeekParked), this.engine.diagnostics.captureRendererDiagnostics(), this.engine.diagnostics.captureAudioDiagnostics(), this.engine.renderer.endFrame(this.consumeFrameDeltaMs());
    }
    this.engine.pointer?.endFrame(), this.engine.gamepad?.endFrame(), this.engine.diagnostics.commitFrame(e, t), this.engine.pendingUpdateMs = 0, this.engine.pendingUpdateSteps = 0, this.engine.pendingDrawCalls = 0;
  }
  getTickClockMs() {
    return this.engine.getTicks() * this.engine.updateIntervalMs;
  }
  consumeFrameDeltaMs() {
    const e = this.getTickClockMs(), t = Math.max(0, e - this.engine.lastRenderClockMs);
    return this.engine.lastRenderClockMs = e, t;
  }
  commitPendingCameraReset() {
    this.engine.pendingCameraReset && (this.engine.pendingCameraReset = !1, this.engine.lastCameraOffset = y.zero());
  }
  getDemoOverlayRows = () => this.engine.demo?.overlayRows?.();
  beginRenderFrame() {
    this.engine.isDevGuardActive = Ve(), this.engine.overlay && this.engine.overlay.handleFrameInput(this.engine.pointer, this.pendingOverlayTogglePress, this.engine.loop?.getTicks() ?? 0, this.getDemoOverlayRows, this.engine.palette), this.pendingOverlayTogglePress = !1, this.engine.draw.isTrackingFramePaletteUsage() && hc(this.engine.draw.framePaletteUsageMask);
  }
}, mr = [
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  32,
  32,
  32,
  32,
  32,
  0,
  32,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  80,
  80,
  80,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  80,
  248,
  80,
  248,
  80,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  32,
  112,
  168,
  160,
  112,
  40,
  168,
  112,
  32,
  0,
  0,
  0,
  0,
  0,
  0,
  104,
  168,
  208,
  32,
  88,
  168,
  176,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  96,
  144,
  128,
  64,
  168,
  144,
  72,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  32,
  32,
  32,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  16,
  32,
  32,
  64,
  64,
  64,
  32,
  32,
  16,
  0,
  0,
  0,
  0,
  0,
  64,
  32,
  32,
  16,
  16,
  16,
  32,
  32,
  64,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  136,
  80,
  32,
  80,
  136,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  32,
  32,
  248,
  32,
  32,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  96,
  96,
  32,
  64,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  248,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  96,
  96,
  0,
  0,
  0,
  0,
  0,
  0,
  8,
  8,
  16,
  16,
  32,
  32,
  64,
  64,
  128,
  128,
  0,
  0,
  0,
  0,
  0,
  112,
  136,
  152,
  168,
  200,
  136,
  112,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  32,
  96,
  32,
  32,
  32,
  32,
  112,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  112,
  136,
  8,
  16,
  32,
  64,
  248,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  112,
  136,
  8,
  48,
  8,
  136,
  112,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  16,
  48,
  80,
  144,
  248,
  16,
  16,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  248,
  128,
  240,
  8,
  8,
  136,
  112,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  112,
  128,
  240,
  136,
  136,
  136,
  112,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  248,
  8,
  8,
  16,
  32,
  32,
  32,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  112,
  136,
  136,
  112,
  136,
  136,
  112,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  112,
  136,
  136,
  136,
  120,
  8,
  112,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  96,
  96,
  0,
  96,
  96,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  96,
  96,
  0,
  96,
  96,
  32,
  64,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  16,
  32,
  64,
  32,
  16,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  248,
  0,
  248,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  64,
  32,
  16,
  32,
  64,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  112,
  136,
  8,
  16,
  32,
  0,
  32,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  112,
  136,
  184,
  168,
  184,
  128,
  120,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  112,
  136,
  136,
  248,
  136,
  136,
  136,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  240,
  136,
  136,
  240,
  136,
  136,
  240,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  112,
  136,
  128,
  128,
  128,
  136,
  112,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  240,
  136,
  136,
  136,
  136,
  136,
  240,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  248,
  128,
  128,
  240,
  128,
  128,
  248,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  248,
  128,
  128,
  240,
  128,
  128,
  128,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  112,
  136,
  128,
  152,
  136,
  136,
  112,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  136,
  136,
  136,
  248,
  136,
  136,
  136,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  112,
  32,
  32,
  32,
  32,
  32,
  112,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  8,
  8,
  8,
  8,
  136,
  136,
  112,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  136,
  144,
  160,
  192,
  160,
  144,
  136,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  128,
  128,
  128,
  128,
  128,
  128,
  248,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  136,
  216,
  168,
  136,
  136,
  136,
  136,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  136,
  136,
  200,
  168,
  152,
  136,
  136,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  112,
  136,
  136,
  136,
  136,
  136,
  112,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  240,
  136,
  136,
  240,
  128,
  128,
  128,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  112,
  136,
  136,
  136,
  136,
  136,
  112,
  16,
  8,
  0,
  0,
  0,
  0,
  0,
  240,
  136,
  136,
  240,
  136,
  136,
  136,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  112,
  136,
  128,
  112,
  8,
  136,
  112,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  248,
  32,
  32,
  32,
  32,
  32,
  32,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  136,
  136,
  136,
  136,
  136,
  136,
  112,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  136,
  136,
  136,
  80,
  80,
  32,
  32,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  136,
  136,
  136,
  136,
  168,
  216,
  136,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  136,
  136,
  80,
  32,
  80,
  136,
  136,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  136,
  136,
  80,
  32,
  32,
  32,
  32,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  248,
  8,
  16,
  32,
  64,
  128,
  248,
  0,
  0,
  0,
  0,
  0,
  0,
  112,
  64,
  64,
  64,
  64,
  64,
  64,
  64,
  112,
  0,
  0,
  0,
  0,
  0,
  128,
  128,
  64,
  64,
  32,
  32,
  16,
  16,
  8,
  8,
  0,
  0,
  0,
  0,
  112,
  16,
  16,
  16,
  16,
  16,
  16,
  16,
  112,
  0,
  0,
  0,
  0,
  0,
  0,
  32,
  80,
  136,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  248,
  0,
  0,
  0,
  0,
  0,
  0,
  32,
  32,
  16,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  112,
  8,
  120,
  136,
  120,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  128,
  128,
  240,
  136,
  136,
  136,
  240,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  112,
  136,
  128,
  136,
  112,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  8,
  8,
  120,
  136,
  136,
  136,
  120,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  112,
  136,
  248,
  128,
  112,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  48,
  64,
  240,
  64,
  64,
  64,
  64,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  112,
  136,
  136,
  136,
  120,
  8,
  112,
  0,
  0,
  0,
  0,
  0,
  128,
  128,
  240,
  136,
  136,
  136,
  136,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  32,
  0,
  96,
  32,
  32,
  32,
  112,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  32,
  0,
  96,
  32,
  32,
  32,
  32,
  32,
  192,
  0,
  0,
  0,
  0,
  0,
  128,
  128,
  144,
  160,
  224,
  144,
  144,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  32,
  32,
  32,
  32,
  32,
  32,
  16,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  240,
  168,
  168,
  168,
  168,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  240,
  136,
  136,
  136,
  136,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  112,
  136,
  136,
  136,
  112,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  240,
  136,
  136,
  136,
  240,
  128,
  128,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  120,
  136,
  136,
  136,
  120,
  8,
  8,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  176,
  200,
  128,
  128,
  128,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  120,
  128,
  112,
  8,
  240,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  64,
  64,
  240,
  64,
  64,
  64,
  48,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  136,
  136,
  136,
  136,
  120,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  136,
  136,
  80,
  80,
  32,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  168,
  168,
  168,
  168,
  80,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  136,
  80,
  32,
  80,
  136,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  136,
  136,
  136,
  136,
  120,
  8,
  112,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  248,
  16,
  32,
  64,
  248,
  0,
  0,
  0,
  0,
  0,
  0,
  16,
  32,
  32,
  32,
  64,
  32,
  32,
  32,
  16,
  0,
  0,
  0,
  0,
  0,
  32,
  32,
  32,
  32,
  32,
  32,
  32,
  32,
  32,
  0,
  0,
  0,
  0,
  0,
  64,
  32,
  32,
  32,
  16,
  32,
  32,
  32,
  64,
  0,
  0,
  0,
  0,
  0,
  64,
  168,
  16,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  248,
  248,
  248,
  248,
  248,
  168,
  216,
  168,
  248,
  248,
  248,
  248,
  248,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  248,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  252,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  112,
  136,
  168,
  200,
  168,
  136,
  112,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  32,
  0,
  32,
  64,
  128,
  136,
  112,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  32,
  0,
  32,
  32,
  32,
  32,
  32,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  128,
  224,
  248,
  224,
  128,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  248,
  248,
  248,
  248,
  248,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  216,
  216,
  216,
  216,
  216,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  32,
  112,
  32,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  32,
  112,
  248,
  112,
  32,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  32,
  80,
  136,
  80,
  32,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  112,
  112,
  112,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  252,
  84,
  84,
  84,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  80,
  80,
  0,
  136,
  112,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  80,
  80,
  0,
  112,
  136,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  240,
  192,
  160,
  144,
  8,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  120,
  24,
  40,
  72,
  128,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  128,
  72,
  40,
  24,
  120,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  8,
  144,
  160,
  192,
  240,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  8,
  8,
  40,
  72,
  248,
  64,
  32,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  80,
  248,
  248,
  112,
  32,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  112,
  136,
  136,
  248,
  136,
  136,
  136,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  240,
  136,
  136,
  240,
  136,
  136,
  240,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  248,
  128,
  128,
  128,
  128,
  128,
  128,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  32,
  32,
  80,
  80,
  136,
  136,
  248,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  248,
  128,
  128,
  240,
  128,
  128,
  248,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  248,
  8,
  16,
  32,
  64,
  128,
  248,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  136,
  136,
  136,
  248,
  136,
  136,
  136,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  112,
  136,
  136,
  168,
  136,
  136,
  112,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  112,
  32,
  32,
  32,
  32,
  32,
  112,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  136,
  144,
  160,
  192,
  160,
  144,
  136,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  32,
  32,
  80,
  80,
  136,
  136,
  136,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  136,
  216,
  168,
  136,
  136,
  136,
  136,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  136,
  136,
  200,
  168,
  152,
  136,
  136,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  248,
  0,
  0,
  112,
  0,
  0,
  248,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  112,
  136,
  136,
  136,
  136,
  136,
  112,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  248,
  136,
  136,
  136,
  136,
  136,
  136,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  240,
  136,
  136,
  240,
  128,
  128,
  128,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  248,
  64,
  32,
  16,
  32,
  64,
  248,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  248,
  32,
  32,
  32,
  32,
  32,
  32,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  136,
  136,
  80,
  32,
  32,
  32,
  32,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  32,
  112,
  168,
  168,
  168,
  112,
  32,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  136,
  136,
  80,
  32,
  80,
  136,
  136,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  168,
  168,
  168,
  112,
  32,
  32,
  32,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  112,
  136,
  136,
  136,
  136,
  80,
  216,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  112,
  248,
  248,
  248,
  112,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  16,
  16,
  16,
  16,
  48,
  112,
  32,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  24,
  20,
  16,
  16,
  48,
  112,
  32,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  60,
  36,
  36,
  36,
  108,
  252,
  72,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  72,
  72,
  72,
  72,
  72,
  0,
  72,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  8,
  16,
  160,
  64,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  32,
  64,
  248,
  64,
  32,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  32,
  112,
  168,
  32,
  32,
  32,
  32,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  32,
  16,
  248,
  16,
  32,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  32,
  32,
  32,
  32,
  168,
  112,
  32,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  136,
  80,
  32,
  80,
  136,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  168,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  96,
  144,
  144,
  96,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  248,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  248,
  0,
  0,
  248,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  248,
  0,
  0,
  248,
  0,
  0,
  248,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  128,
  128,
  128,
  128,
  128,
  128,
  128,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  160,
  160,
  160,
  160,
  160,
  160,
  160,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  168,
  168,
  168,
  168,
  168,
  168,
  168,
  0,
  0,
  0,
  0
];
var $a = [
  65533,
  8211,
  8212,
  169,
  191,
  161,
  9654,
  9209,
  9208,
  8226,
  9679,
  9675,
  9632,
  8482,
  9786,
  9785,
  8598,
  8599,
  8600,
  8601,
  9166,
  9829,
  913,
  914,
  915,
  916,
  917,
  918,
  919,
  920,
  921,
  922,
  923,
  924,
  925,
  926,
  927,
  928,
  929,
  931,
  932,
  933,
  934,
  935,
  936,
  937,
  9210,
  9833,
  9834,
  9835,
  8252,
  10003,
  8592,
  8593,
  8594,
  8595,
  215,
  8230,
  176,
  57344,
  57345,
  57346,
  57347,
  57348,
  57349
], ni = 95 + $a.length, Ne = 16, Zd = Math.ceil(ni / Ne), $r = Ne * 6, Ha = Zd * 14;
function Jd(e, t, i, r) {
  for (let s = 0; s < 84; s++) {
    const a = Math.floor(s / 6), o = s % 6, l = mr[e + a];
    r[(i + a) * $r + (t + o)] = l >> 7 - o & 1;
  }
}
function ef() {
  const e = ni * 14;
  if (mr.length < e) throw new Error(`[SystemFont] SYSTEM_FONT_BITMAPS has ${mr.length} entries, expected at least ${e}.`);
  const t = new Uint8Array($r * Ha);
  for (let i = 0; i < ni; i++) {
    const r = i % Ne, n = Math.floor(i / Ne);
    Jd(i * 14, r * 6, n * 14, t);
  }
  return t;
}
function tf(e) {
  return e < 95 ? 32 + e : $a[e - 95];
}
function rf() {
  return new Map(Array.from({ length: ni }, (e, t) => {
    const i = t % Ne, r = Math.floor(t / Ne), n = {
      rect: new w(i * 6, r * 14, 6, 14),
      offsetX: 0,
      offsetY: 0,
      advance: 6
    };
    return [String.fromCharCode(tf(t)), n];
  }));
}
function nf() {
  const e = ef(), t = li.fromIndexedPixels($r, Ha, e), i = rf();
  return uo.createFromGlyphs(t, i, "System", 14, 14, 14);
}
var sf = class K {
  static MAX_STEPS = 8;
  static DROP_THRESHOLD_MULTIPLIER = 1.5;
  static BASELINE_WINDOW = 60;
  static SNAP_EPSILON_MS = 2;
  static BASELINE_WARMUP_SAMPLES = 8;
  isRunning = !1;
  haltedOnError = !1;
  ticks = 0;
  renderAlpha = 0;
  lastUpdateTime = 0;
  accumulator = 0;
  updateInterval;
  onUpdate;
  onRender;
  onFrameDrop;
  recentDeltas = new Array(K.BASELINE_WINDOW).fill(0);
  deltaHead = 0;
  deltaCount = 0;
  baselineMin = Number.POSITIVE_INFINITY;
  baselineMinIndex = -1;
  baselineMinValid = !1;
  boundTick;
  rafHandle = 0;
  constructor(t, i, r, n) {
    if (!Number.isFinite(t) || t <= 0) throw new Error(`GameLoop updateInterval must be a finite positive number, got: ${t}`);
    this.updateInterval = t, this.onUpdate = i, this.onRender = r, this.onFrameDrop = n ?? null, this.boundTick = (s) => this.tick(s);
  }
  start() {
    this.isRunning || (this.isRunning = !0, this.haltedOnError = !1, this.accumulator = 0, this.rafHandle = requestAnimationFrame(() => {
      this.rafHandle = requestAnimationFrame((t) => {
        this.lastUpdateTime = t, this.rafHandle = requestAnimationFrame(this.boundTick);
      });
    }));
  }
  stop() {
    this.isRunning = !1, this.haltedOnError = !1, cancelAnimationFrame(this.rafHandle);
  }
  isHaltedOnError() {
    return this.haltedOnError;
  }
  getTicks() {
    return this.ticks;
  }
  resetTicks() {
    this.ticks = 0;
  }
  setTicks(t) {
    this.ticks = t;
  }
  getRenderAlpha() {
    return this.renderAlpha;
  }
  step(t) {
    if (this.isRunning) throw new Error("GameLoop.step() needs the loop stopped; call stop() first");
    if (!Number.isSafeInteger(t) || t < 0) throw new Error(`GameLoop.step() steps must be a non-negative integer, got: ${t}`);
    for (let i = 0; i < t; i++)
      this.onUpdate(), this.ticks++;
    this.renderAlpha = 0, this.onRender();
  }
  tick(t) {
    if (!this.isRunning) return;
    const i = this.rafHandle, r = t - this.lastUpdateTime;
    this.lastUpdateTime = t, this.detectFrameDrop(r), this.accumulator += this.snapDeltaTime(r);
    const n = this.updateInterval * K.MAX_STEPS;
    this.accumulator > n && (this.accumulator = n);
    const s = Math.min(Math.floor(this.accumulator / this.updateInterval), K.MAX_STEPS);
    try {
      for (let a = 0; a < s; a++)
        this.onUpdate(), this.ticks++;
      this.accumulator -= s * this.updateInterval, this.renderAlpha = Number.isFinite(this.updateInterval) && this.updateInterval > 0 ? Math.min(Math.max(this.accumulator / this.updateInterval, 0), 1 - Number.EPSILON) : 0, this.onRender();
    } catch (a) {
      throw this.stop(), this.haltedOnError = !0, a;
    }
    this.isRunning && this.rafHandle === i && (this.rafHandle = requestAnimationFrame(this.boundTick));
  }
  snapDeltaTime(t) {
    const i = Math.round(t / this.updateInterval) * this.updateInterval;
    return Math.abs(t - i) <= K.SNAP_EPSILON_MS ? i : t;
  }
  detectFrameDrop(t) {
    if (!this.onFrameDrop || t <= 0 || t >= 1e3) return;
    const i = this.deltaHead, r = this.deltaCount >= K.BASELINE_WINDOW;
    if (this.recentDeltas[i] = t, this.deltaHead = (i + 1) % K.BASELINE_WINDOW, this.deltaCount < K.BASELINE_WINDOW && this.deltaCount++, this.deltaCount < K.BASELINE_WARMUP_SAMPLES) return;
    this.updateBaselineMin(t, i, r);
    const n = this.baselineMin;
    if (t <= n * K.DROP_THRESHOLD_MULTIPLIER) return;
    const s = Math.max(1, Math.round(t / n) - 1);
    this.onFrameDrop({
      droppedFrames: s,
      deltaTime: t,
      expectedInterval: n
    });
  }
  updateBaselineMin(t, i, r) {
    if (!this.baselineMinValid) {
      this.recomputeBaselineMin();
      return;
    }
    if (r && i === this.baselineMinIndex) {
      this.recomputeBaselineMin();
      return;
    }
    t <= this.baselineMin && (this.baselineMin = t, this.baselineMinIndex = i);
  }
  recomputeBaselineMin() {
    let t = Number.POSITIVE_INFINITY, i = -1;
    for (let r = 0; r < this.deltaCount; r++) {
      const n = this.recentDeltas[r] ?? Number.POSITIVE_INFINITY;
      n < t && (t = n, i = r);
    }
    this.baselineMin = t, this.baselineMinIndex = i, this.baselineMinValid = !0;
  }
}, Ya = class ie {
  attached = !1;
  held = !1;
  generation = 0;
  onChange = null;
  handleChange;
  constructor() {
    this.handleChange = () => {
      if (!this.attached || this.onChange === null) return;
      const t = ie.readType();
      t !== null && this.onChange(t);
    };
  }
  static get type() {
    return ie.readType();
  }
  static isSupported() {
    return typeof globalThis.screen < "u" && globalThis.screen.orientation != null;
  }
  static readType() {
    if (!ie.isSupported()) return null;
    try {
      const { type: t } = globalThis.screen.orientation;
      return typeof t == "string" ? t : null;
    } catch {
      return null;
    }
  }
  static unlockQuietly(t) {
    try {
      t.unlock();
    } catch {
    }
  }
  attach(t, i) {
    if (!ie.isSupported()) return;
    this.generation += 1;
    const r = this.generation;
    this.onChange = i, this.attached = !0, this.held = !1, globalThis.screen.orientation.addEventListener("change", this.handleChange), t !== "any" && this.lock(t, r);
  }
  detach() {
    if (this.generation += 1, this.attached = !1, this.onChange = null, !ie.isSupported()) {
      this.held = !1;
      return;
    }
    const t = globalThis.screen.orientation;
    t.removeEventListener("change", this.handleChange), this.held && (this.held = !1, ie.unlockQuietly(t));
  }
  async lock(t, i) {
    const r = globalThis.screen.orientation, n = r.lock;
    if (typeof n == "function")
      try {
        if (await n.call(r, t), i !== this.generation || !this.attached) {
          this.held || ie.unlockQuietly(r);
          return;
        }
        this.held = !0;
      } catch {
      }
  }
}, af = "seed", of = /^-?\d+$/u;
function lf(e) {
  if (e === null) return null;
  const t = e.trim(), i = of.test(t) ? Number(t) : NaN;
  return Number.isSafeInteger(i) ? i : (console.warn(`[BT] Ignoring ?seed=${e}: it must be a whole number.`), null);
}
function hf() {
  const e = typeof globalThis.location?.search == "string" ? globalThis.location.search : "";
  if (!e) return null;
  try {
    return lf(new URLSearchParams(e).get(af));
  } catch (t) {
    return console.warn("[BT] Failed to parse ?seed URL parameter:", t), null;
  }
}
var cf = class Xa {
  sentinel = null;
  isRequesting = !1;
  attached = !1;
  onVisibilityChange;
  onSentinelRelease;
  constructor() {
    this.onVisibilityChange = () => this.handleVisibilityChange(), this.onSentinelRelease = () => {
      this.sentinel = null;
    };
  }
  static isSupported() {
    return typeof globalThis.navigator < "u" && "wakeLock" in globalThis.navigator;
  }
  attach() {
    Xa.isSupported() && (typeof globalThis.document < "u" && globalThis.document.addEventListener("visibilitychange", this.onVisibilityChange), this.attached = !0, this.request());
  }
  detach() {
    if (this.attached = !1, typeof globalThis.document < "u" && globalThis.document.removeEventListener("visibilitychange", this.onVisibilityChange), this.sentinel) {
      const t = this.sentinel;
      t.removeEventListener("release", this.onSentinelRelease), t.release().catch(() => {
      }), this.sentinel = null;
    }
  }
  handleVisibilityChange() {
    globalThis.document.visibilityState === "visible" && this.sentinel === null && this.request();
  }
  async request() {
    if (!this.isRequesting) {
      this.isRequesting = !0;
      try {
        const t = await globalThis.navigator.wakeLock.request("screen");
        if (!this.attached) {
          t.release().catch(() => {
          });
          return;
        }
        this.sentinel = t, this.sentinel.addEventListener("release", this.onSentinelRelease);
      } catch (t) {
        console.warn("[BT] Failed to acquire wake lock:", t);
      } finally {
        this.isRequesting = !1;
      }
    }
  }
}, uf = "nooverlay";
function df(e) {
  return e.configureFlag ?? !e.urlForceOff;
}
function ff() {
  const e = typeof globalThis.location?.search == "string" ? globalThis.location.search : "";
  return e !== "" && new URLSearchParams(e).has(uf);
}
function Wa(e, t) {
  e.isOverlayEnabled = df({
    configureFlag: t?.isOverlayEnabled ?? t?.overlayEnabled,
    urlForceOff: ff()
  });
}
function Hr(e, t, i, r, n, s, a, o, l) {
  if (Math.abs(i - e) >= Math.abs(r - t)) return ts(e, t, i, r, n, a, s, o, l);
  if (!ts(t, e, r, i, s, o, n, a, l)) return !1;
  const h = l.y;
  return l.y = l.x, l.x = h, l.err = -l.err, !0;
}
function ts(e, t, i, r, n, s, a, o, l) {
  const h = Math.abs(i - e), c = Math.abs(r - t), u = e < i ? 1 : -1, d = t < r ? 1 : -1, p = u > 0 ? n - e : e - s, g = u > 0 ? s - e : e - n;
  let m = Math.max(p, 0), v = Math.min(g, h);
  const x = d > 0 ? a - t : t - o, b = d > 0 ? o - t : t - a;
  if (c === 0) {
    if (x > 0 || b < 0) return !1;
  } else
    x > 0 && (m = Math.max(m, Hi(2 * h, x, 2 * c - h, 2 * c))), Number.isFinite(b) && (v = Math.min(v, Hi(2 * h, b + 1, -h, 2 * c)));
  if (m > v) return !1;
  const E = c === 0 ? 0 : Hi(2 * c, m, h - 1, 2 * h);
  return l.x = e + u * m, l.y = t + d * E, l.err = pf(h, c, m, E), l.steps = v - m + 1, !0;
}
function Hi(e, t, i, r) {
  const n = e * t + i;
  if (Math.abs(n) <= Number.MAX_SAFE_INTEGER) return Math.floor(n / r);
  const s = BigInt(e) * BigInt(t) + BigInt(i), a = BigInt(r), o = s / a;
  return Number(s < 0n && s % a !== 0n ? o - 1n : o);
}
function pf(e, t, i, r) {
  const n = e - t - i * t + r * e;
  return Math.abs(n) <= Number.MAX_SAFE_INTEGER && Math.max(i * t, r * e) <= Number.MAX_SAFE_INTEGER ? n : Number(BigInt(e) - BigInt(t) - BigInt(i) * BigInt(t) + BigInt(r) * BigInt(e));
}
var Yi = 0, is = 1, Xi = 2, gf = [
  "captureFrame",
  "captureFrameAtDisplaySize",
  "captureFrameForShortcut"
], qa = "Can't save this frame - the renderer hasn't finished initializing yet.", mf = class {
  slots = [
    null,
    null,
    null
  ];
  output() {
    return this.request(Yi);
  }
  display() {
    return this.request(is);
  }
  shortcut() {
    return this.request(Xi);
  }
  rejectAll(e) {
    for (let t = Yi; t <= Xi; t++) this.take(t)?.reject(new Error(e));
  }
  rejectUninitialized() {
    this.rejectAll(qa);
  }
  settle(e, t) {
    const i = this.take(Yi);
    i && rs(e).then(i.resolve).catch(i.reject);
    const r = this.take(is), n = this.take(Xi);
    if (r || n) {
      const s = rs(t);
      for (const a of [r, n]) a && s.then(a.resolve).catch(a.reject);
    }
  }
  request(e) {
    const t = gf[e];
    return this.take(e)?.reject(/* @__PURE__ */ new Error(`A capture is already in progress. Wait for the first ${t}() to finish before requesting another.`)), new Promise((i, r) => {
      this.slots[e] = {
        resolve: i,
        reject: r
      };
    });
  }
  take(e) {
    const t = this.slots[e] ?? null;
    return this.slots[e] = null, t;
  }
};
function rs(e) {
  if (!e) return Promise.reject(/* @__PURE__ */ new Error(qa));
  if (typeof OffscreenCanvas < "u" && e instanceof OffscreenCanvas) return e.convertToBlob({ type: "image/png" }).catch((i) => {
    throw i instanceof Error ? i : new Error(String(i));
  });
  const t = e;
  return typeof t.toBlob != "function" ? Promise.reject(/* @__PURE__ */ new Error("Can't save this frame - your browser doesn't support canvas image export. Try Chrome or Edge.")) : new Promise((i, r) => {
    t.toBlob((n) => {
      n ? i(n) : r(/* @__PURE__ */ new Error("Can't save this frame - something went wrong exporting the canvas image. Try again on the next frame."));
    }, "image/png");
  });
}
var yf = class {
  displaySize;
  palette = null;
  clipScratch = new w();
  clippedLine = {
    x: 0,
    y: 0,
    err: 0,
    steps: 0
  };
  imageData = null;
  frameWordView = null;
  constructor(e) {
    this.displaySize = e;
  }
  get framePixels() {
    if (!this.imageData) throw new Error("SoftwareRaster.framePixels: renderer not initialized.");
    return this.imageData.data;
  }
  get wordView() {
    if (!this.frameWordView) throw new Error("SoftwareRaster.wordView: renderer not initialized.");
    return this.frameWordView;
  }
  attach(e) {
    this.imageData = e, this.frameWordView = new Uint32Array(e.data.buffer);
  }
  fillFrame(e, t, i, r) {
    const n = (r << 24 | i << 16 | t << 8 | e) >>> 0;
    this.wordView.fill(n);
  }
  replay(e) {
    switch (e.kind) {
      case "rectFill":
        this.rasterRectFill(e.x0, e.y0, e.width, e.height, e.paletteIndex, e.cameraX, e.cameraY);
        return;
      case "rect":
        this.rasterRect(e.x0, e.y0, e.width, e.height, e.paletteIndex, e.cameraX, e.cameraY);
        return;
      case "line":
        this.rasterLine(e.x0, e.y0, e.x1, e.y1, e.paletteIndex, e.cameraX, e.cameraY);
        return;
      case "sprite":
        this.rasterSprite(e);
        return;
      case "spriteStretched":
        this.rasterSpriteStretched(e);
        return;
      case "bitmapText":
        this.rasterBitmapText(e);
        return;
    }
  }
  rasterRectFill(e, t, i, r, n, s, a) {
    const o = this.resolveColor(n);
    if (!o || i <= 0 || r <= 0) return;
    const l = Math.max(0, e - s), h = Math.max(0, t - a), c = Math.min(this.displaySize.x, e - s + i), u = Math.min(this.displaySize.y, t - a + r), d = this.framePixels;
    for (let p = h; p < u; p++) for (let g = l; g < c; g++) this.writePixelUnchecked(d, g, p, o.r, o.g, o.b, o.a);
  }
  rasterRect(e, t, i, r, n, s, a) {
    if (i <= 0 || r <= 0) return;
    const o = e + i - 1, l = t + r - 1;
    this.rasterLine(e, t, o, t, n, s, a), this.rasterLine(e, l, o, l, n, s, a), !(r <= 2) && (this.rasterLine(e, t + 1, e, l - 1, n, s, a), this.rasterLine(o, t + 1, o, l - 1, n, s, a));
  }
  rasterLine(e, t, i, r, n, s, a) {
    const o = this.resolveColor(n);
    if (!o) return;
    const l = e - s, h = t - a, c = i - s, u = r - a, d = this.clippedLine;
    if (!Hr(l, h, c, u, 0, 0, this.displaySize.x - 1, this.displaySize.y - 1, d)) return;
    const p = Math.abs(c - l), g = Math.abs(u - h), m = l < c ? 1 : -1, v = h < u ? 1 : -1;
    let x = d.err, b = d.x, E = d.y;
    const C = this.framePixels;
    for (let I = 0; I < d.steps; I++) {
      this.writePixel(C, b, E, o.r, o.g, o.b, o.a);
      const _ = x * 2;
      _ > -g && (x -= g, b += m), _ < p && (x += p, E += v);
    }
  }
  rasterSprite(e) {
    const t = e.spriteSheet.getIndexedPixelsRef();
    if (e.orientation !== 0) {
      this.blitIndexedRectOriented(t, e);
      return;
    }
    this.blitIndexedRect(t, e.spriteSheet.width, e.spriteSheet.height, e.srcRect.x, e.srcRect.y, e.srcRect.width, e.srcRect.height, e.destPos.x - e.cameraX, e.destPos.y - e.cameraY, e.paletteOffset);
  }
  rasterBitmapText(e) {
    const t = e.spriteSheet.getIndexedPixelsRef(), i = e.spriteSheet.width, r = e.spriteSheet.height;
    for (let n = 0; n < e.glyphCount; n++) {
      const s = n * 6;
      this.blitIndexedRect(t, i, r, e.glyphData[s] ?? 0, e.glyphData[s + 1] ?? 0, e.glyphData[s + 2] ?? 0, e.glyphData[s + 3] ?? 0, e.pos.x + (e.glyphData[s + 4] ?? 0) - e.cameraX, e.pos.y + (e.glyphData[s + 5] ?? 0) - e.cameraY, e.paletteOffset);
    }
  }
  blitIndexedRect(e, t, i, r, n, s, a, o, l, h) {
    const c = this.clipScratch;
    if (!mn(r, n, s, a, t, i, c)) return;
    const u = c.x - r, d = c.y - n, p = this.framePixels;
    for (let g = 0; g < c.height; g++) for (let m = 0; m < c.width; m++) {
      const v = e[(c.y + g) * t + (c.x + m)] ?? 0, x = this.resolveTexel(v, h);
      x && this.writePixel(p, o + u + m, l + d + g, x.r, x.g, x.b, x.a);
    }
  }
  blitIndexedRectOriented(e, t) {
    const { srcRect: i, spriteSheet: r } = t, n = this.clipScratch;
    if (!mn(i.x, i.y, i.width, i.height, r.width, r.height, n)) return;
    const s = ee[t.orientation], a = (s.swap ? i.height : i.width) - 1, o = (s.swap ? i.width : i.height) - 1, l = t.destPos.x - t.cameraX, h = t.destPos.y - t.cameraY, c = r.width, u = this.framePixels;
    for (let d = n.y; d < n.y + n.height; d++) {
      const p = d - i.y;
      for (let g = n.x; g < n.x + n.width; g++) {
        const m = e[d * c + g] ?? 0, v = this.resolveTexel(m, t.paletteOffset);
        if (!v) continue;
        const x = g - i.x, b = s.swap ? p : x, E = s.swap ? x : p;
        this.writePixel(u, l + (s.flipX ? a - b : b), h + (s.flipY ? o - E : E), v.r, v.g, v.b, v.a);
      }
    }
  }
  rasterSpriteStretched(e) {
    const { spriteSheet: t } = e, i = t.getIndexedPixelsRef(), r = t.width, n = t.height, s = ee[e.orientation], a = s.swap ? e.srcH : e.srcW, o = s.swap ? e.srcW : e.srcH, l = e.destX - e.cameraX, h = e.destY - e.cameraY, c = Math.max(0, l), u = Math.max(0, h), d = Math.min(this.displaySize.x, l + e.destW), p = Math.min(this.displaySize.y, h + e.destH), g = this.framePixels;
    for (let m = u; m < p; m++) {
      const v = Gn(m - h, o, e.destH), x = s.flipY ? o - 1 - v : v;
      for (let b = c; b < d; b++) {
        const E = Gn(b - l, a, e.destW), C = s.flipX ? a - 1 - E : E, I = e.srcX + (s.swap ? x : C), _ = e.srcY + (s.swap ? C : x);
        if (I < 0 || _ < 0 || I >= r || _ >= n) continue;
        const M = i[_ * r + I] ?? 0, O = this.resolveTexel(M, e.paletteOffset);
        O && this.writePixelUnchecked(g, b, m, O.r, O.g, O.b, O.a);
      }
    }
  }
  writePixel(e, t, i, r, n, s, a) {
    if (t < 0 || i < 0 || t >= this.displaySize.x || i >= this.displaySize.y) return;
    const o = (i * this.displaySize.x + t) * 4;
    e[o] = r, e[o + 1] = n, e[o + 2] = s, e[o + 3] = a;
  }
  writePixelUnchecked(e, t, i, r, n, s, a) {
    const o = (i * this.displaySize.x + t) * 4;
    e[o] = r, e[o + 1] = n, e[o + 2] = s, e[o + 3] = a;
  }
  resolveColor(e) {
    if (!this.palette || e >= this.palette.size) return null;
    const t = this.palette.getRef(e);
    return t.a === 0 ? null : t;
  }
  resolveTexel(e, t) {
    return e === 0 ? null : this.resolveColor(e + t >>> 0);
  }
}, vf = class U {
  static EFFECTS_UNSUPPORTED_MESSAGE = "The software renderer doesn't support fullscreen effects. To use post-process effects, set backend to 'webgpu' in configure().";
  static QUAD_VERTEX_COUNT = 6;
  canvas;
  displaySize;
  outputSize;
  outputCtx = null;
  logicalCanvas = null;
  logicalCtx = null;
  palette = null;
  clearPaletteIndex = 0;
  cameraOffset = y.zero();
  clippedLine = {
    x: 0,
    y: 0,
    err: 0,
    steps: 0
  };
  commands = [];
  imageData = null;
  captures = new mf();
  raster;
  primitiveSubmittedVertices = 0;
  spriteSubmittedVertices = 0;
  frameDiagnostics = {
    primitiveOverflowCount: 0,
    spriteOverflowCount: 0,
    primitiveSubmittedVertices: 0,
    spriteSubmittedVertices: 0
  };
  constructor(t, i, r) {
    this.canvas = t, this.displaySize = i.clone(), this.outputSize = (r ?? i).clone(), this.raster = new yf(this.displaySize);
  }
  static estimateRectOutlineVertexCount(t) {
    if (t.width <= 0 || t.height <= 0) return 0;
    const i = t.y, r = t.y + t.height - 1;
    let n = U.QUAD_VERTEX_COUNT * 2;
    return r - i > 1 && (n += U.QUAD_VERTEX_COUNT * 2), n;
  }
  async init() {
    return this.destroy(), this.canvas.width = this.outputSize.x, this.canvas.height = this.outputSize.y, this.outputCtx = this.canvas.getContext("2d"), this.outputCtx ? (this.outputCtx.imageSmoothingEnabled = !1, this.logicalCanvas = this.createLogicalCanvas(), this.logicalCtx = this.logicalCanvas.getContext("2d"), this.logicalCtx ? (this.logicalCtx.imageSmoothingEnabled = !1, this.attachFrameBuffer(this.logicalCtx), !0) : !1) : (console.error(`[BT] ${bl}`), !1);
  }
  resize(t) {
    this.displaySize.copyFrom(t), this.outputSize.copyFrom(t), this.canvas.width = this.outputSize.x, this.canvas.height = this.outputSize.y, this.outputCtx && (this.outputCtx.imageSmoothingEnabled = !1), !(!this.logicalCanvas || !this.logicalCtx) && (this.logicalCanvas.width = this.displaySize.x, this.logicalCanvas.height = this.displaySize.y, this.logicalCtx.imageSmoothingEnabled = !1, this.attachFrameBuffer(this.logicalCtx));
  }
  destroy() {
    this.captures.rejectAll(Fs);
  }
  setPalette(t) {
    this.palette = t, this.raster.palette = t, this.clearPaletteIndex >= this.palette.size && (this.clearPaletteIndex = 0);
  }
  getPalette() {
    return this.palette?.clone() ?? null;
  }
  beginFrame() {
    if (!this.palette) throw new Error(j);
    this.commands.length = 0, this.primitiveSubmittedVertices = 0, this.spriteSubmittedVertices = 0;
  }
  setClearColor(t) {
    this.clearPaletteIndex = t;
  }
  endFrame() {
    if (!this.imageData) {
      this.commands.length = 0, this.captures.rejectUninitialized();
      return;
    }
    const t = this.resolveClearColor();
    this.raster.fillFrame(t.r, t.g, t.b, t.a);
    for (const i of this.commands) this.raster.replay(i);
    this.presentFrame(), this.captures.settle(this.canvas, this.logicalCanvas), this.commands.length = 0;
  }
  getFrameDiagnostics() {
    return this.frameDiagnostics.primitiveSubmittedVertices = this.primitiveSubmittedVertices, this.frameDiagnostics.spriteSubmittedVertices = this.spriteSubmittedVertices, this.frameDiagnostics;
  }
  drawRectFill(t, i) {
    this.queueRectFillXY(t.x, t.y, t.width, t.height, i);
  }
  drawBarFill(t, i) {
    this.drawRectFill(t, i);
  }
  drawBarFillOnTop(t, i) {
    this.drawBarFill(t, i);
  }
  drawPixel(t, i) {
    this.queueRectFillXY(t.x, t.y, 1, 1, i);
  }
  drawPixelXY(t, i, r) {
    this.queueRectFillXY(t, i, 1, 1, r);
  }
  drawLine(t, i, r) {
    this.commands.push({
      kind: "line",
      x0: t.x,
      y0: t.y,
      x1: i.x,
      y1: i.y,
      paletteIndex: r,
      cameraX: this.cameraOffset.x,
      cameraY: this.cameraOffset.y
    }), this.primitiveSubmittedVertices += this.estimateLineVertexCount(t.x, t.y, i.x, i.y);
  }
  drawRect(t, i) {
    this.commands.push({
      kind: "rect",
      x0: t.x,
      y0: t.y,
      width: t.width,
      height: t.height,
      paletteIndex: i,
      cameraX: this.cameraOffset.x,
      cameraY: this.cameraOffset.y
    }), this.primitiveSubmittedVertices += U.estimateRectOutlineVertexCount(t);
  }
  clearRect(t, i) {
    this.drawRectFill(t, i);
  }
  drawSprite(t, i, r, n = 0) {
    this.drawSpriteOriented(t, i, r, n, 0);
  }
  drawSpriteOriented(t, i, r, n, s) {
    this.commands.push({
      kind: "sprite",
      spriteSheet: t,
      srcRect: i.clone(),
      destPos: r.clone(),
      paletteOffset: n,
      orientation: s,
      cameraX: this.cameraOffset.x,
      cameraY: this.cameraOffset.y
    }), this.spriteSubmittedVertices += U.QUAD_VERTEX_COUNT;
  }
  drawSpriteStretched(t, i, r, n, s, a, o, l) {
    this.commands.push({
      kind: "spriteStretched",
      spriteSheet: t,
      srcX: i.x,
      srcY: i.y,
      srcW: i.width,
      srcH: i.height,
      destX: r,
      destY: n,
      destW: s,
      destH: a,
      paletteOffset: o,
      orientation: l,
      cameraX: this.cameraOffset.x,
      cameraY: this.cameraOffset.y
    }), this.spriteSubmittedVertices += U.QUAD_VERTEX_COUNT;
  }
  drawBitmapText(t, i, r, n = 0) {
    const s = new Int32Array(r.length * 6);
    let a = 0, o = 0;
    for (const l of r) {
      const h = t.getGlyph(l);
      if (h) {
        const c = a * 6;
        s[c] = h.rect.x, s[c + 1] = h.rect.y, s[c + 2] = h.rect.width, s[c + 3] = h.rect.height, s[c + 4] = o + h.offsetX, s[c + 5] = h.offsetY, a++, o += h.advance;
      }
    }
    this.commands.push({
      kind: "bitmapText",
      spriteSheet: t.getSpriteSheet(),
      glyphData: s,
      glyphCount: a,
      pos: i.clone(),
      paletteOffset: n,
      cameraX: this.cameraOffset.x,
      cameraY: this.cameraOffset.y
    }), this.spriteSubmittedVertices += a * U.QUAD_VERTEX_COUNT;
  }
  drawLabel(t, i, r, n = 0) {
    this.drawBitmapText(t, i, r, n);
  }
  drawLabelOnTop(t, i, r, n = 0) {
    this.drawLabel(t, i, r, n);
  }
  captureFrame() {
    return this.captures.output();
  }
  captureFrameAtDisplaySize() {
    return this.captures.display();
  }
  captureFrameForShortcut() {
    return this.captures.shortcut();
  }
  setCameraOffset(t) {
    this.cameraOffset = t.clone();
  }
  getCameraOffset() {
    return this.cameraOffset.clone();
  }
  resetCamera() {
    this.cameraOffset = y.zero();
  }
  addEffect(t) {
    throw new Error(U.EFFECTS_UNSUPPORTED_MESSAGE);
  }
  removeEffect(t) {
    throw new Error(U.EFFECTS_UNSUPPORTED_MESSAGE);
  }
  clearEffects() {
    throw new Error(U.EFFECTS_UNSUPPORTED_MESSAGE);
  }
  estimateLineVertexCount(t, i, r, n) {
    const s = t | 0, a = i | 0, o = r | 0, l = n | 0;
    if (a === l || s === o) return U.QUAD_VERTEX_COUNT;
    const h = this.cameraOffset, c = this.clippedLine;
    return Hr(s, a, o, l, h.x, h.y, h.x + this.displaySize.x - 1, h.y + this.displaySize.y - 1, c) ? c.steps * U.QUAD_VERTEX_COUNT : 0;
  }
  queueRectFillXY(t, i, r, n, s) {
    this.commands.push({
      kind: "rectFill",
      x0: t,
      y0: i,
      width: r,
      height: n,
      paletteIndex: s,
      cameraX: this.cameraOffset.x,
      cameraY: this.cameraOffset.y
    }), r > 0 && n > 0 && (this.primitiveSubmittedVertices += U.QUAD_VERTEX_COUNT);
  }
  attachFrameBuffer(t) {
    this.imageData = "createImageData" in t ? t.createImageData(this.displaySize.x, this.displaySize.y) : new ImageData(this.displaySize.x, this.displaySize.y), this.raster.attach(this.imageData);
  }
  createLogicalCanvas() {
    if (typeof OffscreenCanvas < "u") return new OffscreenCanvas(this.displaySize.x, this.displaySize.y);
    const t = document.createElement("canvas");
    return t.width = this.displaySize.x, t.height = this.displaySize.y, t;
  }
  resolveClearColor() {
    if (!this.palette) return R.black;
    try {
      return this.palette.get(this.clearPaletteIndex);
    } catch {
      return R.black;
    }
  }
  presentFrame() {
    !this.logicalCtx || !this.outputCtx || !this.imageData || !this.logicalCanvas || (this.logicalCtx.putImageData(this.imageData, 0, 0), this.outputCtx.clearRect(0, 0, this.outputSize.x, this.outputSize.y), this.outputCtx.drawImage(this.logicalCanvas, 0, 0, this.outputSize.x, this.outputSize.y));
  }
}, wf = 5e4, ns = 3, Wi = 12, si = class {
  device = null;
  pipeline = null;
  uniformBuffer = null;
  bindGroup = null;
  vertexBuffer = null;
  vertexArrayBuffer;
  vertexFloats;
  vertexIndices;
  vertexCount = 0;
  cameraOffset = y.zero();
  viewportWidth = Number.POSITIVE_INFINITY;
  viewportHeight = Number.POSITIVE_INFINITY;
  clippedLine = {
    x: 0,
    y: 0,
    err: 0,
    steps: 0
  };
  overflowCount = 0;
  tempRect = new w(0, 0, 0, 0);
  constructor() {
    this.vertexArrayBuffer = new ArrayBuffer(wf * Wi), this.vertexFloats = new Float32Array(this.vertexArrayBuffer), this.vertexIndices = new Uint32Array(this.vertexArrayBuffer);
  }
  async init(e, t, i, r) {
    this.device = e, this.viewportWidth = t.x, this.viewportHeight = t.y, await this.createPipeline(t, i, r);
  }
  resize(e) {
    this.viewportWidth = e.x, this.viewportHeight = e.y, this.device && this.uniformBuffer && this.device.queue.writeBuffer(this.uniformBuffer, 0, new Float32Array([e.x, e.y]));
  }
  setCameraOffset(e) {
    this.cameraOffset = e;
  }
  drawRectFill(e, t) {
    if (e.width <= 0 || e.height <= 0) return;
    const i = e.x, r = e.y, n = e.x + e.width, s = e.y + e.height;
    this.addQuad(i, r, n, s, t);
  }
  drawPixel(e, t) {
    this.tempRect.set(e.x, e.y, 1, 1), this.drawRectFill(this.tempRect, t);
  }
  drawPixelXY(e, t, i) {
    this.addQuad(e, t, e + 1, t + 1, i);
  }
  drawLine(e, t, i) {
    const r = e.x | 0, n = e.y | 0, s = t.x | 0, a = t.y | 0;
    if (n === a) {
      const o = Math.min(r, s), l = Math.max(r, s);
      this.tempRect.set(o, n, l - o + 1, 1), this.drawRectFill(this.tempRect, i);
      return;
    }
    if (r === s) {
      const o = Math.min(n, a), l = Math.max(n, a);
      this.tempRect.set(r, o, 1, l - o + 1), this.drawRectFill(this.tempRect, i);
      return;
    }
    this.drawLineBresenham(r, n, s, a, i);
  }
  drawRect(e, t) {
    if (e.width <= 0 || e.height <= 0) return;
    const i = e.x, r = e.y, n = e.x + e.width - 1, s = e.y + e.height - 1;
    this.tempRect.set(i, r, n - i + 1, 1), this.drawRectFill(this.tempRect, t), this.tempRect.set(i, s, n - i + 1, 1), this.drawRectFill(this.tempRect, t), s - r > 1 && (this.tempRect.set(i, r + 1, 1, s - r - 1), this.drawRectFill(this.tempRect, t)), s - r > 1 && (this.tempRect.set(n, r + 1, 1, s - r - 1), this.drawRectFill(this.tempRect, t));
  }
  clearRect(e, t) {
    this.drawRectFill(e, t);
  }
  encodePass(e) {
    this.vertexCount !== 0 && (this.upload(), this.encodeRange(e, 0, this.vertexCount));
  }
  upload() {
    this.vertexCount !== 0 && this.device.queue.writeBuffer(this.vertexBuffer, 0, this.vertexArrayBuffer, 0, this.vertexCount * Wi);
  }
  encodeRange(e, t, i) {
    i !== 0 && (e.setPipeline(this.pipeline), e.setBindGroup(0, this.bindGroup), e.setVertexBuffer(0, this.vertexBuffer), e.draw(i, 1, t, 0));
  }
  reset() {
    this.vertexCount = 0, this.overflowCount = 0;
  }
  getFrameOverflowCount() {
    return this.overflowCount;
  }
  getFrameSubmittedVertices() {
    return this.vertexCount;
  }
  async createPipeline(e, t, i) {
    const r = this.device;
    this.uniformBuffer?.destroy(), this.uniformBuffer = null, this.vertexBuffer?.destroy(), this.vertexBuffer = null, this.bindGroup = null, this.pipeline = null;
    const n = r.createShaderModule({
      label: "Primitive Shader",
      code: `
                struct Uniforms {
                    resolution: vec2<f32>,
                }

                struct Palette {
                    colors: array<vec4<f32>, 256>,
                }

                @group(0) @binding(0) var<uniform> uniforms: Uniforms;
                @group(0) @binding(1) var<uniform> palette: Palette;

                struct VertexInput {
                    @location(0) position: vec2<f32>,
                    @location(1) paletteIndex: u32,
                }

                struct VertexOutput {
                    @builtin(position) position: vec4<f32>,
                    // @interpolate(flat) prevents the GPU from blending u32 values
                    // between triangle vertices, which would corrupt palette lookups.
                    @location(0) @interpolate(flat) paletteIndex: u32,
                }

                @vertex
                fn vs_main(input: VertexInput) -> VertexOutput {
                    var output: VertexOutput;

                    let clipX = (input.position.x / uniforms.resolution.x) * 2.0 - 1.0;
                    let clipY = 1.0 - (input.position.y / uniforms.resolution.y) * 2.0;

                    output.position = vec4<f32>(clipX, clipY, 0.0, 1.0);
                    output.paletteIndex = input.paletteIndex;

                    return output;
                }

                @fragment
                fn fs_main(input: VertexOutput) -> @location(0) u32 {
                    let color = palette.colors[input.paletteIndex];
                    if (color.a == 0.0) { discard; }
                    return input.paletteIndex;
                }
            `
    });
    this.pipeline = r.createRenderPipeline({
      label: "Primitive Pipeline",
      layout: "auto",
      vertex: {
        module: n,
        entryPoint: "vs_main",
        buffers: [{
          arrayStride: Wi,
          attributes: [{
            shaderLocation: 0,
            offset: 0,
            format: "float32x2"
          }, {
            shaderLocation: 1,
            offset: 8,
            format: "uint32"
          }]
        }]
      },
      fragment: {
        module: n,
        entryPoint: "fs_main",
        targets: [{ format: i }]
      },
      primitive: {
        topology: "triangle-list",
        cullMode: "none"
      }
    }), this.uniformBuffer = r.createBuffer({
      label: "Primitive Uniform Buffer",
      size: 8,
      usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST
    }), r.queue.writeBuffer(this.uniformBuffer, 0, new Float32Array([e.x, e.y])), this.bindGroup = r.createBindGroup({
      label: "Primitive Bind Group",
      layout: this.pipeline.getBindGroupLayout(0),
      entries: [{
        binding: 0,
        resource: { buffer: this.uniformBuffer }
      }, {
        binding: 1,
        resource: { buffer: t }
      }]
    }), this.vertexBuffer = r.createBuffer({
      label: "Primitive Vertex Buffer",
      size: this.vertexArrayBuffer.byteLength,
      usage: GPUBufferUsage.VERTEX | GPUBufferUsage.COPY_DST
    });
  }
  drawLineBresenham(e, t, i, r, n) {
    const s = this.cameraOffset.x, a = this.cameraOffset.y, o = this.clippedLine;
    if (!Hr(e, t, i, r, s, a, s + this.viewportWidth - 1, a + this.viewportHeight - 1, o)) return;
    const l = Math.abs(i - e), h = Math.abs(r - t), c = e < i ? 1 : -1, u = t < r ? 1 : -1;
    let d = o.err, p = o.x, g = o.y;
    for (let m = 0; m < o.steps && this.addQuad(p, g, p + 1, g + 1, n); m++) {
      const v = 2 * d;
      v > -h && (d -= h, p += c), v < l && (d += l, g += u);
    }
  }
  addQuad(e, t, i, r, n) {
    return this.vertexCount * ns + 18 > this.vertexFloats.length ? (this.overflowCount === 0 && console.warn("[PrimitivePipeline] Primitive buffer capacity exceeded for this frame, quad dropped"), this.overflowCount++, !1) : (this.writeVertex(e, t, n), this.writeVertex(i, t, n), this.writeVertex(e, r, n), this.writeVertex(i, t, n), this.writeVertex(i, r, n), this.writeVertex(e, r, n), !0);
  }
  writeVertex(e, t, i) {
    const r = this.vertexCount * ns;
    this.vertexFloats[r] = e - this.cameraOffset.x, this.vertexFloats[r + 1] = t - this.cameraOffset.y, this.vertexIndices[r + 2] = i, this.vertexCount++;
  }
}, xf = 5e4, ss = 5, qi = 20, yr = class {
  device = null;
  pipeline = null;
  uniformBuffer = null;
  paletteBuffer = null;
  sharedBindGroup = null;
  vertexBuffer = null;
  vertexArrayBuffer;
  vertexFloats;
  vertexUints;
  vertexCount = 0;
  cameraOffset = y.zero();
  currentTexture = null;
  currentBindGroup = null;
  textureBindGroups = /* @__PURE__ */ new WeakMap();
  batches = [];
  batchEntryPool = [];
  totalVertices = 0;
  overflowCount = 0;
  tempVec = new y(0, 0);
  tempSize = new y(0, 0);
  tempUV = {
    u0: 0,
    v0: 0,
    u1: 0,
    v1: 0
  };
  tempPos = new y(0, 0);
  stretchUV = /* @__PURE__ */ new Float64Array(8);
  constructor() {
    this.vertexArrayBuffer = new ArrayBuffer(xf * qi), this.vertexFloats = new Float32Array(this.vertexArrayBuffer), this.vertexUints = new Uint32Array(this.vertexArrayBuffer);
  }
  async init(e, t, i, r) {
    this.device = e, this.paletteBuffer = i, await this.createPipeline(t, r);
  }
  resize(e) {
    this.device && this.uniformBuffer && this.device.queue.writeBuffer(this.uniformBuffer, 0, new Float32Array([e.x, e.y]));
  }
  setCameraOffset(e) {
    this.cameraOffset = e;
  }
  drawSprite(e, t, i, r = 0) {
    const n = e.getTexture(this.device), s = e.getUVsTo(t, this.tempUV);
    this.tempSize.set(t.width, t.height), this.drawTexturedQuad(n, i, this.tempSize, s.u0, s.v0, s.u1, s.v0, s.u0, s.v1, s.u1, s.v1, r);
  }
  drawSpriteOriented(e, t, i, r, n) {
    const s = e.getTexture(this.device), a = e.getUVsTo(t, this.tempUV), o = ee[n].swap;
    this.tempSize.set(o ? t.height : t.width, o ? t.width : t.height);
    const l = n * 4, h = kt[l], c = kt[l + 1], u = kt[l + 2], d = kt[l + 3];
    this.drawTexturedQuad(s, i, this.tempSize, h & 1 ? a.u1 : a.u0, h & 2 ? a.v1 : a.v0, c & 1 ? a.u1 : a.u0, c & 2 ? a.v1 : a.v0, u & 1 ? a.u1 : a.u0, u & 2 ? a.v1 : a.v0, d & 1 ? a.u1 : a.u0, d & 2 ? a.v1 : a.v0, r);
  }
  drawSpriteStretched(e, t, i, r, n, s, a, o) {
    const l = e.getTexture(this.device), h = ee[o], c = h.swap ? t.height : t.width, u = h.swap ? t.width : t.height;
    if (c <= 0 || u <= 0) return;
    const d = -1 / (4 * n), p = -1 / (4 * s), g = c + d, m = u + p, v = this.stretchUV;
    for (let x = 0; x < 4; x++) {
      const b = x & 1 ? g : d, E = x & 2 ? m : p, C = h.flipX ? c - b : b, I = h.flipY ? u - E : E;
      v[x * 2] = (t.x + (h.swap ? I : C)) / e.width, v[x * 2 + 1] = (t.y + (h.swap ? C : I)) / e.height;
    }
    this.tempPos.set(i, r), this.tempSize.set(n, s), this.drawTexturedQuad(l, this.tempPos, this.tempSize, v[0], v[1], v[2], v[3], v[4], v[5], v[6], v[7], a);
  }
  drawBitmapText(e, t, i, r = 0) {
    const n = e.getSpriteSheet();
    let s = t.x;
    const a = i.length;
    for (let o = 0; o < a; o++) {
      const l = i.codePointAt(o) ?? 0;
      l > 65535 && o++;
      const h = e.getGlyphByCode(l);
      h && (this.tempVec.set(s + h.offsetX, t.y + h.offsetY), this.drawSprite(n, h.rect, this.tempVec, r), s += h.advance);
    }
  }
  encodePass(e) {
    const t = this.endBatch();
    this.upload(), this.encodeBatches(e, 0, t);
  }
  endBatch() {
    return this.flushCurrentBatch(), this.batches.length;
  }
  upload() {
    this.totalVertices !== 0 && this.device.queue.writeBuffer(this.vertexBuffer, 0, this.vertexArrayBuffer, 0, this.totalVertices * qi);
  }
  encodeBatches(e, t, i) {
    if (!(t >= i)) {
      e.setPipeline(this.pipeline), e.setVertexBuffer(0, this.vertexBuffer), e.setBindGroup(0, this.sharedBindGroup);
      for (let r = t; r < i; r++) {
        const n = this.batches[r];
        e.setBindGroup(1, n.bindGroup), e.draw(n.vertexCount, 1, n.vertexStart, 0);
      }
    }
  }
  reset() {
    this.vertexCount = 0, this.totalVertices = 0, this.batches.length = 0, this.currentTexture = null, this.currentBindGroup = null, this.overflowCount = 0;
  }
  getFrameOverflowCount() {
    return this.overflowCount;
  }
  getFrameSubmittedVertices() {
    return this.totalVertices + this.vertexCount;
  }
  async createPipeline(e, t) {
    const i = this.device;
    this.uniformBuffer?.destroy(), this.uniformBuffer = null, this.vertexBuffer?.destroy(), this.vertexBuffer = null, this.textureBindGroups = /* @__PURE__ */ new WeakMap(), this.reset();
    const r = i.createShaderModule({
      label: "Sprite Shader",
      code: `
                struct Uniforms {
                    resolution: vec2<f32>,
                }

                struct Palette {
                    colors: array<vec4<f32>, 256>,
                }

                @group(0) @binding(0) var<uniform> uniforms: Uniforms;
                @group(0) @binding(1) var<uniform> palette: Palette;
                @group(1) @binding(0) var spriteTexture: texture_2d<u32>;

                struct VertexInput {
                    @location(0) position: vec2<f32>,
                    @location(1) uv: vec2<f32>,
                    @location(2) paletteOffset: u32,
                }

                struct VertexOutput {
                    @builtin(position) position: vec4<f32>,
                    @location(0) uv: vec2<f32>,
                    @location(1) @interpolate(flat) paletteOffset: u32,
                }

                @vertex
                fn vs_main(input: VertexInput) -> VertexOutput {
                    var out: VertexOutput;

                    let cx = (input.position.x / uniforms.resolution.x) * 2.0 - 1.0;
                    let cy = 1.0 - (input.position.y / uniforms.resolution.y) * 2.0;

                    out.position = vec4<f32>(cx, cy, 0.0, 1.0);
                    out.uv = input.uv;
                    out.paletteOffset = input.paletteOffset;

                    return out;
                }

                @fragment
                fn fs_main(input: VertexOutput) -> @location(0) u32 {
                    let dims = textureDimensions(spriteTexture);
                    let coords = vec2<i32>(floor(input.uv * vec2<f32>(dims)));

                    // A source rect past the sheet edge: discard like the software blit, never load out of bounds.
                    if (any(coords < vec2<i32>(0)) || any(coords >= vec2<i32>(dims))) { discard; }

                    // r8uint: single-channel unsigned integer index.
                    let rawIndex = textureLoad(spriteTexture, coords, 0).r;

                    if (rawIndex == 0u) { discard; }

                    let combined = rawIndex + input.paletteOffset;
                    // Past the palette: discard like the software backend, never clamp onto slot 255.
                    if (combined >= 256u) { discard; }

                    let color = palette.colors[combined];
                    if (color.a == 0.0) { discard; }

                    return combined;
                }
            `
    });
    this.pipeline = i.createRenderPipeline({
      label: "Sprite Pipeline",
      layout: "auto",
      vertex: {
        module: r,
        entryPoint: "vs_main",
        buffers: [{
          arrayStride: qi,
          attributes: [
            {
              shaderLocation: 0,
              offset: 0,
              format: "float32x2"
            },
            {
              shaderLocation: 1,
              offset: 8,
              format: "float32x2"
            },
            {
              shaderLocation: 2,
              offset: 16,
              format: "uint32"
            }
          ]
        }]
      },
      fragment: {
        module: r,
        entryPoint: "fs_main",
        targets: [{ format: t }]
      },
      primitive: {
        topology: "triangle-list",
        cullMode: "none"
      }
    }), this.uniformBuffer = i.createBuffer({
      label: "Sprite Uniform Buffer",
      size: 8,
      usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST
    }), i.queue.writeBuffer(this.uniformBuffer, 0, new Float32Array([e.x, e.y])), this.vertexBuffer = i.createBuffer({
      label: "Sprite Vertex Buffer",
      size: this.vertexArrayBuffer.byteLength,
      usage: GPUBufferUsage.VERTEX | GPUBufferUsage.COPY_DST
    }), this.sharedBindGroup = i.createBindGroup({
      label: "Sprite Shared Bind Group",
      layout: this.pipeline.getBindGroupLayout(0),
      entries: [{
        binding: 0,
        resource: { buffer: this.uniformBuffer }
      }, {
        binding: 1,
        resource: { buffer: this.paletteBuffer }
      }]
    });
  }
  drawTexturedQuad(e, t, i, r, n, s, a, o, l, h, c, u) {
    if (i.x <= 0 || i.y <= 0) return;
    if (this.currentTexture !== e && (this.vertexCount > 0 && this.flushCurrentBatch(), this.currentTexture = e, this.currentBindGroup = this.getOrCreateTextureBindGroup(e)), !this.hasSpaceForQuad() && (this.vertexCount > 0 && this.flushCurrentBatch(), !this.hasSpaceForQuad())) {
      console.warn("[SpritePipeline] Sprite buffer capacity exceeded for this frame, quad dropped"), this.overflowCount++;
      return;
    }
    const d = t.x, p = t.y, g = t.x + i.x, m = t.y + i.y;
    this.addVertex(d, p, r, n, u), this.addVertex(g, p, s, a, u), this.addVertex(d, m, o, l, u), this.addVertex(g, p, s, a, u), this.addVertex(g, m, h, c, u), this.addVertex(d, m, o, l, u);
  }
  hasSpaceForQuad() {
    return (this.totalVertices + this.vertexCount) * ss + 30 <= this.vertexFloats.length;
  }
  flushCurrentBatch() {
    if (this.vertexCount === 0 || !this.currentBindGroup) return;
    let e = this.batchEntryPool[this.batches.length];
    e || (e = {
      bindGroup: this.currentBindGroup,
      vertexStart: 0,
      vertexCount: 0
    }, this.batchEntryPool.push(e)), e.bindGroup = this.currentBindGroup, e.vertexStart = this.totalVertices, e.vertexCount = this.vertexCount, this.batches.push(e), this.totalVertices += this.vertexCount, this.vertexCount = 0;
  }
  addVertex(e, t, i, r, n) {
    const s = (this.totalVertices + this.vertexCount) * ss;
    this.vertexFloats[s] = e - this.cameraOffset.x, this.vertexFloats[s + 1] = t - this.cameraOffset.y, this.vertexFloats[s + 2] = i, this.vertexFloats[s + 3] = r, this.vertexUints[s + 4] = n, this.vertexCount++;
  }
  getOrCreateTextureBindGroup(e) {
    const t = this.textureBindGroups.get(e);
    if (t) return t;
    const i = this.device.createBindGroup({
      label: "Sprite Texture Bind Group",
      layout: this.pipeline.getBindGroupLayout(1),
      entries: [{
        binding: 0,
        resource: e.createView()
      }]
    });
    return this.textureBindGroups.set(e, i), i;
  }
}, as = 0, Sf = 1, bf = 2, os = 3, Tf = [
  "overlayPrimitives",
  "overlaySprites",
  "overlayTopPrimitives",
  "overlayTopSprites"
], ls = [
  si,
  yr,
  si,
  yr
], Ef = class {
  device;
  displaySize;
  targetFormat;
  isEnabled;
  tiers = [
    null,
    null,
    null,
    null
  ];
  cameraOffset = new y(0, 0);
  paletteBuffer = null;
  constructor(e, t, i, r) {
    this.device = e, this.displaySize = t, this.targetFormat = i, this.isEnabled = r;
  }
  async init(e) {
    this.paletteBuffer = e;
    for (let t = as; t <= os; t++) {
      const i = this.tiers[t] ?? (this.isEnabled ? new ls[t]() : null);
      i && (await i.init(this.device, this.displaySize, e, this.targetFormat), i.setCameraOffset(this.cameraOffset), this.tiers[t] = i);
    }
  }
  resize() {
    for (const e of this.tiers) e?.resize(this.displaySize);
  }
  bars() {
    return this.lazy(as);
  }
  labels() {
    return this.lazy(Sf);
  }
  topBars() {
    return this.lazy(bf);
  }
  topLabels() {
    return this.lazy(os);
  }
  encode(e) {
    for (const t of this.tiers) t?.encodePass(e);
  }
  reset() {
    for (const e of this.tiers) e?.reset();
  }
  setCameraOffset(e) {
    e.cloneTo(this.cameraOffset);
    for (const t of this.tiers) t?.setCameraOffset(this.cameraOffset);
  }
  addDiagnostics(e) {
    for (const t of this.tiers) t instanceof si ? (e.primitiveOverflowCount += t.getFrameOverflowCount(), e.primitiveSubmittedVertices += t.getFrameSubmittedVertices()) : t && (e.spriteOverflowCount += t.getFrameOverflowCount(), e.spriteSubmittedVertices += t.getFrameSubmittedVertices());
  }
  lazy(e) {
    const t = this.tiers[e];
    if (t) return t;
    if (!this.paletteBuffer) throw new Error("[WebGPURenderer] Overlay drawn before init() finished");
    const i = new ls[e]();
    return this.tiers[e] = i, i.init(this.device, this.displaySize, this.paletteBuffer, this.targetFormat).catch((r) => {
      console.error(`[WebGPURenderer] Failed to initialize ${Tf[e]} pipeline:`, r), this.tiers[e] === i && (this.tiers[e] = null);
    }), i.setCameraOffset(this.cameraOffset), i;
  }
}, Ki = -1, Qe = 0, Nt = 1, Pf = class {
  primitives = new si();
  sprites = new yr();
  active = Ki;
  kinds = [];
  ends = [];
  async init(e, t, i, r) {
    await this.primitives.init(e, t, i, r), await this.sprites.init(e, t, i, r);
  }
  resize(e) {
    this.primitives.resize(e), this.sprites.resize(e);
  }
  usePrimitives() {
    return this.active !== Qe && (this.closeSegment(), this.active = Qe), this.primitives;
  }
  useSprites() {
    return this.active !== Nt && (this.closeSegment(), this.active = Nt), this.sprites;
  }
  encode(e) {
    this.closeSegment(), this.active = Ki, this.primitives.upload(), this.sprites.upload();
    let t = 0, i = 0;
    for (let r = 0; r < this.kinds.length; r++) {
      const n = this.ends[r];
      this.kinds[r] === Qe ? (this.primitives.encodeRange(e, t, n - t), t = n) : (this.sprites.encodeBatches(e, i, n), i = n);
    }
  }
  reset() {
    this.primitives.reset(), this.sprites.reset(), this.kinds.length = 0, this.ends.length = 0, this.active = Ki;
  }
  setCameraOffset(e) {
    this.primitives.setCameraOffset(e), this.sprites.setCameraOffset(e);
  }
  closeSegment() {
    this.active === Qe ? (this.kinds.push(Qe), this.ends.push(this.primitives.getFrameSubmittedVertices())) : this.active === Nt && (this.kinds.push(Nt), this.ends.push(this.sprites.endBatch()));
  }
}, Cf = class {
  device;
  displaySize;
  output = new Ui();
  display = new Ui();
  shortcut = new Ui();
  displaySlots = [this.display, this.shortcut];
  slots = [
    this.output,
    this.display,
    this.shortcut
  ];
  target = null;
  constructor(e, t) {
    this.device = e, this.displaySize = t;
  }
  requestOutput() {
    return this.output.request();
  }
  requestDisplay() {
    return this.display.request();
  }
  requestShortcut() {
    return this.shortcut.request();
  }
  destroy(e) {
    this.output.hasPending() && this.output.reject(new Error(e)), this.rejectDisplay(e), this.target?.texture.destroy(), this.target = null;
  }
  resize() {
    this.target?.texture.destroy(), this.target = null;
  }
  encode(e, t, i, r, n) {
    if (this.output.hasPending() && this.output.executeInEncoder(this.device, t, e), !this.displaySlots.some((a) => a.hasPending())) return;
    if (!i || !n) {
      this.rejectDisplay("Can't capture frame: renderer resolve pass not initialized");
      return;
    }
    const s = this.requireTarget(n);
    i.encode(e, r, s.view, this.displaySize);
    for (const a of this.displaySlots) a.hasPending() && a.executeInEncoder(this.device, s.texture, e);
  }
  resolve() {
    for (const e of this.slots) e.hasPending() && e.resolve(this.device);
  }
  rejectDisplay(e) {
    for (const t of this.displaySlots) t.hasPending() && t.reject(new Error(e));
  }
  requireTarget(e) {
    if (!this.target) {
      const t = this.device.createTexture({
        label: "Renderer Display-Size Capture Target",
        size: {
          width: this.displaySize.x,
          height: this.displaySize.y,
          depthOrArrayLayers: 1
        },
        format: e,
        usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.COPY_SRC
      });
      this.target = {
        texture: t,
        view: t.createView()
      };
    }
    return this.target;
  }
}, Yr = `
struct VsOut {
    @builtin(position) pos: vec4<f32>,
    @location(0) uv: vec2<f32>,
}

@vertex
fn vs_main(@builtin(vertex_index) vid: u32) -> VsOut {
    var verts = array<vec2<f32>, 3>(
        vec2<f32>(-1.0, -1.0),
        vec2<f32>( 3.0, -1.0),
        vec2<f32>(-1.0,  3.0),
    );

    let xy = verts[vid];

    var out: VsOut;
    out.pos = vec4<f32>(xy, 0.0, 1.0);
    out.uv = vec2<f32>((xy.x + 1.0) * 0.5, 1.0 - (xy.y + 1.0) * 0.5);

    return out;
}
`, Rf = class {
  device = null;
  pipeline = null;
  paletteBuffer = null;
  uniformBuffer = null;
  uniformData = new Float32Array(/* @__PURE__ */ new ArrayBuffer(16));
  filterMode = "nearest";
  bindGroups = /* @__PURE__ */ new WeakMap();
  lastLogicalSizeX = -1;
  lastLogicalSizeY = -1;
  lastFilterLinear = -1;
  init(e, t, i, r) {
    this.uniformBuffer?.destroy(), this.uniformBuffer = null, this.bindGroups = /* @__PURE__ */ new WeakMap(), this.device = e, this.filterMode = i, this.paletteBuffer = r, this.lastLogicalSizeX = -1, this.lastLogicalSizeY = -1, this.lastFilterLinear = -1;
    const n = e.createShaderModule({
      label: "PaletteResolveUpscalePass Shader",
      code: Yr + Bf
    });
    this.pipeline = e.createRenderPipeline({
      label: "PaletteResolveUpscalePass Pipeline",
      layout: "auto",
      vertex: {
        module: n,
        entryPoint: "vs_main"
      },
      fragment: {
        module: n,
        entryPoint: "fs_main",
        targets: [{ format: t }]
      },
      primitive: {
        topology: "triangle-list",
        cullMode: "none"
      }
    }), this.uniformBuffer = e.createBuffer({
      label: "PaletteResolveUpscalePass Uniforms",
      size: 16,
      usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST
    });
  }
  encode(e, t, i, r) {
    if (!this.pipeline || !this.uniformBuffer || !this.device) throw new Error("PaletteResolveUpscalePass.encode: pass was not initialized.");
    const n = this.filterMode === "linear" ? 1 : 0;
    (r.x !== this.lastLogicalSizeX || r.y !== this.lastLogicalSizeY || n !== this.lastFilterLinear) && (this.lastLogicalSizeX = r.x, this.lastLogicalSizeY = r.y, this.lastFilterLinear = n, this.uniformData[0] = r.x, this.uniformData[1] = r.y, this.uniformData[2] = n, this.uniformData[3] = 0, this.device.queue.writeBuffer(this.uniformBuffer, 0, this.uniformData));
    const s = this.getOrCreateBindGroup(t), a = e.beginRenderPass({
      label: "PaletteResolveUpscalePass Pass",
      colorAttachments: [{
        view: i,
        clearValue: {
          r: 0,
          g: 0,
          b: 0,
          a: 0
        },
        loadOp: "clear",
        storeOp: "store"
      }]
    });
    a.setPipeline(this.pipeline), a.setBindGroup(0, s), a.draw(3, 1, 0, 0), a.end();
  }
  dispose() {
    this.pipeline = null, this.paletteBuffer = null, this.uniformBuffer?.destroy(), this.uniformBuffer = null, this.device = null, this.lastLogicalSizeX = -1, this.lastLogicalSizeY = -1, this.lastFilterLinear = -1, this.bindGroups = /* @__PURE__ */ new WeakMap();
  }
  getOrCreateBindGroup(e) {
    const t = this.bindGroups.get(e);
    if (t) return t;
    if (!this.device || !this.pipeline || !this.uniformBuffer || !this.paletteBuffer) throw new Error("PaletteResolveUpscalePass.encode: pass was not initialized.");
    const i = this.device.createBindGroup({
      label: "PaletteResolveUpscalePass Bind Group",
      layout: this.pipeline.getBindGroupLayout(0),
      entries: [
        {
          binding: 0,
          resource: { buffer: this.uniformBuffer }
        },
        {
          binding: 1,
          resource: { buffer: this.paletteBuffer }
        },
        {
          binding: 2,
          resource: e
        }
      ]
    });
    return this.bindGroups.set(e, i), i;
  }
}, Bf = `
struct Params {
    logicalSize: vec2<f32>,
    filterLinear: f32,
    _pad: f32,
}

struct Palette {
    colors: array<vec4<f32>, 256>,
}

@group(0) @binding(0) var<uniform> params: Params;
@group(0) @binding(1) var<uniform> palette: Palette;
@group(0) @binding(2) var srcIndices: texture_2d<u32>;

fn resolve_premultiplied_coord(ic: vec2<i32>, lw: i32, lh: i32) -> vec4<f32> {
    let sx = clamp(ic.x, 0, lw - 1);
    let sy = clamp(ic.y, 0, lh - 1);
    let idx = textureLoad(srcIndices, vec2<i32>(sx, sy), 0).r;
    let color = palette.colors[idx];
    let a = color.a;
    if (a == 0.0) {
        return vec4<f32>(0.0, 0.0, 0.0, 0.0);
    }
    return vec4<f32>(color.rgb * a, a);
}

@fragment
fn fs_main(in: VsOut) -> @location(0) vec4<f32> {
    let lw = max(i32(params.logicalSize.x), 1);
    let lh = max(i32(params.logicalSize.y), 1);
    let lwf = max(params.logicalSize.x, 1.0);
    let lhf = max(params.logicalSize.y, 1.0);

    if (params.filterLinear < 0.5) {
        let sx = clamp(i32(floor(in.uv.x * lwf)), 0, lw - 1);
        let sy = clamp(i32(floor(in.uv.y * lhf)), 0, lh - 1);
        let idx = textureLoad(srcIndices, vec2<i32>(sx, sy), 0).r;
        let color = palette.colors[idx];
        return vec4<f32>(color.rgb * color.a, color.a);
    }

    let px = in.uv.x * lwf - 0.5;
    let py = in.uv.y * lhf - 0.5;
    let x0 = i32(floor(px));
    let y0 = i32(floor(py));
    let x1 = x0 + 1;
    let y1 = y0 + 1;
    let fx = px - f32(x0);
    let fy = py - f32(y0);

    let c00 = resolve_premultiplied_coord(vec2<i32>(x0, y0), lw, lh);
    let c10 = resolve_premultiplied_coord(vec2<i32>(x1, y0), lw, lh);
    let c01 = resolve_premultiplied_coord(vec2<i32>(x0, y1), lw, lh);
    let c11 = resolve_premultiplied_coord(vec2<i32>(x1, y1), lw, lh);

    let top = mix(c00, c10, fx);
    let bot = mix(c01, c11, fx);
    // Already premultiplied, which the 'premultiplied' canvas expects.
    return mix(top, bot, fy);
}
`, hs = class {
  tier;
  device;
  format;
  size;
  effects = [];
  texA = null;
  texAView = null;
  texB = null;
  texBView = null;
  constructor(e, t, i, r) {
    this.device = e, this.format = t, this.size = i.clone(), this.tier = r;
  }
  isActive() {
    return this.effects.length > 0;
  }
  add(e) {
    if (e.tier !== this.tier) throw new Error(`PostProcessChain.add: effect.tier='${e.tier}' does not match chain tier='${this.tier}'.`);
    if (this.effects.includes(e)) throw new Error("PostProcessChain.add: effect instance is already registered.");
    this.texA === null && this.allocatePrimary(), this.effects.length >= 1 && this.texB === null && this.allocateSecondary(), e.init(this.device, this.format, this.size), this.effects = [...this.effects, e];
  }
  remove(e) {
    const t = this.effects.indexOf(e);
    return t === -1 ? !1 : (e.dispose?.(), this.effects = [...this.effects.slice(0, t), ...this.effects.slice(t + 1)], this.effects.length === 0 && this.releaseTextures(), !0);
  }
  clear() {
    for (const e of this.effects) e.dispose?.();
    this.effects = [], this.releaseTextures();
  }
  getInputView() {
    if (!this.texAView) throw new Error("PostProcessChain.getInputView: called with no active effects.");
    return this.texAView;
  }
  encode(e, t, i) {
    if (this.effects.length === 0 || !this.texAView) return;
    let r = this.texAView;
    const n = this.effects.length;
    for (let s = 0; s < n; s++) {
      const a = s === n - 1 ? i : this.pickOffscreenView(r), o = this.effects[s];
      o.updateUniforms(t, this.size), o.encodePass(e, r, a), r = a;
    }
  }
  resize(e) {
    this.size.copyFrom(e);
    const t = this.texA !== null, i = this.texB !== null;
    this.releaseTextures(), t && this.allocatePrimary(), i && this.allocateSecondary();
  }
  dispose() {
    this.clear();
  }
  allocatePrimary() {
    this.texA = this.device.createTexture({
      label: `PostProcessChain[${this.tier}] texA`,
      size: {
        width: this.size.x,
        height: this.size.y,
        depthOrArrayLayers: 1
      },
      format: this.format,
      usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING
    }), this.texAView = this.texA.createView();
  }
  allocateSecondary() {
    this.texB = this.device.createTexture({
      label: `PostProcessChain[${this.tier}] texB`,
      size: {
        width: this.size.x,
        height: this.size.y,
        depthOrArrayLayers: 1
      },
      format: this.format,
      usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING
    }), this.texBView = this.texB.createView();
  }
  pickOffscreenView(e) {
    if (!this.texBView || !this.texAView) throw new Error("PostProcessChain.encode: ping-pong texture not allocated.");
    return e === this.texAView ? this.texBView : this.texAView;
  }
  releaseTextures() {
    this.texA?.destroy(), this.texB?.destroy(), this.texA = null, this.texB = null, this.texAView = null, this.texBView = null;
  }
}, yt = "r8uint", Af = class {
  device;
  displaySize;
  outputSize;
  upscaleFilter;
  isDisplayTierEnabled;
  pixelChain = null;
  displayChain = null;
  resolvePass = null;
  sceneTex = null;
  sceneTexView = null;
  swapFormat = null;
  constructor(e, t, i, r, n) {
    this.device = e, this.displaySize = t, this.outputSize = i, this.upscaleFilter = r, this.isDisplayTierEnabled = n;
  }
  init(e) {
    this.swapFormat = navigator.gpu.getPreferredCanvasFormat(), this.pixelChain = new hs(this.device, yt, this.displaySize, "pixel"), this.displayChain = new hs(this.device, this.swapFormat, this.outputSize, "display"), this.resolvePass = new Rf(), this.resolvePass.init(this.device, this.swapFormat, this.upscaleFilter, e);
  }
  destroy() {
    this.pixelChain?.dispose(), this.pixelChain = null, this.displayChain?.dispose(), this.displayChain = null, this.resolvePass?.dispose(), this.resolvePass = null, this.sceneTex?.destroy(), this.sceneTex = null, this.sceneTexView = null;
  }
  resize() {
    this.outputSize.copyFrom(this.displaySize), this.pixelChain?.resize(this.displaySize), this.displayChain?.resize(this.outputSize), this.sceneTex?.destroy(), this.sceneTex = null, this.sceneTexView = null;
  }
  add(e) {
    if (!this.pixelChain || !this.displayChain) throw new Error("WebGPURenderer.addEffect: renderer not initialized.");
    if (e.tier === "display" && !this.isDisplayTierEnabled) throw new Error("WebGPURenderer.addEffect: display-tier effects require drawingBufferSize to be set in configure().");
    (e.tier === "pixel" ? this.pixelChain : this.displayChain).add(e);
  }
  remove(e) {
    if (!this.pixelChain || !this.displayChain) throw new Error("WebGPURenderer.removeEffect: renderer not initialized.");
    const [t, i] = e.tier === "pixel" ? [this.pixelChain, this.displayChain] : [this.displayChain, this.pixelChain];
    t.remove(e) || i.remove(e);
  }
  clear() {
    if (!this.pixelChain || !this.displayChain) throw new Error("WebGPURenderer.clearEffects: renderer not initialized.");
    this.pixelChain.clear(), this.displayChain.clear();
  }
  sceneTarget() {
    return this.pixelChain?.isActive() ? this.pixelChain.getInputView() : this.requireSceneTexView();
  }
  encode(e, t, i) {
    this.pixelChain?.isActive() && this.pixelChain.encode(e, i, this.requireSceneTexView());
    const r = this.displayChain?.isActive() ? this.displayChain : null;
    if (this.resolvePass) {
      const n = r ? r.getInputView() : t;
      this.resolvePass.encode(e, this.requireSceneTexView(), n, this.displaySize);
    }
    r?.encode(e, i, t);
  }
  encodeCaptures(e, t, i) {
    e.encode(t, i, this.resolvePass, this.requireSceneTexView(), this.swapFormat);
  }
  requireSceneTexView() {
    return this.sceneTexView || (this.sceneTex = this.device.createTexture({
      label: "Renderer Scene Framebuffer",
      size: {
        width: this.displaySize.x,
        height: this.displaySize.y,
        depthOrArrayLayers: 1
      },
      format: yt,
      usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING
    }), this.sceneTexView = this.sceneTex.createView()), this.sceneTexView;
  }
}, If = 256 * 4 * 4, Mf = class {
  device;
  context;
  displaySize;
  clearPaletteIndex = 0;
  cameraOffset = new y(0, 0);
  captures;
  palette = null;
  paletteBuffer = null;
  paletteStaging = new Float32Array(256 * 4);
  frameDiagnostics = {
    primitiveOverflowCount: 0,
    spriteOverflowCount: 0,
    primitiveSubmittedVertices: 0,
    spriteSubmittedVertices: 0
  };
  isPaletteDirty = !1;
  scene = new Pf();
  overlay;
  post;
  constructor(e, t, i, r, n = "nearest", s = !0) {
    this.device = e, this.context = t, this.displaySize = i.clone(), this.captures = new Cf(e, this.displaySize), this.overlay = new Ef(e, this.displaySize, yt, s), this.post = new Af(e, this.displaySize, (r ?? i).clone(), n, r !== void 0);
  }
  async init() {
    try {
      return this.destroy(), this.paletteBuffer = this.device.createBuffer({
        label: "Palette Uniform Buffer",
        size: If,
        usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST
      }), this.isPaletteDirty = !0, await this.scene.init(this.device, this.displaySize, this.paletteBuffer, yt), await this.overlay.init(this.paletteBuffer), this.post.init(this.paletteBuffer), !0;
    } catch (e) {
      return console.error("[WebGPURenderer] Initialization failed:", e), !1;
    }
  }
  resize(e) {
    this.displaySize.copyFrom(e), this.scene.resize(this.displaySize), this.overlay.resize(), this.captures.resize(), this.post.resize();
    const t = this.context.canvas;
    t.width = this.displaySize.x, t.height = this.displaySize.y;
  }
  destroy() {
    this.captures.destroy(Fs), this.paletteBuffer?.destroy(), this.paletteBuffer = null, this.post.destroy();
  }
  setPalette(e) {
    this.palette = e, this.isPaletteDirty = !0, this.clearPaletteIndex >= this.palette.size && (this.clearPaletteIndex = 0);
  }
  getPalette() {
    return this.palette?.clone() ?? null;
  }
  beginFrame() {
    if (!this.palette) throw new Error(j);
    this.scene.reset(), this.overlay.reset();
  }
  setClearColor(e) {
    this.clearPaletteIndex = e;
  }
  endFrame(e) {
    const t = this.acquireSwapTexture();
    if (!t) return;
    this.flushPaletteIfDirty();
    const i = t.createView(), r = this.device.createCommandEncoder({ label: "Render Commands" });
    this.encodeScenePass(r, this.post.sceneTarget()), this.post.encode(r, i, e), this.submitFrame(r, t);
  }
  getFrameDiagnostics() {
    const e = this.frameDiagnostics, { primitives: t, sprites: i } = this.scene;
    return e.primitiveOverflowCount = t.getFrameOverflowCount(), e.primitiveSubmittedVertices = t.getFrameSubmittedVertices(), e.spriteOverflowCount = i.getFrameOverflowCount(), e.spriteSubmittedVertices = i.getFrameSubmittedVertices(), this.overlay.addDiagnostics(e), this.frameDiagnostics;
  }
  drawRectFill(e, t) {
    this.scene.usePrimitives().drawRectFill(e, t);
  }
  drawBarFill(e, t) {
    this.overlay.bars().drawRectFill(e, t);
  }
  drawBarFillOnTop(e, t) {
    this.overlay.topBars().drawRectFill(e, t);
  }
  drawPixel(e, t) {
    this.drawPixelXY(e.x, e.y, t);
  }
  drawPixelXY(e, t, i) {
    this.scene.usePrimitives().drawPixelXY(e, t, i);
  }
  drawLine(e, t, i) {
    this.scene.usePrimitives().drawLine(e, t, i);
  }
  drawRect(e, t) {
    this.scene.usePrimitives().drawRect(e, t);
  }
  clearRect(e, t) {
    this.scene.usePrimitives().clearRect(e, t);
  }
  drawSprite(e, t, i, r = 0) {
    this.scene.useSprites().drawSprite(e, t, i, r);
  }
  drawSpriteOriented(e, t, i, r, n) {
    this.scene.useSprites().drawSpriteOriented(e, t, i, r, n);
  }
  drawSpriteStretched(e, t, i, r, n, s, a, o) {
    this.scene.useSprites().drawSpriteStretched(e, t, i, r, n, s, a, o);
  }
  drawBitmapText(e, t, i, r = 0) {
    this.scene.useSprites().drawBitmapText(e, t, i, r);
  }
  drawLabel(e, t, i, r = 0) {
    this.overlay.labels().drawBitmapText(e, t, i, r);
  }
  drawLabelOnTop(e, t, i, r = 0) {
    this.overlay.topLabels().drawBitmapText(e, t, i, r);
  }
  captureFrame() {
    return this.captures.requestOutput();
  }
  captureFrameAtDisplaySize() {
    return this.captures.requestDisplay();
  }
  captureFrameForShortcut() {
    return this.captures.requestShortcut();
  }
  setCameraOffset(e) {
    e.cloneTo(this.cameraOffset), this.scene.setCameraOffset(this.cameraOffset), this.overlay.setCameraOffset(this.cameraOffset);
  }
  getCameraOffset() {
    return this.cameraOffset.clone();
  }
  resetCamera() {
    this.cameraOffset.set(0, 0), this.scene.setCameraOffset(this.cameraOffset), this.overlay.setCameraOffset(this.cameraOffset);
  }
  addEffect(e) {
    this.post.add(e);
  }
  removeEffect(e) {
    this.post.remove(e);
  }
  clearEffects() {
    this.post.clear();
  }
  acquireSwapTexture() {
    let e;
    try {
      e = this.context.getCurrentTexture();
    } catch (t) {
      return console.error("[WebGPURenderer] Failed to get current texture:", t), this.scene.reset(), this.overlay.reset(), null;
    }
    return e.width === 0 || e.height === 0 ? (console.warn("[WebGPURenderer] Texture has zero dimensions, skipping frame"), this.scene.reset(), this.overlay.reset(), null) : e;
  }
  flushPaletteIfDirty() {
    this.palette && this.paletteBuffer && (this.isPaletteDirty || this.palette.isDirty) && (this.paletteStaging.fill(0), this.palette.toFloat32ArrayInto(this.paletteStaging), this.device.queue.writeBuffer(this.paletteBuffer, 0, this.paletteStaging), this.isPaletteDirty = !1, this.palette.clearDirty());
  }
  encodeScenePass(e, t) {
    const i = this.resolveClearPaletteIndex(), r = e.beginRenderPass({
      label: "Render Pass",
      colorAttachments: [{
        view: t,
        clearValue: {
          r: i,
          g: 0,
          b: 0,
          a: 0
        },
        loadOp: "clear",
        storeOp: "store"
      }]
    });
    this.scene.encode(r), this.overlay.encode(r), r.end();
  }
  submitFrame(e, t) {
    this.post.encodeCaptures(this.captures, e, t), this.device.queue.submit([e.finish()]), this.captures.resolve(), this.scene.reset(), this.overlay.reset();
  }
  resolveClearPaletteIndex() {
    return this.palette ? this.clearPaletteIndex < 0 || this.clearPaletteIndex >= this.palette.size ? (console.warn("[WebGPURenderer] resolveClearPaletteIndex: clearPaletteIndex out of range, falling back to 0."), 0) : this.clearPaletteIndex : 0;
  }
};
async function Of(e, t, i) {
  if (!navigator.gpu)
    return console.warn("[BT] WebGPU isn't supported in this browser."), console.warn("[BT] Please use Chrome/Edge 113+ or Firefox Nightly with WebGPU enabled."), console.warn("[BT] See: https://caniuse.com/webgpu"), null;
  const r = await navigator.gpu.requestAdapter();
  if (!r)
    throw console.warn("[BT] Failed to get WebGPU adapter."), console.warn("[BT] This could mean:"), console.warn("[BT]   1. The GPU/drivers are too old"), console.warn("[BT]   2. WebGPU is disabled in browser settings"), console.warn("[BT]   3. Running in an incompatible environment (VM, remote desktop, etc.)"), console.warn("[BT] Browser:", navigator.userAgent), new Error(wl);
  const n = i ?? t, s = r.limits?.maxTextureDimension2D, a = Ct("displaySize", t, s), o = i === void 0 ? null : Ct("drawingBufferSize", n, s), l = a ?? o;
  if (l)
    throw console.error(`[BT] ${l}`), new ir(l);
  let h;
  try {
    h = await r.requestDevice();
  } catch (m) {
    throw console.warn("[BT] Failed to get WebGPU device:", m), new Error(xl, { cause: m });
  }
  h.lost.then(Df);
  const c = h.limits?.maxTextureDimension2D, u = Ct("displaySize", t, c), d = i === void 0 ? null : Ct("drawingBufferSize", n, c), p = u ?? d;
  if (p)
    throw console.error(`[BT] ${p}`), h.destroy(), new ir(p);
  e.width = n.x, e.height = n.y, i && console.log(`[BT] Canvas drawing buffer: ${n.x}x${n.y} (logical render: ${t.x}x${t.y})`);
  const g = e.getContext("webgpu");
  return g ? (_f(g, h), console.log("[BT] WebGPU initialized successfully"), {
    device: h,
    context: g,
    drawingBufferSize: n.clone()
  }) : (console.warn("[BT] Failed to get WebGPU context"), h.destroy(), null);
}
function Df(e) {
  e.reason !== "destroyed" && console.error(`[BT] ${Sl(e.message)}`);
}
function _f(e, t) {
  try {
    const i = navigator.gpu.getPreferredCanvasFormat();
    e.configure({
      device: t,
      format: i,
      alphaMode: "premultiplied",
      usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.COPY_SRC
    });
  } catch (i) {
    throw t.destroy(), i;
  }
}
var Ff = [
  "displaySize",
  "drawingBufferSize",
  "maxCanvasSize"
];
function cs(e, t, i) {
  const { height: r } = i, n = i.minWidth ?? 1, s = Math.min(i.maxWidth ?? 8192, ut, Math.floor(Tr / r)), a = Math.max(1, Math.min(Math.floor(t / r), Math.floor(e / n))), o = Math.min(Math.max(Math.floor(e / a), n), s), l = o * a, h = r * a, c = Math.min(1, e / l, t / h);
  return {
    width: o,
    height: r,
    scale: a,
    cssWidth: Math.max(1, Math.floor(l * c)),
    cssHeight: Math.max(1, Math.floor(h * c))
  };
}
function kf(e) {
  const t = e?.responsiveDisplay;
  if (e === void 0 || t === void 0 || t === null) return null;
  for (const s of Ff) if (e[s] !== void 0) return Bl(s);
  const i = [
    ["responsiveDisplay.height", t.height],
    ["responsiveDisplay.minWidth", t.minWidth],
    ["responsiveDisplay.maxWidth", t.maxWidth]
  ];
  for (const [s, a] of i) if ((s === "responsiveDisplay.height" || a !== void 0) && !Nf(a)) return Al(s, a, ut);
  const { minWidth: r, maxWidth: n } = t;
  return r !== void 0 && n !== void 0 && r > n ? Il(r, n) : null;
}
function Lf(e) {
  const t = getComputedStyle(e), i = e.clientWidth - parseFloat(t.paddingLeft) - parseFloat(t.paddingRight), r = e.clientHeight - parseFloat(t.paddingTop) - parseFloat(t.paddingBottom);
  return {
    width: Math.max(0, Math.floor(i || 0)),
    height: Math.max(0, Math.floor(r || 0))
  };
}
var Uf = class {
  engine;
  observer = null;
  settleTimer = null;
  isPending = !1;
  observed = null;
  constructor(e) {
    this.engine = e;
  }
  sizeAtInit(e, t) {
    const i = e.parentElement;
    if (!i)
      return console.error(`[BT] ${Dl}`), !1;
    const r = us(e, i);
    if (r.width <= 0 || r.height <= 0)
      return console.error(`[BT] ${Ml}`), !1;
    const n = cs(r.width, r.height, t);
    return this.engine.hwSettings?.displaySize.set(n.width, n.height), Kn(e, n.cssWidth, n.cssHeight), !0;
  }
  attach(e) {
    this.detach();
    const t = e.parentElement;
    !this.engine.hwSettings?.responsiveDisplay || !t || typeof ResizeObserver > "u" || (this.observer = new ResizeObserver((i) => {
      const r = i.at(-1)?.contentRect;
      this.observed = r ? {
        width: Math.floor(r.width),
        height: Math.floor(r.height)
      } : null, this.settleTimer !== null && clearTimeout(this.settleTimer), this.settleTimer = setTimeout(() => {
        this.settleTimer = null, this.isPending = !0;
      }, 150);
    }), this.observer.observe(t));
  }
  detach() {
    this.observer?.disconnect(), this.observer = null, this.settleTimer !== null && (clearTimeout(this.settleTimer), this.settleTimer = null), this.isPending = !1, this.observed = null;
  }
  applyPending() {
    if (!this.isPending || this.engine.isSeeking || this.engine.isSeekParked) return;
    this.isPending = !1;
    const { canvas: e, hwSettings: t, renderer: i } = this.engine, r = t?.responsiveDisplay;
    if (!e || !t || !r || !i) return;
    const n = this.settledBox(e);
    if (!n) return;
    const s = cs(n.width, n.height, r);
    Kn(e, s.cssWidth, s.cssHeight);
    const a = t.displaySize;
    (a.x !== s.width || a.y !== s.height) && this.resize(a, s, i);
  }
  settledBox(e) {
    const t = e.parentElement, i = this.observed ?? (t ? us(e, t) : null);
    return i && i.width > 0 && i.height > 0 ? i : null;
  }
  resize(e, t, i) {
    e.set(t.width, t.height), i.resize(e), this.engine.pointer?.remapAfterResize();
    const r = this.engine.systemFont;
    if (this.engine.overlay && r) {
      const n = Pa(t.width, t.height, r.measureTextSize("A").height);
      this.engine.overlay.setLayout(n, this.engine.loop?.getTicks() ?? 0);
    }
    this.engine.demo?.onDisplayResize?.(new y(t.width, t.height));
  }
};
function us(e, t) {
  const { style: i } = e, r = i.getPropertyValue("display"), n = i.getPropertyPriority("display");
  i.setProperty("display", "none", "important");
  try {
    return Lf(t);
  } finally {
    i.setProperty("display", r, n);
  }
}
function Nf(e) {
  return typeof e == "number" && Number.isInteger(e) && e >= 1 && e <= 8192;
}
var Gf = class {
  engine;
  constructor(e) {
    this.engine = e;
  }
  loadHardwareSettings(e) {
    let t;
    try {
      t = e.configure?.(), this.engine.hwSettings = ka(t);
    } catch (o) {
      console.error("[BT] demo.configure() threw; falling back to defaultConfig()", o), t = void 0, this.engine.hwSettings = di();
    }
    this.applyBackendQueryOverride(), Wa(this.engine.hwSettings, t);
    const i = kf(t);
    if (i)
      return console.error(`[BT] ${i}`), !1;
    const r = rh(this.engine.hwSettings);
    if (r)
      return console.error(`[BT] ${r}`), !1;
    const { targetFPS: n } = this.engine.hwSettings;
    if (!Number.isFinite(n) || n <= 0)
      return console.error(`[BT] Invalid targetFPS: ${n}. Must be a finite number > 0.`), !1;
    const { audioVoices: s } = this.engine.hwSettings;
    if (s !== void 0 && (!Number.isInteger(s) || s < 1 || s > 64))
      return console.error(`[BT] ${Fo(s, 64)}`), !1;
    const a = jd(this.engine.hwSettings);
    return a ? (console.error(`[BT] ${a}`), !1) : !0;
  }
  async initRenderer(e, t) {
    if (t.responsiveDisplay) {
      if (!this.engine.responsive.sizeAtInit(e, t.responsiveDisplay)) return !1;
    } else H1(e, {
      displaySize: t.displaySize,
      maxCanvasSize: t.maxCanvasSize ?? new y(ii.x, ii.y),
      ...t.drawingBufferSize === void 0 ? {} : { drawingBufferSize: t.drawingBufferSize }
    });
    if ((t.backend ?? "webgpu") !== "software") {
      let i = null;
      try {
        i = await Of(e, t.displaySize, t.drawingBufferSize);
      } catch (r) {
        if (r instanceof ir) return !1;
      }
      if (i)
        return this.engine.device = i.device, this.engine.context = i.context, console.log("[BT] Initializing renderer (backend: webgpu)"), this.engine.renderer = new Mf(i.device, i.context, t.displaySize, t.drawingBufferSize === void 0 ? void 0 : i.drawingBufferSize, t.outputUpscaleFilter ?? "nearest", t.isOverlayEnabled !== !1), await this.engine.renderer.init() ? (this.engine.activeBackend = "webgpu", console.log("[BT] Renderer initialized"), !0) : (console.error("[BT] Failed to initialize renderer"), !1);
      console.warn("[BT] WebGPU unavailable, falling back to software renderer");
    }
    return this.engine.device = null, this.engine.context = null, console.log("[BT] Initializing renderer (backend: software)"), this.engine.renderer = new vf(e, t.displaySize, t.drawingBufferSize), await this.engine.renderer.init() ? (this.engine.activeBackend = "software", console.log("[BT] Renderer initialized"), !0) : (console.error("[BT] Failed to initialize renderer"), !1);
  }
  applyBackendQueryOverride() {
    if (!this.engine.hwSettings) return;
    const e = Ka();
    e && (this.engine.hwSettings.backend = e, console.info(`[BT] URL override selected backend: ${e}`));
  }
};
function Ka() {
  const e = typeof globalThis.location?.search == "string" ? globalThis.location.search : "";
  if (!e) return null;
  try {
    if (new URLSearchParams(e).get("backend") === "software") return "software";
  } catch (t) {
    console.warn("[BT] Failed to parse backend query override:", t);
  }
  return null;
}
var ds = 0.6, zf = "splash", Vf = "nosplash";
function $f(e) {
  return e.configureFlag !== void 0 ? e.configureFlag : e.urlForceOff ? !1 : e.urlForceOn ? !0 : !e.devMode;
}
function Hf() {
  const e = typeof globalThis.location?.search == "string" ? globalThis.location.search : "";
  if (!e) return {
    forceOn: !1,
    forceOff: !1
  };
  const t = new URLSearchParams(e);
  return {
    forceOn: t.has(zf),
    forceOff: t.has(Vf)
  };
}
function Yf(e) {
  const t = Hf();
  return $f({
    configureFlag: e,
    urlForceOn: t.forceOn,
    urlForceOff: t.forceOff,
    devMode: Ve()
  });
}
function Xf(e = R.black, t = R.white) {
  const i = new pt(32), r = 15;
  for (let n = 0; n < 16; n++) {
    const s = n / r;
    i.set(1 + n, new R(ji(e.r, t.r, s), ji(e.g, t.g, s), ji(e.b, t.b, s)));
  }
  return i;
}
function ht(e) {
  const t = new pt(e.size);
  for (let i = 1; i < e.size; i++) t.set(i, R.black);
  return t;
}
function ji(e, t, i) {
  return Math.round(e + (t - e) * i);
}
var ja = class {
  tier = "pixel";
  device = null;
  pipeline = null;
  uniformBuffer = null;
  uniformData = null;
  bindGroups = /* @__PURE__ */ new WeakMap();
  init(e, t, i) {
    if (this.uniformBytes <= 0 || this.uniformBytes % 16 !== 0) throw new Error(`FullscreenPixelEffect: uniformBytes must be a positive multiple of 16 (got ${this.uniformBytes}).`);
    if (t !== "r8uint") throw new Error(`${this.label}: pixel-tier effects run on the ${yt} chain only (got ${t}).`);
    this.disposeGPUState(), this.device = e, this.uniformData = new Float32Array(new ArrayBuffer(this.uniformBytes));
    const r = e.createShaderModule({
      label: `${this.label} Shader`,
      code: Yr + this.fragmentShaderUint
    });
    this.pipeline = e.createRenderPipeline({
      label: `${this.label} Pipeline`,
      layout: "auto",
      vertex: {
        module: r,
        entryPoint: "vs_main"
      },
      fragment: {
        module: r,
        entryPoint: "fs_main",
        targets: [{ format: t }]
      },
      primitive: {
        topology: "triangle-list",
        cullMode: "none"
      }
    }), this.uniformBuffer = e.createBuffer({
      label: `${this.label} Uniform Buffer`,
      size: this.uniformBytes,
      usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST
    });
  }
  updateUniforms(e, t) {
    !this.device || !this.uniformBuffer || !this.uniformData || (this.writeUniforms(e, t), this.device.queue.writeBuffer(this.uniformBuffer, 0, this.uniformData));
  }
  encodePass(e, t, i) {
    if (!this.pipeline) return;
    const r = this.getOrCreateBindGroup(t), n = e.beginRenderPass({
      label: `${this.label} Pass`,
      colorAttachments: [{
        view: i,
        clearValue: {
          r: 0,
          g: 0,
          b: 0,
          a: 0
        },
        loadOp: "clear",
        storeOp: "store"
      }]
    });
    n.setPipeline(this.pipeline), n.setBindGroup(0, r), n.draw(3, 1, 0, 0), n.end();
  }
  dispose() {
    this.disposeGPUState();
  }
  disposeGPUState() {
    this.uniformBuffer?.destroy(), this.uniformBuffer = null, this.pipeline = null, this.device = null, this.uniformData = null, this.bindGroups = /* @__PURE__ */ new WeakMap();
  }
  getOrCreateBindGroup(e) {
    const t = this.bindGroups.get(e);
    if (t) return t;
    if (!this.device || !this.pipeline || !this.uniformBuffer) throw new Error(`${this.label}.encodePass: effect was not initialized.`);
    const i = this.device.createBindGroup({
      label: `${this.label} Bind Group`,
      layout: this.pipeline.getBindGroupLayout(0),
      entries: [{
        binding: 0,
        resource: { buffer: this.uniformBuffer }
      }, {
        binding: 1,
        resource: e
      }]
    });
    return this.bindGroups.set(e, i), i;
  }
}, Wf = class extends ja {
  intensity = 0;
  bandHeight = 4;
  seed = 0;
  label = "PixelGlitch";
  uniformBytes = 32;
  fragmentShaderUint = qf;
  writeUniforms(e, t) {
    const i = this.uniformData;
    i && (i[0] = t.x, i[1] = t.y, i[2] = this.intensity, i[3] = this.bandHeight, i[4] = this.seed);
  }
}, qf = `
struct Params {
    resolution: vec2<f32>,
    intensity: f32,
    bandHeight: f32,
    seed: f32,
    _pad0: f32,
    _pad1: f32,
    _pad2: f32,
}

@group(0) @binding(0) var<uniform> params: Params;
@group(0) @binding(1) var src: texture_2d<u32>;

fn hash(n: f32) -> f32 {
    return fract(sin(n) * 43758.5453);
}

@fragment
fn fs_main(in: VsOut) -> @location(0) u32 {
    let lw = max(i32(params.resolution.x), 1);
    let lh = max(i32(params.resolution.y), 1);
    let lwf = max(params.resolution.x, 1.0);
    let lhf = max(params.resolution.y, 1.0);

    let ix = clamp(i32(floor(in.uv.x * lwf)), 0, lw - 1);
    let iy = clamp(i32(floor(in.uv.y * lhf)), 0, lh - 1);

    if (params.intensity <= 0.0) {
        let idx = textureLoad(src, vec2<i32>(ix, iy), 0).r;
        return idx;
    }

    let bandHeight = max(params.bandHeight, 1.0);
    let band = floor(in.uv.y * params.resolution.y / bandHeight);
    let bandHash = hash(band * 43.758 + params.seed);

    var sx = ix;

    if (bandHash > 0.85) {
        let shiftPx = i32(floor((bandHash - 0.5) * params.intensity * params.resolution.x * 0.16));
        sx = clamp(ix + shiftPx, 0, lw - 1);
    }

    let idx = textureLoad(src, vec2<i32>(sx, iy), 0).r;
    return idx;
}
`, Kf = [
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  3,
  1,
  3,
  1,
  3,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  3,
  1,
  3,
  1,
  3,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  3,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  5,
  1,
  1,
  1,
  5,
  1,
  1,
  1,
  5,
  1,
  1,
  3,
  1,
  1,
  1,
  1,
  1,
  1,
  5,
  5,
  5,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  5,
  1,
  5,
  1,
  5,
  1,
  5,
  1,
  5,
  1,
  5,
  1,
  3,
  1,
  3,
  1,
  1,
  1,
  5,
  1,
  1,
  1,
  5,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  5,
  1,
  1,
  1,
  5,
  1,
  1,
  1,
  5,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  5,
  1,
  5,
  1,
  5,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  3,
  1,
  3,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  5,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  3,
  1,
  1,
  1,
  5,
  1,
  1,
  1,
  5,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  3,
  1,
  3,
  1,
  1,
  1,
  1,
  1,
  1,
  5,
  1,
  1,
  1,
  1,
  5,
  1,
  1,
  1,
  1,
  3,
  3,
  3,
  3,
  3,
  3,
  3,
  3,
  1,
  3,
  3,
  1,
  1,
  5,
  5,
  5,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  5,
  1,
  5,
  1,
  1,
  5,
  1,
  1,
  1,
  1,
  3,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  3,
  1,
  1,
  1,
  1,
  1,
  5,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  5,
  5,
  5,
  1,
  1,
  1,
  1,
  1,
  1,
  5,
  1,
  1,
  5,
  1,
  1,
  1,
  1,
  3,
  1,
  1,
  3,
  3,
  3,
  3,
  1,
  1,
  1,
  1,
  1,
  5,
  1,
  5,
  1,
  5,
  1,
  3,
  3,
  3,
  3,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  3,
  3,
  1,
  5,
  1,
  1,
  1,
  5,
  1,
  1,
  3,
  1,
  1,
  5,
  1,
  5,
  1,
  1,
  1,
  1,
  3,
  1,
  1,
  3,
  1,
  1,
  1,
  1,
  3,
  1,
  1,
  1,
  1,
  5,
  1,
  5,
  1,
  5,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  5,
  1,
  5,
  1,
  5,
  1,
  3,
  1,
  3,
  1,
  5,
  1,
  5,
  1,
  1,
  1,
  3,
  1,
  1,
  1,
  1,
  1,
  5,
  1,
  1,
  1,
  3,
  1,
  1,
  5,
  1,
  1,
  5,
  1,
  5,
  1,
  3,
  3,
  3,
  3,
  1,
  1,
  1,
  1,
  3,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  3,
  3,
  1,
  5,
  1,
  1,
  1,
  5,
  1,
  1,
  3,
  1,
  1,
  5,
  1,
  5,
  1,
  1,
  3,
  1,
  1,
  1,
  1,
  1,
  5,
  1,
  5,
  1,
  1,
  3,
  1,
  5,
  1,
  1,
  1,
  5,
  1,
  5,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  3,
  1,
  3,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  5,
  5,
  5,
  1,
  1,
  1,
  1,
  1,
  1,
  5,
  1,
  5,
  1,
  3,
  1,
  1,
  5,
  5,
  5,
  1,
  1,
  5,
  1,
  1,
  1,
  3,
  1,
  5,
  1,
  1,
  5,
  1,
  1,
  5,
  1,
  3,
  3,
  3,
  3,
  1,
  1,
  1,
  1,
  3,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  5,
  1,
  1,
  1,
  1,
  5,
  1,
  1,
  5,
  1,
  5,
  1,
  3,
  1,
  5,
  1,
  1,
  1,
  5,
  1,
  5,
  1,
  1,
  3,
  1,
  1,
  5,
  1,
  5,
  1,
  1,
  1,
  5,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  5,
  1,
  1,
  1,
  1,
  1,
  5,
  1,
  1,
  1,
  5,
  1,
  5,
  1,
  5,
  1,
  5,
  1,
  3,
  1,
  5,
  1,
  5,
  1,
  5,
  1,
  5,
  1,
  3,
  1,
  1,
  1,
  5,
  1,
  5,
  1,
  3,
  1,
  5,
  1,
  1,
  1,
  3,
  1,
  1,
  1,
  1,
  1,
  5,
  1,
  1,
  1,
  3,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  5,
  1,
  5,
  1,
  1,
  1,
  1,
  1,
  5,
  1,
  1,
  1,
  5,
  1,
  1,
  5,
  1,
  5,
  1,
  3,
  1,
  5,
  1,
  1,
  1,
  5,
  1,
  5,
  1,
  3,
  1,
  3,
  1,
  5,
  1,
  5,
  1,
  3,
  1,
  5,
  1,
  1,
  3,
  1,
  3,
  1,
  1,
  1,
  5,
  1,
  5,
  1,
  3,
  1,
  3,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  5,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  5,
  1,
  1,
  5,
  1,
  1,
  5,
  1,
  5,
  1,
  3,
  1,
  1,
  5,
  5,
  5,
  1,
  1,
  5,
  1,
  3,
  1,
  3,
  1,
  5,
  1,
  5,
  1,
  3,
  1,
  5,
  1,
  1,
  1,
  3,
  1,
  1,
  1,
  1,
  1,
  5,
  1,
  1,
  1,
  3,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  3,
  1,
  3,
  1,
  3,
  1,
  3,
  1,
  5,
  1,
  3,
  1,
  3,
  1,
  3,
  1,
  1,
  5,
  1,
  5,
  1,
  1,
  5,
  1,
  5,
  1,
  3,
  1,
  1,
  1,
  5,
  1,
  1,
  1,
  5,
  1,
  3,
  1,
  3,
  1,
  5,
  1,
  5,
  1,
  3,
  1,
  5,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  5,
  1,
  1,
  1,
  3,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  5,
  1,
  3,
  1,
  3,
  1,
  3,
  1,
  1,
  5,
  1,
  5,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  5,
  1,
  1,
  3,
  3,
  3,
  1,
  1,
  1,
  1,
  5,
  1,
  1,
  1,
  3,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  3,
  1,
  3,
  1,
  3,
  1,
  3,
  1,
  5,
  1,
  1,
  1,
  1,
  1,
  3,
  1,
  1,
  5,
  1,
  1,
  1,
  1,
  16,
  1,
  1,
  1,
  16,
  1,
  1,
  1,
  16,
  1,
  1,
  1,
  16,
  1,
  1,
  1,
  16,
  1,
  1,
  1,
  16,
  1,
  1,
  1,
  5,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  5,
  1,
  1,
  1,
  1,
  3,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  5,
  1,
  1,
  1,
  3,
  1,
  3,
  1,
  1,
  1,
  1,
  1,
  16,
  16,
  1,
  1,
  16,
  16,
  1,
  1,
  16,
  16,
  1,
  1,
  16,
  16,
  1,
  1,
  16,
  16,
  1,
  1,
  16,
  16,
  1,
  1,
  1,
  1,
  1,
  1,
  3,
  3,
  3,
  1,
  1,
  5,
  1,
  1,
  1,
  1,
  1,
  3,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  5,
  1,
  1,
  1,
  3,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  5,
  1,
  1,
  5,
  1,
  1,
  1,
  3,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  3,
  1,
  1,
  1,
  5,
  1,
  1,
  1,
  1,
  1,
  1,
  16,
  16,
  16,
  16,
  16,
  16,
  16,
  16,
  16,
  16,
  16,
  16,
  16,
  16,
  16,
  16,
  16,
  16,
  16,
  16,
  16,
  16,
  16,
  16,
  16,
  16,
  1,
  16,
  1,
  1,
  1,
  1,
  1,
  1,
  5,
  1,
  1,
  5,
  1,
  5,
  1,
  3,
  1,
  3,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  3,
  1,
  3,
  1,
  1,
  1,
  5,
  1,
  1,
  1,
  1,
  16,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  16,
  1,
  16,
  1,
  1,
  5,
  5,
  5,
  1,
  1,
  1,
  1,
  5,
  1,
  1,
  1,
  3,
  1,
  1,
  5,
  5,
  5,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  3,
  1,
  3,
  1,
  1,
  3,
  1,
  1,
  3,
  1,
  1,
  1,
  1,
  1,
  5,
  5,
  1,
  1,
  16,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  16,
  1,
  16,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  5,
  1,
  1,
  1,
  5,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  3,
  1,
  3,
  1,
  3,
  1,
  3,
  1,
  1,
  1,
  5,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  16,
  1,
  1,
  1,
  16,
  16,
  16,
  16,
  1,
  1,
  16,
  1,
  1,
  1,
  1,
  16,
  1,
  16,
  16,
  16,
  16,
  16,
  1,
  1,
  1,
  1,
  1,
  16,
  1,
  16,
  1,
  1,
  5,
  5,
  5,
  5,
  5,
  5,
  5,
  5,
  5,
  5,
  5,
  5,
  5,
  5,
  1,
  5,
  1,
  5,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  3,
  1,
  3,
  1,
  1,
  3,
  1,
  1,
  1,
  5,
  1,
  5,
  5,
  5,
  5,
  5,
  1,
  1,
  16,
  1,
  1,
  1,
  16,
  1,
  1,
  1,
  16,
  1,
  16,
  1,
  1,
  1,
  1,
  16,
  1,
  1,
  1,
  16,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  16,
  1,
  16,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  5,
  1,
  1,
  1,
  5,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  3,
  1,
  1,
  5,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  16,
  1,
  1,
  1,
  16,
  16,
  16,
  16,
  1,
  1,
  16,
  1,
  1,
  1,
  1,
  16,
  1,
  1,
  1,
  16,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  16,
  1,
  16,
  1,
  1,
  3,
  3,
  3,
  3,
  3,
  3,
  3,
  3,
  3,
  3,
  3,
  3,
  1,
  1,
  5,
  5,
  5,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  5,
  5,
  5,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  5,
  5,
  5,
  5,
  1,
  1,
  16,
  1,
  1,
  1,
  16,
  1,
  1,
  1,
  16,
  1,
  16,
  1,
  1,
  1,
  1,
  16,
  1,
  1,
  1,
  16,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  16,
  1,
  16,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  3,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  5,
  1,
  1,
  1,
  5,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  16,
  1,
  1,
  1,
  16,
  1,
  1,
  1,
  16,
  1,
  16,
  1,
  1,
  1,
  1,
  16,
  1,
  1,
  1,
  16,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  16,
  1,
  16,
  1,
  1,
  5,
  5,
  5,
  1,
  1,
  1,
  1,
  1,
  5,
  1,
  1,
  1,
  1,
  3,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  5,
  1,
  5,
  1,
  5,
  5,
  5,
  5,
  5,
  5,
  5,
  5,
  5,
  5,
  5,
  1,
  1,
  16,
  1,
  1,
  1,
  16,
  16,
  16,
  16,
  1,
  1,
  16,
  16,
  16,
  16,
  1,
  16,
  1,
  1,
  1,
  16,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  16,
  1,
  1,
  1,
  1,
  1,
  1,
  5,
  1,
  1,
  5,
  1,
  5,
  1,
  1,
  1,
  1,
  3,
  1,
  1,
  1,
  1,
  1,
  3,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  5,
  1,
  1,
  1,
  5,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  16,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  16,
  16,
  1,
  16,
  1,
  1,
  5,
  5,
  5,
  5,
  1,
  5,
  1,
  1,
  5,
  1,
  1,
  1,
  5,
  1,
  1,
  3,
  3,
  3,
  3,
  3,
  1,
  3,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  5,
  5,
  5,
  1,
  1,
  1,
  1,
  1,
  5,
  5,
  5,
  5,
  5,
  5,
  1,
  1,
  16,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  16,
  16,
  1,
  16,
  1,
  1,
  1,
  1,
  1,
  1,
  5,
  1,
  1,
  1,
  1,
  1,
  5,
  5,
  1,
  5,
  1,
  1,
  1,
  1,
  1,
  1,
  3,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  5,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  5,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  16,
  1,
  1,
  1,
  16,
  16,
  16,
  16,
  1,
  1,
  1,
  16,
  16,
  16,
  1,
  1,
  1,
  16,
  16,
  16,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  16,
  1,
  1,
  5,
  5,
  5,
  1,
  1,
  1,
  1,
  1,
  1,
  5,
  1,
  1,
  5,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  5,
  1,
  5,
  5,
  5,
  5,
  5,
  5,
  5,
  5,
  1,
  1,
  1,
  3,
  3,
  3,
  3,
  1,
  1,
  16,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  16,
  1,
  16,
  1,
  1,
  1,
  16,
  1,
  16,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  16,
  1,
  16,
  1,
  1,
  1,
  1,
  1,
  5,
  1,
  1,
  1,
  1,
  5,
  1,
  1,
  1,
  1,
  1,
  1,
  5,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  3,
  3,
  3,
  1,
  1,
  1,
  5,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  3,
  1,
  1,
  1,
  1,
  1,
  1,
  16,
  1,
  1,
  1,
  1,
  16,
  16,
  16,
  1,
  1,
  1,
  16,
  16,
  16,
  1,
  1,
  16,
  16,
  16,
  16,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  16,
  1,
  16,
  1,
  1,
  5,
  5,
  1,
  1,
  5,
  5,
  5,
  5,
  1,
  1,
  1,
  5,
  5,
  5,
  5,
  1,
  5,
  1,
  1,
  1,
  1,
  1,
  1,
  3,
  1,
  1,
  1,
  3,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  3,
  1,
  1,
  5,
  1,
  1,
  1,
  1,
  16,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  16,
  1,
  16,
  1,
  1,
  1,
  16,
  1,
  16,
  1,
  1,
  1,
  16,
  1,
  1,
  1,
  1,
  1,
  1,
  16,
  1,
  16,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  5,
  1,
  1,
  1,
  1,
  5,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  3,
  1,
  3,
  1,
  3,
  3,
  3,
  3,
  3,
  3,
  3,
  3,
  3,
  3,
  3,
  3,
  3,
  1,
  1,
  5,
  1,
  5,
  5,
  1,
  1,
  16,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  16,
  1,
  16,
  1,
  1,
  1,
  16,
  1,
  16,
  1,
  1,
  1,
  16,
  1,
  1,
  1,
  1,
  1,
  1,
  16,
  1,
  16,
  1,
  1,
  5,
  5,
  5,
  5,
  5,
  5,
  5,
  5,
  5,
  5,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  3,
  1,
  1,
  1,
  3,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  5,
  1,
  1,
  1,
  1,
  16,
  1,
  1,
  1,
  16,
  16,
  16,
  16,
  1,
  1,
  1,
  16,
  16,
  16,
  1,
  1,
  1,
  16,
  16,
  16,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  16,
  1,
  16,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  3,
  3,
  3,
  1,
  1,
  1,
  1,
  1,
  1,
  5,
  1,
  1,
  1,
  1,
  1,
  1,
  5,
  1,
  1,
  1,
  1,
  5,
  1,
  1,
  16,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  16,
  1,
  16,
  1,
  1,
  3,
  3,
  3,
  3,
  3,
  1,
  1,
  3,
  1,
  3,
  1,
  3,
  3,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  5,
  1,
  5,
  5,
  5,
  5,
  5,
  5,
  1,
  5,
  1,
  1,
  5,
  1,
  1,
  1,
  16,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  16,
  1,
  16,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  3,
  1,
  1,
  1,
  3,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  5,
  1,
  1,
  1,
  1,
  1,
  1,
  5,
  1,
  1,
  5,
  1,
  1,
  1,
  1,
  1,
  16,
  16,
  16,
  16,
  16,
  16,
  16,
  16,
  16,
  16,
  16,
  16,
  16,
  16,
  16,
  16,
  16,
  16,
  16,
  16,
  16,
  16,
  16,
  16,
  16,
  16,
  1,
  16,
  1,
  1,
  1,
  1,
  5,
  5,
  5,
  1,
  1,
  3,
  1,
  1,
  3,
  1,
  3,
  3,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  3,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  3,
  1,
  1,
  1,
  1,
  5,
  1,
  1,
  1,
  3,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  5,
  1,
  1,
  1,
  5,
  1,
  1,
  3,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  3,
  1,
  3,
  3,
  3,
  3,
  3,
  3,
  3,
  3,
  1,
  3,
  1,
  1,
  5,
  1,
  1,
  1,
  3,
  1,
  3,
  1,
  1,
  1,
  1,
  16,
  16,
  1,
  1,
  16,
  16,
  1,
  1,
  16,
  16,
  1,
  1,
  16,
  16,
  1,
  1,
  16,
  16,
  1,
  1,
  16,
  16,
  1,
  1,
  1,
  1,
  5,
  5,
  5,
  1,
  5,
  1,
  5,
  1,
  1,
  1,
  3,
  1,
  1,
  3,
  3,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  3,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  3,
  1,
  1,
  5,
  1,
  1,
  1,
  1,
  1,
  3,
  1,
  1,
  5,
  1,
  1,
  1,
  16,
  1,
  1,
  1,
  16,
  1,
  1,
  1,
  16,
  1,
  1,
  1,
  16,
  1,
  1,
  1,
  16,
  1,
  1,
  1,
  16,
  1,
  1,
  1,
  1,
  1,
  1,
  5,
  1,
  1,
  1,
  5,
  1,
  1,
  1,
  1,
  3,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  5,
  1,
  1,
  1,
  1,
  1,
  5,
  1,
  1,
  1,
  1,
  5,
  1,
  1,
  1,
  5,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  3,
  3,
  3,
  1,
  1,
  5,
  5,
  5,
  1,
  1,
  3,
  3,
  1,
  3,
  1,
  3,
  3,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  5,
  1,
  5,
  5,
  5,
  5,
  5,
  1,
  1,
  3,
  1,
  5,
  1,
  5,
  5,
  5,
  1,
  1,
  1,
  5,
  1,
  3,
  1,
  5,
  1,
  5,
  1,
  5,
  1,
  5,
  1,
  3,
  1,
  5,
  1,
  3,
  1,
  3,
  1,
  3,
  1,
  5,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  3,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  5,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  3,
  1,
  1,
  5,
  1,
  1,
  1,
  1,
  1,
  5,
  1,
  1,
  3,
  1,
  5,
  1,
  5,
  1,
  5,
  1,
  5,
  1,
  3,
  1,
  5,
  1,
  3,
  1,
  3,
  1,
  3,
  1,
  1,
  5,
  5,
  5,
  5,
  5,
  5,
  5,
  5,
  5,
  1,
  1,
  3,
  3,
  3,
  1,
  3,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  3,
  1,
  3,
  1,
  3,
  1,
  3,
  1,
  1,
  1,
  1,
  5,
  5,
  5,
  5,
  1,
  1,
  1,
  3,
  1,
  5,
  1,
  5,
  1,
  5,
  1,
  5,
  1,
  1,
  1,
  5,
  1,
  3,
  1,
  3,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  5,
  1,
  1,
  1,
  1,
  1,
  3,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  3,
  1,
  3,
  1,
  3,
  1,
  3,
  1,
  1,
  1,
  5,
  1,
  1,
  1,
  1,
  1,
  1,
  3,
  1,
  1,
  5,
  1,
  5,
  1,
  5,
  1,
  1,
  5,
  1,
  1,
  5,
  1,
  1,
  1,
  1,
  3,
  3,
  3,
  3,
  3,
  1,
  1,
  1,
  1,
  5,
  1,
  1,
  1,
  1,
  5,
  1,
  1,
  3,
  1,
  3,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  3,
  1,
  1,
  1,
  3,
  1,
  3,
  1,
  1,
  5,
  1,
  1,
  1,
  3,
  3,
  3,
  3,
  1,
  1,
  5,
  1,
  1,
  5,
  1,
  1,
  5,
  1,
  1,
  5,
  1,
  1,
  5,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  3,
  1,
  1,
  5,
  1,
  5,
  1,
  1,
  1,
  1,
  5,
  1,
  1,
  1,
  3,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  5,
  1,
  1,
  1,
  1,
  1,
  5,
  1,
  1,
  1,
  3,
  1,
  1,
  1,
  1,
  1,
  5,
  1,
  1,
  5,
  1,
  5,
  1,
  1,
  5,
  1,
  1,
  5,
  1,
  1,
  5,
  5,
  5,
  5,
  5,
  5,
  5,
  1,
  1,
  3,
  1,
  1,
  5,
  1,
  1,
  5,
  1,
  1,
  5,
  1,
  3,
  1,
  3,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  5,
  1,
  5,
  5,
  5,
  5,
  5,
  1,
  1,
  1,
  3,
  1,
  1,
  3,
  1,
  1,
  5,
  1,
  1,
  1,
  1,
  5,
  1,
  1,
  1,
  5,
  1,
  1,
  1,
  5,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  5,
  1,
  1,
  3,
  1,
  1,
  1,
  5,
  1,
  5,
  1,
  5,
  1,
  1,
  1,
  3,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  5,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  3,
  1,
  1,
  3,
  1,
  1,
  5,
  1,
  1,
  3,
  1,
  1,
  1,
  1,
  3,
  1,
  5,
  1,
  1,
  1,
  1,
  5,
  1,
  1,
  1,
  1,
  3,
  1,
  1,
  1,
  5,
  1,
  1,
  3,
  1,
  1,
  1,
  5,
  1,
  1,
  5,
  1,
  1,
  1,
  3,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  3,
  3,
  3,
  3,
  1,
  3,
  1,
  1,
  3,
  1,
  1,
  5,
  1,
  1,
  1,
  3,
  1,
  1,
  5,
  1,
  1,
  1,
  5,
  1,
  1,
  3,
  1,
  1,
  5,
  1,
  1,
  3,
  1,
  3,
  1,
  1,
  1,
  5,
  1,
  1,
  3,
  1,
  1,
  1,
  1,
  5,
  1,
  5,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  3,
  1,
  1,
  1,
  1,
  1,
  1,
  3,
  1,
  3,
  1,
  3,
  1,
  5,
  1,
  3,
  1,
  3,
  1,
  5,
  1,
  5,
  1,
  1,
  5,
  1,
  3,
  1,
  3,
  1,
  5,
  1,
  1,
  1,
  3,
  1,
  1,
  3,
  1,
  1,
  5,
  1,
  1,
  3,
  1,
  1,
  1,
  1,
  5,
  1,
  1,
  3,
  3,
  3,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  3,
  1,
  3,
  3,
  3,
  3,
  1,
  1,
  3,
  1,
  1,
  3,
  1,
  1,
  5,
  1,
  1,
  1,
  1,
  1,
  1,
  5,
  1,
  1,
  1,
  5,
  1,
  1,
  3,
  1,
  1,
  5,
  1,
  3,
  1,
  3,
  1,
  3,
  1,
  3,
  1,
  5,
  1,
  1,
  1,
  3,
  1,
  1,
  1,
  1,
  1,
  3,
  1,
  1,
  1,
  3,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  3,
  1,
  1,
  1,
  1,
  1,
  3,
  3,
  3,
  1,
  1,
  1,
  1,
  5,
  1,
  1,
  1,
  5,
  1,
  1,
  1,
  1,
  1,
  5,
  1,
  1,
  1,
  3,
  1,
  1,
  5,
  1,
  1,
  1,
  3,
  1,
  1,
  3,
  1,
  1,
  5,
  1,
  1,
  1,
  1,
  3,
  3,
  3,
  3,
  3,
  3,
  1,
  3,
  1,
  3,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  3,
  1,
  1,
  1,
  3,
  1,
  1,
  5,
  1,
  5,
  1,
  5,
  1,
  5,
  5,
  5,
  5,
  5,
  1,
  1,
  1,
  1,
  3,
  1,
  5,
  1,
  5,
  1,
  1,
  3,
  1,
  1,
  3,
  1,
  5,
  1,
  5,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  3,
  1,
  1,
  1,
  3,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  3,
  1,
  3,
  1,
  3,
  1,
  3,
  1,
  1,
  1,
  5,
  1,
  1,
  1,
  5,
  1,
  1,
  1,
  1,
  1,
  1,
  5,
  1,
  1,
  3,
  1,
  1,
  5,
  1,
  1,
  1,
  3,
  1,
  1,
  3,
  1,
  1,
  5,
  1,
  1,
  5,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  3,
  3,
  3,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  3,
  1,
  1,
  1,
  3,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  5,
  1,
  5,
  1,
  3,
  1,
  1,
  1,
  1,
  1,
  1,
  3,
  1,
  1,
  3,
  1,
  1,
  1,
  1,
  5,
  1,
  5,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  3,
  1,
  1,
  3,
  3,
  3,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  3,
  3,
  3,
  1,
  1,
  5,
  1,
  1,
  3,
  1,
  1,
  3,
  1,
  1,
  1,
  3,
  1,
  1,
  3,
  1,
  1,
  3,
  1,
  1,
  5,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  3,
  1,
  3,
  1,
  3,
  1,
  3,
  1,
  1,
  1,
  3,
  1,
  1,
  1,
  3,
  1,
  1,
  3,
  1,
  3,
  1,
  3,
  1,
  3,
  1,
  1,
  3,
  3,
  1,
  3,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  3,
  1,
  3,
  1,
  3,
  3,
  3,
  3,
  1,
  1,
  1,
  1,
  3,
  1,
  1,
  1,
  3,
  1,
  1,
  1,
  1,
  1,
  3,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  3,
  1,
  3,
  1,
  3,
  1,
  1,
  1,
  3,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  3,
  3,
  3,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1,
  1
], jf = class {
  currentState = "disabled";
  stateEnteredAt = 0;
  isInitSettled = !1;
  initSettledAt = 0;
  isSkipped = !1;
  isReducedMotion = !1;
  ramp;
  live;
  effects;
  logo;
  logoSrc;
  logoDest = new y(0, 0);
  background = new w(0, 0, 0, 0);
  timeProvider;
  glitch = null;
  skipTarget = null;
  onSkipEvent;
  constructor(e = {}, t = () => performance.now()) {
    this.timeProvider = t, this.ramp = Xf(e.colorDark, e.colorLight), this.live = ht(this.ramp), this.effects = new oa(t), this.logo = li.fromIndexedPixels(80, 68, Uint8Array.from(Kf)), this.logoSrc = new w(0, 0, 80, 68), this.onSkipEvent = (i) => {
      i.cancelable && !Qf(i) && i.preventDefault(), this.skip();
    };
  }
  get state() {
    return this.currentState;
  }
  get isVisible() {
    return this.currentState === "fadingIn" || this.currentState === "shown" || this.currentState === "fadingOut";
  }
  get palette() {
    return this.live;
  }
  get dissolveEffect() {
    return this.glitch;
  }
  start(e = !1) {
    this.currentState === "disabled" && (this.isReducedMotion = e, this.enter("fadingIn", this.timeProvider()), e ? (this.live.copyFrom(this.ramp), this.isSkipped = !0) : this.effects.add(new ot(this.live, this.ramp, 250)));
  }
  enableDissolve() {
    this.glitch || (this.glitch = new Wf(), this.glitch.bandHeight = 3, this.glitch.intensity = 0);
  }
  advance() {
    if (!(this.currentState === "disabled" || this.currentState === "done")) {
      for (this.effects.update(this.live); this.transition(); ) ;
      this.updateDissolve(this.timeProvider() - this.stateEnteredAt);
    }
  }
  draw(e, t) {
    this.background.set(0, 0, t.x, t.y), e.drawRectFill(this.background, 1), this.logoDest.set(Math.floor((t.x - 80) / 2), Math.floor((t.y - 68) / 2)), e.drawSprite(this.logo, this.logoSrc, this.logoDest);
  }
  markInitSettled() {
    this.isInitSettled || (this.isInitSettled = !0, this.initSettledAt = this.timeProvider());
  }
  skip() {
    this.currentState === "disabled" || this.currentState === "done" || (this.isSkipped = !0);
  }
  attachSkipInput(e) {
    this.detachSkipInput(), typeof e?.addEventListener == "function" && (this.skipTarget = e, e.addEventListener("keydown", this.onSkipEvent, { capture: !0 }), e.addEventListener("pointerdown", this.onSkipEvent, { capture: !0 }));
  }
  detachSkipInput() {
    this.skipTarget && (this.skipTarget.removeEventListener("keydown", this.onSkipEvent, { capture: !0 }), this.skipTarget.removeEventListener("pointerdown", this.onSkipEvent, { capture: !0 }), this.skipTarget = null);
  }
  transition() {
    const e = this.timeProvider(), t = e - this.stateEnteredAt;
    return this.currentState === "fadingIn" ? this.isSkipped ? (this.enter("shown", e), !0) : t >= 250 ? (this.enter("shown", this.stateEnteredAt + 250), !0) : !1 : this.currentState === "shown" ? this.leaveShown(e, t) : this.currentState === "fadingOut" && t >= 400 ? (this.enter("done", this.stateEnteredAt + 400), this.effects.clear(), !0) : !1;
  }
  leaveShown(e, t) {
    if (!this.isInitSettled) return !1;
    if (this.isSkipped) this.enter("fadingOut", e);
    else if (t >= 900) this.enter("fadingOut", Math.max(this.stateEnteredAt + 900, this.initSettledAt));
    else return !1;
    if (this.effects.clear(), this.isReducedMotion)
      this.live.copyFrom(ht(this.live)), this.stateEnteredAt -= 400;
    else {
      const i = new ot(this.live, ht(this.live), 400);
      this.effects.add(i), i.update(this.live, e - this.stateEnteredAt);
    }
    return !0;
  }
  updateDissolve(e) {
    const t = this.glitch;
    if (t) {
      if (t.seed = e, this.currentState === "fadingIn") {
        const i = Math.min(1, e / 250);
        t.intensity = ds * (1 - i);
        return;
      }
      if (this.currentState === "fadingOut") {
        const i = Math.min(1, e / 400);
        t.intensity = ds * i;
        return;
      }
      t.intensity = 0;
    }
  }
  enter(e, t) {
    this.currentState = e, this.stateEnteredAt = t;
  }
};
function Qf(e) {
  return e instanceof KeyboardEvent ? e.ctrlKey || e.metaKey || e.altKey || /^F([1-9]|1[0-2])$/.test(e.key) : !1;
}
var Zf = "reducedmotion", Jf = "noreducedmotion", Qa = "(prefers-reduced-motion: reduce)";
function fs(e) {
  return e.urlForceOff ? !1 : e.urlForceOn ? !0 : e.platformPrefersReduced;
}
function ps() {
  const e = typeof globalThis.location?.search == "string" ? globalThis.location.search : "";
  if (!e) return {
    forceOn: !1,
    forceOff: !1
  };
  try {
    const t = new URLSearchParams(e);
    return {
      forceOn: t.has(Zf),
      forceOff: t.has(Jf)
    };
  } catch (t) {
    return console.warn("[BT] Failed to parse reduced-motion URL flags:", t), {
      forceOn: !1,
      forceOff: !1
    };
  }
}
function e0() {
  if (typeof globalThis.matchMedia != "function") return !1;
  try {
    return globalThis.matchMedia(Qa).matches;
  } catch {
    return !1;
  }
}
var Xr = class Za {
  onChange = null;
  handleChange;
  mediaQueryList = null;
  lastNotified = !1;
  constructor() {
    this.handleChange = (t) => {
      const i = ps(), r = fs({
        urlForceOn: i.forceOn,
        urlForceOff: i.forceOff,
        platformPrefersReduced: t.matches
      });
      r !== this.lastNotified && (this.lastNotified = r, this.onChange?.(r));
    };
  }
  static get isPreferred() {
    const t = ps();
    return fs({
      urlForceOn: t.forceOn,
      urlForceOff: t.forceOff,
      platformPrefersReduced: e0()
    });
  }
  attach(t) {
    if (typeof globalThis.matchMedia == "function") {
      this.onChange = t, this.lastNotified = Za.isPreferred;
      try {
        const i = globalThis.matchMedia(Qa);
        i.addEventListener("change", this.handleChange), this.mediaQueryList = i;
      } catch (i) {
        console.warn("[BT] matchMedia failed:", i);
      }
    }
  }
  detach() {
    this.mediaQueryList?.removeEventListener("change", this.handleChange), this.mediaQueryList = null, this.onChange = null;
  }
}, t0 = class {
  engine;
  constructor(e) {
    this.engine = e;
  }
  async runDemoInitWithSplash(e, t) {
    const i = this.engine.splash;
    return !i || this.engine.isRestartAfterSplash ? this.engine.lifecycle.runDemoInit(e) : this.runDemoInitBehindSplash(e, i, t.displaySize);
  }
  async runSplash(e) {
    const t = this.engine.splash, i = this.engine.renderer;
    !t || !i || await new Promise((r, n) => {
      const s = () => {
        try {
          if (t.advance(), t.state === "done") {
            r();
            return;
          }
          i.beginFrame(), i.setCameraOffset(y.zero()), t.draw(i, e), i.endFrame(0);
        } catch (a) {
          n(a instanceof Error ? a : new Error(String(a)));
          return;
        }
        requestAnimationFrame(s);
      };
      requestAnimationFrame(s);
    });
  }
  async runDemoInitBehindSplash(e, t, i) {
    const r = Xr.isPreferred;
    if (this.engine.palettes.installPalette(t.palette), this.engine.palettes.beginPaletteCapture(), t.attachSkipInput(globalThis), t.start(r), this.engine.activeBackend === "webgpu" && !r) {
      t.enableDissolve();
      const s = t.dissolveEffect;
      s && this.engine.effectAdd(s);
    }
    const n = this.engine.lifecycle.runDemoInit(e).then((s) => (t.markInitSettled(), s));
    try {
      const [s, a] = await Promise.allSettled([n, this.runSplash(i)]);
      if (a.status === "rejected") throw a.reason;
      return s.status === "fulfilled" ? s.value : !1;
    } finally {
      t.detachSkipInput();
      const s = t.dissolveEffect;
      s && this.engine.effectRemove(s), this.engine.palettes.endPaletteCapture(r), this.engine.lifecycle.drainInputEdges(0);
    }
  }
};
function i0(e) {
  return Yf(e.isSplashEnabled) ? new jf({
    colorDark: e.splashColorDark,
    colorLight: e.splashColorLight
  }) : null;
}
function r0(e) {
  return e === null || e.state === "done";
}
var n0 = class {
  engine;
  isInitInProgress = !1;
  isSplashResolved = !1;
  wakeLock = null;
  orientation = null;
  rendererSetup;
  splashBoot;
  constructor(e) {
    this.engine = e, this.rendererSetup = new Gf(e), this.splashBoot = new t0(e);
  }
  async init(e, t) {
    if (this.isInitInProgress)
      return console.error("[BT] init() ignored: another init() is still in progress"), !1;
    this.isInitInProgress = !0;
    try {
      return await this.engine.seekChain, await this.runInit(e, t);
    } finally {
      this.isInitInProgress = !1;
    }
  }
  stop() {
    this.engine.loop?.stop(), this.engine.isSeekParked = !1, this.engine.subsystems.clearInputSubsystems(), this.wakeLock?.detach(), this.wakeLock = null, this.orientation?.detach(), this.orientation = null, this.engine.reducedMotion?.detach(), this.engine.reducedMotion = null, this.engine.responsive.detach(), this.engine.capture.isFrameCaptureShortcutInFlight = !1, this.engine.capture.frameCaptureShortcutGeneration++;
  }
  async hotReplaceDemo(e) {
    if (typeof e.update != "function" || typeof e.render != "function")
      return console.error("[BT] Hot reload failed; keeping the previous version running: the new demo is missing update() or render()"), !1;
    const t = this.engine.hwSettings?.displaySize.clone();
    try {
      if (!await e.init())
        return console.error("[BT] Hot reload failed; keeping the previous version running: demo initialization failed"), !1;
    } catch (r) {
      return console.error("[BT] Hot reload failed; keeping the previous version running:", r), !1;
    }
    this.installDemo(e);
    const i = this.engine.hwSettings?.displaySize;
    return t && i && !i.isEqual(t) && e.onDisplayResize?.(i.clone()), !0;
  }
  async runDemoInit(e) {
    try {
      return await e.init() ? !0 : (console.error("[BT] Demo initialization failed"), this.engine.subsystems.clearInputSubsystems(), !1);
    } catch (t) {
      return console.error("[BT] Demo initialization threw", t), this.engine.subsystems.clearInputSubsystems(), !1;
    }
  }
  drainInputEdges(e) {
    this.engine.keyboard?.endUpdate(), this.engine.pointer?.endUpdate(), this.engine.pointer?.endFrame(), this.engine.gamepad?.endFrame(), this.engine.gamepad?.endUpdate(e);
  }
  installDemo(e) {
    this.engine.demo = e;
  }
  async runInit(e, t) {
    if (console.log(`[BT] Initializing engine v${f.VERSION_MAJOR}.${f.VERSION_MINOR}.${f.VERSION_PATCH}`), this.engine.stop(), this.engine.loop = null, this.releaseRenderer(), this.engine.palette = null, this.engine.paletteEffects.clear(), this.engine.pendingCameraReset = !1, this.engine.demo = e, this.engine.canvas = t, this.engine.isDevGuardActive = Ve(), console.log("[BT] Reading hardware configuration"), !this.rendererSetup.loadHardwareSettings(e)) return !1;
    const i = this.engine.hwSettings;
    if (!i) return !1;
    const r = 1e3 / i.targetFPS;
    if (this.engine.updateIntervalMs = r, this.engine.diagnostics.isCollectAudioMetersEnabled = i.isOverlayEnabled !== !1 && i.isOverlayAudioMetersEnabled === !0, console.log("[BT] Hardware settings:", {
      displaySize: `${i.displaySize.x}x${i.displaySize.y}`,
      targetFPS: i.targetFPS
    }), !await this.rendererSetup.initRenderer(t, i)) return !1;
    this.engine.systemFont = nf(), this.engine.subsystems.setupOverlay(), this.engine.subsystems.attachInputSubsystems(t), this.engine.subsystems.attachAudioSubsystem(t), this.engine.isRestartAfterSplash = this.isSplashResolved && r0(this.engine.splash), this.engine.isRestartAfterSplash || (this.engine.splash = i0(i), this.isSplashResolved = !0);
    const n = hf();
    if (n !== null && (this.engine.random.seed(n), console.log(`[BT] Seeded BT.random from ?seed=${n}`)), console.log("[BT] Initializing demo"), this.engine.bootRandomState = this.engine.random.getState(), this.engine.bootRandomSeed = this.engine.random.seedValue, this.engine.isSeekParked = !1, !await this.splashBoot.runDemoInitWithSplash(e, i)) return !1;
    const s = i.isDetectingDroppedFrames === !0 || i.isOverlayTimingChartEnabled === !0 ? (a) => this.engine.diagnostics.handleFrameDrop(a, i.isDetectingDroppedFrames === !0) : void 0;
    return this.engine.diagnostics.isCollectRendererDiagnosticsEnabled = td(i), this.engine.pendingUpdateMs = 0, this.engine.lastRenderClockMs = 0, this.engine.pendingUpdateSteps = 0, this.engine.pendingDrawCalls = 0, this.engine.lastCameraOffset = y.zero(), this.engine.diagnostics.reset(), this.engine.loop = new sf(r, () => this.engine.frameLoop.update(), () => this.engine.frameLoop.render(), s), this.wakeLock?.detach(), this.wakeLock = null, i.isWakeLockEnabled === !0 && (this.wakeLock = new cf(), this.wakeLock.attach()), this.orientation?.detach(), this.orientation = new Ya(), this.orientation.attach(i.preferredOrientation ?? "any", (a) => this.engine.demo?.onOrientationChange?.(a)), this.engine.subsystems.attachReducedMotion(), this.engine.responsive.attach(t), this.engine.loop.start(), console.log("[BT] Initialization complete"), !0;
  }
  releaseRenderer() {
    this.engine.activeBackend === "webgpu" && this.engine.renderer?.clearEffects(), this.engine.renderer?.destroy(), this.engine.device?.destroy(), this.engine.device = null, this.engine.context = null, this.engine.renderer = null, this.engine.activeBackend = null;
  }
}, gs = Object.freeze({
  frameMs: 0,
  updateMs: 0,
  renderMs: 0,
  updateSteps: 0,
  drawCalls: 0,
  droppedFrames: 0,
  primitiveOverflowCount: 0,
  spriteOverflowCount: 0,
  primitiveSubmittedVertices: 0,
  spriteSubmittedVertices: 0
}), ms = Object.freeze({
  levels: Object.freeze({
    main: 0,
    music: 0,
    sfx: 0
  }),
  activeVoices: 0,
  totalVoices: 0,
  voiceStealCount: 0,
  voiceDropCount: 0,
  preUnlockDropCount: 0
}), s0 = class {
  engine;
  overlayTiming = { ...gs };
  audioSnapshot = { ...ms };
  isCollectRendererDiagnosticsEnabled = !1;
  isCollectAudioMetersEnabled = !1;
  pendingRendererDiagnostics = {
    primitiveOverflowCount: 0,
    spriteOverflowCount: 0,
    primitiveSubmittedVertices: 0,
    spriteSubmittedVertices: 0
  };
  constructor(e) {
    this.engine = e;
  }
  reset() {
    Object.assign(this.overlayTiming, gs), this.resetPendingRendererDiagnostics(), Object.assign(this.audioSnapshot, ms);
  }
  commitFrame(e, t) {
    this.overlayTiming.frameMs = Math.max(0, performance.now() - e), this.overlayTiming.updateMs = this.engine.pendingUpdateMs, this.overlayTiming.renderMs = t, this.overlayTiming.updateSteps = this.engine.pendingUpdateSteps, this.overlayTiming.drawCalls = this.engine.pendingDrawCalls, this.overlayTiming.droppedFrames = 0, this.overlayTiming.primitiveOverflowCount = this.pendingRendererDiagnostics.primitiveOverflowCount, this.overlayTiming.spriteOverflowCount = this.pendingRendererDiagnostics.spriteOverflowCount, this.overlayTiming.primitiveSubmittedVertices = this.pendingRendererDiagnostics.primitiveSubmittedVertices, this.overlayTiming.spriteSubmittedVertices = this.pendingRendererDiagnostics.spriteSubmittedVertices, this.resetPendingRendererDiagnostics();
  }
  handleFrameDrop(e, t) {
    this.overlayTiming.droppedFrames = e.droppedFrames, t && console.warn(`[BT] Dropped ${e.droppedFrames} frame(s) (frame time ${e.deltaTime.toFixed(1)}ms, expected ${e.expectedInterval.toFixed(1)}ms)`);
  }
  captureRendererDiagnostics() {
    if (!this.isCollectRendererDiagnosticsEnabled || !this.engine.renderer) return;
    const e = this.engine.renderer.getFrameDiagnostics();
    this.pendingRendererDiagnostics.primitiveOverflowCount = e.primitiveOverflowCount, this.pendingRendererDiagnostics.spriteOverflowCount = e.spriteOverflowCount, this.pendingRendererDiagnostics.primitiveSubmittedVertices = e.primitiveSubmittedVertices, this.pendingRendererDiagnostics.spriteSubmittedVertices = e.spriteSubmittedVertices;
  }
  captureAudioDiagnostics() {
    !this.isCollectAudioMetersEnabled || !this.engine.audio || (this.audioSnapshot.levels = this.engine.audio.getBusLevels(), this.audioSnapshot.activeVoices = this.engine.audio.voices?.getActiveVoiceCount() ?? 0, this.audioSnapshot.totalVoices = this.engine.audio.voices?.getVoiceCount() ?? 0, this.audioSnapshot.voiceStealCount = this.engine.audio.voices?.getStealCount() ?? 0, this.audioSnapshot.voiceDropCount = this.engine.audio.voices?.getDropCount() ?? 0, this.audioSnapshot.preUnlockDropCount = this.engine.audio.getDroppedSfxCount());
  }
  resetPendingRendererDiagnostics() {
    this.pendingRendererDiagnostics.primitiveOverflowCount = 0, this.pendingRendererDiagnostics.spriteOverflowCount = 0, this.pendingRendererDiagnostics.primitiveSubmittedVertices = 0, this.pendingRendererDiagnostics.spriteSubmittedVertices = 0;
  }
}, a0 = class {
  engine;
  isCapturingPalette = !1;
  pendingPalette = null;
  constructor(e) {
    this.engine = e;
  }
  getPalette() {
    return this.isCapturingPalette ? this.pendingPalette : this.engine.palette;
  }
  setPalette(e) {
    if (this.isCapturingPalette) {
      this.pendingPalette = e;
      return;
    }
    this.installPalette(e);
  }
  beginPaletteCapture() {
    this.isCapturingPalette = !0, this.pendingPalette = null;
  }
  endPaletteCapture(e = !1) {
    const t = this.pendingPalette;
    if (this.isCapturingPalette = !1, this.pendingPalette = null, !t) {
      const r = this.engine.palette;
      r && (this.engine.paletteEffects.clear(), e ? r.copyFrom(ht(r)) : this.engine.paletteEffects.add(new ot(r, ht(r), 400)));
      return;
    }
    if (e) {
      this.installPalette(t);
      return;
    }
    const i = t.clone();
    for (let r = 1; r < t.size; r++) t.set(r, R.black);
    this.installPalette(t), this.engine.paletteEffects.add(new ot(t, i, 400));
  }
  spritesRefresh() {
    const e = this.getPalette();
    if (!e) throw new Error(j);
    let t = 0;
    for (const i of pc()) try {
      i.reindexize(e), t++;
    } catch (r) {
      console.error("[BT] spritesRefresh: failed to reindexize sheet, keeping its old palette indices:", r);
    }
    console.log(`[BT] Refreshed ${t} sprite sheet(s) against current palette`);
  }
  paletteCycle(e, t, i) {
    const r = this.getPalette();
    if (!r) throw new Error(j);
    if (!Number.isFinite(i)) throw new Error(`paletteCycle: 'speed' should be a number (got ${i}).`);
    if (!Number.isInteger(e) || !Number.isInteger(t) || e >= t) throw new Error(`paletteCycle: start must be an integer less than end, got [${e}, ${t}].`);
    this.assertEffectRange(e, t, r.size), this.engine.paletteEffects.add(new bc(e, t, i));
  }
  paletteFade(e, t, i) {
    const r = this.getPalette();
    if (!r) throw new Error(j);
    this.assertFiniteDuration("paletteFade", t), this.engine.paletteEffects.add(new Ac(r, e, t, i));
  }
  paletteFadeExposure(e, t, i) {
    const r = this.getPalette();
    if (!r) throw new Error(j);
    this.assertFiniteDuration("paletteFadeExposure", t), this.engine.paletteEffects.add(new ot(r, e, t, i));
  }
  paletteFadeRange(e, t, i, r, n) {
    const s = this.getPalette();
    if (!s) throw new Error(j);
    if (!Number.isInteger(e) || !Number.isInteger(t) || e > t) throw new Error(sl(e, t));
    this.assertEffectRange(e, t, s.size), this.assertFiniteDuration("paletteFadeRange", r), this.engine.paletteEffects.add(new Ic(e, t, s, i, r, n));
  }
  paletteFlash(e, t) {
    if (!this.getPalette()) throw new Error(j);
    if (!(e instanceof R)) throw new Error(al(e));
    this.assertFiniteDuration("paletteFlash", t), this.engine.paletteEffects.add(new Dc(e, t));
  }
  paletteSwap(e, t) {
    const i = this.getPalette();
    if (!i) throw new Error(j);
    _c(i, e, t);
  }
  paletteClearEffects() {
    this.engine.paletteEffects.clear();
  }
  installPalette(e) {
    this.engine.paletteEffects.clear(), this.engine.palette = e, this.engine.renderer?.setPalette(e);
  }
  assertEffectRange(e, t, i) {
    if (e <= 0) throw new Error(_s);
    if (t >= i) throw new Error(nl(t, i));
  }
  assertFiniteDuration(e, t) {
    if (!Number.isFinite(t) || t < 0) throw new Error(`${e}: the time should be a non-negative number of milliseconds (got ${t}).`);
  }
}, o0 = class {
  engine;
  constructor(e) {
    this.engine = e;
  }
  renderAt(e, t = "start") {
    const i = this.engine.seekChain.then(() => this.seek(e, t));
    return this.engine.seekChain = i.catch(() => {
    }), i;
  }
  resume() {
    return this.engine.seekChain.then(() => this.restartParkedLoop());
  }
  restartParkedLoop() {
    !this.engine.loop || !this.engine.isSeekParked || (this.engine.isSeekParked = !1, this.engine.audio?.unpark(), this.engine.loop.start());
  }
  async seek(e, t) {
    const i = this.engine.loop, r = this.engine.demo, n = this.engine.hwSettings;
    if (!i || !r || !n) throw new Error(_l);
    const s = Math.round(e * n.targetFPS);
    if (!Number.isFinite(e) || e < 0 || !Number.isSafeInteger(s)) throw new Error(Ll(e));
    if (t !== "start" && t !== "current") throw new Error(Nl(t));
    if (t === "current" && s < i.getTicks()) throw new Error(Gl(s, i.getTicks()));
    i.stop(), this.engine.isSeekParked = !0, await this.engine.audio?.park(), this.engine.isSeeking = !0;
    try {
      t === "start" && await this.resetForSeek(r, i), i.step(s - i.getTicks());
    } finally {
      this.engine.isSeeking = !1;
    }
  }
  async resetForSeek(e, t) {
    const i = this.buildReplayDemo(e), r = t.getTicks(), n = this.engine.random.getState(), s = this.engine.random.seedValue, a = this.engine.getCameraOffset(), o = this.engine.lastCameraOffset, l = this.engine.pendingCameraReset, h = this.engine.lastRenderClockMs;
    this.restoreRandom(this.engine.bootRandomState, this.engine.bootRandomSeed), this.engine.paletteEffects.clear(), this.engine.activeBackend === "webgpu" && this.engine.renderer?.clearEffects(), this.engine.resetCamera(), this.engine.lastCameraOffset = y.zero(), this.engine.lifecycle.drainInputEdges(0), t.resetTicks(), this.engine.lastRenderClockMs = 0, this.engine.lifecycle.installDemo(i);
    let c = !1;
    try {
      c = await i.init();
    } catch (u) {
      console.error("[BT] renderAt: init() threw while replaying from the start:", u);
    }
    if (!c)
      throw this.engine.lifecycle.installDemo(e), this.engine.paletteEffects.clear(), t.setTicks(r), this.restoreRandom(n, s), this.engine.setCameraOffset(a), this.engine.lastCameraOffset = o, this.engine.pendingCameraReset = l, this.engine.lastRenderClockMs = h, new Error(Fl);
    this.engine.splash && !this.engine.isRestartAfterSplash && this.engine.paletteEffects.clear();
  }
  restoreRandom(e, t) {
    t !== void 0 && t === e ? this.engine.random.seed(t) : this.engine.random.setState(e);
  }
  buildReplayDemo(e) {
    const t = e.constructor;
    if (typeof t != "function" || t === Object) return e;
    try {
      return new t();
    } catch (i) {
      throw console.error("[BT] renderAt: the game constructor threw while replaying from the start:", i), new Error(kl, { cause: i });
    }
  }
}, l0 = /* @__PURE__ */ new Set([
  "ArrowUp",
  "ArrowDown",
  "ArrowLeft",
  "ArrowRight",
  "Space",
  "PageUp",
  "PageDown",
  "Home",
  "End"
]), h0 = 32, c0 = 126, u0 = class {
  held = /* @__PURE__ */ new Set();
  prevHeld = /* @__PURE__ */ new Set();
  pendingPress = /* @__PURE__ */ new Set();
  pendingRelease = /* @__PURE__ */ new Set();
  firstPressTick = /* @__PURE__ */ new Map();
  inputBuffer = "";
  canvas = null;
  getTicks = null;
  isCapturingScroll = !1;
  onKeyDown;
  onKeyUp;
  onBlur;
  constructor() {
    this.onKeyDown = (e) => this.handleKeyDown(e), this.onKeyUp = (e) => this.handleKeyUp(e), this.onBlur = () => this.releaseAll();
  }
  attach(e, t) {
    this.detach(), this.canvas = e, this.getTicks = t.getTicks, e.addEventListener("keydown", this.onKeyDown), e.addEventListener("keyup", this.onKeyUp), e.addEventListener("blur", this.onBlur), typeof globalThis.window < "u" && globalThis.window.addEventListener("blur", this.onBlur);
  }
  detach() {
    const e = this.canvas;
    e !== null && (e.removeEventListener("keydown", this.onKeyDown), e.removeEventListener("keyup", this.onKeyUp), e.removeEventListener("blur", this.onBlur)), typeof globalThis.window < "u" && globalThis.window.removeEventListener("blur", this.onBlur), this.canvas = null, this.getTicks = null, this.clearAllState();
  }
  setIsCapturingScroll(e) {
    this.isCapturingScroll = e;
  }
  endUpdate() {
    this.pendingPress.clear(), this.pendingRelease.clear(), this.prevHeld.clear();
    for (const e of this.held) this.prevHeld.add(e);
    this.inputBuffer = "";
  }
  isKeyDown(e) {
    return this.held.has(e);
  }
  isKeyPressed(e, t, i) {
    const r = this.pendingPress.has(e) || this.held.has(e) && !this.prevHeld.has(e);
    if (t === void 0 || t <= 0) return r;
    if (r) return !0;
    if (!this.held.has(e)) return !1;
    const n = this.firstPressTick.get(e);
    return Wt(n, t, i);
  }
  isKeyReleased(e) {
    return this.pendingRelease.has(e) ? !0 : !this.held.has(e) && this.prevHeld.has(e);
  }
  collectEdges(e, t) {
    for (const i of /* @__PURE__ */ new Set([...this.pendingPress, ...this.held])) this.isKeyPressed(i, void 0, 0) && e.push(i);
    for (const i of /* @__PURE__ */ new Set([...this.pendingRelease, ...this.prevHeld])) this.isKeyReleased(i) && t.push(i);
  }
  isAnyKeyDown() {
    return this.held.size > 0;
  }
  isAnyKeyPressed(e, t) {
    if (this.pendingPress.size > 0) return !0;
    let i;
    for (const r of this.held) {
      if (!this.prevHeld.has(r)) return !0;
      const n = this.firstPressTick.get(r);
      n !== void 0 && (i === void 0 || n < i) && (i = n);
    }
    return e === void 0 || e <= 0 ? !1 : Wt(i, e, t);
  }
  isAnyKeyReleased() {
    return this.held.size > 0 ? !1 : this.pendingRelease.size > 0 || this.prevHeld.size > 0;
  }
  getInputString() {
    return this.inputBuffer;
  }
  isButtonDown(e) {
    for (const t of e) if (this.held.has(t)) return !0;
    return !1;
  }
  isButtonPressed(e, t, i) {
    const r = e.some((s) => this.prevHeld.has(s));
    if (!r && e.some((s) => this.pendingPress.has(s))) return !0;
    if (!this.isButtonDown(e)) return !1;
    if (!r) return !0;
    if (t === void 0 || t <= 0) return !1;
    const n = this.getOrMinFirstPressTick(e);
    return Wt(n, t, i);
  }
  isButtonReleased(e) {
    return this.isButtonDown(e) ? !1 : e.some((t) => this.pendingRelease.has(t) || this.prevHeld.has(t));
  }
  getOrMinFirstPressTick(e) {
    let t;
    for (const i of e) {
      if (!this.held.has(i)) continue;
      const r = this.firstPressTick.get(i);
      r !== void 0 && (t === void 0 || r < t) && (t = r);
    }
    return t;
  }
  releaseAll() {
    for (const e of this.held) this.pendingRelease.add(e);
    this.held.clear(), this.firstPressTick.clear();
  }
  clearAllState() {
    this.held.clear(), this.prevHeld.clear(), this.pendingPress.clear(), this.pendingRelease.clear(), this.firstPressTick.clear(), this.inputBuffer = "";
  }
  handleKeyDown(e) {
    const t = e.code;
    if (this.isCapturingScroll && l0.has(t) && e.preventDefault(), e.metaKey && !t.startsWith("Meta") || (this.appendText(e), this.held.has(t))) return;
    this.held.add(t), this.pendingPress.add(t);
    const i = this.getTicks?.() ?? 0;
    this.firstPressTick.set(t, i), t === "Tab" ? this.inputBuffer += "	" : t === "Escape" && (this.inputBuffer += "\x1B");
  }
  handleKeyUp(e) {
    const t = e.code;
    this.held.delete(t) && (this.firstPressTick.delete(t), this.pendingRelease.add(t));
  }
  appendText(e) {
    const t = e.key;
    if (typeof t == "string") {
      if (t === "Backspace") this.inputBuffer += "\b";
      else if (t === "Enter")
        e.repeat || (this.inputBuffer += "\r");
      else if (t.length === 1 && !d0(e, t)) {
        const i = t.charCodeAt(0);
        i >= h0 && i <= c0 && (this.inputBuffer += t);
      }
    }
  }
}, d0 = (e, t) => e.ctrlKey ? !e.altKey : e.altKey ? e.code === `Key${t.toUpperCase()}` || e.code === `Digit${t}` : !1, Wr = {
  1: ["KeyW"],
  2: ["KeyS"],
  4: ["KeyA"],
  8: ["KeyD"],
  16: ["Space", "KeyB"],
  32: ["KeyN"],
  64: [],
  128: [],
  256: [],
  512: [],
  [bt]: ["Digit5"],
  [Tt]: ["Escape"]
}, qr = {
  1: ["ArrowUp"],
  2: ["ArrowDown"],
  4: ["ArrowLeft"],
  8: ["ArrowRight"],
  16: ["Semicolon", "Numpad1"],
  32: ["Quote", "Numpad2"],
  64: [],
  128: [],
  256: [],
  512: [],
  [bt]: ["Backspace", "NumpadDivide"],
  [Tt]: []
}, Ja = {
  ...Wr,
  1: ["KeyW", "ArrowUp"],
  2: ["KeyS", "ArrowDown"],
  4: ["KeyA", "ArrowLeft"],
  8: ["KeyD", "ArrowRight"]
}, eo = {
  ...qr,
  1: ["KeyI"],
  2: ["KeyK"],
  4: ["KeyJ"],
  8: ["KeyL"]
};
function Gt(e) {
  const t = /* @__PURE__ */ new Map();
  for (const i of fe) t.set(i, [...e[i] ?? []]);
  return t;
}
function f0(e = "versus") {
  return e === "single" ? [Gt(Ja), Gt(eo)] : [Gt(Wr), Gt(qr)];
}
var to = "versus", Kr, jr, vr = !1, Qr = [];
function Zr() {
  [Kr, jr] = f0(to), Qr.length = 0;
}
function p0(e) {
  const t = vr ? [] : [...Qr];
  to = e, vr = !0, Zr();
  for (const [i, r, n] of t) io(i, r, n);
}
function g0(e, t) {
  return e === 0 ? Kr.get(t) ?? null : e === 1 ? jr.get(t) ?? null : null;
}
function io(e, t, i) {
  if (e === 0) Kr.set(t, i);
  else if (e === 1) jr.set(t, i);
  else return;
  vr || Qr.push([
    e,
    t,
    i
  ]);
}
Zr();
var m0 = class {
  engine;
  constructor(e) {
    this.engine = e;
  }
  setupOverlay() {
    this.engine.overlay = null;
    const e = this.engine.hwSettings;
    if (!e || e.isOverlayEnabled === !1 || !this.engine.systemFont) return;
    const t = this.engine.systemFont.measureTextSize("A").height, i = Pa(e.displaySize.x, e.displaySize.y, t), r = typeof globalThis.document > "u" ? void 0 : globalThis.document.title;
    if (!this.engine.activeBackend) throw new Error(Tl);
    this.engine.overlay = new Wd(i, e1(r), this.engine.activeBackend, e);
  }
  attachInputSubsystems(e) {
    const t = this.engine.hwSettings;
    t && (this.engine.pointer?.detach(), this.engine.pointer = new hu(), this.engine.pointer.attach(e, t.displaySize), this.engine.pointer.setIsCapturingScroll(t.isCapturingPointerScroll === !0), this.engine.keyboard?.detach(), this.engine.keyboard = new u0(), this.engine.keyboard.attach(e, { getTicks: () => this.engine.loop?.getTicks() ?? 0 }), this.engine.keyboard.setIsCapturingScroll(t.isCapturingKeyboardScroll === !0), p0(t.keyboardLayout ?? "versus"), e.removeEventListener("keydown", this.engine.capture.handleClipboardShortcutKeydown), e.addEventListener("keydown", this.engine.capture.handleClipboardShortcutKeydown), this.engine.gamepad?.detach(), this.engine.gamepad = new Qc(), this.engine.gamepad.attach());
  }
  attachAudioSubsystem(e) {
    const t = this.engine.hwSettings;
    t && (this.engine.audio?.detach(), this.engine.audio = new Au(), this.engine.audio.attach(e, t.audioVoices ?? 16), this.engine.diagnostics.isCollectAudioMetersEnabled && this.engine.audio.enableBusMetering());
  }
  attachReducedMotion() {
    this.engine.reducedMotion?.detach(), this.engine.reducedMotion = new Xr(), this.engine.reducedMotion.attach((e) => this.engine.demo?.onReducedMotionChange?.(e));
  }
  clearInputSubsystems() {
    this.engine.pointer?.detach(), this.engine.pointer = null, this.engine.keyboard?.detach(), this.engine.keyboard = null, this.engine.canvas?.removeEventListener("keydown", this.engine.capture.handleClipboardShortcutKeydown), this.engine.gamepad?.detach(), this.engine.gamepad = null, this.engine.audio?.detach(), this.engine.audio = null;
  }
}, f = class nt {
  static VERSION_MAJOR = 1;
  static VERSION_MINOR = 9;
  static VERSION_PATCH = 2;
  static _instance = null;
  audioCommands = new Mu(this);
  inputTrace = new cu();
  hwSettings = null;
  device = null;
  context = null;
  renderer = null;
  activeBackend = null;
  pendingUpdateMs = 0;
  pendingUpdateSteps = 0;
  pendingDrawCalls = 0;
  audio = null;
  splash = null;
  isRestartAfterSplash = !1;
  loop = null;
  isSeekParked = !1;
  seekChain = Promise.resolve();
  keyboard = null;
  capture = new Ku(this);
  demo = null;
  lastCameraOffset = y.zero();
  pendingCameraReset = !1;
  lastRenderClockMs = 0;
  bootRandomState = 0;
  bootRandomSeed = void 0;
  isSeeking = !1;
  paletteEffects = new oa(() => this.frameLoop.getTickClockMs());
  random = new Rr();
  seek = new o0(this);
  palette = null;
  palettes = new a0(this);
  overlay = null;
  systemFont = null;
  isDevGuardActive = !1;
  draw = new Nu(this);
  updateIntervalMs = 0;
  updating = !1;
  pointer = null;
  gamepad = null;
  diagnostics = new s0(this);
  canvas = null;
  reducedMotion = null;
  subsystems = new m0(this);
  frameLoop = new Qd(this);
  lifecycle = new n0(this);
  responsive = new Uf(this);
  constructor() {
  }
  static get instance() {
    return nt._instance || (nt._instance = new nt()), nt._instance;
  }
  get isUpdating() {
    return this.updating;
  }
  init(t, i) {
    return this.lifecycle.init(t, i);
  }
  stop() {
    this.lifecycle.stop();
  }
  hotReplaceDemo(t) {
    return this.lifecycle.hotReplaceDemo(t);
  }
  getTicks() {
    return this.loop?.getTicks() ?? 0;
  }
  resetTicks() {
    this.loop?.resetTicks();
  }
  resumeHaltedLoop() {
    this.loop?.isHaltedOnError() && (this.lifecycle.drainInputEdges(this.loop.getTicks()), this.loop.start());
  }
  getRenderAlpha() {
    return this.loop?.getRenderAlpha() ?? 0;
  }
  assignTag(t) {
    this.overlay?.assignTag(t, this.getTicks());
  }
  getHardwareSettings() {
    return this.hwSettings;
  }
  getDevice() {
    return this.device;
  }
  getContext() {
    return this.context;
  }
  getCanvas() {
    return this.canvas;
  }
  getDemo() {
    return this.demo;
  }
  isInitializing() {
    return this.lifecycle.isInitInProgress;
  }
  isInitialized() {
    return !this.lifecycle.isInitInProgress && this.demo !== null && this.loop !== null;
  }
  isDevMode() {
    return Ve();
  }
  getSplashState() {
    return this.splash?.state ?? "disabled";
  }
  isSplashVisible() {
    return this.splash?.isVisible ?? !1;
  }
  getLoadingAssetsCount() {
    return dt.loadingCount + Xs.loadingCount + uo.loadingCount;
  }
  getRenderer() {
    return this.renderer;
  }
  getRequestedBackend() {
    return this.hwSettings ? this.hwSettings.backend ?? "webgpu" : null;
  }
  getActiveBackend() {
    return this.activeBackend;
  }
  getScreenOrientation() {
    return Ya.type;
  }
  isReducedMotionPreferred() {
    return Xr.isPreferred;
  }
  getPointer() {
    return this.pointer;
  }
  getKeyboard() {
    return this.keyboard;
  }
  getGamepad() {
    return this.gamepad;
  }
  getRandom() {
    return this.random;
  }
  randomSeed(t) {
    this.random.seed(t);
  }
  getSystemFont() {
    return this.systemFont;
  }
  setCameraOffset(t) {
    this.pendingCameraReset = !1, this.lastCameraOffset = t.clone(), this.renderer?.setCameraOffset(t);
  }
  getCameraOffset() {
    return this.renderer?.getCameraOffset() ?? new y();
  }
  resetCamera() {
    this.pendingCameraReset = !0, this.renderer?.resetCamera();
  }
  effectAdd(t) {
    if (!this.renderer) throw new Error("Cannot add effect: renderer not initialized.");
    if (t.tier === "display" && this.hwSettings?.responsiveDisplay) throw new Error(Ol);
    this.renderer.addEffect(t);
  }
  effectRemove(t) {
    if (!this.renderer) throw new Error("Cannot remove effect: renderer not initialized.");
    this.renderer.removeEffect(t);
  }
  effectClear() {
    if (!this.renderer) throw new Error("Cannot clear effects: renderer not initialized.");
    this.renderer.clearEffects();
  }
}, y0 = [
  "image",
  "audio",
  "font",
  "other"
], v0 = "blit386:asset-changed", w0 = "blit386:hot-reload", vt = null, ys = 0, x0 = new Set(y0), zt = /* @__PURE__ */ new Map(), S0 = {
  image: "sprite sheet",
  audio: "sound",
  font: "font"
};
function b0(e) {
  if (typeof e != "object" || e === null) return !1;
  const t = e;
  return typeof t.url == "string" && typeof t.type == "string" && x0.has(t.type) && typeof t.timestamp == "number";
}
async function T0(e) {
  const t = Sc(e);
  if (t) for (const n of t) n.beginHotReplace();
  let i;
  try {
    i = await (t && t.size > 0 ? dt.hotReloadImage(e, { isForced: !0 }) : dt.hotReloadImage(e));
  } catch (n) {
    if (t) for (const s of t) s.failHotReplace();
    throw n;
  }
  if (!i) return "none";
  if (!t || t.size === 0) return "cache";
  const r = f.instance.palettes.getPalette();
  for (const n of t) try {
    n.hotReplaceImage(i, r);
  } catch (s) {
    console.error(`[BT] Image hot replace failed for a sheet loaded from '${e}':`, s);
  }
  return "sheet";
}
async function E0(e) {
  const t = _0(e);
  if (!t || t.size === 0) return !1;
  const i = f.instance.palettes.getPalette();
  return await Promise.all([...t].map((r) => r.hotReload(e, i))), !0;
}
async function vs(e) {
  try {
    let t;
    switch (e.type) {
      case "image": {
        const i = await T0(e.url);
        i === "cache" && console.info(`[BT] Refreshed the cached image '${e.url}'; no sprite sheet uses it, so nothing else to replace`), t = i !== "none";
        break;
      }
      case "audio":
        t = await Xs.hotReload(e.url);
        break;
      case "font":
        t = await E0(e.url);
        break;
      default:
        no(`Unrecognized asset type '${e.type}' for '${e.url}'`);
        return;
    }
    t || console.info(`[BT] No loaded ${S0[e.type]} uses '${e.url}'; nothing to replace`);
  } catch (t) {
    console.error(`[BT] Asset hot reload failed for '${e.url}':`, t);
  }
}
function P0(e) {
  if (!b0(e)) {
    console.error("[BT] Ignoring a malformed asset-changed event:", e);
    return;
  }
  const { url: t } = e, i = zt.get(t), r = i ? i.then(() => vs(e)) : vs(e);
  zt.set(t, r), r.finally(() => {
    zt.get(t) === r && zt.delete(t);
  });
}
function Hp(e) {
  try {
    e !== vt && e.on(v0, P0), vt = e;
  } catch (t) {
    console.error("[BT] Failed to register the hot-reload context:", t);
  }
}
function pi() {
  return vt !== null;
}
function ro() {
  return ys += 1, ys;
}
function no(e) {
  if (vt) {
    vt.invalidate(e);
    return;
  }
  globalThis.location.reload();
}
function so(e, t, i) {
  console.log(`[BT] Hot reload #${t} (${e}) in ${i.toFixed(1)}ms`), (f.instance.getCanvas() ?? globalThis.window).dispatchEvent(new CustomEvent(w0, {
    detail: {
      reason: e,
      generation: t
    },
    bubbles: !0,
    composed: !0
  }));
}
function wr(e) {
  return e !== null && typeof e == "object" && !Array.isArray(e);
}
function ao() {
  return new Array(128).fill(null);
}
function oo(e, t, i) {
  if (t.length === 1) {
    const r = t.charCodeAt(0);
    r < 128 && (e[r] = i);
  }
}
async function ws(e, t) {
  const i = Number(e.headers.get("content-length")), r = Number.isFinite(i) && i > 0 ? wi(i) : null;
  if (r) throw new W(r);
  if (e.body === null) {
    const s = await e.text(), a = wi(new TextEncoder().encode(s).length);
    if (a) throw new W(a);
    return s;
  }
  const n = await $s(e.body, (s) => {
    t?.();
    const a = wi(s);
    if (a) throw new W(a);
  });
  return new TextDecoder().decode(n);
}
function C0(e) {
  return typeof e == "string" && e.length > 0 ? e : "Unknown";
}
function lo(e, t) {
  const i = R0(e);
  return Number.isFinite(i) && i > 0 ? i : t;
}
function xs(e, t) {
  return Math.max(1, Math.trunc(lo(e, t)));
}
function R0(e) {
  return typeof e == "number" || typeof e == "string" ? Number(e) : NaN;
}
function Ss(e, t) {
  let i;
  try {
    i = JSON.parse(t);
  } catch {
    throw bs(e);
  }
  if (!B0(i)) throw bs(e);
  const r = i, n = Object.entries(r.glyphs), s = lh(n.length);
  if (s) throw new W(s);
  const a = hh(r.texture);
  if (a) throw new W(a);
  return {
    data: r,
    glyphEntries: n
  };
}
function bs(e) {
  return /* @__PURE__ */ new Error(`The font file '${e}' is broken or not a valid .btfont file. Check that it's the right file.` + ho(e, ".btfont"));
}
function B0(e) {
  return wr(e) && typeof e.texture == "string" && e.texture.length > 0 && wr(e.glyphs);
}
function A0(e) {
  return wr(e);
}
function Ts(e) {
  for (const [t, i] of e) {
    if (!A0(i)) throw new W(Ko(xr(t)));
    const r = dh(i, xr(t));
    if (r) throw new W(r);
  }
}
function Es(e, t, i) {
  const r = /* @__PURE__ */ new Map(), n = ao();
  for (const [s, a] of e) {
    const o = fh(a, t, i, xr(s));
    if (o) throw new W(o);
    const l = {
      rect: new w(a.x, a.y, a.w, a.h),
      offsetX: a.ox,
      offsetY: a.oy,
      advance: a.adv
    };
    r.set(s, l), oo(n, s, l);
  }
  return {
    glyphs: r,
    asciiGlyphs: n
  };
}
function Ps(e, t) {
  if (e.toLowerCase().startsWith("data:image/png;base64,")) return Rs(e);
  const i = new URL(e, Fe(t)).href, r = ch(i, t);
  return r ? Promise.reject(new W(r)) : Rs(i);
}
function I0(e) {
  return e.toLowerCase().startsWith("data:image/png;base64,") ? e : oi(e);
}
function M0(e) {
  return `The font file '${e}' stopped loading - no data arrived for ${Pr / 1e3} seconds. Check your connection and try refreshing the page.`;
}
function Cs(e, t) {
  const i = t === 404 ? `Can't find the font file '${e}'. Check that the file exists and the path is spelled correctly.` : `The server had a problem loading the font file '${e}'. Try refreshing the page.`, r = [], n = Sr(e, "fonts"), s = ho(e, ".btfont");
  return n && r.push(n), s && r.push(s), r.length > 0 ? `${i} ${r.join(" ")}` : i;
}
function ho(e, t) {
  const i = br(e);
  return i !== "" && i !== t ? `The extension '${i}' looks wrong for this file. Did you mean '${t}'?` : "";
}
function xr(e) {
  let t = e;
  if (e.length === 1) {
    const i = e.charCodeAt(0);
    (i <= 31 || i === 127) && (t = `U+${i.toString(16).toUpperCase().padStart(4, "0")}`);
  }
  return t;
}
function Rs(e) {
  return new Promise((t, i) => {
    const r = new Image();
    r.onload = () => {
      let n;
      try {
        Ae("font texture", r);
      } catch (s) {
        n = s;
      }
      n === void 0 ? t(r) : i(n);
    }, r.onerror = () => {
      const s = Ms(e);
      return i(/* @__PURE__ */ new Error(`Can't find the font texture image '${e.substring(0, 50)}'. Check for typos, wrong letter casing, or a missing file extension.` + (s === "" ? "" : ` ${s}`)));
    }, r.crossOrigin = "anonymous", r.src = e;
  });
}
var Vt = 128, Qi = 0, O0 = 1114111, D0 = "�";
function Bs(e) {
  return e.get(D0) ?? null;
}
var co = new qs();
function _0(e) {
  return co.get(e);
}
var uo = class Qt {
  name;
  size;
  lineHeight;
  baseline;
  spriteSheet;
  glyphs = /* @__PURE__ */ new Map();
  fallbackGlyph = null;
  asciiGlyphs = new Array(Vt).fill(null);
  measureCache = /* @__PURE__ */ new Map();
  constructor(t, i, r, n, s, a, o) {
    this.spriteSheet = t, this.glyphs = i, this.fallbackGlyph = Bs(i), this.asciiGlyphs = r, this.name = n, this.size = s, this.lineHeight = a, this.baseline = o;
  }
  static get loadingCount() {
    return Qi;
  }
  get glyphCount() {
    return this.glyphs.size;
  }
  get codePoints() {
    return Array.from(this.glyphs.keys()).filter((t) => [...t].length === 1).map((t) => t.codePointAt(0)).filter((t) => t !== void 0).sort((t, i) => t - i);
  }
  static createFromGlyphs(t, i, r, n, s, a) {
    const o = new Map(i), l = ao();
    for (const [h, c] of o) oo(l, h, c);
    return new Qt(t, o, l, r, n, s, a);
  }
  static async load(t) {
    Qi++;
    try {
      return await Qt.loadUncounted(t);
    } finally {
      Qi--;
    }
  }
  static async loadUncounted(t) {
    let i;
    try {
      i = await Hs(async (p, g) => {
        const m = await fetch(t, { signal: p });
        if (!m.ok) throw new Error(Cs(t, m.status));
        return g(), Ss(t, await ws(m, g));
      });
    } catch (p) {
      throw p instanceof Cr ? new Error(M0(t), { cause: p }) : p;
    }
    const { data: r, glyphEntries: n } = i;
    Ts(n);
    const s = await Ps(r.texture, t), a = new li(s), { glyphs: o, asciiGlyphs: l } = Es(n, a.width, a.height), h = lo(r.size, 12), c = xs(r.lineHeight, h), u = xs(r.baseline, h), d = new Qt(a, o, l, C0(r.name), h, c, u);
    return pi() && co.add(t, d), d;
  }
  getGlyph(t) {
    let i = null;
    if (t.length === 1) {
      const r = t.charCodeAt(0);
      r < Vt && (i = this.asciiGlyphs[r] ?? null);
    }
    return i === null && (i = this.glyphs.get(t) ?? this.fallbackGlyph), i;
  }
  getGlyphByCode(t) {
    let i;
    return t < Vt ? i = this.asciiGlyphs[t] ?? this.fallbackGlyph : Number.isInteger(t) && t <= O0 ? i = this.glyphs.get(String.fromCodePoint(t)) ?? this.fallbackGlyph : i = this.fallbackGlyph, i;
  }
  getSpriteSheet() {
    return this.spriteSheet;
  }
  measureText(t) {
    const i = this.measureCache.get(t);
    let r = i ?? 0;
    if (i === void 0) {
      for (const n of t) {
        const s = this.getGlyph(n);
        s && (r += s.advance);
      }
      if (this.measureCache.size >= 256) {
        const n = this.measureCache.keys().next().value;
        n !== void 0 && this.measureCache.delete(n);
      }
      this.measureCache.set(t, r);
    }
    return r;
  }
  measureTextSize(t) {
    return {
      width: this.measureText(t),
      height: this.lineHeight
    };
  }
  measureTextSizeInto(t, i) {
    return i.width = this.measureText(t), i.height = this.lineHeight, i;
  }
  hasGlyph(t) {
    let i;
    if (t.length === 1) {
      const r = t.charCodeAt(0);
      r < Vt ? i = this.asciiGlyphs[r] != null : i = this.glyphs.has(t);
    } else i = this.glyphs.has(t);
    return i;
  }
  clearMeasureCache() {
    this.measureCache.clear();
  }
  async hotReload(t, i) {
    const r = await fetch(oi(t));
    if (!r.ok) throw new Error(Cs(t, r.status));
    const { data: n, glyphEntries: s } = Ss(t, await ws(r));
    Ts(s);
    const a = await Ps(I0(n.texture), t), o = at(a), { glyphs: l, asciiGlyphs: h } = Es(s, o.width, o.height);
    if (this.spriteSheet.hotReplaceImage(a, i), this.spriteSheet.status === "ready") {
      this.glyphs = l, this.fallbackGlyph = Bs(l);
      for (let c = 0; c < this.asciiGlyphs.length; c++) this.asciiGlyphs[c] = h[c] ?? null;
      this.clearMeasureCache();
    }
  }
}, $e = 0, Et = 0.08, gi = 0.12, fo = 0.1;
function He(e, t) {
  if (!Number.isFinite(t)) throw new RangeError(Zt(`BT.synthPreset.${e}()`, t));
  return new Rr(t);
}
function H(e, t) {
  return 1 + e.float(-t, t);
}
function F0(e = $e) {
  const t = He("jump", e), i = 300 * H(t, Et);
  return {
    waveform: "square",
    frequency: i,
    duration: 0.22 * H(t, gi),
    pitchSweep: { toFrequency: i * 2.2 },
    envelope: {
      attack: 0,
      decay: 0.05,
      sustain: 0.4,
      release: 0.15
    },
    dutyCycle: 0.5,
    seed: e
  };
}
function k0(e = $e) {
  const t = He("pickup", e), i = 880 * H(t, Et);
  return {
    waveform: "square",
    frequency: i,
    duration: 0.12 * H(t, gi),
    pitchSweep: { toFrequency: i * 2 },
    envelope: {
      attack: 0,
      decay: 0.02,
      sustain: 0.8,
      release: 0.05
    },
    seed: e
  };
}
function L0(e = $e) {
  const t = He("explosion", e);
  return {
    waveform: "sawtooth",
    frequency: 90 * H(t, Et),
    duration: 0.6 * H(t, gi),
    noiseMix: ke(0.85 * H(t, fo)),
    envelope: {
      attack: 0,
      decay: 0.1,
      sustain: 0.3,
      release: 0.4
    },
    seed: e
  };
}
function U0(e = $e) {
  const t = He("laser", e), i = 1200 * H(t, Et);
  return {
    waveform: "sawtooth",
    frequency: i,
    duration: 0.18 * H(t, gi),
    pitchSweep: { toFrequency: i / 6 },
    envelope: {
      attack: 0,
      decay: 0.02,
      sustain: 0.6,
      release: 0.1
    },
    seed: e
  };
}
function N0(e = $e) {
  const t = He("hit", e);
  return {
    waveform: "square",
    frequency: 150 * H(t, Et),
    duration: 0.12,
    noiseMix: ke(0.5 * H(t, fo)),
    envelope: {
      attack: 0,
      decay: 0.03,
      sustain: 0.2,
      release: 0.06
    },
    seed: e
  };
}
function G0(e = $e) {
  return {
    waveform: "sine",
    frequency: 660 * H(He("blip", e), 0.03),
    duration: 0.06,
    envelope: {
      attack: 0,
      decay: 0.01,
      sustain: 0.9,
      release: 0.02
    },
    seed: e
  };
}
var z0 = {
  get isAudioUnlocked() {
    return f.instance.audioCommands.isAudioUnlocked();
  },
  audioVolumeSet: (e, t, i) => {
    f.instance.audioCommands.audioVolumeSet(e, t, i?.fadeMs, i?.easing);
  },
  audioVolumeGet: (e) => f.instance.audioCommands.audioVolumeGet(e),
  audioMuteSet: (e, t) => {
    f.instance.audioCommands.audioMuteSet(e, t);
  },
  isAudioMuted: (e) => f.instance.audioCommands.isAudioMuted(e),
  soundPlay: (e, t) => f.instance.audioCommands.soundPlay(e, t),
  soundStop: (e, t) => {
    f.instance.audioCommands.soundStop(e, t?.fadeOutMs);
  },
  isSoundPlaying: (e) => f.instance.audioCommands.isSoundPlaying(e),
  soundVolumeSet: (e, t, i) => {
    f.instance.audioCommands.soundVolumeSet(e, t, i?.fadeMs);
  },
  soundVolumeGet: (e) => f.instance.audioCommands.soundVolumeGet(e),
  soundPitchSet: (e, t, i) => {
    f.instance.audioCommands.soundPitchSet(e, t, i?.fadeMs);
  },
  soundPitchGet: (e) => f.instance.audioCommands.soundPitchGet(e),
  soundPanSet: (e, t, i) => {
    f.instance.audioCommands.soundPanSet(e, t, i?.fadeMs);
  },
  soundPanGet: (e) => f.instance.audioCommands.soundPanGet(e),
  musicPlay: (e, t) => {
    f.instance.audioCommands.musicPlay(e, t);
  },
  musicStop: (e) => {
    f.instance.audioCommands.musicStop(e?.fadeMs);
  },
  get isMusicPlaying() {
    return f.instance.audioCommands.isMusicPlaying();
  },
  musicVolumeSet: (e, t) => {
    f.instance.audioCommands.musicVolumeSet(e, t?.fadeMs);
  },
  musicVolumeGet: () => f.instance.audioCommands.musicVolumeGet(),
  synthPreset: {
    jump: F0,
    pickup: k0,
    explosion: L0,
    laser: U0,
    hit: N0,
    blip: G0
  }
};
function xe(e, t = "Demo Error") {
  f.instance.isDevMode() ? Da(t, e, G1()) : Oa(t, e);
}
function k(e) {
  e instanceof Error ? xe(e.message) : xe(String(e));
}
function ct() {
  return f.instance.isUpdating ? "update" : "frame";
}
function st() {
  return f.instance.getHardwareSettings() ?? di();
}
function Zi(e, t) {
  return fe.includes(e) ? g0(t, e) : null;
}
var re = {
  isDown: (e, t = 0) => {
    if (!Number.isInteger(e) || e <= 0) return !1;
    const i = e & Yt;
    if (i !== 0) {
      for (const [n, s] of lt.entries())
        if ((i & (Mi.at(n) ?? 0)) !== 0 && (f.instance.getPointer()?.isButtonDown(s, t) ?? !1))
          return !0;
    }
    const r = e & Xt;
    for (const n of fe) {
      if ((r & n) === 0) continue;
      const s = f.instance.getKeyboard()?.isButtonDown(Zi(n, t) ?? []) ?? !1, a = f.instance.getGamepad()?.isButtonDown(n, t) ?? !1;
      if (s || a) return !0;
    }
    for (const n of Oi)
      if ((e & n) !== 0 && (f.instance.getGamepad()?.isButtonDown(n, t) ?? !1))
        return !0;
    return !1;
  },
  buttonDown: (e, t = 0) => re.isDown(e, t),
  isPressed: (e, t = 0, i) => {
    if (!Number.isInteger(e) || e <= 0) return !1;
    const r = e & Yt;
    if (r !== 0) for (const [a, o] of lt.entries()) {
      if ((r & (Mi.at(a) ?? 0)) === 0) continue;
      const l = f.instance.getPointer();
      if (l !== null && l.isButtonPressed(o, t, ct()))
        return !0;
    }
    const n = e & Xt, s = f.instance.getTicks();
    for (const a of fe) {
      if ((n & a) === 0) continue;
      const o = f.instance.getKeyboard(), l = f.instance.getGamepad(), h = Zi(a, t) ?? [], c = o?.isButtonDown(h) ?? !1, u = l?.isButtonDown(a, t) ?? !1, d = o?.isButtonPressed(h, i, s) ?? !1, p = l?.isButtonPressed(a, t, i, s) ?? !1;
      if (i !== void 0 && i > 0 ? d || p : d && !(u && !p) || p && !(c && !d)) return !0;
    }
    for (const a of Oi)
      if ((e & a) !== 0 && (f.instance.getGamepad()?.isButtonPressed(a, t, i, s) ?? !1))
        return !0;
    return !1;
  },
  buttonPressed: (e, t = 0, i) => re.isPressed(e, t, i),
  isReleased: (e, t = 0) => {
    if (!Number.isInteger(e) || e <= 0) return !1;
    const i = e & Yt;
    if (i !== 0) {
      for (const [n, s] of lt.entries())
        if ((i & (Mi.at(n) ?? 0)) !== 0 && (f.instance.getPointer()?.isButtonReleased(s, t, ct()) ?? !1))
          return !0;
    }
    const r = e & Xt;
    for (const n of fe) {
      if ((r & n) === 0) continue;
      const s = f.instance.getKeyboard(), a = f.instance.getGamepad(), o = Zi(n, t) ?? [], l = s?.isButtonDown(o) ?? !1, h = a?.isButtonDown(n, t) ?? !1, c = s?.isButtonReleased(o) ?? !1, u = a?.isButtonReleased(n, t) ?? !1;
      if (c && !(h && !u) || u && !(l && !c)) return !0;
    }
    for (const n of Oi)
      if ((e & n) !== 0 && (f.instance.getGamepad()?.isButtonReleased(n, t) ?? !1))
        return !0;
    return !1;
  },
  buttonReleased: (e, t = 0) => re.isReleased(e, t),
  inputMap: (e, t, ...i) => {
    e !== 0 && e !== 1 || fe.includes(t) && io(e, t, [...i]);
  },
  inputMapReset: () => {
    Zr();
  },
  getAxis: (e, t = 0) => f.instance.getGamepad()?.getAxis(e, t) ?? 0,
  isGamepadConnected: (e = 0) => f.instance.getGamepad()?.isConnected(e) ?? !1,
  gamepadConnected: (e = 0) => re.isGamepadConnected(e),
  get gamepadCount() {
    return f.instance.getGamepad()?.connectedCount() ?? 0;
  },
  isKeyDown: (e) => f.instance.getKeyboard()?.isKeyDown(e) ?? !1,
  keyDown: (e) => re.isKeyDown(e),
  isKeyPressed: (e, t) => {
    const i = f.instance.getTicks();
    return f.instance.getKeyboard()?.isKeyPressed(e, t, i) ?? !1;
  },
  keyPressed: (e, t) => re.isKeyPressed(e, t),
  isKeyReleased: (e) => f.instance.getKeyboard()?.isKeyReleased(e) ?? !1,
  keyReleased: (e) => re.isKeyReleased(e),
  get inputString() {
    return f.instance.getKeyboard()?.getInputString() ?? "";
  },
  isAnyKeyDown: () => f.instance.getKeyboard()?.isAnyKeyDown() ?? !1,
  isAnyKeyPressed: (e) => {
    const t = f.instance.getTicks();
    return f.instance.getKeyboard()?.isAnyKeyPressed(e, t) ?? !1;
  },
  isAnyKeyReleased: () => f.instance.getKeyboard()?.isAnyKeyReleased() ?? !1,
  isAnyButtonDown: (e = 0) => f.instance.getGamepad()?.isAnyButtonDown(e) ?? !1,
  isAnyButtonPressed: (e = 0, t) => {
    const i = f.instance.getTicks();
    return f.instance.getGamepad()?.isAnyButtonPressed(e, t, i) ?? !1;
  },
  isAnyButtonReleased: (e = 0) => f.instance.getGamepad()?.isAnyButtonReleased(e) ?? !1
};
function V0(e, t, i) {
  const r = Math.max(0, t.x - i.x), n = Math.max(0, t.y - i.y);
  return y.fromXYUnchecked(Math.max(0, Math.min(r, e.x)), Math.max(0, Math.min(n, e.y)));
}
var $0 = {
  cameraSet: (e) => {
    f.instance.setCameraOffset(e);
  },
  get camera() {
    return f.instance.getCameraOffset();
  },
  cameraClamp: (e, t, i) => V0(e, t, i ?? st().displaySize.clone()),
  cameraReset: () => {
    f.instance.resetCamera();
  }
}, H0 = {
  FLIP_H: 1,
  FLIP_V: 2,
  ROT_90_CW: 4,
  ROT_180_CW: 8,
  ROT_270_CW: 16,
  BTN_UP: 1,
  BTN_DOWN: 2,
  BTN_LEFT: 4,
  BTN_RIGHT: 8,
  BTN_A: 16,
  BTN_B: 32,
  BTN_X: 64,
  BTN_Y: 128,
  BTN_L: 256,
  BTN_R: 512,
  BTN_START: bt,
  BTN_SELECT: Tt,
  BTN_POINTER_A: Mr,
  BTN_POINTER_B: la,
  BTN_POINTER_C: ha,
  BTN_POINTER_D: ca,
  PLAYER_ONE: 0,
  PLAYER_TWO: 1,
  PLAYER_THREE: 2,
  PLAYER_FOUR: 3,
  AXIS_LEFT_X: 0,
  AXIS_LEFT_Y: 1,
  AXIS_RIGHT_X: 2,
  AXIS_RIGHT_Y: 3,
  AXIS_TRIGGER_L: 4,
  AXIS_TRIGGER_R: 5,
  BTN_ABXY: 240,
  BTN_SHOULDER: 768,
  BTN_L2: hi,
  BTN_R2: ci,
  BTN_TRIGGER: Fc,
  BTN_POINTER_ANY: Yt,
  DEFAULT_KEYBOARD_PLAYER1: Wr,
  DEFAULT_KEYBOARD_PLAYER2: qr,
  DEFAULT_KEYBOARD_SINGLE_PLAYER1: Ja,
  DEFAULT_KEYBOARD_SINGLE_PLAYER2: eo
};
function L(e) {
  return f.instance.getRenderer() !== null ? !0 : (xe(`Can't use BT.${e}() yet because the engine is still starting.
The engine isn't ready yet. Make sure all drawing happens inside update() or render().`, "Engine Not Ready"), !1);
}
function Ze(e) {
  return typeof e == "object" && e !== null;
}
function Je(e) {
  if (e === null) return "null";
  if (e === void 0) return "undefined";
  if (e instanceof y) return "Vector2i";
  if (e instanceof w) return "Rect2i";
  if (e instanceof R) return "Color32";
  if (e instanceof Promise) return "Promise (missing await?)";
  if (typeof e == "object") {
    const t = e.constructor?.name;
    return t && t.length > 0 ? t : "object";
  }
  return typeof e;
}
function Ji(e) {
  xe(`Did you forget to use 'await' before ${e}?`, "Missing await");
}
var Y0 = {
  clear: (e) => {
    if (L("clear"))
      try {
        f.instance.draw.setClearColor(e);
      } catch (t) {
        k(t);
      }
  },
  clearRect: (e, t) => {
    if (L("clearRect"))
      try {
        f.instance.draw.clearRect(e, t);
      } catch (i) {
        k(i);
      }
  },
  drawPixel: (e, t, i) => {
    if (L("drawPixel"))
      try {
        if (e instanceof y && i === void 0) {
          f.instance.draw.drawPixel(e, t);
          return;
        }
        if (typeof e == "number" && typeof i == "number") {
          f.instance.draw.drawPixelXY(e, t, i);
          return;
        }
        const r = [
          Je(e),
          Je(t),
          Je(i)
        ].filter((n) => n !== "undefined").join(", ");
        xe(`drawPixel expects (x, y, paletteIndex) or (Vector2i, paletteIndex). Got: [${r}]`, "Wrong drawPixel Arguments");
      } catch (r) {
        k(r);
      }
  },
  drawLine: (e, t, i) => {
    if (L("drawLine"))
      try {
        f.instance.draw.drawLine(e, t, i);
      } catch (r) {
        k(r);
      }
  },
  drawRect: (e, t) => {
    if (L("drawRect"))
      try {
        f.instance.draw.drawRect(e, t);
      } catch (i) {
        k(i);
      }
  },
  drawRectFill: (e, t) => {
    if (L("drawRectFill"))
      try {
        f.instance.draw.drawRectFill(e, t);
      } catch (i) {
        k(i);
      }
  },
  get systemFont() {
    const e = f.instance.getSystemFont();
    if (!e) throw new Error(rl);
    return e;
  },
  systemPrint: (e, t, i) => {
    if (L("systemPrint"))
      try {
        f.instance.draw.drawSystemText(e, t, i);
      } catch (r) {
        k(r);
      }
  },
  systemPrintMeasure: (e) => {
    const t = f.instance.getSystemFont();
    if (!t) return new y();
    const i = t.measureTextSize(e);
    return new y(i.width, i.height);
  },
  printFont: (e, t, i, r) => {
    if (L("printFont"))
      try {
        if (e instanceof Promise) {
          Ji("BitmapFont.load()");
          return;
        }
        f.instance.draw.drawBitmapText(e, t, i, r);
      } catch (n) {
        k(n);
      }
  },
  drawSprite: ((e, t, i, r) => {
    if (L("drawSprite"))
      try {
        if (e instanceof Promise) {
          Ji("SpriteSheet.load()");
          return;
        }
        if (typeof t == "object") {
          typeof r == "object" ? f.instance.draw.drawSpriteWithParams(e, t, i, r) : f.instance.draw.drawSprite(e, t, i, r);
          return;
        }
        const n = typeof t;
        throw new Error(n === "string" ? "drawSprite does not accept a frame name yet; pass a Rect2i source rectangle" : n === "number" ? "drawSprite does not accept raw source numbers yet; pass a Rect2i source rectangle" : `drawSprite expects a Rect2i source rectangle, got ${Je(t)}`);
      } catch (n) {
        k(n);
      }
  }),
  drawTile: ((e, t, i, r, n, s) => {
    if (L("drawTile"))
      try {
        if (e instanceof Promise) {
          Ji("SpriteSheet.load()");
          return;
        }
        if (Ze(i)) {
          if (!Ze(r)) {
            f.instance.draw.drawTile(e, t, void 0, i, r);
            return;
          }
        } else if (Ze(n)) {
          if (typeof r == "number" || Ze(r)) {
            f.instance.draw.drawTileSized(e, t, i, typeof r == "number" ? r : r.x, typeof r == "number" ? r : r.y, n, s);
            return;
          }
        } else if (Ze(r)) {
          f.instance.draw.drawTile(e, t, i, r, n);
          return;
        }
        const a = [
          t,
          i,
          r,
          n,
          s
        ].map(Je).filter((o) => o !== "undefined").join(", ");
        xe(`drawTile expects (sheet, index, destPos), (sheet, col, row, destPos), or (sheet, col, row, tileSize, destPos), each with an optional paletteOffset. Got: [sheet, ${a}]`, "Wrong drawTile Arguments");
      } catch (a) {
        k(a);
      }
  }),
  drawNineSlice: (e, t, i = 0) => {
    if (L("drawNineSlice"))
      try {
        f.instance.draw.drawNineSlice(e, t, i);
      } catch (r) {
        k(r);
      }
  }
}, Q = class {
  samplerFilter = "linear";
  device = null;
  pipeline = null;
  uniformBuffer = null;
  sampler = null;
  bindGroupLayout = null;
  uniformData = null;
  bindGroups = /* @__PURE__ */ new WeakMap();
  init(e, t, i) {
    if (this.uniformBytes <= 0 || this.uniformBytes % 16 !== 0) throw new Error(`FullscreenEffect: uniformBytes must be a positive multiple of 16 (got ${this.uniformBytes}).`);
    this.device = e, this.uniformData = new Float32Array(new ArrayBuffer(this.uniformBytes));
    const r = e.createShaderModule({
      label: `${this.label} Shader`,
      code: Yr + this.fragmentShader
    });
    this.pipeline = e.createRenderPipeline({
      label: `${this.label} Pipeline`,
      layout: "auto",
      vertex: {
        module: r,
        entryPoint: "vs_main"
      },
      fragment: {
        module: r,
        entryPoint: "fs_main",
        targets: [{ format: t }]
      },
      primitive: {
        topology: "triangle-list",
        cullMode: "none"
      }
    }), this.bindGroupLayout = this.pipeline.getBindGroupLayout(0), this.uniformBuffer = e.createBuffer({
      label: `${this.label} Uniform Buffer`,
      size: this.uniformBytes,
      usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST
    }), this.sampler = e.createSampler({
      label: `${this.label} Sampler`,
      magFilter: this.samplerFilter,
      minFilter: this.samplerFilter,
      addressModeU: "clamp-to-edge",
      addressModeV: "clamp-to-edge"
    });
  }
  updateUniforms(e, t) {
    !this.device || !this.uniformBuffer || !this.uniformData || (this.writeUniforms(e, t), this.device.queue.writeBuffer(this.uniformBuffer, 0, this.uniformData));
  }
  encodePass(e, t, i) {
    if (!this.pipeline) return;
    const r = this.getOrCreateBindGroup(t), n = e.beginRenderPass({
      label: `${this.label} Pass`,
      colorAttachments: [{
        view: i,
        clearValue: {
          r: 0,
          g: 0,
          b: 0,
          a: 1
        },
        loadOp: "clear",
        storeOp: "store"
      }]
    });
    n.setPipeline(this.pipeline), n.setBindGroup(0, r), n.draw(3, 1, 0, 0), n.end();
  }
  dispose() {
    this.uniformBuffer?.destroy(), this.uniformBuffer = null, this.pipeline = null, this.bindGroupLayout = null, this.sampler = null, this.device = null, this.uniformData = null, this.bindGroups = /* @__PURE__ */ new WeakMap();
  }
  getOrCreateBindGroup(e) {
    const t = this.bindGroups.get(e);
    if (t) return t;
    if (!this.device || !this.bindGroupLayout || !this.uniformBuffer || !this.sampler) throw new Error(`${this.label}.encodePass: effect was not initialized.`);
    const i = this.device.createBindGroup({
      label: `${this.label} Bind Group`,
      layout: this.bindGroupLayout,
      entries: [
        {
          binding: 0,
          resource: { buffer: this.uniformBuffer }
        },
        {
          binding: 1,
          resource: e
        },
        {
          binding: 2,
          resource: this.sampler
        }
      ]
    });
    return this.bindGroups.set(e, i), i;
  }
}, Jr = class extends Q {
  tier = "display";
  curvature = 0.05;
  label = "BarrelDistortion";
  uniformBytes = 16;
  fragmentShader = X0;
  writeUniforms(e, t) {
    const i = this.uniformData;
    i && (i[0] = t.x, i[1] = t.y, i[2] = this.curvature, i[3] = 0);
  }
}, X0 = `
struct Params {
    resolution: vec2<f32>,
    curvature: f32,
    _pad: f32,
}

@group(0) @binding(0) var<uniform> params: Params;
@group(0) @binding(1) var src: texture_2d<f32>;
@group(0) @binding(2) var samp: sampler;

fn warp(uv: vec2<f32>) -> vec2<f32> {
    let delta = uv - vec2<f32>(0.5);
    let d2 = dot(delta, delta);
    return uv + delta * d2 * params.curvature;
}

@fragment
fn fs_main(in: VsOut) -> @location(0) vec4<f32> {
    let warped = warp(in.uv);

    // Sample first (uniform control flow), then mask out-of-bounds. WGSL
    // forbids textureSample inside data-dependent branches because of mip
    // derivatives; textureSampleLevel sidesteps that, but fetching at LOD 0
    // also avoids any sampler derivative work entirely.
    let sampled = textureSampleLevel(src, samp, warped, 0.0);

    let inBounds = warped.x >= 0.0 && warped.x <= 1.0 && warped.y >= 0.0 && warped.y <= 1.0;
    return select(vec4<f32>(0.0, 0.0, 0.0, 1.0), sampled, inBounds);
}
`, en = class extends Q {
  tier = "display";
  spread = 3;
  glow = 0.18;
  label = "Bloom";
  uniformBytes = 16;
  fragmentShader = W0;
  writeUniforms(e, t) {
    const i = this.uniformData;
    i && (i[0] = t.x, i[1] = t.y, i[2] = this.spread, i[3] = this.glow);
  }
}, W0 = `
struct Params {
    resolution: vec2<f32>,
    spread: f32,
    glow: f32,
}

@group(0) @binding(0) var<uniform> params: Params;
@group(0) @binding(1) var src: texture_2d<f32>;
@group(0) @binding(2) var samp: sampler;

@fragment
fn fs_main(in: VsOut) -> @location(0) vec4<f32> {
    let texelSize = vec2<f32>(1.0) / params.resolution;
    var sum = vec4<f32>(0.0);

    for (var x: i32 = -2; x <= 2; x = x + 1) {
        for (var y: i32 = -2; y <= 2; y = y + 1) {
            let offset = vec2<f32>(f32(x), f32(y)) * texelSize * params.spread;
            sum = sum + textureSample(src, samp, in.uv + offset);
        }
    }

    sum = sum / 25.0;

    let orig = textureSample(src, samp, in.uv);
    return orig + (sum - orig) * params.glow;
}
`, tn = class extends Q {
  tier = "display";
  amount = 1;
  label = "Flicker";
  uniformBytes = 16;
  fragmentShader = q0;
  writeUniforms(e, t) {
    const i = this.uniformData;
    i && (i[0] = t.x, i[1] = t.y, i[2] = this.amount, i[3] = 0);
  }
}, q0 = `
struct Params {
    resolution: vec2<f32>,
    amount: f32,
    _pad: f32,
}

@group(0) @binding(0) var<uniform> params: Params;
@group(0) @binding(1) var src: texture_2d<f32>;
@group(0) @binding(2) var samp: sampler;

@fragment
fn fs_main(in: VsOut) -> @location(0) vec4<f32> {
    let color = textureSample(src, samp, in.uv);
    return vec4<f32>(color.rgb * params.amount, color.a);
}
`, rn = class extends Q {
  tier = "display";
  amount = 0.025;
  time = 0;
  label = "Noise";
  uniformBytes = 16;
  fragmentShader = K0;
  writeUniforms(e, t) {
    const i = this.uniformData;
    i && (i[0] = t.x, i[1] = t.y, i[2] = this.amount, i[3] = this.time);
  }
}, K0 = `
struct Params {
    resolution: vec2<f32>,
    amount: f32,
    time: f32,
}

@group(0) @binding(0) var<uniform> params: Params;
@group(0) @binding(1) var src: texture_2d<f32>;
@group(0) @binding(2) var samp: sampler;

fn random(uv: vec2<f32>) -> f32 {
    return fract(cos(uv.x * 83.4827 + uv.y * 92.2842) * 43758.5453);
}

@fragment
fn fs_main(in: VsOut) -> @location(0) vec4<f32> {
    let color = textureSample(src, samp, in.uv);

    if (params.amount <= 0.0) {
        return color;
    }

    let n = (random(in.uv + vec2<f32>(fract(params.time))) - 0.5) * params.amount * 2.0;
    return vec4<f32>(color.rgb + vec3<f32>(n), color.a);
}
`, nn = class extends Q {
  tier = "display";
  amount = 0.55;
  strength = -8;
  density = 240;
  label = "Scanlines";
  uniformBytes = 16;
  fragmentShader = j0;
  writeUniforms(e, t) {
    const i = this.uniformData;
    i && (i[0] = this.amount, i[1] = this.strength, i[2] = this.density, i[3] = 0);
  }
}, j0 = `
struct Params {
    amount: f32,
    strength: f32,
    density: f32,
    _pad: f32,
}

@group(0) @binding(0) var<uniform> params: Params;
@group(0) @binding(1) var src: texture_2d<f32>;
@group(0) @binding(2) var samp: sampler;

@fragment
fn fs_main(in: VsOut) -> @location(0) vec4<f32> {
    let color = textureSample(src, samp, in.uv);

    if (params.amount <= 0.0) {
        return color;
    }

    let y = in.uv.y * params.density;
    let phase = fract(y) - 0.5;
    let weight = exp2(params.strength * phase * phase);
    let scaled = mix(1.0, weight, params.amount);

    return vec4<f32>(color.rgb * scaled, color.a);
}
`, po = class extends Q {
  tier = "display";
  amount = 0.35;
  label = "Vignette";
  uniformBytes = 16;
  fragmentShader = Q0;
  writeUniforms(e, t) {
    const i = this.uniformData;
    i && (i[0] = t.x, i[1] = t.y, i[2] = this.amount, i[3] = 0);
  }
}, Q0 = `
struct Params {
    resolution: vec2<f32>,
    amount: f32,
    _pad: f32,
}

@group(0) @binding(0) var<uniform> params: Params;
@group(0) @binding(1) var src: texture_2d<f32>;
@group(0) @binding(2) var samp: sampler;

@fragment
fn fs_main(in: VsOut) -> @location(0) vec4<f32> {
    let color = textureSample(src, samp, in.uv);

    if (params.amount <= 0.0) {
        return color;
    }

    let centered = in.uv * 2.0 - vec2<f32>(1.0);
    let edgeRaw = vec2<f32>(1.0) - centered * centered;
    let edge = max(edgeRaw, vec2<f32>(0.0));
    let weight = pow(edge.x * edge.y, params.amount);

    return vec4<f32>(color.rgb * weight, color.a);
}
`;
function Z0() {
  const e = new Jr();
  e.curvature = 0.04;
  const t = new nn();
  t.amount = 0.5, t.strength = -7;
  const i = new po();
  i.amount = 0.4;
  const r = new rn();
  r.amount = 0.012;
  const n = new tn();
  n.amount = 1;
  const s = new en();
  return s.spread = 3.5, s.glow = 0.2, [
    e,
    t,
    i,
    r,
    n,
    s
  ];
}
var J0 = class extends Q {
  tier = "display";
  aberration = 1;
  label = "ChromaticAberration";
  uniformBytes = 16;
  fragmentShader = ep;
  writeUniforms(e, t) {
    const i = this.uniformData;
    i && (i[0] = t.x, i[1] = t.y, i[2] = this.aberration, i[3] = 0);
  }
}, ep = `
struct Params {
    resolution: vec2<f32>,
    aberration: f32,
    _pad: f32,
}

@group(0) @binding(0) var<uniform> params: Params;
@group(0) @binding(1) var src: texture_2d<f32>;
@group(0) @binding(2) var samp: sampler;

@fragment
fn fs_main(in: VsOut) -> @location(0) vec4<f32> {
    let off = vec2<f32>(params.aberration, 0.0) / params.resolution;
    let center = textureSample(src, samp, in.uv);
    let r = textureSample(src, samp, in.uv - off).r;
    let b = textureSample(src, samp, in.uv + off).b;
    return vec4<f32>(r, center.g, b, center.a);
}
`, tp = class extends Q {
  tier = "display";
  amount = 0.06;
  time = 0;
  label = "Interference";
  uniformBytes = 16;
  fragmentShader = ip;
  writeUniforms(e, t) {
    const i = this.uniformData;
    i && (i[0] = t.x, i[1] = t.y, i[2] = this.amount, i[3] = this.time);
  }
}, ip = `
struct Params {
    resolution: vec2<f32>,
    amount: f32,
    time: f32,
}

@group(0) @binding(0) var<uniform> params: Params;
@group(0) @binding(1) var src: texture_2d<f32>;
@group(0) @binding(2) var samp: sampler;

fn random(uv: vec2<f32>) -> f32 {
    return fract(cos(uv.x * 83.4827 + uv.y * 92.2842) * 43758.5453);
}

@fragment
fn fs_main(in: VsOut) -> @location(0) vec4<f32> {
    if (params.amount <= 0.0) {
        return textureSample(src, samp, in.uv);
    }

    let row = floor(in.uv.y * params.resolution.y);
    let jitter = (random(vec2<f32>(row, fract(params.time))) - 0.5) * params.amount;
    let off = vec2<f32>(jitter, 0.0);

    return textureSample(src, samp, in.uv + off);
}
`, rp = class extends Q {
  tier = "display";
  intensity = 0.18;
  size = 6;
  border = 0.5;
  label = "RGBMask";
  uniformBytes = 32;
  fragmentShader = np;
  writeUniforms(e, t) {
    const i = this.uniformData;
    i && (i[0] = t.x, i[1] = t.y, i[2] = this.intensity, i[3] = Math.max(this.size, 1e-3), i[4] = this.border);
  }
}, np = `
struct Params {
    resolution: vec2<f32>,
    intensity: f32,
    size: f32,
    border: f32,
    _pad0: f32,
    _pad1: f32,
    _pad2: f32,
}

@group(0) @binding(0) var<uniform> params: Params;
@group(0) @binding(1) var src: texture_2d<f32>;
@group(0) @binding(2) var samp: sampler;

@fragment
fn fs_main(in: VsOut) -> @location(0) vec4<f32> {
    let color = textureSample(src, samp, in.uv);

    if (params.intensity <= 0.0) {
        return color;
    }

    let pixel = in.uv * params.resolution;
    let coord = pixel / params.size;
    let subcoord = coord * vec2<f32>(3.0, 1.0);
    let cellOffset = vec2<f32>(0.0, fract(floor(coord.x) * 0.5));
    let subFloor = floor(subcoord.x);
    let ind = subFloor - 3.0 * floor(subFloor / 3.0);

    var maskColor = vec3<f32>(
        select(0.0, 1.0, ind < 0.5),
        select(0.0, 1.0, ind >= 0.5 && ind < 1.5),
        select(0.0, 1.0, ind >= 1.5),
    ) * 3.0;

    let cellUV = fract(subcoord + cellOffset) * 2.0 - vec2<f32>(1.0);
    let borderXY = vec2<f32>(1.0) - cellUV * cellUV * params.border;
    maskColor = maskColor * (borderXY.x * borderXY.y);

    let modulated = color.rgb * (1.0 + (maskColor - vec3<f32>(1.0)) * params.intensity);
    return vec4<f32>(modulated, color.a);
}
`, sp = class extends Q {
  tier = "display";
  amount = 0.1;
  speed = 1;
  time = 0;
  label = "RollLine";
  uniformBytes = 32;
  fragmentShader = ap;
  writeUniforms(e, t) {
    const i = this.uniformData;
    i && (i[0] = t.x, i[1] = t.y, i[2] = this.amount, i[3] = this.speed, i[4] = this.time);
  }
}, ap = `
struct Params {
    resolution: vec2<f32>,
    amount: f32,
    speed: f32,
    time: f32,
    _pad0: f32,
    _pad1: f32,
    _pad2: f32,
}

@group(0) @binding(0) var<uniform> params: Params;
@group(0) @binding(1) var src: texture_2d<f32>;
@group(0) @binding(2) var samp: sampler;

@fragment
fn fs_main(in: VsOut) -> @location(0) vec4<f32> {
    let color = textureSample(src, samp, in.uv);

    if (params.amount <= 0.0) {
        return color;
    }

    let x = in.uv.y * 3.0 - params.time * params.speed;
    let f = cos(x) * cos(x * 2.35 + 1.1) * cos(x * 4.45 + 2.3);
    let line = smoothstep(0.5, 0.9, f) * params.amount;

    return vec4<f32>(color.rgb * (1.0 + line * 1.5), color.a);
}
`;
function op() {
  const e = new Jr();
  e.curvature = 0.05;
  const t = new J0();
  t.aberration = 1;
  const i = new tp();
  i.amount = 0.06;
  const r = new sp();
  r.amount = 0.1, r.speed = 1;
  const n = new nn();
  n.amount = 0.55, n.strength = -8;
  const s = new rp();
  s.intensity = 0.18, s.size = 6, s.border = 0.5;
  const a = new rn();
  a.amount = 0.025;
  const o = new tn();
  o.amount = 1;
  const l = new en();
  return l.spread = 3, l.glow = 0.18, [
    e,
    t,
    i,
    r,
    n,
    s,
    a,
    o,
    l
  ];
}
function lp() {
  const e = new Jr();
  e.curvature = 0.04;
  const t = new nn();
  t.amount = 0.55, t.strength = -7.5;
  const i = new po();
  i.amount = 0.35;
  const r = new rn();
  r.amount = 0.018;
  const n = new tn();
  n.amount = 1;
  const s = new en();
  return s.spread = 3, s.glow = 0.16, [
    e,
    t,
    i,
    r,
    n,
    s
  ];
}
var hp = {
  effectAdd: (e) => {
    if (L("effectAdd"))
      try {
        f.instance.effectAdd(e);
      } catch (t) {
        k(t);
      }
  },
  effectRemove: (e) => {
    if (L("effectRemove"))
      try {
        f.instance.effectRemove(e);
      } catch (t) {
        k(t);
      }
  },
  effectClear: () => {
    if (L("effectClear"))
      try {
        f.instance.effectClear();
      } catch (e) {
        k(e);
      }
  },
  preset: {
    crtPipBoy: op,
    amber: Z0,
    green: lp
  }
}, cp = "testState() threw a value with no readable message";
function up(e) {
  if (typeof e == "string") return e;
  try {
    if (e instanceof Error) {
      const t = e.message;
      if (typeof t == "string") return t;
    }
  } catch {
  }
  return cp;
}
var Be = {
  init: async (e, t) => await f.instance.init(e, t),
  get displaySize() {
    return st().displaySize.clone();
  },
  get drawingBufferSize() {
    const e = st().drawingBufferSize;
    return e ? e.clone() : null;
  },
  get outputSize() {
    const e = st();
    return (e.drawingBufferSize ?? e.displaySize).clone();
  },
  get targetFPS() {
    return st().targetFPS;
  },
  get requestedBackend() {
    return f.instance.getRequestedBackend();
  },
  get deltaSeconds() {
    const e = Be.targetFPS;
    return 1 / (Number.isFinite(e) && e > 0 ? e : di().targetFPS);
  },
  get timeSeconds() {
    return Be.ticks * Be.deltaSeconds;
  },
  get ticks() {
    return f.instance.getTicks();
  },
  ticksReset: () => {
    f.instance.resetTicks();
  },
  get renderAlpha() {
    return f.instance.getRenderAlpha();
  },
  assignTag: (e) => {
    f.instance.assignTag(e);
  },
  get activeBackend() {
    return f.instance.getActiveBackend();
  },
  get isDevMode() {
    return f.instance.isDevMode();
  },
  get isReady() {
    return f.instance.isInitialized();
  },
  testState: () => {
    const e = Be.ticks, t = Be.activeBackend, i = f.instance.getDemo();
    if (typeof i?.testState != "function") return {
      ticks: e,
      backend: t,
      state: null
    };
    try {
      const r = JSON.stringify(i.testState());
      return {
        ticks: e,
        backend: t,
        state: r === void 0 ? null : JSON.parse(r)
      };
    } catch (r) {
      return console.error("[BT] testState() threw:", r), {
        ticks: e,
        backend: t,
        state: null,
        error: up(r)
      };
    }
  },
  get splashState() {
    return f.instance.getSplashState();
  },
  get isSplashVisible() {
    return f.instance.isSplashVisible();
  },
  get loadingAssetsCount() {
    return f.instance.getLoadingAssetsCount();
  },
  get screenOrientation() {
    return f.instance.getScreenOrientation();
  },
  get isReducedMotionPreferred() {
    return f.instance.isReducedMotionPreferred();
  },
  captureFrame: async (e = {}) => await f.instance.capture.captureFrame(e.size),
  renderAt: (e, t = {}) => typeof t != "object" || t === null || Array.isArray(t) ? Promise.reject(new Error(Ul(t))) : f.instance.seek.renderAt(e, t.from),
  resume: () => f.instance.seek.resume(),
  downloadFrame: async (e = "blit386-capture.png", t = {}) => {
    const i = await f.instance.capture.captureFrame(t.size);
    Ta(i, e);
  }
}, dp = {
  paletteCreate: (e = 256) => new pt(e),
  paletteSet: (e) => {
    if (!(e instanceof pt)) {
      xe("BT.paletteSet expects a Palette. Did you forget to create one with BT.paletteCreate() or a preset like Palette.vga()?", "Palette Error");
      return;
    }
    f.instance.palettes.setPalette(e);
  },
  get palette() {
    const e = f.instance.palettes.getPalette();
    if (!e) throw new Error(j);
    return e;
  },
  get random() {
    return f.instance.getRandom();
  },
  randomSeed: (e) => {
    f.instance.randomSeed(e);
  },
  paletteCycle: (e, t, i) => {
    f.instance.palettes.paletteCycle(e, t, i);
  },
  paletteFade: (e, t, i) => {
    f.instance.palettes.paletteFade(e, t, i);
  },
  paletteFadeExposure: (e, t, i) => {
    f.instance.palettes.paletteFadeExposure(e, t, i);
  },
  paletteFadeRange: (e, t, i, r, n) => {
    f.instance.palettes.paletteFadeRange(e, t, i, r, n);
  },
  paletteFlash: (e, t) => {
    f.instance.palettes.paletteFlash(e, t);
  },
  paletteSwap: (e, t) => {
    f.instance.palettes.paletteSwap(e, t);
  },
  paletteClearEffects: () => {
    f.instance.palettes.paletteClearEffects();
  },
  spritesRefresh: () => {
    f.instance.palettes.spritesRefresh();
  }
}, go = {
  pointerPos: (e = 0) => f.instance.getPointer()?.getPos(e) ?? new y(),
  nativeScreenToDisplayPos: (e, t) => {
    const i = f.instance.getCanvas(), r = f.instance.getHardwareSettings()?.displaySize;
    return !i || !r ? null : ga(e, t, i.getBoundingClientRect(), r, new y());
  },
  pointerPosTo: (e, t = 0) => {
    const i = f.instance.getPointer();
    return i ? i.getPosTo(t, e) : (e.x = 0, e.y = 0, e);
  },
  pointerDelta: (e = 0) => f.instance.getPointer()?.getDelta(e, ct()) ?? new y(),
  pointerDeltaTo: (e, t = 0) => {
    const i = f.instance.getPointer();
    return i ? i.getDeltaTo(t, e, ct()) : (e.x = 0, e.y = 0, e);
  },
  isPointerActive: (e = 0) => f.instance.getPointer()?.isActive(e) ?? !1,
  pointerPosValid: (e = 0) => go.isPointerActive(e),
  get pointerScrollDelta() {
    return f.instance.getPointer()?.getScrollDelta(ct()) ?? 0;
  },
  hideCursor: () => {
    f.instance.getPointer()?.hideCursor();
  },
  showCursor: () => {
    f.instance.getPointer()?.showCursor();
  }
}, Yp = class extends ja {
  blockSize = 4;
  label = "PixelMosaic";
  uniformBytes = 16;
  fragmentShaderUint = fp;
  writeUniforms(e, t) {
    const i = this.uniformData;
    i && (i[0] = t.x, i[1] = t.y, i[2] = this.blockSize, i[3] = 0);
  }
}, fp = `
struct Params {
    resolution: vec2<f32>,
    blockSize: f32,
    _pad: f32,
}

@group(0) @binding(0) var<uniform> params: Params;
@group(0) @binding(1) var src: texture_2d<u32>;

@fragment
fn fs_main(in: VsOut) -> @location(0) u32 {
    let lw = max(i32(params.resolution.x), 1);
    let lh = max(i32(params.resolution.y), 1);
    let lwf = max(params.resolution.x, 1.0);
    let lhf = max(params.resolution.y, 1.0);

    let ix = clamp(i32(floor(in.uv.x * lwf)), 0, lw - 1);
    let iy = clamp(i32(floor(in.uv.y * lhf)), 0, lh - 1);

    let block = max(i32(params.blockSize), 1);
    let snappedX = (ix / block) * block;
    let snappedY = (iy / block) * block;
    let sx = clamp(snappedX, 0, lw - 1);
    let sy = clamp(snappedY, 0, lh - 1);

    let idx = textureLoad(src, vec2<i32>(sx, sy), 0).r;
    return idx;
}
`, mo = [
  "displaySize",
  "drawingBufferSize",
  "maxCanvasSize"
], yo = [
  "targetFPS",
  "backend",
  "audioVoices",
  "outputUpscaleFilter",
  "keyboardLayout",
  "isCapturingPointerScroll",
  "isCapturingKeyboardScroll",
  "isWakeLockEnabled",
  "preferredOrientation",
  "isDetectingDroppedFrames",
  "isFrameCaptureShortcutEnabled"
], vo = [
  "isOverlayEnabled",
  "isOverlayVisibleAtStart",
  "isOverlayToggleHintVisible",
  "isOverlayToggleEnabled",
  "isOverlayToggleHitDebugVisible",
  "isOverlayPaletteEnabled",
  "overlayPaletteColumns",
  "overlayPaletteRowsVisible",
  "isOverlayTimingChartEnabled",
  "overlayTimingChartHeight",
  "overlayTimingChartDiagnostics",
  "isOverlayRendererDiagnosticsBarEnabled",
  "isOverlayAudioMetersEnabled",
  "overlayAudioMeterHeight"
], wo = [
  "overlayStyle",
  "overlayTimingChartStyle",
  "overlayAudioMeterStyle",
  "responsiveDisplay"
], Xp = [
  ...mo,
  ...yo,
  ...vo,
  ...wo
], pp = /^class\s+[$A-Za-z_][$\w]*/;
function gp(e, t) {
  return e === void 0 || t === void 0 ? e === t : e.isEqual(t);
}
function mp(e, t) {
  const i = e.responsiveDisplay !== void 0 && t.responsiveDisplay !== void 0 ? La(t.responsiveDisplay) : null;
  for (const r of mo) {
    if (i && r === "displaySize") {
      if (!t.displaySize.isEqual(i)) return !0;
      continue;
    }
    if (!gp(e[r], t[r])) return !0;
  }
  for (const r of [...yo, ...vo]) if (e[r] !== t[r]) return !0;
  for (const r of wo) if (JSON.stringify(e[r]) !== JSON.stringify(t[r])) return !0;
  return !1;
}
function As(e) {
  const t = e.prototype, i = typeof t.init == "function" ? t.init.toString() : "";
  let r = e.toString().replace(pp, "class");
  for (const n of Object.getOwnPropertyNames(e.prototype)) {
    if (n === "constructor") continue;
    const s = Object.getOwnPropertyDescriptor(e.prototype, n)?.value;
    typeof s == "function" && (r = r.replace(s.toString(), ""));
  }
  return i + r;
}
function yp(e) {
  try {
    return new e();
  } catch (t) {
    return console.error("[BT] Hot reload failed; keeping the previous version running:", t), null;
  }
}
var xo = "aborted", vp = "no-diff", So = "reload";
function wp(e) {
  let t, i;
  try {
    t = e.configure?.(), i = ka(t);
  } catch (s) {
    return console.error("[BT] Hot reload failed; keeping the previous version running:", s), xo;
  }
  const r = Ka();
  r && (i.backend = r), Wa(i, t);
  const n = f.instance.getHardwareSettings();
  return n && mp(n, i) ? (no("Hardware settings changed"), So) : vp;
}
async function xp(e, t, i) {
  const r = Object.fromEntries(Object.entries(e));
  if (!await f.instance.hotReplaceDemo(t)) return !1;
  const n = ro();
  try {
    t.onHotReload?.({
      reason: "reinit",
      generation: n,
      snapshot: r
    });
  } catch (s) {
    console.error("[BT] onHotReload threw:", s);
  }
  return f.instance.resumeHaltedLoop(), so("reinit", n, performance.now() - i), !0;
}
function Sp(e, t, i) {
  Object.setPrototypeOf(e, t.prototype);
  const r = ro();
  try {
    e.onHotReload?.({
      reason: "methods",
      generation: r
    });
  } catch (n) {
    console.error("[BT] onHotReload threw:", n);
  }
  f.instance.resumeHaltedLoop(), so("methods", r, performance.now() - i);
}
async function bp(e) {
  const t = performance.now(), i = f.instance.getDemo();
  if (!i)
    return console.error("[BT] Hot reload failed; keeping the previous version running: no active demo instance"), !1;
  const r = yp(e);
  if (!r) return !1;
  const n = wp(r);
  return n === So ? !0 : n === xo ? !1 : As(i.constructor) !== As(e) ? xp(i, r, t) : (Sp(i, e, t), !0);
}
var Is = Promise.resolve();
function Tp(e) {
  const t = Is.then(() => bp(e));
  return Is = t.catch(() => {
  }), t;
}
async function Ep() {
  document.readyState === "loading" && await new Promise((e) => {
    document.addEventListener("DOMContentLoaded", () => e(), { once: !0 });
  });
}
function Pp() {
  if (window.self === window.top || navigator.userActivation?.hasBeenActive) return !0;
  try {
    return window.top?.document !== void 0;
  } catch {
    return !1;
  }
}
function Cp(e) {
  if (Pp())
    try {
      e.focus({ preventScroll: !0 });
    } catch {
      e.focus();
    }
}
function ai(e, t, i, r, n) {
  return Da(e, t, r), n?.(i), {
    success: !1,
    error: i
  };
}
function Rp(e, t, i) {
  const r = V1(e);
  let n;
  return r ? n = { success: !0 } : n = ai("Canvas Error", Vo(e), /* @__PURE__ */ new Error(`Canvas element '${e}' not found`), t, i), {
    canvas: r,
    result: n
  };
}
async function Bp(e, t, i, r, n) {
  const s = new e();
  if (typeof s.update != "function" || typeof s.render != "function") return ai("Demo Setup Error", "Your Demo class is missing update() or render(). Add both methods so the engine knows what to run each frame.", /* @__PURE__ */ new Error("Demo class is missing update() or render()"), i, n);
  let a, o;
  try {
    a = await f.instance.init(s, t);
  } catch (h) {
    o = h instanceof Error ? h : new Error(String(h)), console.error("[BT] Engine initialization threw an unexpected error:", o), a = !1;
  }
  let l;
  if (a) {
    console.log("[BT] Demo started successfully");
    try {
      r?.();
    } catch (h) {
      console.error("[BT] onSuccess threw after the game started; the game keeps running:", h);
    }
    l = { success: !0 };
  } else l = ai("Initialization Failed", o ? {
    text: hn,
    code: o.message
  } : hn, o ?? /* @__PURE__ */ new Error("Engine initialization failed"), i, n);
  return l;
}
async function Ap(e) {
  if (f.instance.isInitializing())
    return console.error("[BT] bootstrap() was called while the engine is still initializing. Wait for the first call to settle."), !1;
  if (!f.instance.isInitialized()) return null;
  if (pi()) {
    const t = await Tp(e);
    return t && z1(), t;
  }
  return console.error("[BT] bootstrap() was called again while already initialized, with no hot-reload context registered. Reload the page instead of calling bootstrap() a second time."), !1;
}
async function Ip(e, t = {}) {
  await Promise.resolve();
  const i = await Ap(e);
  if (i !== null) return i;
  const { canvasID: r, canvasId: n, containerID: s, containerId: a, onSuccess: o, onError: l, isWaitingForDOMReady: h, waitForDOMReady: c } = t, u = r ?? n ?? "blit386-canvas", d = s ?? a ?? "canvas-container", p = h ?? c ?? !0;
  N1(d);
  let g;
  p && await Ep();
  try {
    const { canvas: m, result: v } = Rp(u, d, l);
    g = v.success, g && m && (m.tabIndex = 0, Cp(m), g = (await Bp(e, m, d, o, l)).success);
  } catch (m) {
    const v = m instanceof Error ? m : new Error(String(m));
    console.error("[BT] Bootstrap error:", v), ai("Unexpected Error", {
      text: "An unexpected error occurred during initialization:",
      code: v.message
    }, v, d, l), g = !1;
  }
  return g;
}
function Mp(e) {
  return e.override !== void 0 ? e.override : e.devMode;
}
function Op(e, t) {
  sn(t) && (globalThis.window.BT = e);
}
function Dp(e, t) {
  sn(t) && (globalThis.window.__btInputTrace = {
    start: (i) => {
      e.start(i);
    },
    stop: () => e.stop(),
    get isRecording() {
      return e.isRecording;
    }
  });
}
function _p(e, t) {
  sn(t) && (globalThis.window.__btOverlayRows = { read: e });
}
function sn(e) {
  return Mp({
    override: e,
    devMode: Ve()
  }) && typeof globalThis.window < "u";
}
function Ge(e) {
  let t = e >>> 0;
  return t ^= t >>> 16, t = Math.imul(t, 2246822507), t ^= t >>> 13, t = Math.imul(t, 3266489909), t ^= t >>> 16, t >>> 0;
}
function wt(e, t = 0) {
  const i = e | 0;
  return Ge(Math.imul(i, 668265261) ^ Ge(t));
}
function $(e, t, i = 0) {
  const r = e | 0, n = t | 0;
  let s = Math.imul(r, 668265261);
  return s = Math.imul(s ^ n, 374761393), Ge(s ^ Ge(i));
}
function A(e, t, i, r = 0) {
  const n = e | 0, s = t | 0, a = i | 0;
  let o = Math.imul(n, 668265261);
  return o = Math.imul(o ^ s, 374761393), o = Math.imul(o ^ a, 461845907), Ge(o ^ Ge(r));
}
function Wp(e, t = 0) {
  return wt(e, t) * St;
}
function qp(e, t, i = 0) {
  return $(e, t, i) * St;
}
function Kp(e, t, i, r = 0) {
  return A(e, t, i, r) * St;
}
var bo = class {
  worldSeed = 0;
  owner;
  constructor(e, t) {
    this.owner = e, this.seed(t);
  }
  seed(e) {
    if (!Number.isFinite(e)) throw new RangeError(Zt(this.owner, e));
    this.worldSeed = e >>> 0;
  }
  fbm2D(e, t, i = 4, r = sr, n = 2) {
    const s = Math.max(1, i | 0);
    let a = 1, o = 1, l = 0, h = 0;
    for (let c = 0; c < s; c++)
      l += this.noise2D(e * o, t * o) * a, h += a, a *= r, o *= n;
    return h > 0 ? l / h : 0;
  }
  fbm3D(e, t, i, r = 4, n = sr, s = 2) {
    const a = Math.max(1, r | 0);
    let o = 1, l = 1, h = 0, c = 0;
    for (let u = 0; u < a; u++)
      h += this.noise3D(e * l, t * l, i * l) * o, c += o, o *= n, l *= s;
    return c > 0 ? h / c : 0;
  }
}, To = class extends bo {
  fbm1D(e, t = 4, i = sr, r = 2) {
    const n = Math.max(1, t | 0);
    let s = 1, a = 1, o = 0, l = 0;
    for (let h = 0; h < n; h++)
      o += this.noise1D(e * a) * s, l += s, s *= i, a *= r;
    return l > 0 ? o / l : 0;
  }
}, Fp = 2, kp = 1, Lp = 0.982, jp = class extends To {
  constructor(e = 0) {
    super("PerlinNoise", e);
  }
  noise1D(e) {
    const t = Math.floor(e), i = t + 1, r = e - t, n = V(r), s = this.worldSeed, a = (wt(t, s) & 1) === 0 ? 1 : -1, o = (wt(i, s) & 1) === 0 ? 1 : -1, l = a * r, h = o * (r - 1);
    return B(l, h, n) * Fp;
  }
  noise2D(e, t) {
    const i = Math.floor(e), r = Math.floor(t), n = i + 1, s = r + 1, a = e - i, o = t - r, l = V(a), h = V(o), c = this.worldSeed, u = de($(i, r, c), a, o), d = de($(n, r, c), a - 1, o), p = de($(i, s, c), a, o - 1), g = de($(n, s, c), a - 1, o - 1);
    return B(B(u, d, l), B(p, g, l), h) * kp;
  }
  noise3D(e, t, i) {
    const r = Math.floor(e), n = Math.floor(t), s = Math.floor(i), a = r + 1, o = n + 1, l = s + 1, h = e - r, c = t - n, u = i - s, d = V(h), p = V(c), g = V(u), m = this.worldSeed, v = G(A(r, n, s, m), h, c, u), x = G(A(a, n, s, m), h - 1, c, u), b = G(A(r, o, s, m), h, c - 1, u), E = G(A(a, o, s, m), h - 1, c - 1, u), C = G(A(r, n, l, m), h, c, u - 1), I = G(A(a, n, l, m), h - 1, c, u - 1), _ = G(A(r, o, l, m), h, c - 1, u - 1), M = G(A(a, o, l, m), h - 1, c - 1, u - 1), O = B(v, x, d), se = B(b, E, d), ae = B(C, I, d), Se = B(_, M, d);
    return B(B(O, se, p), B(ae, Se, p), g) * Lp;
  }
}, Up = 0.5 * (Math.sqrt(3) - 1), et = (3 - Math.sqrt(3)) / 6, Np = 1 / 3, q = 1 / 6, Gp = 70, zp = 32, Qp = class extends bo {
  constructor(e = 0) {
    super("SimplexNoise", e);
  }
  noise2D(e, t) {
    const i = this.worldSeed, r = (e + t) * Up, n = Math.floor(e + r), s = Math.floor(t + r), a = (n + s) * et, o = e - (n - a), l = t - (s - a);
    let h, c;
    o > l ? (h = 1, c = 0) : (h = 0, c = 1);
    const u = o - h + et, d = l - c + et, p = o - 1 + 2 * et, g = l - 1 + 2 * et;
    let m = 0, v = 0, x = 0, b = 0.5 - o * o - l * l;
    b >= 0 && (b *= b, m = b * b * de($(n, s, i), o, l));
    let E = 0.5 - u * u - d * d;
    E >= 0 && (E *= E, v = E * E * de($(n + h, s + c, i), u, d));
    let C = 0.5 - p * p - g * g;
    return C >= 0 && (C *= C, x = C * C * de($(n + 1, s + 1, i), p, g)), (m + v + x) * Gp;
  }
  noise3D(e, t, i) {
    const r = this.worldSeed, n = (e + t + i) * Np, s = Math.floor(e + n), a = Math.floor(t + n), o = Math.floor(i + n), l = (s + a + o) * q, h = e - (s - l), c = t - (a - l), u = i - (o - l);
    let d, p, g, m, v, x;
    h >= c ? c >= u ? (d = 1, p = 0, g = 0, m = 1, v = 1, x = 0) : h >= u ? (d = 1, p = 0, g = 0, m = 1, v = 0, x = 1) : (d = 0, p = 0, g = 1, m = 1, v = 0, x = 1) : c < u ? (d = 0, p = 0, g = 1, m = 0, v = 1, x = 1) : h < u ? (d = 0, p = 1, g = 0, m = 0, v = 1, x = 1) : (d = 0, p = 1, g = 0, m = 1, v = 1, x = 0);
    const b = h - d + q, E = c - p + q, C = u - g + q, I = h - m + 2 * q, _ = c - v + 2 * q, M = u - x + 2 * q, O = h - 1 + 3 * q, se = c - 1 + 3 * q, ae = u - 1 + 3 * q;
    let Se = 0, Pt = 0, an = 0, on = 0, Ye = 0.6 - h * h - c * c - u * u;
    Ye >= 0 && (Ye *= Ye, Se = Ye * Ye * G(A(s, a, o, r), h, c, u));
    let Xe = 0.6 - b * b - E * E - C * C;
    Xe >= 0 && (Xe *= Xe, Pt = Xe * Xe * G(A(s + d, a + p, o + g, r), b, E, C));
    let We = 0.6 - I * I - _ * _ - M * M;
    We >= 0 && (We *= We, an = We * We * G(A(s + m, a + v, o + x, r), I, _, M));
    let qe = 0.6 - O * O - se * se - ae * ae;
    return qe >= 0 && (qe *= qe, on = qe * qe * G(A(s + 1, a + 1, o + 1, r), O, se, ae)), (Se + Pt + an + on) * zp;
  }
}, Zp = class {
  intervalTicks;
  lastFiredTick;
  constructor(e) {
    if (!Number.isInteger(e) || e <= 0) throw new RangeError("Timer intervalTicks must be a positive integer.");
    this.intervalTicks = e, this.lastFiredTick = f.instance.getTicks();
  }
  fireIfElapsed(e = f.instance.getTicks()) {
    return e < this.lastFiredTick ? (this.lastFiredTick = e, !1) : this.elapsedTicks(e) < this.intervalTicks ? !1 : (this.lastFiredTick = e, !0);
  }
  tick(e = f.instance.getTicks()) {
    return this.fireIfElapsed(e);
  }
  reset(e = f.instance.getTicks()) {
    this.lastFiredTick = e;
  }
  elapsedTicks(e = f.instance.getTicks()) {
    return Math.max(0, e - this.lastFiredTick);
  }
  remainingTicks(e = f.instance.getTicks()) {
    return Math.min(this.intervalTicks, Math.max(0, this.intervalTicks - this.elapsedTicks(e)));
  }
}, Jp = class extends To {
  constructor(e = 0) {
    super("ValueNoise", e);
  }
  noise1D(e) {
    const t = Math.floor(e), i = t + 1, r = V(e - t), n = F(wt(t, this.worldSeed)), s = F(wt(i, this.worldSeed));
    return B(n, s, r);
  }
  noise2D(e, t) {
    const i = Math.floor(e), r = Math.floor(t), n = i + 1, s = r + 1, a = V(e - i), o = V(t - r), l = this.worldSeed, h = F($(i, r, l)), c = F($(n, r, l)), u = F($(i, s, l)), d = F($(n, s, l));
    return B(B(h, c, a), B(u, d, a), o);
  }
  noise3D(e, t, i) {
    const r = Math.floor(e), n = Math.floor(t), s = Math.floor(i), a = r + 1, o = n + 1, l = s + 1, h = V(e - r), c = V(t - n), u = V(i - s), d = this.worldSeed, p = F(A(r, n, s, d)), g = F(A(a, n, s, d)), m = F(A(r, o, s, d)), v = F(A(a, o, s, d)), x = F(A(r, n, l, d)), b = F(A(a, n, l, d)), E = F(A(r, o, l, d)), C = F(A(a, o, l, d)), I = B(p, g, h), _ = B(m, v, h), M = B(x, b, h), O = B(E, C, h);
    return B(B(I, _, c), B(M, O, c), u);
  }
}, Vp = Object.defineProperties({}, {
  ...Object.getOwnPropertyDescriptors(H0),
  ...Object.getOwnPropertyDescriptors(Be),
  ...Object.getOwnPropertyDescriptors(z0),
  ...Object.getOwnPropertyDescriptors(dp),
  ...Object.getOwnPropertyDescriptors(hp),
  ...Object.getOwnPropertyDescriptors(Y0),
  ...Object.getOwnPropertyDescriptors($0),
  ...Object.getOwnPropertyDescriptors(go),
  ...Object.getOwnPropertyDescriptors(re)
});
async function eg(e, t = {}) {
  const i = await Ip(e, t);
  return Op(Vp, t.exposeGlobal), Dp(f.instance.inputTrace, t.exposeGlobal), _p(() => f.instance.overlay?.drawnCustomRows() ?? [], t.exposeGlobal), i;
}
export {
  dt as AssetLoader,
  Xs as AudioClip,
  Vp as BT,
  Jr as BarrelDistortion,
  uo as BitmapFont,
  en as Bloom,
  J0 as ChromaticAberration,
  R as Color32,
  tn as Flicker,
  Q as FullscreenEffect,
  ja as FullscreenPixelEffect,
  tp as Interference,
  Du as NineSlice,
  rn as Noise,
  pt as Palette,
  jp as PerlinNoise,
  Wf as PixelGlitch,
  Yp as PixelMosaic,
  rp as RGBMask,
  Rr as Random,
  w as Rect2i,
  sp as RollLine,
  nn as Scanlines,
  Qp as SimplexNoise,
  li as SpriteSheet,
  Zp as Timer,
  Jp as ValueNoise,
  y as Vector2i,
  po as Vignette,
  Z0 as amber,
  Ar as applyEasing,
  eg as bootstrap,
  V0 as clampCameraToWorld,
  op as crtPipBoy,
  di as defaultConfig,
  Da as displayError,
  V1 as getCanvas,
  lp as green,
  Wp as hash1,
  wt as hash1i,
  qp as hash2,
  $ as hash2i,
  Kp as hash3,
  A as hash3i,
  $p as interpolate,
  ka as mergeHardwareSettings,
  Hp as registerHotReload
};
