/*
  One draw call for the particles. Every particle carries a position for each
  formation; uFrom and uTo pick the pair to blend, and each particle travels on its
  own slight delay. Formations: 0 scatter, 1 pages, 2 chunks, 3 cloud, 4 retrieve
  (cloud + highlight), 5 answer, 6 grid, 7 contact, 8 ask (the cloud on its slot),
  9 portrait.
*/

export const vertexShader = /* glsl */ `#version 300 es
precision highp float;

uniform mat4 uProj;
uniform float uFrom;
uniform float uTo;
uniform float uT;
uniform float uTime;
uniform float uIntro;
uniform vec3 uIntroOrigin;
uniform mat3 uCloudRot;
uniform vec3 uCloudCenter;
uniform vec4 uAsk;          // centre xyz, scale w
uniform vec3 uSlot;         // contact: centre xy, width z
uniform vec3 uPortraitSlot; // portrait: centre xy, width z
uniform float uPixelRatio;
uniform float uSize;
uniform float uDrift;
uniform float uAlpha;
uniform float uPipeHi;
uniform float uAskHi;
uniform sampler2D uScores;
uniform float uHoverTopic;
uniform float uHover;
uniform vec2 uMouse;
uniform float uMouseForce;
uniform float uAspect;
uniform float uLens;
uniform float uLensR;

in vec3 aScatter;
in vec3 aPages;
in vec3 aChunks;
in vec3 aCloud;
in vec3 aAnswer;
in vec3 aGrid;
in vec3 aContact;
in vec3 aPortrait;
in vec4 aRand;
in vec3 aMeta; // pipeline highlight, chunk index, topic

out float vAlpha;
out float vHi;

vec3 formation(float idx) {
  if (idx < 0.5) return aScatter;
  if (idx < 1.5) return aPages;
  if (idx < 2.5) return aChunks;
  if (idx < 4.5) return uCloudRot * aCloud + uCloudCenter;
  if (idx < 5.5) return aAnswer;
  if (idx < 6.5) return aGrid;
  if (idx < 7.5) return vec3(aContact.xy * uSlot.z + uSlot.xy, aContact.z);
  if (idx < 8.5) return uCloudRot * (aCloud * uAsk.w) + uAsk.xyz;
  return vec3(aPortrait.xy * uPortraitSlot.z + uPortraitSlot.xy, aPortrait.z);
}

void main() {
  float delay = aRand.x * 0.35;
  float t = smoothstep(delay, delay + 0.65, uT);
  vec3 p = mix(formation(uFrom), formation(uTo), t);

  p.x += sin(uTime * 0.35 + aRand.y * 6.2831) * 0.05 * uDrift;
  p.y += cos(uTime * 0.28 + aRand.z * 6.2831) * 0.05 * uDrift;

  float e = clamp(uIntro * 1.35 - aRand.w * 0.35, 0.0, 1.0);
  e = 1.0 - pow(1.0 - e, 3.0);
  p = mix(uIntroOrigin + (aRand.xyz - 0.5) * 0.06, p, e);

  vec4 mv = vec4(p.x, p.y, p.z - 12.0, 1.0);
  vec4 clip = uProj * mv;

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

  // Highlights: the pipeline's illustrative retrieval, or real search scores.
  float score = texelFetch(uScores, ivec2(int(aMeta.y + 0.5), 0), 0).r;
  float hi = max(aMeta.x * uPipeHi, score * uAskHi);
  vHi = hi;

  float hover = uHover * step(abs(aMeta.z - uHoverTopic), 0.5);
  float brightness = mix(1.0, 0.2 + 0.8 * aMeta.x, uPipeHi) * mix(1.0, 0.28 + 0.72 * score, uAskHi);
  brightness *= mix(1.0, 0.45, uHover) + hover * 0.55;

  // Search lens: fragments under the cursor give way to the words they stand for.
  float lens = 1.0 - uLens * (1.0 - smoothstep(uLensR * 0.55, uLensR, dist));

  vAlpha = uAlpha * brightness * lens * e;
  gl_PointSize = uSize * uPixelRatio * (12.0 / -mv.z) * (1.0 + 1.2 * hi + 0.35 * hover);
}
`;

export const fragmentShader = /* glsl */ `#version 300 es
precision highp float;

uniform vec3 uInk;
uniform vec3 uPaper;
uniform vec3 uAccent;
uniform vec4 uInkRect;
uniform vec3 uInkCircle;
uniform float uRound;

in float vAlpha;
in float vHi;
out vec4 outColor;

void main() {
  vec2 c = gl_PointCoord - 0.5;
  float shape = mix(1.0, 1.0 - smoothstep(0.36, 0.5, length(c)), uRound);
  if (shape <= 0.01 || vAlpha <= 0.002) discard;

  // Particles over the ink layer turn paper-coloured, pixel by pixel, so they
  // follow the wipe exactly.
  vec2 fc = gl_FragCoord.xy;
  float inRect = step(uInkRect.x, fc.x) * step(fc.x, uInkRect.z)
               * step(uInkRect.y, fc.y) * step(fc.y, uInkRect.w);
  float inCircle = step(distance(fc, uInkCircle.xy), uInkCircle.z);
  vec3 base = mix(uInk, uPaper, inRect * inCircle);

  outColor = vec4(mix(base, uAccent, vHi), vAlpha * shape);
}
`;

/* Query marker and the lines to the retrieved chunks, in cloud space. */
export const lineVertexShader = /* glsl */ `#version 300 es
precision highp float;
uniform mat4 uProj;
uniform mat3 uRot;
uniform vec4 uModel; // centre xyz, scale w
in vec3 aPos;
void main() {
  vec3 p = uRot * (aPos * uModel.w) + uModel.xyz;
  gl_Position = uProj * vec4(p.x, p.y, p.z - 12.0, 1.0);
}
`;

export const lineFragmentShader = /* glsl */ `#version 300 es
precision highp float;
uniform vec4 uColor;
out vec4 outColor;
void main() {
  outColor = uColor;
}
`;
