// The full-screen picture behind Home: two layers that crossfade, a slow Ken Burns drift that stops after one
// pass (nothing moves at rest), and the theme's scrim drawn inside each layer's shader. Only one decoded picture is
// kept: the layer that faded out is emptied.
import QtQuick 2.12

Item {
    id: root
    property url source
    property bool kenBurns: true
    property bool mirrored: false
    property int fadeMs: 500
    // The theme's scrim: three linear ramps (from the text side, the bottom and the top), each
    // vec4(alpha at the edge, alpha at the middle stop, middle stop, end stop), the same stops as the web theme's CSS
    // gradients (styles/themes/premiere.css).
    property vector4d sideRamp: Qt.vector4d(0.86, 0.55, 0.32, 0.62)
    property vector4d bottomRamp: Qt.vector4d(0.94, 0.50, 0.30, 0.52)
    property vector4d topRamp: Qt.vector4d(0.70, 0.35, 0.14, 0.30)
    // On the TV the scrim is applied once when a picture is decoded (image://backdrop, BackdropImages.cpp): each
    // frame then draws one opaque picture. Measured: a scrim pass in every frame, separate or inside the picture's
    // shader, dropped frames while focus moved. The desktop preview has no C++ side and draws the scrim pass.
    readonly property bool baked: !!foyer.host.bakesScrim
    function rampText(r) { return [r.x, r.y, r.z, r.w].map(function (v) { return +v.toFixed(3) }).join(",") }
    readonly property string picture: String(source) === "" ? "" : !baked ? String(source)
        : "image://backdrop/" + rampText(sideRamp) + "/" + rampText(bottomRamp) + "/" + rampText(topRamp) + "/"
          + (mirrored ? 1 : 0) + "/" + encodeURIComponent(String(source))

    property BackdropLayer front: a
    readonly property BackdropLayer back: front === a ? b : a

    onPictureChanged: swap.restart()
    // Moving quickly along a row must not decode a picture for every item passed: wait until focus settles.
    Timer { id: swap; interval: 450; onTriggered: root.show() }   // measured on the TV: 260 ms decoded on every press at 350 ms per press
    Timer { id: release; interval: root.fadeMs + 50; onTriggered: if (root.back.opacity === 0) { root.back.source = ""; root.back.want = "" } }

    function show() {
        if (picture === "") { front.opacity = 0; release.restart(); return; }
        if (front.want === picture) { front.opacity = 1; return; }
        if (back.want === picture && back.status === Image.Ready) { promote(back); return; }
        back.want = picture;
        back.source = picture;   // promote() runs when it has decoded
    }
    function promote(layer) {
        if (layer.want !== picture || layer === front && layer.opacity === 1) return;
        var old = front;
        front = layer;
        layer.start(kenBurns);
        if (foyer.host.dev) foyer.host.note("backdrop shown");   // the frame tests count crossfades with this
        if (old !== layer) old.opacity = 0;
        release.restart();
    }

    BackdropLayer { id: a; fadeMs: root.fadeMs; mirrored: root.mirrored; onReady: root.promote(a) }
    BackdropLayer { id: b; fadeMs: root.fadeMs; mirrored: root.mirrored; onReady: root.promote(b) }
    Scrim { anchors.fill: parent; visible: !root.baked; mirrored: root.mirrored ? 1 : 0
            sideRamp: root.sideRamp; bottomRamp: root.bottomRamp; topRamp: root.topRamp }
}
