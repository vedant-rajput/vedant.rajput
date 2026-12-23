/*
  One draw call. Every particle carries a position for each formation; uStage picks
  the pair to blend and each particle travels on its own slight delay.
  Formations: 0 scatter, 1 pages, 2 chunks, 3 cloud, 4 retrieve (cloud + highlight),
  5 answer, 6 grid, 7 contact.
*/

export const vertexShader = /* glsl */ `
uniform float uStage;
uniform float uTime;
uniform float uIntro;
uniform vec3 uIntroOrigin;
uniform float uCloudAngle;
uniform vec3 uCloudCenter;
uniform vec3 uSlot;
uniform float uPixelRatio;
uniform float uSize;
uniform float uDrift;
uniform float uAlpha;
uniform float uHi;
uniform vec2 uMouse;
uniform float uMouseForce;
uniform float uAspect;

attribute vec3 aPages;
attribute vec3 aChunks;
attribute vec3 aCloud;
attribute vec3 aAnswer;
attribute vec3 aGrid;
attribute vec3 aContact;
attribute vec4 aRand;
attribute float aHi;

varying float vAlpha;
varying float vHi;

vec3 rotY(vec3 p, float a) {
  float c = cos(a);
  float s = sin(a);
  return vec3(c * p.x + s * p.z, p.y, -s * p.x + c * p.z);
}

vec3 formation(float idx) {
  if (idx < 0.5) return position;
  if (idx < 1.5) return aPages;
  if (idx < 2.5) return aChunks;
  if (idx < 4.5) return rotY(aCloud, uCloudAngle) + uCloudCenter;
  if (idx < 5.5) return aAnswer;
  if (idx < 6.5) return aGrid;
  return vec3(aContact.xy * uSlot.z + uSlot.xy, aContact.z);
}

void main() {
  float s = clamp(uStage, 0.0, 7.0);
  float i0 = floor(s);
  float f = s - i0;
  float delay = aRand.x * 0.35;
  float t = smoothstep(delay, delay + 0.65, f);
  vec3 p = mix(formation(i0), formation(min(i0 + 1.0, 7.0)), t);

  p.x += sin(uTime * 0.35 + aRand.y * 6.2831) * 0.05 * uDrift;
  p.y += cos(uTime * 0.28 + aRand.z * 6.2831) * 0.05 * uDrift;

  float e = clamp(uIntro * 1.35 - aRand.w * 0.35, 0.0, 1.0);
  e = 1.0 - pow(1.0 - e, 3.0);
  p = mix(uIntroOrigin + (aRand.xyz - 0.5) * 0.06, p, e);

  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  vec4 clip = projectionMatrix * mv;

  vec2 ndc = clip.xy / clip.w;
  vec2 delta = ndc - uMouse;
  delta.x *= uAspect;
  float dist = length(delta);
  float push = uMouseForce * (1.0 - smoothstep(0.0, 0.3, dist));
  if (dist > 0.0001) {
    vec2 dir = delta / dist;
    dir.x /= uAspect;
    ndc += dir * push * 0.08;
  }
  clip.xy = ndc * clip.w;
  gl_Position = clip;

  float hiW = aHi * uHi;
  vHi = hiW;
  vAlpha = uAlpha * mix(1.0, 0.2 + 0.8 * aHi, uHi) * e;
  gl_PointSize = uSize * uPixelRatio * (12.0 / -mv.z) * (1.0 + 1.2 * hiW);
}
`;

export const fragmentShader = /* glsl */ `
uniform vec3 uInk;
uniform vec3 uPaper;
uniform vec3 uAccent;
uniform vec4 uInkRect;
uniform vec3 uInkCircle;
uniform float uRound;

varying float vAlpha;
varying float vHi;

void main() {
  vec2 c = gl_PointCoord - 0.5;
  float shape = mix(1.0, 1.0 - smoothstep(0.36, 0.5, length(c)), uRound);
  if (shape <= 0.01) discard;

  // Particles over the ink layer turn paper-coloured, pixel by pixel, so they
  // follow the wipe exactly.
  vec2 fc = gl_FragCoord.xy;
  float inRect = step(uInkRect.x, fc.x) * step(fc.x, uInkRect.z)
               * step(uInkRect.y, fc.y) * step(fc.y, uInkRect.w);
  float inCircle = step(distance(fc, uInkCircle.xy), uInkCircle.z);
  vec3 base = mix(uInk, uPaper, inRect * inCircle);

  gl_FragColor = vec4(mix(base, uAccent, vHi), vAlpha * shape);
}
`;
