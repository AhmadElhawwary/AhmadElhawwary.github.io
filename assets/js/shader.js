/* Hero background: a small WebGL fragment shader (flowing aurora + pointer light).
   Exposes window.HeroShader = { start(), stop(), drawStill() }. Falls back to the CSS gradient if WebGL is missing. */
(function () {
  'use strict';

  var canvas = document.querySelector('.hero__gl');
  if (!canvas) return;

  var gl = canvas.getContext('webgl', { antialias: false, alpha: true, premultipliedAlpha: false, powerPreference: 'low-power' });
  if (!gl) { canvas.remove(); return; }

  var vert = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
  var frag = [
    '#ifdef GL_FRAGMENT_PRECISION_HIGH',
    'precision highp float;',
    '#else',
    'precision mediump float;',
    '#endif',
    'uniform vec2 r;uniform float t;uniform vec2 m;uniform float s;',
    'float h(vec2 p){vec3 p3=fract(vec3(p.xyx)*.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}',
    'float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);',
    ' return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}',
    'float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<5;i++){v+=a*n(p);p=p*2.03+vec2(1.7,9.2);a*=.5;}return v;}',
    'void main(){',
    ' vec2 uv=gl_FragCoord.xy/r;vec2 p=(gl_FragCoord.xy-.5*r)/r.y;',
    ' float T=t*.06;',
    ' vec2 q=vec2(fbm(p*1.4+T),fbm(p*1.4-T+3.1));',
    ' vec2 w=vec2(fbm(p*1.8+2.*q+vec2(1.7,9.2)+T*1.3),fbm(p*1.8+2.*q+vec2(8.3,2.8)-T));',
    ' float f=fbm(p*1.6+2.4*w);',
    ' vec3 bg=vec3(.02,.027,.039);',
    ' vec3 blue=vec3(.30,.49,1.);vec3 cyan=vec3(.21,.88,1.);vec3 lime=vec3(.71,1.,.23);',
    ' vec3 c=mix(bg,blue*.55,smoothstep(.35,.85,f));',
    ' c=mix(c,cyan*.6,smoothstep(.55,1.,w.x)*.7);',
    ' c=mix(c,lime*.45,smoothstep(.72,1.05,q.y*f*1.6)*.55);',
    ' vec2 mp=(m-.5*r)/r.y;float d=length(p-mp);',
    ' c+=cyan*.16*exp(-d*d*9.)*s;',
    ' float band=smoothstep(.0,.9,uv.y);c*=mix(.55,1.,band);',
    ' float vig=smoothstep(1.25,.25,length(p*vec2(.85,1.)));c*=vig;',
    ' c+=(h(mod(gl_FragCoord.xy,64.)+fract(t*7.)*13.)-.5)*.018;',
    ' gl_FragColor=vec4(c,1.);',
    '}'
  ].join('\n');

  function compile(type, src) {
    var sh = gl.createShader(type);
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) { console.warn(gl.getShaderInfoLog(sh)); return null; }
    return sh;
  }
  var uR, uT, uM, uS;
  function init() {
    var vs = compile(gl.VERTEX_SHADER, vert);
    var fs = compile(gl.FRAGMENT_SHADER, frag);
    if (!vs || !fs) return false;
    var prog = gl.createProgram();
    gl.attachShader(prog, vs); gl.attachShader(prog, fs); gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return false;
    gl.useProgram(prog);
    var buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    var loc = gl.getAttribLocation(prog, 'p');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    uR = gl.getUniformLocation(prog, 'r');
    uT = gl.getUniformLocation(prog, 't');
    uM = gl.getUniformLocation(prog, 'm');
    uS = gl.getUniformLocation(prog, 's');
    return true;
  }
  if (!init()) { canvas.remove(); return; }

  // Render below native resolution: the image is soft anyway and this keeps the GPU cool (more so on phones).
  var scale = window.matchMedia('(max-width: 860px)').matches ? 0.35 : 0.5;
  var still = false, lost = false;
  var W = 0, H = 0;
  var mouse = { x: 0, y: 0, tx: 0, ty: 0, s: 0, ts: 0 };
  var raf = 0, running = false, t0 = performance.now(), visible = true, inView = true;

  function resize() {
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var cw = canvas.clientWidth * dpr, ch = canvas.clientHeight * dpr;
    // Cap the work on very large screens: never shade more than about 1.2 million pixels a frame.
    var k = Math.min(scale, Math.sqrt(1.2e6 / Math.max(1, cw * ch)));
    var w = Math.max(1, Math.floor(cw * k));
    var h = Math.max(1, Math.floor(ch * k));
    if (w === W && h === H) return;
    var fx = W ? mouse.tx / W : 0.65, fy = H ? mouse.ty / H : 0.6;
    W = canvas.width = w; H = canvas.height = h;
    gl.viewport(0, 0, W, H);
    mouse.x = mouse.tx = W * fx; mouse.y = mouse.ty = H * fy;
    if (still && !lost) draw(12.0);
  }

  function draw(time) {
    if (lost) return;
    mouse.x += (mouse.tx - mouse.x) * 0.06;
    mouse.y += (mouse.ty - mouse.y) * 0.06;
    mouse.s += (mouse.ts - mouse.s) * 0.05;
    gl.uniform2f(uR, W, H);
    gl.uniform1f(uT, time);
    gl.uniform2f(uM, mouse.x, mouse.y);
    gl.uniform1f(uS, mouse.s);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  function loop(now) {
    raf = requestAnimationFrame(loop);
    draw((now - t0) / 1000);
  }

  function update() {
    var should = running && visible && inView && !lost;
    if (should && !raf) raf = requestAnimationFrame(loop);
    if (!should && raf) { cancelAnimationFrame(raf); raf = 0; }
  }

  window.addEventListener('resize', resize, { passive: true });
  window.addEventListener('pointermove', function (e) {
    var rect = canvas.getBoundingClientRect();
    if (e.clientY > rect.bottom) return;
    mouse.tx = (e.clientX - rect.left) / rect.width * W;
    mouse.ty = (1 - (e.clientY - rect.top) / rect.height) * H;
    mouse.ts = 1;
  }, { passive: true });
  document.addEventListener('visibilitychange', function () { visible = !document.hidden; update(); });
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (entries) { inView = entries[0].isIntersecting; update(); }).observe(canvas);
  }
  canvas.addEventListener('webglcontextlost', function (e) { e.preventDefault(); lost = true; update(); });
  canvas.addEventListener('webglcontextrestored', function () {
    if (!init()) { canvas.remove(); return; }
    lost = false; W = H = 0; resize();
    if (still) draw(12.0);
    update();
  });

  resize();

  window.HeroShader = {
    start: function () { running = true; update(); },
    stop: function () { running = false; update(); },
    drawStill: function () { still = true; running = false; update(); resize(); draw(12.0); }
  };
})();
