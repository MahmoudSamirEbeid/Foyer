// The darkening over the backdrop that keeps text readable: three linear ramps (from the text side, from the
// bottom, from the top) combined in one fragment shader, so the screen is drawn once, not three times.
// Each ramp is vec4(alpha at the edge, alpha at the middle stop, middle stop, end stop), the same stops as the
// web theme's CSS gradients (styles/themes/premiere.css).
import QtQuick 2.12

ShaderEffect {
    property real mirrored: 0
    property color tint: "#000000"
    property vector4d sideRamp: Qt.vector4d(0.86, 0.55, 0.32, 0.62)
    property vector4d bottomRamp: Qt.vector4d(0.94, 0.50, 0.30, 0.52)
    property vector4d topRamp: Qt.vector4d(0.70, 0.35, 0.14, 0.30)
    blending: true
    fragmentShader: "
        varying highp vec2 qt_TexCoord0;
        uniform lowp float qt_Opacity;
        uniform highp float mirrored;
        uniform lowp vec4 tint;
        uniform highp vec4 sideRamp;
        uniform highp vec4 bottomRamp;
        uniform highp vec4 topRamp;
        highp float ramp(highp float x, highp vec4 r) {
            if (x < r.z) return mix(r.x, r.y, x / r.z);
            if (x < r.w) return mix(r.y, 0.0, (x - r.z) / (r.w - r.z));
            return 0.0;
        }
        void main() {
            highp float x = mix(qt_TexCoord0.x, 1.0 - qt_TexCoord0.x, mirrored);
            highp float a = 1.0 - (1.0 - ramp(x, sideRamp)) * (1.0 - ramp(1.0 - qt_TexCoord0.y, bottomRamp)) * (1.0 - ramp(qt_TexCoord0.y, topRamp));
            gl_FragColor = vec4(tint.rgb, 1.0) * (a * qt_Opacity);
        }"
}
