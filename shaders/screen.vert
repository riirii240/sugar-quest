attribute vec3 aPosition;
varying vec2 v_screen;

void main() {
  v_screen = aPosition.xy * 0.5 + 0.5;
  gl_Position = vec4(aPosition.xy, 0.0, 1.0);
}
