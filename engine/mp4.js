/* ═══════════════════════════════════════════════════════════════════════════
   mp4.js — a minimal MP4 (ISO BMFF) muxer for H.264
   ───────────────────────────────────────────────────────────────────────────
   Exists because MediaRecorder cannot produce a correctly-timed clip from
   slow rendering. It stamps every frame with its ARRIVAL time, and it does so
   even when the frames arrive through a track generator carrying explicit
   presentation timestamps — measured, not assumed: a 48-frame two-second clip
   fed perfect timestamps still came out 139 seconds long.

   WebCodecs `VideoEncoder` has no such problem: it honours each VideoFrame's
   timestamp and hands back encoded chunks carrying them. What it does not do
   is write a container. This is that container, and nothing more: one H.264
   video track with constant frame duration, and beside it, if there is a
   song, one AAC or Opus track. The two are laid down a second at a time.

   Layout is the plain progressive one — ftyp, mdat, moov. moov goes last so
   every sample offset is known by the time the sample table is written, which
   is what lets this be a single pass with no patching.

   Not a general muxer: no fragmentation, no B-frame
   reordering (the encoder is configured in a mode that emits none), and the
   32-bit box size caps a clip at 4 GB.
   ═════════════════════════════════════════════════════════════════════════ */

const ascii = s => Uint8Array.from(s, c => c.charCodeAt(0));

