// A frosted-glass panel: the backdrop's small blurred copy (Backdrop.glassImage), cut to the panel's rounded shape
// and lined up with the picture behind it, as the web build's baked glass (styles/foyer.css .glass, src/core/glass.js):
// a faint white layer, then a dark veil that grows with the brightness under the panel, and a light rim. Nothing is
// blurred per frame: the copy is blurred once when decoded; drawing it is one small texture read per pixel.
import QtQuick 2.12

Item {
    id: panel
    property Item backdrop: null          // the Shell's Backdrop
    property real radius: 38
    property bool rim: true
    readonly property Image glass: backdrop ? backdrop.glassImage : null

    // Where the panel sits on the screen, to line the copy up with the picture. Panels here do not move, so this is
    // worked out when the panel is placed or resized.
    property point at: Qt.point(0, 0)
    function place() { if (backdrop) at = panel.mapToItem(backdrop, 0, 0) }
    onXChanged: place(); onYChanged: place(); onWidthChanged: place(); onHeightChanged: place()
    Component.onCompleted: place()

    ShaderEffect {
        anchors.fill: parent
        visible: panel.glass !== null && panel.glass.status === Image.Ready
        property variant source: panel.glass
        property size box: Qt.size(width, height)
        property real radius: Math.min(panel.radius, width / 2, height / 2)
        property point pos: Qt.point(panel.at.x / (panel.backdrop ? panel.backdrop.width : 1), panel.at.y / (panel.backdrop ? panel.backdrop.height : 1))
        property point span: Qt.point(width / (panel.backdrop ? panel.backdrop.width : 1), height / (panel.backdrop ? panel.backdrop.height : 1))
        property real zoom: panel.backdrop ? panel.backdrop.frontScale : 1
        property real originX: panel.backdrop && panel.backdrop.frontFromLeft ? 0.0 : 1.0
        // the picture's coordinates per corner (the backdrop's drift included), not per pixel
        vertexShader: "
            uniform highp mat4 qt_Matrix;
            attribute highp vec4 qt_Vertex;
            attribute highp vec2 qt_MultiTexCoord0;
            varying highp vec2 qt_TexCoord0;
            varying highp vec2 uv;
            uniform highp vec2 pos;
            uniform highp vec2 span;
            uniform highp float zoom;
            uniform highp float originX;
            void main() {
                qt_TexCoord0 = qt_MultiTexCoord0;
                highp vec2 o = vec2(originX, 0.5);
                uv = o + (pos + qt_MultiTexCoord0 * span - o) / zoom;
                gl_Position = qt_Matrix * qt_Vertex;
            }"
        fragmentShader: "
            varying highp vec2 qt_TexCoord0;
            varying highp vec2 uv;
            uniform sampler2D source;
            uniform lowp float qt_Opacity;
            uniform highp vec2 box;
            uniform highp float radius;
            void main() {
                highp vec2 q = abs(qt_TexCoord0 * box - box * 0.5) - (box * 0.5 - vec2(radius));
                highp float d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - radius;
                lowp float a = clamp(0.5 - d, 0.0, 1.0);
                lowp vec3 p = texture2D(source, uv).rgb;
                // the web build picks one veil per panel from the brightness under it; per pixel of the blurred
                // copy is the same rule, and follows a bright sky behind half a panel
                lowp float v = clamp((dot(p, vec3(0.2126, 0.7152, 0.0722)) - 0.2) * 0.8, 0.08, 0.5);
                lowp vec3 c = mix(mix(p, vec3(1.0), 0.07), vec3(0.031, 0.039, 0.063), v);
                gl_FragColor = vec4(c, 1.0) * (a * qt_Opacity);
            }"
    }
    // without the blurred copy (desktop preview, or while the first one decodes): a plain veil
    Rectangle {
        anchors.fill: parent
        visible: !(panel.glass !== null && panel.glass.status === Image.Ready)
        radius: panel.radius
        color: Qt.rgba(30 / 255, 34 / 255, 44 / 255, 0.55)
        antialiasing: true
    }
    Rectangle {   // the rim: a thin light edge
        anchors.fill: parent
        visible: panel.rim
        radius: panel.radius
        color: "transparent"
        border.width: 1.5
        border.color: "#47ffffff"
        antialiasing: true
    }
}
