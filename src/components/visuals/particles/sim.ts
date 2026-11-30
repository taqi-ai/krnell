// Shaders for the particle simulation. Every particle keeps a position and a velocity
// in float textures that are updated on the GPU each frame.
//
// Position texture: xyz = position in the sculpture's own units, w = heat.
// Velocity texture: xyz = velocity, w = speed, kept for the glow.
// Target texture:   xyz = where the particle belongs in the current logo, w = random.
//
// Heat is what makes a particle come loose. A hot particle is carried by a swirling
// flow and only lightly pulled home; as it cools, the pull strengthens and it settles.

import { noise } from './shaders'

const fullscreen = /* glsl */ `#version 300 es
in vec2 position;
void main() { gl_Position = vec4(position, 0.0, 1.0); }`

const common = /* glsl */ `
${noise}

vec3 noise3(vec3 x) {
  return vec3(snoise(x), snoise(vec3(x.y - 19.1, x.z + 33.4, x.x + 47.2)), snoise(vec3(x.z + 74.2, x.x - 124.5, x.y + 99.4)));
}

// Divergence-free flow: particles swirl and stream rather than bunching up.
vec3 curl(vec3 p) {
  const float e = 0.12;
  vec3 dx = vec3(e, 0.0, 0.0);
  vec3 dy = vec3(0.0, e, 0.0);
  vec3 dz = vec3(0.0, 0.0, e);
  vec3 x0 = noise3(p - dx), x1 = noise3(p + dx);
  vec3 y0 = noise3(p - dy), y1 = noise3(p + dy);
  vec3 z0 = noise3(p - dz), z1 = noise3(p + dz);
  vec3 c = vec3(y1.z - y0.z - z1.y + z0.y, z1.x - z0.x - x1.z + x0.z, x1.y - x0.y - y1.x + y0.x);
  return c / (2.0 * e);
}`

export const velocityPass = {
  vertex: fullscreen,
  fragment: /* glsl */ `#version 300 es
precision highp float;
uniform sampler2D tPos;
uniform sampler2D tVel;
uniform sampler2D tTarget;
uniform float uDt;
uniform float uTime;
uniform vec2 uWind;
uniform vec2 uMouse;
uniform vec2 uMouseVel;
uniform float uMouseOn;
uniform float uSpringHot;
uniform float uSpringCold;
uniform float uSwirl;
uniform float uSwirlVar;
uniform float uSwirlScale;
uniform float uSwirlSpeed;
uniform float uWindAmt;
uniform float uLift;
uniform float uDrag;
uniform float uDragHot;
uniform float uDragRadius;
uniform float uDampHot;
uniform float uDampCold;
uniform float uMaxSpeed;
uniform float uCool;
uniform float uSplitPace;
uniform float uSplitHeat;
uniform float uIdle;
uniform float uHoverRadius;
uniform float uHeatRate;
uniform float uHeatSpeed;
out vec4 color;
${common}

void main() {
  ivec2 id = ivec2(gl_FragCoord.xy);
  vec4 P = texelFetch(tPos, id, 0);
  vec3 vel = texelFetch(tVel, id, 0).xyz;
  vec4 T = texelFetch(tTarget, id, 0);
  vec3 pos = P.xyz;
  float heat = P.w;

  // Held firmly when cool, barely at all when hot.
  float hold = 1.0 - smoothstep(0.0, 0.85, heat);
  hold *= hold;
  vec3 acc = (T.xyz - pos) * mix(uSpringHot, uSpringCold, hold);

  if (heat > 0.01) {
    vec3 flow = curl(pos * uSwirlScale + vec3(uTime, -uTime * 0.7, uTime * 0.85) * uSwirlSpeed);
    acc += flow * heat * (uSwirl + T.w * uSwirlVar);
    acc += vec3(uWind * uWindAmt, uLift) * heat * (0.5 + T.w);
  }

  // The pointer drags warm particles along with it, so loose ones trail its path.
  if (uMouseOn > 0.0) {
    float w = 1.0 - smoothstep(0.0, uDragRadius, length(pos.xy - uMouse));
    acc.xy += uMouseVel * w * (uDrag + heat * uDragHot) * uMouseOn;
    acc.z += length(uMouseVel) * w * heat * (0.4 + T.w * 0.8) * uMouseOn;
  }

  vel += acc * uDt;
  vel *= exp(-uDt * mix(uDampHot, uDampCold, hold));
  // Keep the drift unhurried.
  float v = length(vel);
  if (v > uMaxSpeed) vel *= uMaxSpeed / v;
  color = vec4(vel, length(vel));
}`,
}

