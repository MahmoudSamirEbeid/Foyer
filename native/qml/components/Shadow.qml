// A soft shadow under a rounded box, computed in one shader pass (no blur texture). Place it with the same
// geometry as the box: it draws `spread` pixels beyond each side and `drop` pixels lower.
import QtQuick 2.12

ShaderEffect {
    id: root
    property real radius: 16
    property real spread: 60
    property real drop: 30
    property real strength: 0.6
    property Item target
    x: target ? target.x - spread : 0
    y: target ? target.y - spread + drop : 0
    width: target ? target.width + spread * 2 : 0
    height: target ? target.height + spread * 2 : 0
    property size box: Qt.size(width, height)
    property real inset: spread
    fragmentShader: "
        varying highp vec2 qt_TexCoord0;
        uniform lowp float qt_Opacity;
        uniform highp vec2 box;
        uniform highp float radius;
        uniform highp float inset;
        uniform highp float strength;
        void main() {
            highp vec2 half_ = box * 0.5 - vec2(inset);
            highp vec2 q = abs(qt_TexCoord0 * box - box * 0.5) - (half_ - vec2(radius));
            highp float d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - radius;
            highp float a = strength * (1.0 - smoothstep(-inset * 0.5, inset, d));
            gl_FragColor = vec4(0.0, 0.0, 0.0, a * qt_Opacity);
        }"
}
