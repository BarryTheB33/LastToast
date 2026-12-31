// Galutinis vaizdo apdorojimas: tušo kontūrai, minkšti šešėliai kampuose, šviesų švytėjimas, spalvų derinimas.
(function () {
  const T = THREE, G = window.G;
  const vs = 'varying vec2 u; void main() { u = uv; gl_Position = vec4(position.xy, 0., 1.); }';
  const mat = (fs, un, x) => new T.ShaderMaterial({ vertexShader: vs, fragmentShader: 'varying vec2 u;\n' + fs, uniforms: un, depthTest: false, depthWrite: false, toneMapped: false, ...x }), U = v => ({ value: v });
  // w = 1/z ekrane kinta tiesiškai, todėl plokštumos kontūrų neduoda
  const W = 'uniform sampler2D tD; uniform float nr, fr; float w(vec2 p) { float d = texture2D(tD, p).r; return (fr - d * (fr - nr)) / (nr * fr); }\n';
  class Post {
    constructor(r) {
      this.r = r; this.ok = r.capabilities.isWebGL2 && (r.extensions.has('EXT_color_buffer_float') || r.extensions.has('EXT_color_buffer_half_float')); if (!this.ok) return;
      this.cam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.quad = new T.Mesh(new T.PlaneGeometry(2, 2)); this.quad.frustumCulled = false; this.sc = new T.Scene(); this.sc.add(this.quad);
      const rt = o => new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, depthBuffer: false, ...o }); this.main = rt({ depthBuffer: true, samples: 4 }); this.main.depthTexture = new T.DepthTexture(4, 4, T.UnsignedIntType); this.ao = rt({ type: T.UnsignedByteType }); this.b1 = rt(); this.b2 = rt();
      const c = this.main.texture, d = this.main.depthTexture, px = this.px = U(new T.Vector2()), nr = this.nr = U(.1), fr = this.fr = U(100), foc = this.foc = U(new T.Vector2());
      this.mAO = mat(W + `uniform vec2 px, foc; void main() {
        float c = w(u), z = 1. / c; if (z > 45.) { gl_FragColor = vec4(1.); return; }
        float l = c - w(u - vec2(px.x, 0.)), r = w(u + vec2(px.x, 0.)) - c, b = c - w(u - vec2(0., px.y)), t = w(u + vec2(0., px.y)) - c; vec2 g = vec2(abs(l) < abs(r) ? l : r, abs(b) < abs(t) ? b : t) / px;
        vec2 f = mod(floor(gl_FragCoord.xy), 4.); float a = (f.x + f.y * 4.) * 2.4, o = 0.;
        for (int i = 0; i < 12; i++) { float k = (float(i) + .5) / 12., q = a + float(i) * 2.39996; vec2 s = vec2(cos(q), sin(q)) * sqrt(k) * .42 * foc * c; float e = 1. / max(c + dot(g, s), 1e-4), h = e - 1. / w(u + s); o += smoothstep(.015, .07, h) * (1. - smoothstep(.3, .75, h)); }
        gl_FragColor = vec4(vec3(1. - o / 12.), 1.); }`, { tD: U(d), px, nr, fr, foc });
      this.mB = mat('uniform sampler2D t; uniform vec2 s; void main() { vec3 c = vec3(0.); for (int i = 0; i < 4; i++) c += min(texture2D(t, u + (vec2(mod(float(i), 2.), floor(float(i) / 2.)) - .5) * s * 2.).rgb, vec3(5.)); c *= .25; float l = max(c.r, max(c.g, c.b)); gl_FragColor = vec4(c * smoothstep(2.6, 5., l), 1.); }', { t: U(c), s: px });
      this.mG = mat('uniform sampler2D t; uniform vec2 s; void main() { vec3 c = texture2D(t, u).rgb * .2; for (int i = 1; i < 6; i++) { float k = float(i) * 1.6; c += (texture2D(t, u + s * k).rgb + texture2D(t, u - s * k).rgb) * (.17 - float(i) * .022); } gl_FragColor = vec4(c, 1.); }', { t: U(null), s: U(new T.Vector2()) });
      this.mC = mat(W + `uniform sampler2D tC, tA, tB; uniform vec2 px, pa; uniform float ln, ao, vig, asp; void main() {
        vec3 c = texture2D(tC, u).rgb; float m = w(u), z = 1. / m; vec2 e = px * ln;
        if (ao > 0.) { float a = 0.; for (int x = 0; x < 4; x++) for (int y = 0; y < 4; y++) a += texture2D(tA, u + (vec2(float(x), float(y)) - 1.5) * pa).r; a /= 16.; c *= mix(vec3(1.), mix(vec3(.3, .2, .34), vec3(1.), smoothstep(.0, .92, a)), ao * (1. - smoothstep(20., 42., z))); }
        if (ln > 0.) { float h = 2. * m - w(u - vec2(e.x, 0.)) - w(u + vec2(e.x, 0.)), v = 2. * m - w(u - vec2(0., e.y)) - w(u + vec2(0., e.y)); float k = max(h, v) / m; c = mix(c, min(c, vec3(.018, .007, .014)), smoothstep(.022, .07, k) * .88 * (1. - smoothstep(16., 40., z))); }
        c += texture2D(tB, u).rgb * .42; vec2 q = (u - .5) * vec2(min(asp, 1.6), 1.); c *= 1. - vig * smoothstep(.28, 1.05, length(q) * 1.1);
        gl_FragColor = vec4(c, 1.);
        #include <tonemapping_fragment>
        float g = dot(gl_FragColor.rgb, vec3(.3, .59, .11)); gl_FragColor.rgb = max(mix(vec3(g), gl_FragColor.rgb, 1.08), 0.);
        #include <colorspace_fragment>
      }`, { tC: U(c), tD: U(d), tA: U(this.ao.texture), tB: U(this.b1.texture), px, pa: this.pa = U(new T.Vector2()), nr, fr, ln: this.ln = U(1), ao: this.aoK = U(1), vig: this.vig = U(.3), asp: this.asp = U(1) }, { toneMapped: true });
    }
    size(w, h, pr) { if (!this.ok) return; const W = Math.max(8, Math.floor(w * pr)), H = Math.max(8, Math.floor(h * pr)); if (this.W === W && this.H === H) return; this.W = W; this.H = H; const a = [W >> 1, H >> 1], b = [Math.max(2, W >> 2), Math.max(2, H >> 2)]; this.main.setSize(W, H); this.ao.setSize(...a); this.b1.setSize(...b); this.b2.setSize(...b); this.px.value.set(1 / W, 1 / H); this.pa.value.set(1 / a[0], 1 / a[1]); this.ln.value = Math.max(1, H / 900); this.asp.value = W / H; this.bs = b; }
    pass(m, t) { this.quad.material = m; this.r.setRenderTarget(t); this.r.render(this.sc, this.cam); }
    render(scene, cam, ao) {
      const r = this.r, t = Math.tan(cam.fov * Math.PI / 360); this.nr.value = cam.near; this.fr.value = cam.far; this.foc.value.set(.5 / (t * cam.aspect), .5 / t); r.setRenderTarget(this.main); r.render(scene, cam); this.aoK.value = ao ? 1 : 0; const sh = r.shadowMap.autoUpdate; r.shadowMap.autoUpdate = false;
      if (ao) this.pass(this.mAO, this.ao); this.pass(this.mB, this.b1); const g = this.mG.uniforms; g.t.value = this.b1.texture; g.s.value.set(1 / this.bs[0], 0); this.pass(this.mG, this.b2); g.t.value = this.b2.texture; g.s.value.set(0, 1 / this.bs[1]); this.pass(this.mG, this.b1); this.pass(this.mC, null); r.shadowMap.autoUpdate = sh;
    }
  }
  // Snaiperio akis be taikiklio: ryškus tik apskritimas centre, toliau vaizdas susilieja. Dirba su jau nupieštu ekranu, todėl veikia bet kurios kokybės vaizde.
  class Focus {
    constructor(r) {
      this.r = r; this.cam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.quad = new T.Mesh(new T.PlaneGeometry(2, 2)); this.quad.frustumCulled = false; this.sc = new T.Scene(); this.sc.add(this.quad); this.v = new T.Vector2();
      const rt = () => new T.WebGLRenderTarget(4, 4, { depthBuffer: false }); this.a = rt(); this.a2 = rt(); this.b = rt(); this.b2 = rt();
      this.mD = mat('uniform sampler2D t; uniform vec2 s; void main() { gl_FragColor = vec4((texture2D(t, u + s).rgb + texture2D(t, u - s).rgb + texture2D(t, u + vec2(s.x, -s.y)).rgb + texture2D(t, u + vec2(-s.x, s.y)).rgb) * .25, 1.); }', { t: U(null), s: U(new T.Vector2()) });
      this.mG = mat('uniform sampler2D t; uniform vec2 s; void main() { vec3 c = texture2D(t, u).rgb * .2042; c += (texture2D(t, u + s).rgb + texture2D(t, u - s).rgb) * .1802; c += (texture2D(t, u + s * 2.).rgb + texture2D(t, u - s * 2.).rgb) * .1238; c += (texture2D(t, u + s * 3.).rgb + texture2D(t, u - s * 3.).rgb) * .0663; c += (texture2D(t, u + s * 4.).rgb + texture2D(t, u - s * 4.).rgb) * .0276; gl_FragColor = vec4(c, 1.); }', { t: U(null), s: U(new T.Vector2()) });
      this.mC = mat('uniform sampler2D tA, tB, tS; uniform vec2 px; uniform float asp, rad, k, b; void main() { float d = length((u - .5) * vec2(asp, 1.)) / rad, m = smoothstep(1., 1.9, d); vec3 c = mix(texture2D(tA, u).rgb, texture2D(tB, u).rgb, smoothstep(.25, .8, m) * b); float w = smoothstep(0., .3, m) * k; if (w < .004) discard; vec3 n = vec3(0.); /* pereinant didėja sulietumo spindulys, o ne persidengia du vaizdai: kitaip žmonės dvejintųsi */ for (int i = 0; i < 16; i++) { float a = float(i) * 2.39996; n += texture2D(tS, u + vec2(cos(a), sin(a)) * sqrt((float(i) + .5) / 16.) * w * px).rgb; } c = mix(n / 16., c, smoothstep(.6, 1., w)); gl_FragColor = vec4(c * (1. - .12 * m * k), 1.); }', { tS: U(null), px: U(new T.Vector2()), tA: U(this.a.texture), tB: U(this.b.texture), asp: U(1), rad: U(.28), k: U(1), b: U(1) }, { transparent: true });
    }
    pass(m, t, src, x, y) { if (src) { m.uniforms.t.value = src; m.uniforms.s.value.set(x, y); } this.quad.material = m; this.r.setRenderTarget(t); this.r.render(this.sc, this.cam); }
    render(rad, k, f = 1) { // f – stiprumas: 0 nėra, 1 įprastas, 2 stipriausias; rad – ryškaus apskritimo spindulys ekrano aukščio dalimis
      const r = this.r, { x: W, y: H } = r.getDrawingBufferSize(this.v), q = W / H; if (W < 16 || H < 16) return;
      if (this.W !== W || this.H !== H) { this.W = W; this.H = H; if (this.src) this.src.dispose(); this.src = new T.FramebufferTexture(W, H); this.src.minFilter = this.src.magFilter = T.LinearFilter; for (const [t, d] of [[this.a, 4], [this.a2, 4], [this.b, 8], [this.b2, 8]]) t.setSize(Math.max(2, Math.floor(W / d)), Math.max(2, Math.floor(H / d))); }
      const sh = r.shadowMap.autoUpdate, ac = r.autoClear; r.shadowMap.autoUpdate = false; r.setRenderTarget(null); r.copyFramebufferToTexture(this.o0 = this.o0 || new T.Vector2(), this.src);
      this.pass(this.mD, this.a, this.src, 1 / W, 1 / H); const e = f * f, l = .0009 * e, h = .0018 * e; k *= Math.min(1, f * 2.5); this.pass(this.mG, this.a2, this.a.texture, l / q, 0); this.pass(this.mG, this.a, this.a2.texture, 0, l); this.pass(this.mG, this.b2, this.a.texture, h / q, 0); this.pass(this.mG, this.b, this.b2.texture, 0, h);
      const c = this.mC.uniforms; c.asp.value = q; c.rad.value = rad; c.k.value = k; c.tS.value = this.src; { const p = Math.max(4, H * .0055) * Math.max(.5, e); c.px.value.set(p / W, p / H); } c.b.value = Math.min(1, f * f); r.autoClear = false; this.pass(this.mC, null); r.autoClear = ac; r.shadowMap.autoUpdate = sh;
    }
  }
  G.Post = Post; G.Focus = Focus;
})();
