// A picture cropped to fill its box with rounded corners, in one shader pass (no offscreen layer, no mask image).
import QtQuick 2.12

Item {
    id: root
    property alias source: img.source
    property real radius: 16
    property color placeholder: "#0fffffff"
    readonly property bool ready: img.status === Image.Ready

    Rectangle { anchors.fill: parent; radius: root.radius; color: root.placeholder; visible: !root.ready; antialiasing: true }

    Image {
        id: img
        visible: false
        asynchronous: true
        fillMode: Image.PreserveAspectCrop
        sourceSize: Qt.size(Math.round(root.width), Math.round(root.height))
        onStatusChanged: if (status === Image.Error && foyer.host.dev) foyer.host.note("image failed " + source)
    }
    ShaderEffect {
        anchors.fill: parent
        visible: root.ready
        property variant source: img
        property size box: Qt.size(width, height)
        property real radius: Math.min(root.radius, width / 2, height / 2)
        // Crop the decoded picture to the box's shape if the decoder did not already
        readonly property real texAspect: img.implicitHeight > 0 ? img.implicitWidth / img.implicitHeight : 1
        readonly property real boxAspect: height > 0 ? width / height : 1
        property point uvScale: texAspect > boxAspect ? Qt.point(boxAspect / texAspect, 1) : Qt.point(1, texAspect / boxAspect)
        property point uvOffset: Qt.point((1 - uvScale.x) / 2, (1 - uvScale.y) / 2)
        // The crop is worked out per corner in the vertex shader, not per pixel: the texture read then uses
        // coordinates the GPU can fetch ahead (a dependent read costs more on this class of mobile GPU).
        vertexShader: "
            uniform highp mat4 qt_Matrix;
            attribute highp vec4 qt_Vertex;
            attribute highp vec2 qt_MultiTexCoord0;
            varying highp vec2 qt_TexCoord0;
            varying highp vec2 uv;
            uniform highp vec2 uvScale;
            uniform highp vec2 uvOffset;
            void main() {
                qt_TexCoord0 = qt_MultiTexCoord0;
                uv = uvOffset + qt_MultiTexCoord0 * uvScale;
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
                gl_FragColor = texture2D(source, uv) * (a * qt_Opacity);
            }"
    }
}