export const positionPass = {
  vertex: fullscreen,
  fragment: /* glsl */ `#version 300 es
precision highp float;
uniform sampler2D tPos;
uniform sampler2D tVel;
uniform sampler2D tTarget;
uniform float uDt;
uniform float uTime;
uniform vec2 uWind;
// The cut: its direction, seconds since it began (negative when none), and reach.
uniform vec2 uSplit;
uniform float uSplitAge;
uniform float uSplitReach;
// The pointer, in the sculpture's units: position, velocity, and whether it is over the stage.
uniform vec2 uMouse;
uniform vec2 uMouseVel;
uniform float uMouseOn;
uniform float uSpringHot;
uniform float uSpringCold;
uniform float uSwirl;
uniform float uSwirlVar;
uniform float uSwirlScale;
uniform float uSwirlSpeed;
uniform float uWindAmt;
uniform float uLift;
uniform float uDrag;
uniform float uDragHot;
uniform float uDragRadius;
uniform float uDampHot;
uniform float uDampCold;
uniform float uMaxSpeed;
uniform float uCool;
uniform float uSplitPace;
uniform float uSplitHeat;
uniform float uIdle;
uniform float uHoverRadius;
uniform float uHeatRate;
uniform float uHeatSpeed;
out vec4 color;
${noise}

void main() {
  ivec2 id = ivec2(gl_FragCoord.xy);
  vec4 P = texelFetch(tPos, id, 0);
  vec3 vel = texelFetch(tVel, id, 0).xyz;
  float seed = texelFetch(tTarget, id, 0).w;
  vec3 pos = P.xyz + vel * uDt;
  float heat = P.w;

  // Cooling: a fully hot particle takes about three and a half seconds to settle.
  heat = max(0.0, heat - uDt * uCool);

  // The cut travels outward from its line; each particle catches as it passes.
  if (uSplitAge >= 0.0) {
    float reach = abs(dot(pos.xy, uSplit)) / uSplitReach;
    float release = reach * uSplitPace + seed * 0.2;
    if (uSplitAge > release && uSplitAge < release + 0.12) heat = max(heat, uSplitHeat + seed * 0.25);
  }

  // Loose patches wander across the surface, warm a little, and cool again.
  float field = snoise(vec3(pos.xy * 0.8, uTime * 0.09 + 3.0)) + dot(normalize(pos.xy + 1e-4), normalize(uWind)) * 0.25;
  heat = max(heat, smoothstep(0.45, 1.0, field) * uIdle);

  // The pointer warms what it passes over, a little more each frame, along a ragged
  // edge, so the break-up builds where it is rather than all at once.
  float speed = length(uMouseVel);
  if (uMouseOn > 0.0 && speed > 0.02) {
    vec2 d = pos.xy - uMouse;
    float warp = 0.7 + 0.6 * snoise(vec3(pos.xy * 2.6, uTime * 0.4));
    float r = uHoverRadius * warp;
    float w = 1.0 - smoothstep(0.0, r, length(d));
    heat = min(1.25, heat + w * uDt * (uHeatRate + min(speed, 3.0) * uHeatSpeed) * uMouseOn);
  }

  color = vec4(pos, heat);
}`,
}

export const renderVertex = /* glsl */ `#version 300 es
precision highp float;
in vec3 position;
uniform sampler2D tPos;
uniform sampler2D tVel;
uniform mat4 modelViewMatrix;
uniform mat4 projectionMatrix;
uniform float uPixel;
out float vHeat;
out float vSpeed;
out float vFront;

void main() {
  ivec2 id = ivec2(position.xy);
  vec4 P = texelFetch(tPos, id, 0);
  vec4 V = texelFetch(tVel, id, 0);
  vec4 mv = modelViewMatrix * vec4(P.xyz, 1.0);
  gl_Position = projectionMatrix * mv;
  float heat = clamp(P.w, 0.0, 1.0);
  gl_PointSize = uPixel * (0.55 + position.z * 0.75) * (1.0 - heat * 0.4) / -mv.z;
  vHeat = heat;
  vSpeed = clamp(V.w * 0.35, 0.0, 1.0);
  vFront = clamp(P.z * 1.6 + 0.5, 0.0, 1.0);
}`

export const renderFragment = /* glsl */ `#version 300 es
precision highp float;
in float vHeat;
in float vSpeed;
in float vFront;
uniform float uDay;
out vec4 color;

void main() {
  vec2 c = gl_PointCoord * 2.0 - 1.0;
  float r2 = dot(c, c);
  if (r2 > 1.0) discard;
  vec3 normal = vec3(c.x, -c.y, sqrt(1.0 - r2));
  vec3 light = normalize(vec3(-0.45, 0.6, 0.65));
  float diffuse = max(dot(normal, light), 0.0);
  float spec = pow(max(dot(reflect(-light, normal), vec3(0.0, 0.0, 1.0)), 0.0), 20.0);

  // Night: silver beads; moving ones catch the light and glow.
  vec3 night = vec3(0.74, 0.77, 0.81) * (0.14 + 0.86 * diffuse) + spec * 0.45;
  night *= mix(0.48, 1.05, vFront);
  night = mix(night, vec3(0.92, 0.96, 1.0), vHeat * 0.35 + vSpeed * 0.45);

  // Day: graphite beads that fade into the pale fog; moving ones lighten.
  vec3 day = vec3(0.47, 0.5, 0.55) * (0.38 + 0.62 * diffuse) + spec * 0.55;
  day = mix(day, vec3(0.84, 0.86, 0.89), (1.0 - vFront) * 0.4);
  day = mix(day, vec3(0.64, 0.69, 0.76), vHeat * 0.35 + vSpeed * 0.4);

  color = vec4(mix(night, day, uDay), 1.0);
}`
