// Ashima Arts simplex noise (MIT), used to scatter and drift particles.
const noise = /* glsl */ `
vec3 mod289(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec4 mod289(vec4 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec4 permute(vec4 x) { return mod289(((x * 34.0) + 1.0) * x); }
vec4 taylorInvSqrt(vec4 r) { return 1.79284291400159 - 0.85373472095314 * r; }
float snoise(vec3 v) {
  const vec2 C = vec2(1.0 / 6.0, 1.0 / 3.0);
  const vec4 D = vec4(0.0, 0.5, 1.0, 2.0);
  vec3 i = floor(v + dot(v, C.yyy));
  vec3 x0 = v - i + dot(i, C.xxx);
  vec3 g = step(x0.yzx, x0.xyz);
  vec3 l = 1.0 - g;
  vec3 i1 = min(g.xyz, l.zxy);
  vec3 i2 = max(g.xyz, l.zxy);
  vec3 x1 = x0 - i1 + C.xxx;
  vec3 x2 = x0 - i2 + C.yyy;
  vec3 x3 = x0 - D.yyy;
  i = mod289(i);
  vec4 p = permute(permute(permute(i.z + vec4(0.0, i1.z, i2.z, 1.0)) + i.y + vec4(0.0, i1.y, i2.y, 1.0)) + i.x + vec4(0.0, i1.x, i2.x, 1.0));
  float n_ = 0.142857142857;
  vec3 ns = n_ * D.wyz - D.xzx;
  vec4 j = p - 49.0 * floor(p * ns.z * ns.z);
  vec4 x_ = floor(j * ns.z);
  vec4 y_ = floor(j - 7.0 * x_);
  vec4 x = x_ * ns.x + ns.yyyy;
  vec4 y = y_ * ns.x + ns.yyyy;
  vec4 h = 1.0 - abs(x) - abs(y);
  vec4 b0 = vec4(x.xy, y.xy);
  vec4 b1 = vec4(x.zw, y.zw);
  vec4 s0 = floor(b0) * 2.0 + 1.0;
  vec4 s1 = floor(b1) * 2.0 + 1.0;
  vec4 sh = -step(h, vec4(0.0));
  vec4 a0 = b0.xzyw + s0.xzyw * sh.xxyy;
  vec4 a1 = b1.xzyw + s1.xzyw * sh.zzww;
  vec3 p0 = vec3(a0.xy, h.x);
  vec3 p1 = vec3(a0.zw, h.y);
  vec3 p2 = vec3(a1.xy, h.z);
  vec3 p3 = vec3(a1.zw, h.w);
  vec4 norm = taylorInvSqrt(vec4(dot(p0, p0), dot(p1, p1), dot(p2, p2), dot(p3, p3)));
  p0 *= norm.x;
  p1 *= norm.y;
  p2 *= norm.z;
  p3 *= norm.w;
  vec4 m = max(0.6 - vec4(dot(x0, x0), dot(x1, x1), dot(x2, x2), dot(x3, x3)), 0.0);
  m = m * m;
  return 42.0 * dot(m * m, vec4(dot(p0, x0), dot(p1, x1), dot(p2, x2), dot(p3, x3)));
}`

