// One layer of the backdrop: a 1080p picture that fades in and drifts once.
import QtQuick 2.12

Image {
    id: layer
    property int fadeMs: 500
    property bool mirrored: false
    property int driftMs: 20000
    // The picture asked for, as Backdrop wrote it: the engine rewrites image:// URLs (percent-decoding them), so
    // comparing with source fails for those (measured on the TV: the backdrop never appeared).
    property string want: ""
    signal ready()

    anchors.fill: parent
    asynchronous: true
    cache: false
    fillMode: Image.PreserveAspectCrop
    sourceSize: Qt.size(1920, 1080)
    opacity: 0
    // the drift grows away from the text side, so the picture's subject moves, not the words over it
    transformOrigin: mirrored ? Item.Left : Item.Right

    Behavior on opacity { NumberAnimation { duration: layer.fadeMs; easing.type: Easing.Bezier; easing.bezierCurve: [0.2, 0, 0, 1, 1, 1] } }
    NumberAnimation { id: drift; target: layer; property: "scale"; from: 1.0; to: 1.06; duration: layer.driftMs; easing.type: Easing.OutSine }

    onStatusChanged: if (status === Image.Ready) ready()
    // A faded-out layer stops drifting: its scale would keep the screen redrawing for the rest of the drift although
    // nothing visible changes (measured on the TV in Ambient Mode: about 11 s of needless frames after each change).
    onOpacityChanged: if (opacity === 0) drift.stop()
    function start(kenBurns) {
        drift.stop();
        scale = 1.0;
        opacity = 1;
        if (kenBurns) drift.start();
    }
}
