// One item in a row: a title's still, a game cover, an app or an input. Its focus look follows the theme's
// focus style (Premiere: the card lifts, a ring appears and a band of light passes over it once).
import QtQuick 2.12

Item {
    id: card
    property var item: ({})
    property bool on: false          // has focus
    property bool hot: true          // its row has focus
    signal activated()
    signal hovered()

    readonly property var tk: foyer.theme.tokens
    readonly property string style: tk.focus.style
    readonly property bool full: foyer.store.settings.motion !== "off" && tk.motion.profile === "full"
    readonly property bool tile: item.kind === "app" || item.kind === "input"
    readonly property real radius: tile ? 36 : 16
    readonly property var ease: [0.2, 0, 0, 1, 1, 1]

    width: item.kind === "still" ? 384 : item.kind === "cover" ? 200 : 150
    height: item.kind === "still" ? 216 : item.kind === "cover" ? 300 : 150
    z: on ? 2 : 0
    opacity: hot || foyer.theme.preset !== "premiere" ? 1 : 0.82
    Behavior on opacity { NumberAnimation { duration: 200 } }

    Item {
        id: body
        width: card.width; height: card.height
        scale: card.on ? card.tk.motion.focusScale : 1
        y: card.on && card.style === "lift-sheen" ? -8 : 0
        Behavior on scale { NumberAnimation { duration: card.full ? 250 : 0; easing.type: Easing.Bezier; easing.bezierCurve: card.ease } }
        Behavior on y { NumberAnimation { duration: card.full ? 250 : 0; easing.type: Easing.Bezier; easing.bezierCurve: card.ease } }

        Shadow { target: face; radius: card.radius; visible: opacity > 0; opacity: card.on ? 1 : 0
            Behavior on opacity { NumberAnimation { duration: 250 } } }

        Item {
            id: face
            anchors.fill: parent
            // Apps and inputs without a picture: their name on the app's own colour
            Rectangle {
                anchors.fill: parent
                radius: card.radius
                antialiasing: true
                visible: card.tile && !art.ready
                color: card.item.tint || "#26ffffff"
                Text {
                    anchors.fill: parent; anchors.margins: 12
                    text: card.item.title || ""
                    color: "#ffffff"
                    font.family: card.tk.type.body
                    font.weight: Font.Medium
                    font.pixelSize: 22
                    wrapMode: Text.Wrap
                    horizontalAlignment: Text.AlignHCenter
                    verticalAlignment: Text.AlignVCenter
                    elide: Text.ElideRight
                    maximumLineCount: 3
                }
            }
            RoundedImage {
                id: art
                anchors.fill: parent
                radius: card.radius
                source: card.item.art || ""
                visible: !card.tile || ready
            }
            Sheen { id: sheen; anchors.fill: parent; radius: card.radius }
        }
        Rectangle {   // the focus ring, just outside the card
            readonly property real w: card.tile ? 4 : 3
            anchors.fill: face
            anchors.margins: -w
            radius: card.radius + w
            color: "transparent"
            border.color: card.tk.color.ink
            border.width: w
            antialiasing: true
            opacity: card.on && card.style !== "underline" ? 1 : 0
            Behavior on opacity { NumberAnimation { duration: 150 } }
        }
        Rectangle {   // Diwan's underline
            visible: card.style === "underline"
            anchors.top: face.bottom; anchors.topMargin: 14
            anchors.horizontalCenter: face.horizontalCenter
            height: 3; radius: 1.5
            width: card.on ? face.width * 0.6 : 0
            color: card.tk.color.accent
            Behavior on width { NumberAnimation { duration: card.full ? 260 : 0; easing.type: Easing.Bezier; easing.bezierCurve: card.ease } }
        }
    }

    SequentialAnimation {
        id: sheenRun
        PauseAnimation { duration: 320 }
        NumberAnimation { target: sheen; property: "progress"; from: 0; to: 1; duration: 950; easing.type: Easing.Bezier; easing.bezierCurve: card.ease }
        PropertyAction { target: sheen; property: "progress"; value: -1 }
    }
    onOnChanged: {
        sheenRun.stop();
        sheen.progress = -1;
        if (on && full && style === "lift-sheen") sheenRun.start();
    }

    MouseArea {   // the Magic Remote pointer: hovering focuses, clicking opens
        anchors.fill: parent
        hoverEnabled: true
        onEntered: card.hovered()
        onClicked: card.activated()
    }
}
