// The top bar: the time, set large in the theme's display face, and the date (with the Hijri date when the TV's
// ICU provides it). It updates once a minute, on the minute.
import QtQuick 2.12

Item {
    id: bar
    readonly property var tk: foyer.theme.tokens
    readonly property bool ar: foyer.i18n.rtl
    readonly property string displayFace: ar ? tk.type.arabic : tk.type.display
    readonly property var now: foyer.clock.now
    // 12-hour time and its day period ("9:41" and "pm", "٩:٤١" and "م"), the period set smaller
    readonly property string full: foyer.i18n.date(now, "h:mm AP")
    readonly property string hm: full.slice(0, full.lastIndexOf(" "))
    readonly property string dp: ar ? full.slice(full.lastIndexOf(" ") + 1) : full.slice(full.lastIndexOf(" ") + 1).toLowerCase()

    Row {
        anchors.left: parent.left
        anchors.verticalCenter: parent.verticalCenter
        spacing: 36
        Row {
            spacing: 6
            Text {
                id: time
                text: bar.hm
                color: bar.tk.color.ink
                font.family: bar.displayFace
                font.italic: !bar.ar && foyer.theme.preset === "premiere"
                font.weight: Font.Medium
                font.pixelSize: 48 * bar.tk.type.scale
            }
            Text {
                anchors.baseline: time.baseline
                text: bar.dp
                color: bar.tk.color.ink
                opacity: 0.8
                font.family: bar.displayFace
                font.italic: time.font.italic
                font.pixelSize: time.font.pixelSize * 0.42
            }
        }
        Row {
            anchors.verticalCenter: parent.verticalCenter
            spacing: 16
            Text {
                text: foyer.i18n.date(bar.now, "dddd d MMMM")
                color: bar.tk.color.inkDim
                font.family: bar.tk.type.body
                font.pixelSize: 19 * bar.tk.type.scale
            }
            Text {
                visible: text !== ""
                text: foyer.clock.hijri
                color: bar.tk.color.inkDim
                font.family: bar.tk.type.body
                font.pixelSize: 19 * bar.tk.type.scale
            }
        }
    }
}
