precision mediump float;

uniform float u_time;
uniform float u_aspect;
uniform vec3 u_ripples[4];
varying vec2 v_screen;

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(23.17, 79.41))) * 4375.45);
}

float noise(vec2 p) {
  vec2 cell = floor(p);
  vec2 f = fract(p);
  vec2 w = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(cell), hash(cell + vec2(1.0, 0.0)), w.x),
             mix(hash(cell + vec2(0.0, 1.0)), hash(cell + 1.0), w.x), w.y);
}

// Trois octaves donnent du relief au nuage à demi-résolution.
float fbm(vec2 p) {
  return 0.57 * noise(p) + 0.29 * noise(p * 2.1 + 13.0)
    + 0.14 * noise(p * 4.3 + 31.0);
}

void main() {
  vec2 uv = v_screen * vec2(u_aspect, 1.0);
  vec2 p = uv * 3.1 + vec2(0.055, -0.028) * u_time;
  float wave = 0.0;
  for (int i = 0; i < 4; i++) {
    float age = u_ripples[i].z;
    if (age >= 0.0) {
      float distanceToBite = length(uv - u_ripples[i].xy * vec2(u_aspect, 1.0));
      wave += exp(-abs(distanceToBite - age * 0.21) * 90.0) * (1.0 - age);
    }
  }
  float veil = fbm(p + vec2(wave * 0.09));
  float folds = fbm(p * 0.68 + vec2(11.0, veil));
  vec3 lavender = vec3(0.85, 0.75, 0.96);
  vec3 rose = vec3(1.0, 0.77, 0.89);
  vec3 peach = vec3(1.0, 0.86, 0.76);
  vec3 sky = mix(lavender, rose, smoothstep(0.23, 0.73, veil));
  sky = mix(sky, peach, smoothstep(0.33, 0.73, folds));
  sky = mix(sky, vec3(1.0, 0.97, 0.95), 0.28 * smoothstep(0.38, 0.75, veil));

  vec2 grid = uv * 33.0;
  vec2 cell = floor(grid);
  float seed = hash(cell);
  vec2 center = 0.2 + 0.6 * vec2(hash(cell + 6.0), hash(cell + 19.0));
  float glint = 1.0 - smoothstep(0.02, 0.12, length(fract(grid) - center));
  glint *= pow(max(0.0, sin(u_time * (1.0 + seed) + seed * 29.0)), 3.0);
  gl_FragColor = vec4(mix(sky, vec3(1.0), clamp(glint * step(0.60, seed) + wave * 0.6, 0.0, 1.0)), 1.0);
}