function u32(n) {
  return new Uint8Array([(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255]);
}
function u16(n) { return new Uint8Array([(n >>> 8) & 255, n & 255]); }

function box(type, ...parts) {
  let len = 8;
  for (const p of parts) len += p.length;
  const out = new Uint8Array(len);
  out.set(u32(len), 0);
  out.set(ascii(type), 4);
  let o = 8;
  for (const p of parts) { out.set(p, o); o += p.length; }
  return out;
}

/** A box whose payload begins with a 1-byte version and 3-byte flags. */
function fbox(type, version, flags, ...parts) {
  const head = new Uint8Array([version, (flags >> 16) & 255, (flags >> 8) & 255, flags & 255]);
  return box(type, head, ...parts);
}

function cat(parts) {
  let len = 0;
  for (const p of parts) len += p.length;
  const out = new Uint8Array(len);
  let o = 0;
  for (const p of parts) { out.set(p, o); o += p.length; }
  return out;
}

/* 3x3 unity matrix, 16.16 fixed point — the identity display transform */
const UNITY = cat([
  u32(0x00010000), u32(0), u32(0),
  u32(0), u32(0x00010000), u32(0),
  u32(0), u32(0), u32(0x40000000)
]);

/* the track with the song */
function soundTrack({ aac, packets, desc, rate, per, skip }, at, stsc, movieDur) {
  const n = packets.length, tag = (t, ...p) => { const b = cat(p); return cat([new Uint8Array([t, b.length]), b]); }, u8 = (...a) => new Uint8Array(a);
  const how = aac ? fbox('esds', 0, 0, tag(3, u16(2), u8(0), tag(4, u8(0x40, 0x15, 0, 0x18, 0), u32(256000), u32(192000), tag(5, desc)), tag(6, u8(2)))) : box('dOps', u8(0, 2), u16(skip), u32(rate), u16(0), u8(0));
  const entry = box(aac ? 'mp4a' : 'Opus', u32(0), u16(0), u16(1), u32(0), u32(0), u16(2), u16(16), u32(0), u32(rate * 65536), how);
  const stbl = box('stbl', fbox('stsd', 0, 0, cat([u32(1), entry])), fbox('stts', 0, 0, cat([u32(1), u32(n), u32(per)])), fbox('stsc', 0, 0, stsc), fbox('stsz', 0, 0, cat([u32(0), u32(n), ...packets.map(p => u32(p.length))])), fbox('stco', 0, 0, cat([u32(at.length), ...at.map(u32)])));
  const dinf = box('dinf', fbox('dref', 0, 0, cat([u32(1), fbox('url ', 0, 1)]))), minf = box('minf', fbox('smhd', 0, 0, u32(0)), dinf, stbl);
  const mdia = box('mdia', fbox('mdhd', 0, 0, cat([u32(0), u32(0), u32(rate), u32(n * per), u16(0x55c4), u16(0)])), fbox('hdlr', 0, 0, cat([u32(0), ascii('soun'), u32(0), u32(0), u32(0), ascii('SoundHandler\0')])), minf);
  const tkhd = fbox('tkhd', 0, 3, cat([u32(0), u32(0), u32(2), u32(0), u32(movieDur), u32(0), u32(0), u16(0), u16(0), u16(0x0100), u16(0), UNITY, u32(0), u32(0)]));
  /* it begins where the song does, after what the encoder puts before it, and ends with the picture */
  return box('trak', tkhd, box('edts', fbox('elst', 0, 0, cat([u32(1), u32(movieDur), u32(skip), u32(0x00010000)]))), mdia);
}

/**
 * Mux encoded H.264 samples into an MP4 blob.
 *
 * @param {Object} o
 * @param {Uint8Array[]} o.samples  AVCC-format access units, in display order
 * @param {boolean[]}    o.keys     whether each sample is a keyframe
 * @param {Uint8Array}   o.avcC     the encoder's decoder description (avcC box payload)
 * @param {number}       o.width
 * @param {number}       o.height
 * @param {number}       o.fps      constant frame rate
 * @param {Object}      [o.sound]  { aac, packets, desc, rate, per, skip, length } from tape.js
 * @returns {Blob}
 */
export function muxMp4(o) {
  const { samples, keys, avcC, width, height, fps, sound } = o;
  const n = samples.length;
  if (!n) throw new Error('No frames to mux.');
  if (!avcC || !avcC.length) throw new Error('Encoder gave no H.264 description.');

  /* Track time runs at `fps` ticks per second with one tick per frame, so the
     sample table needs no per-frame timing at all — every frame is exactly
     one tick. Movie time is milliseconds, which is what players expect. */
  const MOVIE_TS = 1000;
  const movieDur = Math.round(n / fps * MOVIE_TS);

  const ftyp = box('ftyp',
    ascii('isom'), u32(512),
    ascii('isom'), ascii('iso2'), ascii('avc1'), ascii('mp41'));

  /* a second of pictures, a second of sound, and so on: where each piece begins, and how many samples it holds */
  const order = [], vAt = [], vN = [], aAt = [], aN = []; let at = ftyp.length + 8;
  const lay = (list, a, b, A, N) => { if (b <= a) return; A.push(at); N.push(b - a); for (let i = a; i < b; i++) { order.push(list[i]); at += list[i].length; } };
  if (!sound) lay(samples, 0, n, vAt, vN);
  else { const step = Math.max(1, Math.round(fps)), pk = sound.packets; let a = 0; for (let i = 0; i < n; i += step) { const e = Math.min(n, i + step); lay(samples, i, e, vAt, vN); const to = e === n ? pk.length : Math.min(pk.length, Math.ceil((e / fps * sound.rate + sound.skip) / sound.per)); lay(pk, a, to, aAt, aN); a = Math.max(a, to); } }
  /* pieces of the same size in a row are written once */
  const runs = N => { const r = []; N.forEach((k, i) => { if (!i || k !== N[i - 1]) r.push(u32(i + 1), u32(k), u32(1)); }); return cat([u32(r.length / 3), ...r]); };
  const mdat = box('mdat', ...order);

  const mvhd = fbox('mvhd', 0, 0, cat([
    u32(0), u32(0),            /* creation / modification time */
    u32(MOVIE_TS), u32(movieDur),
    u32(0x00010000),           /* rate 1.0   */
    u16(0x0100),               /* volume 1.0 */
    u16(0), u32(0), u32(0),    /* reserved   */
    UNITY,
    u32(0), u32(0), u32(0), u32(0), u32(0), u32(0),  /* predefined */
    u32(sound ? 3 : 2)         /* next track id */
  ]));

  const tkhd = fbox('tkhd', 0, 3 /* enabled | in movie */, cat([
    u32(0), u32(0),            /* times            */
    u32(1),                    /* track id         */
    u32(0),                    /* reserved         */
    u32(movieDur),
    u32(0), u32(0),            /* reserved         */
    u16(0),                    /* layer            */
    u16(0),                    /* alternate group  */
    u16(0),                    /* volume (video=0) */
    u16(0),                    /* reserved         */
    UNITY,
    u32(width << 16), u32(height << 16)   /* 16.16 fixed display size */
  ]));

  const mdhd = fbox('mdhd', 0, 0, cat([
    u32(0), u32(0),
    u32(fps), u32(n),          /* timescale = fps, duration = n ticks */
    u16(0x55c4),               /* language 'und' */
    u16(0)
  ]));

  const hdlr = fbox('hdlr', 0, 0, cat([
    u32(0), ascii('vide'),
    u32(0), u32(0), u32(0),
    ascii('VideoHandler\0')
  ]));

  const avc1 = box('avc1', cat([
    u32(0), u16(0),            /* reserved           */
    u16(1),                    /* data reference idx */
    u16(0), u16(0),            /* predefined, reserved */
    u32(0), u32(0), u32(0),
    u16(width), u16(height),
    u32(0x00480000), u32(0x00480000),   /* 72 dpi h/v */
    u32(0),
    u16(1),                    /* frame count */
    new Uint8Array(32),        /* compressor name */
    u16(0x0018),               /* depth */
    u16(0xffff),               /* predefined = -1 */
    box('avcC', avcC)
  ]));

  const stsd = fbox('stsd', 0, 0, cat([u32(1), avc1]));
  const stts = fbox('stts', 0, 0, cat([u32(1), u32(n), u32(1)]));
  const stsc = fbox('stsc', 0, 0, runs(vN));

  const sizes = [u32(0) /* sample_size 0 = per-sample table follows */, u32(n)];
  for (const s of samples) sizes.push(u32(s.length));
  const stsz = fbox('stsz', 0, 0, cat(sizes));

  const stco = fbox('stco', 0, 0, cat([u32(vAt.length), ...vAt.map(u32)]));

  /* stss lists the sync samples. If every frame is a keyframe the box is
     omitted entirely, which is how a player knows all samples are sync. */
  const keyIdx = [];
  for (let i = 0; i < n; i++) if (keys[i]) keyIdx.push(i + 1);
  const stbl = keyIdx.length === n
    ? box('stbl', stsd, stts, stsc, stsz, stco)
    : box('stbl', stsd, stts, stsc, stsz, stco,
        fbox('stss', 0, 0, cat([u32(keyIdx.length), ...keyIdx.map(u32)])));

  const dinf = box('dinf', fbox('dref', 0, 0, cat([u32(1), fbox('url ', 0, 1)])));
  const vmhd = fbox('vmhd', 0, 1, cat([u16(0), u16(0), u16(0), u16(0)]));
  const minf = box('minf', vmhd, dinf, stbl);
  const mdia = box('mdia', mdhd, hdlr, minf);
  const trak = box('trak', tkhd, mdia);
  const moov = sound ? box('moov', mvhd, trak, soundTrack(sound, aAt, runs(aN), movieDur)) : box('moov', mvhd, trak);

  return new Blob([ftyp, mdat, moov], { type: 'video/mp4' });
}
