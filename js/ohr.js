// Rechnet abseits der Oberfläche: bekommt Tonstücke, liefert die gefundenen Töne. Eine Anfrage nach der anderen.
import { picture, listen, netOf, clean, pure } from './transkun.js';
import { pulse, feel, fft } from './takt.js';
const base = new URL('../modell/', import.meta.url); let net = null, ch = null, takt = null;
const mono = () => (ch.length < 2 ? ch[0] : ch[0].map((v, i) => (v + ch[1][i]) / 2));
async function start({ gpu, f16, files }) {
  const ort = await import(new URL(gpu ? 'ort/ort.webgpu.min.mjs' : 'ort/ort.wasm.min.mjs', base)); ort.env.wasm.numThreads = 1; ort.env.logLevel = 'error';
  ort.env.wasm.wasmPaths = { mjs: new URL(gpu ? 'ort/ort-wasm-simd-threaded.asyncify.mjs' : 'ort/ort-wasm-simd-threaded.mjs', base).href }; ort.env.wasm.wasmBinary = files.wasm;
  const ep = gpu ? 'webgpu' : 'wasm', make = (b, o) => ort.InferenceSession.create(new Uint8Array(b), { executionProviders: [ep], graphOptimizationLevel: 'all', ...o });
  net = netOf(ort, await make(files[gpu && f16 ? 'body16' : 'body32'], { externalData: [{ path: 'body.bin', data: new Uint8Array(files.bin) }] }), await make(files.score), await make(files.heads));
  // Das Taktnetz ist klein und läuft überall auf dem Prozessor gleich genau
  if (files.takt) takt = await ort.InferenceSession.create(new Uint8Array(files.takt), { executionProviders: ['wasm'] }).then((s) => async (x) => { const o = await s.run({ x: new ort.Tensor('float32', x, [1, 1500, 128]) }); return { beat: o.beat.data, down: o.down.data }; });
}
let queue = Promise.resolve();
self.onmessage = ({ data }) => (queue = queue.then(async () => {
  try {
    if (data.start) { await start(data.start); self.postMessage({ ready: true }); } else if (data.ch) ch = data.ch;
    else if (data.takt) self.postMessage({ takt: await feel(pulse(mono()), takt) }); else if (data.clean) { const x = mono(), c = clean(data.clean, x); self.postMessage({ clean: c, pure: pure(c, x, fft) }); }
    else { const x = picture(ch, data.n), r = x && await listen(x, net); if (r?.some((k) => Object.values(k.at).some((a) => !Number.isFinite(a[0]) || !Number.isFinite(a[1])))) throw new Error('Rechenfehler'); self.postMessage({ n: data.n, r }); }
  } catch (e) { self.postMessage({ error: String(e?.message || e), n: data.n }); }
}));
