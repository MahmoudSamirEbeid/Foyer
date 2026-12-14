// Ambient Mode (Stage 2, docs/native/home-replacement.md): Foyer's own screensaver, shown in place of the TV's while
// Foyer is the screen. The picture is the Shell's backdrop (no second picture is decoded); this layer draws the time,
// the dates, the next prayer and the picture's caption. The theme decides where the time sits (tokens.ambient.clock).
// For the screen's sake nothing stays put: the picture drifts and changes every minute, and the time moves a little
// every three minutes. Left and right step through the pictures; any other key, or moving the pointer, goes back.
import QtQuick 2.12

FocusScope {
    id: amb
    property Item backdrop: null
    property var item: null                 // { src, caption, x } from HomeData.ambient()
    property string clock: "start-bottom"   // start-bottom | start-top | glass-card
    signal leave(string why)
    signal step(int dir)

    readonly property var tk: foyer.theme.tokens
    readonly property bool ar: foyer.i18n.rtl
    readonly property string displayFace: ar ? tk.type.arabic : tk.type.display
    readonly property var now: foyer.clock.now
    readonly property var parts: hd.timeParts(now)
    readonly property var prayer: hd.nextPrayer(now)
    HomeData { id: hd }

    Keys.onPressed: {
        event.accepted = true;
        if (event.key === Qt.Key_Right || event.key === Qt.Key_Left) amb.step((event.key === Qt.Key_Right) !== amb.ar ? 1 : -1);
        else amb.leave("key");
    }

    // Screen care: the time block walks a small square, one step every three minutes
    readonly property var orbit: [Qt.point(0, 0), Qt.point(28, -18), Qt.point(56, 0), Qt.point(28, 18)]
    property int orbitStep: 0
    Timer { interval: 180000; repeat: true; running: amb.visible; onTriggered: amb.orbitStep = (amb.orbitStep + 1) % amb.orbit.length }
    readonly property point shift: orbit[orbitStep]

    readonly property bool atTop: clock === "start-top"
    readonly property bool glassy: clock === "glass-card"

    GlassPanel {
        visible: amb.glassy
        backdrop: amb.backdrop
        anchors.fill: timeBlock
        anchors.margins: -44
        radius: 40
    }
    Column {
        id: timeBlock
        anchors.left: parent.left
        anchors.leftMargin: 120 + amb.shift.x
        anchors.bottom: amb.atTop ? undefined : parent.bottom
        anchors.bottomMargin: 120 + amb.shift.y
        anchors.top: amb.atTop ? parent.top : undefined
        anchors.topMargin: 110 + amb.shift.y
        spacing: 10
        Row {
            spacing: 10
            Text {
                id: hm
                text: amb.parts.hm
                color: amb.tk.color.ink
                font.family: amb.displayFace
                font.italic: !amb.ar && foyer.theme.preset === "premiere"
                font.weight: foyer.theme.preset === "mirage" ? Font.Light : foyer.theme.preset === "premiere" ? Font.Medium : Font.Normal
                font.pixelSize: 150 * amb.tk.type.scale
                height: Math.round(font.pixelSize * 1.12); verticalAlignment: Text.AlignVCenter
            }
            Text {
                anchors.baseline: hm.baseline
                text: amb.parts.dp
                color: amb.tk.color.ink
                opacity: 0.8
                font.family: amb.displayFace
                font.italic: hm.font.italic
                font.pixelSize: hm.font.pixelSize * 0.32
            }
        }
        Text {
            text: foyer.i18n.date(amb.now, "dddd d MMMM")
            color: amb.tk.color.ink
            font.family: amb.tk.type.body
            font.pixelSize: 30 * amb.tk.type.scale
        }
        Text {
            visible: text !== ""
            text: foyer.clock.hijri
            color: amb.tk.color.inkDim
            font.family: amb.tk.type.body
            font.pixelSize: 24 * amb.tk.type.scale
        }
        Text {
            visible: !!amb.prayer && amb.prayer.name !== undefined
            topPadding: 8
            text: amb.prayer ? amb.prayer.name + "  " + hd.timeParts(amb.prayer.time).hm + " " + hd.timeParts(amb.prayer.time).dp : ""
            color: amb.tk.color.inkDim
            font.family: amb.tk.type.body
            font.pixelSize: 24 * amb.tk.type.scale
        }
    }

    // A title's or game's logo (white when the pack marks it dark), or its name; photographs show only the caption
    readonly property var x_: amb.item ? amb.item.x : null
    readonly property string logoSrc: x_ ? (ar && x_.logoAr ? x_.logoAr : (x_.logo || "")) : ""
    Item {
        id: logoBox
        anchors.right: parent.right; anchors.rightMargin: 120
        anchors.bottom: caption.top; anchors.bottomMargin: 18
        width: 520; height: 160
        visible: amb.logoSrc !== "" && logo.status === Image.Ready
        Image {
            id: logo
            anchors.fill: parent
            visible: !ink
            source: amb.logoSrc
            asynchronous: true
            fillMode: Image.PreserveAspectFit
            horizontalAlignment: amb.ar ? Image.AlignLeft : Image.AlignRight
            verticalAlignment: Image.AlignBottom
            sourceSize: Qt.size(520, 160)
            readonly property bool ink: !!(amb.x_ && amb.x_.logoDark && !(amb.ar && amb.x_.logoAr))
        }
        ShaderEffect {
            visible: logo.ink
            width: logo.paintedWidth; height: logo.paintedHeight
            x: amb.ar ? 0 : logoBox.width - width; y: logoBox.height - height
            property variant source: logo
            fragmentShader: "
                varying highp vec2 qt_TexCoord0;
                uniform sampler2D source;
                uniform lowp float qt_Opacity;
                void main() { gl_FragColor = vec4(1.0) * (texture2D(source, qt_TexCoord0).a * qt_Opacity); }"
        }
    }
    Text {
        visible: amb.x_ !== null && !logoBox.visible
        anchors.right: parent.right; anchors.rightMargin: 120
        anchors.bottom: caption.top; anchors.bottomMargin: 18
        width: Math.min(implicitWidth, 900)
        horizontalAlignment: Text.AlignRight
        elide: Text.ElideRight
        text: amb.item ? amb.item.caption : ""
        color: amb.tk.color.ink
        font.family: amb.displayFace
        font.pixelSize: 64 * amb.tk.type.scale
    }
    Text {
        id: caption
        anchors.right: parent.right; anchors.rightMargin: 120
        anchors.bottom: parent.bottom; anchors.bottomMargin: 64
        width: Math.min(implicitWidth, 900)
        horizontalAlignment: Text.AlignRight
        elide: Text.ElideRight
        text: amb.item && amb.x_ === null ? amb.item.caption : ""
        color: "#b3ffffff"
        font.family: amb.tk.type.body
        font.pixelSize: 18
    }

    // Moving the Magic Remote's pointer also leaves (ScreenSaver.activity); the area only keeps the pointer's clicks
    // from reaching Home underneath.
    MouseArea { anchors.fill: parent; z: -1; onClicked: amb.leave("click") }
}
