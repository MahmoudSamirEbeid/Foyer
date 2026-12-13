// The full-screen picture behind Home: two layers that crossfade, a slow Ken Burns drift that stops after one
// pass (nothing moves at rest), and the theme's scrim drawn in one shader pass. Only one decoded picture is kept:
// the layer that faded out is emptied.
import QtQuick 2.12

Item {
    id: root
    property url source
    property bool kenBurns: true
    property bool mirrored: false
    property int fadeMs: 500

    property BackdropLayer front: a
    readonly property BackdropLayer back: front === a ? b : a

    onSourceChanged: swap.restart()
    // Moving quickly along a row must not decode a picture for every item passed: wait until focus settles.
    Timer { id: swap; interval: 260; onTriggered: root.show() }
    Timer { id: release; interval: root.fadeMs + 50; onTriggered: if (root.back.opacity === 0) root.back.source = "" }

    function show() {
        if (String(source) === "") { front.opacity = 0; release.restart(); return; }
        if (String(front.source) === String(source)) { front.opacity = 1; return; }
        if (String(back.source) === String(source) && back.status === Image.Ready) { promote(back); return; }
        back.source = source;   // promote() runs when it has decoded
    }
    function promote(layer) {
        if (String(layer.source) !== String(source) || layer === front && layer.opacity === 1) return;
        var old = front;
        front = layer;
        layer.start(kenBurns);
        if (old !== layer) old.opacity = 0;
        release.restart();
    }

    BackdropLayer { id: a; fadeMs: root.fadeMs; mirrored: root.mirrored; onReady: root.promote(a) }
    BackdropLayer { id: b; fadeMs: root.fadeMs; mirrored: root.mirrored; onReady: root.promote(b) }

    Scrim { anchors.fill: parent; mirrored: root.mirrored ? 1 : 0 }
}
