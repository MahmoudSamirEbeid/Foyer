// A rounded action button: "Watch on …", "Open …".
import QtQuick 2.12

Item {
    id: btn
    property string label
    property url icon
    property bool primary: false
    property bool on: false
    signal activated()
    signal hovered()

    readonly property var tk: foyer.theme.tokens
    width: row.width + 68
    height: 72
    scale: on ? 1.07 : 1
    Behavior on scale { NumberAnimation { duration: 200; easing.type: Easing.Bezier; easing.bezierCurve: [0.2, 0, 0, 1, 1, 1] } }

    Rectangle {   // the focus ring: white, with a dark gap
        anchors.fill: parent; anchors.margins: -7
        radius: height / 2
        color: "transparent"; border.color: "#ffffff"; border.width: 3
        antialiasing: true
        visible: btn.on
    }
    Rectangle {
        anchors.fill: parent
        radius: height / 2
        antialiasing: true
        color: btn.on ? "#ffffff" : btn.primary ? btn.tk.color.ink : "#29ffffff"
        Behavior on color { ColorAnimation { duration: 200 } }
    }
    Row {
        id: row
        anchors.centerIn: parent
        spacing: 14
        RoundedImage { width: 40; height: 40; radius: 10; source: btn.icon; visible: String(btn.icon) !== ""; anchors.verticalCenter: parent.verticalCenter }
        Text {
            anchors.verticalCenter: parent.verticalCenter
            text: btn.label
            color: btn.on || btn.primary ? "#000000" : btn.tk.color.ink
            font.family: btn.tk.type.body
            font.weight: Font.Medium
            font.pixelSize: 24 * btn.tk.type.scale
        }
    }
    MouseArea { anchors.fill: parent; hoverEnabled: true; onEntered: btn.hovered(); onClicked: btn.activated() }
}
