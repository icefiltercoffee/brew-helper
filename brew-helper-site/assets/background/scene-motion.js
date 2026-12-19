/* Life in the background still: drifting clouds, a soft lantern glow, swaying blossoms,
   the pour-over (coffee over the gold ball, drips, bobbing ice) and steam at the wand.
   A visual layer only: it never reads or changes dashboard state. Without WebGL2, or
   with reduced motion, the plain still stays. All coordinates are in the 1672x941 original. */
(function () {
  'use strict';
  var scene = document.getElementById('bh-scene');
  var img = document.getElementById('bh-bg');
  var still = window.matchMedia('(prefers-reduced-motion: reduce)');
  if (!scene || !img) return;

  var art = document.createElement('canvas');   // the picture, with its moving parts
  var fx = document.createElement('canvas');    // coffee and steam drawn on top
  art.className = fx.className = 'bh-motion';
  var gl = art.getContext('webgl2', { alpha: false, antialias: false });
  var c = fx.getContext('2d');
  if (!gl || !c) return;

  var VERT = '#version 300 es\nin vec2 p; void main(){ gl_Position = vec4(p,0.,1.); }';
  var FRAG = [
    '#version 300 es',
    'precision highp float;',
    'uniform sampler2D art, mask, branch, behind;',
    'uniform float layered;',
    'uniform vec4 rect;',          // picture position and size on the canvas, in pixels
    'uniform float canvasH, time;',
    'uniform vec2 crop;',          // left edge and width of this picture, in source pixels
    'uniform vec3 iceL, iceR;',    // shift x, shift y, tilt
    'out vec4 colour;',
    'const float H = 941.;',
    'vec2 uvOf(vec2 s){ return vec2((s.x - crop.x) / crop.y, s.y / H); }',
    'float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }',
    'float noise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);',
    '  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x), mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x), f.y); }',
    // two half-cycles cross-faded, so the drift never jumps back
    'vec3 cloud(vec2 q, vec3 own, int layer){',
    '  float ok = smoothstep(.45, .92, texture(mask, q / vec2(1672., H))[layer]);',
    '  return mix(own, texture(art, uvOf(q)).rgb, ok);',
    '}',
    'vec3 drift(vec2 s, vec2 travel, float period, float churn, int layer){',
    '  vec2 w = vec2(noise(s/70. + time*.045), noise(s/55. - time*.038 + 9.)) - .5;',
    '  float a = fract(time/period), b = fract(a + .5);',
    '  vec3 own = texture(art, uvOf(s)).rgb;',
    '  vec3 one = cloud(s - travel*(a-.5) + w*churn, own, layer);',
    '  vec3 two = cloud(s - travel*(b-.5) + w*churn, own, layer);',
    '  return mix(one, two, abs(a*2.-1.));',
    '}',
    'vec2 bob(vec2 s, vec2 centre, vec3 m){',
    '  vec2 d = s - centre;',
    '  float w = 1. - smoothstep(.55, 1., length(d / vec2(20., 15.)));',
    '  return (vec2(-d.y, d.x) * m.z + m.xy) * w;',
    '}',
    'float lamp(vec2 s, vec2 at, vec2 reach){ return 1. - smoothstep(.2, 1., length((s-at)/reach)); }',
    'void main(){',
    '  vec2 uv = (vec2(gl_FragCoord.x, canvasH - gl_FragCoord.y) - rect.xy) / rect.zw;',
    '  vec2 s = vec2(crop.x + uv.x*crop.y, uv.y*H);',
    '  vec2 p = s;',
    // ice: only inside the carafe glass
    '  float inside = smoothstep(355.,361.,s.x) * (1.-smoothstep(419.,425.,s.x))',
    '               * smoothstep(780.,787.,s.y) * (1.-smoothstep(818.,828.,s.y));',
    '  p -= (bob(s, vec2(374.,800.), iceL) + bob(s, vec2(406.,800.), iceR)) * inside;',
    // grasses
    '  vec3 m = texture(mask, s / vec2(1672., H)).rgb;',
    '  float breeze = sin(time*1.25) + .45*sin(time*2.9 + s.x*.06) + 1.1*smoothstep(.55,1.,sin(time*.37));',
    '  p.x += breeze * 1.6 * m.b;',
    '  vec3 col = texture(art, uvOf(p)).rgb;',
    // blossom branch: its own layer, turning a little about the vase, over the door painted behind it
    '  if (layered > .5 && s.x < 300. && s.y > 372. && s.y < 648.) {',
    '    vec2 arm = s - vec2(24., 612.);',
    '    float turn = .011*sin(time*1.15) + .004*sin(time*2.7 + length(arm)*.03) + .012*smoothstep(.55,1.,sin(time*.37));',
    '    vec2 from = s + vec2(arm.y, -arm.x) * turn;',
    '    vec4 back = texture(behind, (s - vec2(0.,370.)) / vec2(420.,280.));',
    '    vec4 twig = texture(branch, (from - vec2(0.,370.)) / vec2(420.,280.));',
    '    col = mix(mix(col, back.rgb, back.a), twig.rgb, twig.a);',
    '  }',
    // remove the painted drops in the neck; the moving ones replace them
    '  float gone = (1.-smoothstep(3.,4.5,abs(s.x-389.3))) * smoothstep(762.,764.,s.y) * (1.-smoothstep(789.,793.,s.y));',
    '  if (gone > 0.) col = mix(col, mix(texture(art, uvOf(vec2(383.5,s.y))).rgb,',
    '                                    texture(art, uvOf(vec2(395.5,s.y))).rgb, clamp((s.x-385.)/9.,0.,1.)), gone);',
    '  if (m.r > .003) col = mix(col, drift(p, vec2(84., -4.), 16., 20., 0), m.r);',
    '  if (m.g > .003) col = mix(col, drift(p, vec2(22., 0.), 34., 5., 1), m.g);',
    // lanterns and door panes: a steady glow that swells very slowly
    '  vec4 glow = vec4(lamp(s,vec2(287.,521.),vec2(52.,44.)), lamp(s,vec2(623.,601.),vec2(40.,48.)),',
    '                   lamp(s,vec2(118.,298.),vec2(42.,70.)), lamp(s,vec2(197.,304.),vec2(42.,70.)));',
    '  vec4 breath = .5 + .5*sin(time*vec4(.70,.62,.55,.66) + vec4(0.,1.8,3.4,5.1));',
    '  float warm = smoothstep(.06, .4, col.r - col.b);',
    '  col *= 1. + dot(glow, breath) * warm * .1;',
    '  col += vec3(1., .58, .24) * dot(glow*glow, .55 + .45*breath) * .06;',
    '  colour = vec4(col, 1.);',
    '}'].join('\n');

  function shader(type, text) {
    var s = gl.createShader(type); gl.shaderSource(s, text); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.warn(gl.getShaderInfoLog(s));
    return s;
  }
  var program = gl.createProgram();
  gl.attachShader(program, shader(gl.VERTEX_SHADER, VERT));
  gl.attachShader(program, shader(gl.FRAGMENT_SHADER, FRAG));
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  var at = gl.getAttribLocation(program, 'p');
  gl.enableVertexAttribArray(at);
  gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);
  var U = {};
  ['art', 'mask', 'branch', 'behind', 'layered', 'rect', 'canvasH', 'time', 'crop', 'iceL', 'iceR'].forEach(function (n) { U[n] = gl.getUniformLocation(program, n); });
  gl.uniform1i(U.art, 0);
  gl.uniform1i(U.mask, 1);
  gl.uniform1i(U.branch, 2);
  gl.uniform1i(U.behind, 3);

  function texture(unit, source, mip, alpha) {
    var t = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, t);
    var format = alpha ? gl.RGBA : gl.RGB;
    gl.texImage2D(gl.TEXTURE_2D, 0, format, format, gl.UNSIGNED_BYTE, source);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
    if (mip) gl.generateMipmap(gl.TEXTURE_2D);
    return t;
  }

  var picture = null, maskReady = false, crop = { x: 0, w: 1672 }, view = { x: 0, y: 0, s: 1, dpr: 1 };

  function layout() {
    if (!img.naturalWidth) return;
    var w = scene.clientWidth, h = scene.clientHeight, dpr = Math.min(window.devicePixelRatio || 1, 2);
    [art, fx].forEach(function (cv) {
      var W = Math.round(w * dpr), H = Math.round(h * dpr);
      if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
    });
    var k = Math.max(w / img.naturalWidth, h / img.naturalHeight);  // object-fit: cover
    var pw = img.naturalWidth * k, ph = img.naturalHeight * k;
    view = { x: (w - pw) * 0.5, y: (h - ph) * 0.7, w: pw, h: ph, s: ph / 941, dpr: dpr };
  }

  function upload() {
    if (!img.naturalWidth) return;
    var portrait = img.currentSrc.indexOf('mobile') > -1;
    crop = portrait ? { x: 126, w: 529 } : { x: 0, w: 1672 };
    if (picture) gl.deleteTexture(picture);
    picture = texture(0, img, true);
    layout();
  }

  /* ---------- the pour ---------- */
  var BALL = { x: 390, y: 743.6, r: 13.3 };
  var SURFACE = 797, LIP = 763;
  var drops = [], rings = [], spray = [], nextDrop = 0.3;
  var ice = [{ y: 0, vy: 0, a: 0, va: 0, phase: 0 }, { y: 0, vy: 0, a: 0, va: 0, phase: 2.4 }];

  function step(t, dt) {
    if (t >= nextDrop) {
      drops.push({ y: LIP, v: 14, r: 1.5 + Math.random() * 0.7 });
      // mostly one by one, now and then a quick pair
      nextDrop = t + (Math.random() < 0.22 ? 0.13 : 0.45 + Math.random() * 0.45);
    }
    for (var i = drops.length - 1; i >= 0; i--) {
      var d = drops[i];
      d.v += 260 * dt; d.y += d.v * dt;
      if (d.y < SURFACE) continue;
      drops.splice(i, 1);
      rings.push({ age: 0 });
      for (var n = 0; n < 3; n++) spray.push({ x: 389.3, y: SURFACE, vx: (Math.random() - 0.5) * 34, vy: -18 - Math.random() * 22, age: 0 });
      var kick = d.r * 5;
      ice[0].vy += kick * (0.8 + Math.random() * 0.4); ice[0].va -= 0.16 * d.r;
      ice[1].vy += kick * (0.6 + Math.random() * 0.4); ice[1].va += 0.14 * d.r;
    }
    ice.forEach(function (q) {             // damped spring, knocked by each drop
      q.vy += (-70 * q.y - 3.2 * q.vy) * dt; q.y += q.vy * dt;
      q.va += (-55 * q.a - 2.6 * q.va) * dt; q.a += q.va * dt;
    });
    for (var j = rings.length - 1; j >= 0; j--) if ((rings[j].age += dt) > 0.9) rings.splice(j, 1);
    for (var k = spray.length - 1; k >= 0; k--) {
      var p = spray[k];
      p.age += dt; p.vy += 130 * dt; p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.age > 0.35) spray.splice(k, 1);
    }
  }

  function bead(x, y, rx, ry, alpha) {
    c.fillStyle = 'rgba(132,58,12,' + alpha + ')';
    c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, 6.2832); c.fill();
    c.fillStyle = 'rgba(255,196,112,' + alpha * 0.85 + ')';
    c.beginPath(); c.ellipse(x - rx * 0.3, y - ry * 0.3, rx * 0.35, ry * 0.28, 0, 0, 6.2832); c.fill();
  }

  function pour(t) {
    var cx = BALL.x, cy = BALL.y, r = BALL.r;
    // thread from the dripper onto the crown of the ball
    bead(cx - 0.3, cy - r - 1.4, 1.1, 2.6 + Math.sin(t * 9) * 0.5, 0.95);
    // coffee sheeting over the front of the ball and gathering underneath
    c.save();
    c.beginPath(); c.arc(cx, cy, r - 0.2, 0, 6.2832); c.clip();
    var crown = c.createRadialGradient(cx, cy - r, 0, cx, cy - r, 7);
    crown.addColorStop(0, 'rgba(104,42,6,.85)'); crown.addColorStop(1, 'rgba(104,42,6,0)');
    c.fillStyle = crown; c.fillRect(cx - r, cy - r, r * 2, 9);
    [-0.55, -0.08, 0.42].forEach(function (side, n) {
      function on(u) {                       // a meridian of the sphere, wandering slightly
        var lat = -1.5708 + u * 3.1416;
        return [cx + r * Math.cos(lat) * Math.sin(side + Math.sin(u * 7 + n * 2) * 0.09), cy + r * Math.sin(lat)];
      }
      c.strokeStyle = 'rgba(96,38,4,.42)'; c.lineWidth = 1.5; c.lineCap = 'round';
      c.beginPath();
      for (var u = 0; u <= 1.001; u += 0.08) { var q = on(u); u ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]); }
      c.stroke();
      for (var b = 0; b < 2; b++) {          // beads sliding down, faster as they fall
        var w = (t * (0.55 + n * 0.09) + b * 0.5 + n * 0.31) % 1;
        var u2 = Math.pow(w, 1.6), q2 = on(u2);
        bead(q2[0], q2[1], 1.25, 1.9, 0.9 * Math.min(1, w * 6));
      }
    });
    c.restore();
    // drop swelling under the ball, behind the front of the ring
    var swell = Math.max(0, 1 - (nextDrop - t) / 0.45);
    bead(cx - 0.4, cy + r + swell * 1.2, 1 + swell * 0.9, 1.1 + swell * 1.6, 0.9);
    // short thread below the ring that stretches and snaps off into drops
    var thread = 4 + swell * 9;
    var g = c.createLinearGradient(0, LIP, 0, LIP + thread);
    g.addColorStop(0, 'rgba(150,66,14,.9)'); g.addColorStop(1, 'rgba(196,104,30,.55)');
    c.strokeStyle = g; c.lineWidth = 1.5 - swell * 0.4; c.lineCap = 'round';
    c.beginPath(); c.moveTo(389.3, LIP); c.lineTo(389.3 + Math.sin(t * 13) * 0.25, LIP + thread); c.stroke();
    drops.forEach(function (d) { bead(389.3, d.y, d.r, d.r * (1.15 + Math.min(0.9, d.v / 150)), 0.95); });
    rings.forEach(function (q) {
      var a = 1 - q.age / 0.9;
      c.strokeStyle = 'rgba(255,190,110,' + a * 0.6 + ')'; c.lineWidth = 0.8;
      c.beginPath(); c.ellipse(389.3, SURFACE, 2 + q.age * 30, 0.7 + q.age * 6, 0, 0, 6.2832); c.stroke();
    });
    spray.forEach(function (p) { bead(p.x, p.y, 0.8, 0.9, 1 - p.age / 0.35); });
  }

  /* ---------- steam at the left wand ---------- */
  var TIP = { x: 1320, y: 746 };
  var puff = document.createElement('canvas');
  puff.width = puff.height = 96;
  (function () {                            // a ragged wisp, not a round ball of light
    var p = puff.getContext('2d');
    for (var i = 0; i < 26; i++) {
      var x = 48 + Math.sin(i * 2.4) * (6 + i * 0.8), y = 48 + Math.cos(i * 3.7) * (5 + i * 0.7), r = 9 + (i * 7 % 13);
      var g = p.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, 'rgba(214,219,232,.2)'); g.addColorStop(1, 'rgba(214,219,232,0)');
      p.fillStyle = g; p.fillRect(x - r, y - r, r * 2, r * 2);
    }
  })();
  var steam = [], owed = 0;

  function breathe(t, dt) {
    owed += dt * (24 + 14 * Math.max(0, Math.sin(t * 0.9)));
    while (owed >= 1) {
      owed -= 1;
      steam.push({ x: TIP.x + Math.random() - 0.5, y: TIP.y, vx: -34 - Math.random() * 26, vy: 46 + Math.random() * 24,
        age: 0, life: 1.3 + Math.random() * 1.1, spin: Math.random() * 6.28, turn: Math.random() * 1.8 - 0.9 });
    }
    for (var i = steam.length - 1; i >= 0; i--) {
      var p = steam[i];
      p.age += dt;
      p.vy = p.vy * (1 - 1.9 * dt) - 34 * dt;           // shoots from the nozzle, slows, then lifts
      p.vx = p.vx * (1 - 1.5 * dt) + (Math.sin(t * 2.3 + p.y * 0.09) * 30) * dt;
      p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.age > p.life) { steam.splice(i, 1); continue; }
      var k = p.age / p.life, r = 1.8 + Math.pow(k, 0.8) * 27;
      c.save();
      c.translate(p.x, p.y); c.rotate(p.spin + p.turn * p.age);
      c.globalAlpha = 0.2 * Math.min(1, 0.6 + k * 2) * Math.pow(1 - k, 1.3);
      c.drawImage(puff, -r, -r * 0.8, r * 2, r * 1.6);
      c.restore();
    }
    c.globalAlpha = 1;
  }

  /* ---------- loop ---------- */
  var last = 0, running = false;

  function frame(now) {
    if (!running) return;
    requestAnimationFrame(frame);
    if (now - last < 30) return;
    var dt = Math.min(0.05, (now - last) / 1000 || 0.033), t = now / 1000;
    last = now;
    if (scene.classList.contains('bh-gone') || !picture || !maskReady) return;
    if (nextDrop < t - 2) nextDrop = t;
    step(t, dt);

    gl.viewport(0, 0, art.width, art.height);
    gl.uniform4f(U.rect, view.x * view.dpr, view.y * view.dpr, view.w * view.dpr, view.h * view.dpr);
    gl.uniform1f(U.canvasH, art.height);
    gl.uniform1f(U.time, t % 3600);
    gl.uniform2f(U.crop, crop.x, crop.w);
    gl.uniform3f(U.iceL, Math.sin(t * 1.1) * 0.7, ice[0].y + Math.sin(t * 1.7) * 0.8, ice[0].a + Math.sin(t * 0.9) * 0.025);
    gl.uniform3f(U.iceR, Math.sin(t * 0.9 + 2) * 0.7, ice[1].y + Math.sin(t * 1.5 + 2) * 0.8, ice[1].a + Math.sin(t * 1.2 + 1) * 0.025);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, fx.width, fx.height);
    var k = view.s * view.dpr;
    c.setTransform(k, 0, 0, k, view.x * view.dpr - crop.x * k, view.y * view.dpr);
    pour(t);
    breathe(t, dt);
  }

  function play() {
    var go = !still.matches && !document.hidden;
    if (go && !running) { running = true; last = performance.now(); requestAnimationFrame(frame); }
    if (!go) running = false;
    art.style.display = fx.style.display = still.matches ? 'none' : '';
  }

  function start() {
    upload();
    scene.appendChild(art);
    scene.appendChild(fx);
    play();
  }

  var mask = new Image();
  mask.onload = function () { texture(1, mask, false); maskReady = true; };
  mask.src = 'assets/background/motion-mask.png';

  var layers = 0;
  [['blossom-branch.webp', 2], ['blossom-behind.webp', 3]].forEach(function (pair) {
    var im = new Image();
    im.onload = function () { texture(pair[1], im, false, true); if (++layers === 2) gl.uniform1f(U.layered, 1); };
    im.src = 'assets/background/' + pair[0];
  });

  if (img.complete && img.naturalWidth) start();
  img.addEventListener('load', function () { if (art.parentNode) upload(); else start(); });
  window.addEventListener('resize', layout, { passive: true });
  document.addEventListener('visibilitychange', play);
  if (still.addEventListener) still.addEventListener('change', play);
})();