export const sculptureVertex = /* glsl */ `#version 300 es
precision highp float;
in vec3 position;
in vec3 aFrom;
in vec4 aRand;
uniform mat4 modelViewMatrix;
uniform mat4 projectionMatrix;
uniform float uTime;
uniform float uMorph;
uniform float uSpread;
uniform float uErode;
uniform float uPixel;
uniform vec2 uWind;
uniform vec2 uSplit;
// The pointer's recent path: position and direction, then speed and age in seconds.
uniform vec4 uGust[16];
uniform vec2 uGustT[16];
out float vErode;
out float vFront;
${noise}

void main() {
  // Particles leave in order of their distance from the split. The first part of each
  // particle's journey lifts it away; the longer second part settles it into place.
  float t = clamp(uMorph * (1.0 + uSpread) - aRand.x * uSpread, 0.0, 1.0);
  float e = smoothstep(0.18, 1.0, t);
  e = e * e * (3.0 - 2.0 * e);
  vec3 p = mix(aFrom, position, e);
  float flight = t < 0.32 ? smoothstep(0.0, 0.32, t) : 1.0 - smoothstep(0.32, 1.0, t);

  // A smooth, slowly turning flow shared by neighbouring particles: the spread drifts
  // like smoke rather than bursting into any particular shape.
  vec3 q = p * 0.42 + vec3(uTime * 0.05, -uTime * 0.04, uTime * 0.06);
  vec3 flow = vec3(snoise(q), snoise(q + 19.1), snoise(q + 41.7));
  float s = aRand.z * 10.0;
  vec3 n = vec3(snoise(p * 0.9 + s + uTime * 0.1), snoise(p * 0.9 + s + 17.3), snoise(p * 0.9 + s + 31.7));
  float side = sign(dot(aFrom.xy, uSplit) + 1e-4);
  p += flow * flight * (1.0 + aRand.y * 0.9) + n * flight * 0.12;
  p.xy += uSplit * side * flight * 0.22;
  p.z += flight * (0.2 + aRand.y * 0.5);

  // Loose patches break away, drift downwind and come back.
  float field = snoise(vec3(p.xy * 0.8, uTime * 0.09 + 3.0)) + dot(normalize(p.xy + 1e-4), normalize(uWind)) * 0.25;
  float erode = smoothstep(0.38, 1.0, field) * uErode;
  vec3 dir = normalize(vec3(uWind, 0.45) + flow * 0.9);
  p += dir * erode * (0.25 + aRand.y * 1.5);

  // The pointer's path breaks up gradually where it passes, drifts off on the flow and
  // takes a few seconds to gather again. Each point on the path grows for half a
  // second and fades over the next few.
  float warp = snoise(vec3(p.xy * 2.0, uTime * 0.25));
  vec2 push = vec2(0.0);
  float g = 0.0;
  for (int i = 0; i < 16; i++) {
    vec2 st = uGustT[i];
    if (st.x <= 0.0) continue;
    float env = smoothstep(0.0, 0.5, st.y) * (1.0 - smoothstep(0.7, 3.4, st.y));
    vec2 d = p.xy - uGust[i].xy;
    float w = exp(-dot(d, d) * (4.5 + 2.5 * warp)) * env * min(st.x, 1.4);
    push += uGust[i].zw * w;
    g += w;
  }
  g = min(g, 1.5);
  vec2 heading = length(push) > 1e-4 ? normalize(push) : vec2(0.0);
  p.xy += (heading * (0.35 + aRand.y * 1.3) + flow.xy * 0.9) * g;
  p.z += g * (flow.z * 0.6 + 0.3 + aRand.y * 0.8);
  erode = max(erode, min(g, 1.0));

  p += n * 0.012;

  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = uPixel * (0.55 + aRand.y * 0.75) * (1.0 - erode * 0.45) / -mv.z;
  vErode = erode;
  vFront = clamp(p.z * 1.6 + 0.5, 0.0, 1.0);
}`

export const sculptureFragment = /* glsl */ `#version 300 es
precision highp float;
in float vErode;
in float vFront;
uniform float uDay;
out vec4 color;

void main() {
  vec2 c = gl_PointCoord * 2.0 - 1.0;
  float r2 = dot(c, c);
  if (r2 > 1.0) discard;
  // Each point is shaded as a small sphere.
  vec3 normal = vec3(c.x, -c.y, sqrt(1.0 - r2));
  vec3 light = normalize(vec3(-0.45, 0.6, 0.65));
  float diffuse = max(dot(normal, light), 0.0);
  float spec = pow(max(dot(reflect(-light, normal), vec3(0.0, 0.0, 1.0)), 0.0), 20.0);

  // Night: bright silver beads that fall into darkness at the back.
  vec3 night = vec3(0.74, 0.77, 0.81) * (0.14 + 0.86 * diffuse) + spec * 0.45;
  night *= mix(0.48, 1.05, vFront);
  night = mix(night, vec3(0.9, 0.95, 1.0), vErode * 0.45);

  // Day: graphite beads that fade into the pale fog at the back.
  vec3 day = vec3(0.47, 0.5, 0.55) * (0.38 + 0.62 * diffuse) + spec * 0.55;
  day = mix(day, vec3(0.84, 0.86, 0.89), (1.0 - vFront) * 0.4);
  day = mix(day, vec3(0.62, 0.67, 0.74), vErode * 0.5);

  color = vec4(mix(night, day, uDay), 1.0);
}`

export const dustVertex = /* glsl */ `#version 300 es
precision highp float;
in vec3 position;
in vec2 aInfo;
uniform mat4 modelViewMatrix;
uniform mat4 projectionMatrix;
uniform float uTime;
uniform float uPixel;
uniform float uDrift;

void main() {
  vec3 p = position;
  p.y = mix(p.y, mod(p.y + 3.5 + uTime * (0.04 + aInfo.y * 0.06), 7.0) - 3.5, uDrift);
  p.x += sin(uTime * 0.2 + aInfo.y * 20.0) * 0.08 * uDrift;
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = uPixel * aInfo.x / -mv.z;
}`

export const dustFragment = /* glsl */ `#version 300 es
precision highp float;
uniform float uAlpha;
uniform float uDay;
out vec4 color;

void main() {
  float r = length(gl_PointCoord * 2.0 - 1.0);
  float a = (1.0 - smoothstep(0.0, 1.0, r)) * uAlpha;
  vec3 tint = mix(vec3(0.85, 0.9, 0.95), vec3(0.28, 0.31, 0.36), uDay);
  color = vec4(tint * a, a);
}`
