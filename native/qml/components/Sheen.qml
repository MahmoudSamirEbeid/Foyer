// Premiere's focus light: one diagonal band of light passes over the card once, inside its rounded corners.
import QtQuick 2.12

ShaderEffect {
    id: root
    property real radius: 16
    property real progress: -1     // -1 hidden; 0..1 the band crosses the card
    property size box: Qt.size(width, height)
    visible: progress >= 0 && progress <= 1
    fragmentShader: "
        varying highp vec2 qt_TexCoord0;
        uniform lowp float qt_Opacity;
        uniform highp vec2 box;
        uniform highp float radius;
        uniform highp float progress;
        void main() {
            highp vec2 q = abs(qt_TexCoord0 * box - box * 0.5) - (box * 0.5 - vec2(radius));
            highp float d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - radius;
            highp float inside = clamp(0.5 - d, 0.0, 1.0);
            // a band at 105 degrees, as in the web theme: transparent 30%, 0.34 at 48%, transparent 66%
            highp float t = qt_TexCoord0.x * 0.966 + qt_TexCoord0.y * 0.259 * box.y / box.x;
            highp float c = t - (progress * 2.2 - 1.1) - 0.48;
            highp float band = c < 0.0 ? smoothstep(-0.18, 0.0, c) : 1.0 - smoothstep(0.0, 0.18, c);
            highp float a = 0.34 * band * inside * qt_Opacity;
            gl_FragColor = vec4(a, a, a, a);
        }"
}
