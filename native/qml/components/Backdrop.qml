// The full-screen picture behind Home: two layers that crossfade, a slow Ken Burns drift that stops after one
// pass (nothing moves at rest), and the theme's scrim. Only one decoded picture is kept: the layer that faded out
// is emptied. Frosted-glass panels draw `glass`, a small blurred copy of the same picture (GlassPanel.qml).
import QtQuick 2.12

Item {
    id: root
    property url source
    property bool kenBurns: true
    property bool mirrored: false
    property int fadeMs: 500
    property int driftMs: 20000
    property color scrimColor: "#000000"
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
    function prepared(mode) {
        return "image://backdrop/" + mode + "/" + rampText(sideRamp) + "/" + rampText(bottomRamp) + "/" + rampText(topRamp) + "/"
             + String(scrimColor).slice(-6) + "/" + (mirrored ? 1 : 0) + "/" + encodeURIComponent(String(source))
    }
    readonly property string picture: String(source) === "" ? "" : !baked ? String(source) : prepared("scrim")
    // Frosted glass: the blurred copy of the picture on screen (the front layer, not the one still decoding), in two
    // images so a panel keeps the old picture until the new one is ready. Empty in the desktop preview.
    property bool glass: false
    readonly property string glassWant: glass && baked && front.want.indexOf("image://backdrop/scrim/") === 0 ? front.want.replace("image://backdrop/scrim/", "image://backdrop/glass/") : ""
    property Image glassImage: null
    readonly property real frontScale: front.scale
    readonly property bool frontFromLeft: front.transformOrigin === Item.Left
    onGlassWantChanged: {
        if (glassWant === "") { glassImage = null; ga.source = ""; gb.source = ""; return; }
        var next = glassImage === ga ? gb : ga;
        if (String(next.source) !== glassWant) next.source = glassWant; else if (next.status === Image.Ready) glassImage = next;
    }
    Image { id: ga; visible: false; asynchronous: true; cache: false
            onStatusChanged: if (status === Image.Ready && root.glassWant !== "") { var old = root.glassImage; root.glassImage = ga; if (old && old !== ga) old.source = ""; } }
    Image { id: gb; visible: false; asynchronous: true; cache: false
            onStatusChanged: if (status === Image.Ready && root.glassWant !== "") { var old = root.glassImage; root.glassImage = gb; if (old && old !== gb) old.source = ""; } }

    property BackdropLayer front: a
    readonly property BackdropLayer back: front === a ? b : a

    // Until the app list arrives, the first focused row can still be provisional. Keep the normal delay
    // as a fallback. A picture selected by the populated Home needs only one event turn to settle.
    property bool firstRequest: true
    onPictureChanged: {
        swap.interval = firstRequest && foyer.apps.state === "ready" ? 0 : 450;
        swap.restart();
    }
    // Moving quickly along a row must not decode a picture for every item passed: wait until focus settles.
    Timer { id: swap; onTriggered: root.show() }
    Timer { id: release; interval: root.fadeMs + 50; onTriggered: if (root.back.opacity === 0) { root.back.source = ""; root.back.want = "" } }

    function show() {
        if (picture === "") { front.opacity = 0; release.restart(); return; }
        firstRequest = false;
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

    BackdropLayer { id: a; fadeMs: root.fadeMs; driftMs: root.driftMs; mirrored: root.mirrored; onReady: root.promote(a) }
    BackdropLayer { id: b; fadeMs: root.fadeMs; driftMs: root.driftMs; mirrored: root.mirrored; onReady: root.promote(b) }
    Scrim { anchors.fill: parent; visible: !root.baked; mirrored: root.mirrored ? 1 : 0; tint: root.scrimColor
            sideRamp: root.sideRamp; bottomRamp: root.bottomRamp; topRamp: root.topRamp }
}
