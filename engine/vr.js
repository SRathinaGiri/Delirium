/* vr.js — a headset, by way of WebXR. This only knows the headset: where the head is, what each eye sees, and what the hands do.
   What there is to see comes from the page. */
export const vrThere = async () => { try { return !!navigator.xr && await navigator.xr.isSessionSupported('immersive-vr'); } catch { return false; } };

const cols = m => [[m[0], m[1], m[2]], [m[4], m[5], m[6]], [m[8], m[9], m[10]]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
/* the head: p its place in meters, R its right, up and back. The eyes are told as seen from the head */
export function readPose(pose, layer) {
  const m = pose.transform.matrix, R = cols(m), p = [m[12], m[13], m[14]];
  const views = pose.views.map(v => { const q = v.transform.matrix, d = [q[12] - p[0], q[13] - p[1], q[14] - p[2]], P = v.projectionMatrix, b = layer.getViewport(v);
    return { o: R.map(a => dot(a, d)), turn: cols(q).map(c => R.map(a => dot(a, c))), sh: [P[8] / P[0], P[9] / P[5]], fov: Math.atan(1 / P[5]) * 360 / Math.PI, aspect: P[5] / P[0], box: { x: b.x, y: b.y, w: b.width, h: b.height } }; });
  /* one window wide enough for both, for what can be left out */
  const tx = Math.max(...views.map(v => (1 / 1) * Math.abs(v.sh[0]) + Math.tan(v.fov * Math.PI / 360) * v.aspect)), ty = Math.max(...views.map(v => Math.abs(v.sh[1]) + Math.tan(v.fov * Math.PI / 360)));
  return { p, R, views, fov: Math.atan(ty * 1.12) * 360 / Math.PI, aspect: tx / ty };
}

/* app: { frame(head, layer, dt, hands), trigger(), end() }. Has to be called straight from a press, or the browser says no */
export async function enterVR(gl, app) {
  const session = await navigator.xr.requestSession('immersive-vr'); let over = false; session.addEventListener('end', () => { over = true; app.end(); });
  try {
    await gl.makeXRCompatible(); if (gl.isContextLost()) throw new Error('The graphics card had to start again. Try once more');
    const layer = new XRWebGLLayer(session, gl, { antialias: false, depth: false, stencil: false, alpha: false }); session.updateRenderState({ baseLayer: layer });
    const space = await session.requestReferenceSpace('local'); let last = 0; session.addEventListener('select', () => app.trigger());
    const step = (now, fr) => {
      if (over) return; session.requestAnimationFrame(step); const pose = fr.getViewerPose(space), dt = last ? Math.min(.1, (now - last) / 1000) : .014; last = now; if (!pose) return;
      const hands = { left: [0, 0], right: [0, 0] }; for (const s of session.inputSources) if (s.gamepad && hands[s.handedness]) { const a = s.gamepad.axes, i = a.length > 3 ? 2 : 0; hands[s.handedness] = [a[i] || 0, a[i + 1] || 0].map(v => Math.abs(v) < .18 ? 0 : v); }
      try { app.frame(readPose(pose, layer), layer, dt, hands); } catch (e) { console.error(e); session.end().catch(() => {}); }
    };
    session.requestAnimationFrame(step);
  } catch (e) { if (!over) await session.end().catch(() => {}); throw e; }
  return session;
}
