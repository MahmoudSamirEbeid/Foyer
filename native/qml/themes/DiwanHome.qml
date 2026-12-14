// Diwan: Arabic first. A framed, quiet room: the time, the Gregorian and Hijri dates, a greeting, the five prayers
// along the bottom, and the apps as a written list. As the web build (src/screens/diwan.js, styles/themes/diwan.css).
// Prayer times are shown here only, on Home: Diwan sends no notifications, and none while a game is playing.
import QtQuick 2.12
import "../components"

FocusScope {
    id: home
    readonly property var tk: foyer.theme.tokens
    readonly property var t: foyer.i18n.t
    readonly property bool ar: foyer.i18n.rtl
    readonly property bool deep: false
    readonly property bool ownClock: true
    signal toast(string text)

    readonly property color gold: "#d6b06a"
    readonly property color sand: "#efe3c8"
    readonly property color night: "#0d1326"
    readonly property color dim: "#a8efe3c8"
    readonly property real ks: tk.type.scale
    readonly property string serif: "Amiri"
    readonly property string ruqaa: "Aref Ruqaa"

    // ---- what the Shell reads ---------------------------------------------------------------------------------
    readonly property var photo: hd.photo(foyer.clock.daypart)
    readonly property url backdrop: photo && photo.full ? photo.full : ""
    // the web theme's scrim: the night colour, deep on the list's side and along the bottom (styles/themes/diwan.css)
    readonly property var scrim: ({ side: Qt.vector4d(1.0, 0.90, 0.30, 1.15), bottom: Qt.vector4d(0.92, 0.46, 0.15, 0.30),
                                     top: Qt.vector4d(0.60, 0.30, 0.11, 0.22), color: "#0d1326" })
    readonly property bool kenBurns: false

    HomeData { id: hd; onChanged: home.build() }

    property var apps: []
    property int index: 0
    property var mem: ({})
    readonly property var current: apps[index] || null
    readonly property var spotItems: current ? hd.spotFor(current) : []

    Component.onCompleted: build()
    function build() {
        var keep = hd.keyOf(current) || mem.list || "";
        var a = hd.apps();
        a = a.concat(hd.inputs(a));
        apps = a;
        var ni = 0;
        for (var i = 0; i < a.length; i++) if (keep && hd.keyOf(a[i]) === keep) { ni = i; break; }
        index = ni;
    }

    // ---- focus ------------------------------------------------------------------------------------------------
    function step(dir) {
        if (dir !== "up" && dir !== "down") return;
        var i = Math.max(0, Math.min(apps.length - 1, index + (dir === "down" ? 1 : -1)));
        if (i !== index) { index = i; var m = mem; m.list = hd.keyOf(apps[i]); mem = m; }
    }
    function activate() { var c = current; if (c && c.appId) foyer.apps.launch(c.appId, {}) }
    Connections { target: foyer.apps; onLaunched: if (!ok) home.toast(home.t.openFailed) }
    function back() { if (index > 0) { index = 0; return true; } return false; }
    function view() { return { list: hd.keyOf(current), mem: mem } }
    function restoreView(v) { if (!v) return; mem = v.mem || {}; if (v.list) mem.list = v.list; build(); }
    Keys.onUpPressed: step("up")
    Keys.onDownPressed: step("down")
    Keys.onReturnPressed: activate()
    Keys.onEnterPressed: activate()

    // ---- the frame --------------------------------------------------------------------------------------------
    Rectangle {
        anchors.fill: parent; anchors.margins: 34
        color: "transparent"; border.width: 1; border.color: Qt.rgba(214 / 255, 176 / 255, 106 / 255, 0.5)
        Rectangle { anchors.fill: parent; anchors.margins: 7; color: "transparent"; border.width: 1; border.color: Qt.rgba(214 / 255, 176 / 255, 106 / 255, 0.16) }
        // the corner ornament (the web build's SVG, in lines and a diamond), turned for each corner
        Repeater {
            model: [[0, 0, 1, 1], [1, 0, -1, 1], [0, 1, 1, -1], [1, 1, -1, -1]]
            Item {
                width: 60; height: 60
                x: modelData[0] ? parent.width - 59 : -1
                y: modelData[1] ? parent.height - 59 : -1
                transform: Scale { origin.x: 30; origin.y: 30; xScale: modelData[2]; yScale: modelData[3] }
                Rectangle { x: 2; y: 2; width: 1; height: 28; color: home.gold }
                Rectangle { x: 2; y: 2; width: 28; height: 1; color: home.gold }
                Rectangle { x: 10; y: 2; width: 1; height: 8; color: home.gold }
                Rectangle { x: 2; y: 10; width: 8; height: 1; color: home.gold }
                Rectangle { x: 24; y: 5; width: 8.5; height: 1; rotation: -45; color: home.gold; antialiasing: true }
                Rectangle { x: 1; y: 26; width: 8.5; height: 1; rotation: -45; color: home.gold; antialiasing: true }
                Rectangle { x: 15.2; y: 15.2; width: 5.6; height: 5.6; rotation: 45; color: home.gold; antialiasing: true }
            }
        }
    }

    // ---- the wordmark -----------------------------------------------------------------------------------------
    Row {
        anchors.left: parent.left; anchors.leftMargin: 96
        y: 66
        spacing: 16
        Text { id: word; text: home.ar ? "الديوان" : "Diwan"; color: home.gold; font.family: home.ruqaa; font.pixelSize: 60
               height: 60; verticalAlignment: Text.AlignVCenter }
        Text { anchors.baseline: word.baseline; text: home.ar ? "Diwan" : "DIWAN"; color: home.dim; font.family: home.serif; font.italic: true; font.pixelSize: 22 }
    }

    // ---- the apps, as a written list --------------------------------------------------------------------------
    Item {
        id: vp
        anchors.left: parent.left; anchors.leftMargin: 82
        y: 196; width: 620; height: 1080 - 196 - 236
        clip: true
        ListView {
            id: list
            anchors.fill: parent
            topMargin: 10; bottomMargin: 10
            spacing: 4
            interactive: false
            model: home.apps
            currentIndex: home.index
            highlightRangeMode: ListView.ApplyRange
            preferredHighlightBegin: 70 * 2; preferredHighlightEnd: height - 70 * 3
            highlightMoveDuration: 450; highlightMoveVelocity: -1
            boundsBehavior: Flickable.StopAtBounds
            cacheBuffer: 300
            delegate: Item {
                id: row
                width: 620 - 28; x: 14
                height: 70
                readonly property bool on: index === home.index
                // the list fades out toward the bottom of its space (the web build's mask), worked out per row
                readonly property real bottomInView: y - list.contentY + height
                opacity: Math.max(0, Math.min(1, (list.height - bottomInView) / (list.height * 0.14) + 0.15))
                Rectangle {   // the diamond before the focused name
                    x: 2; anchors.verticalCenter: parent.verticalCenter
                    width: 9; height: 9; rotation: 45; color: home.gold; antialiasing: true
                    scale: row.on ? 1 : 0
                    Behavior on scale { NumberAnimation { duration: 300; easing.type: Easing.Bezier; easing.bezierCurve: [0.2, 0, 0, 1, 1, 1] } }
                }
                Row {
                    anchors.left: parent.left; anchors.leftMargin: 22
                    anchors.verticalCenter: parent.verticalCenter
                    spacing: 22
                    Item {
                        width: 46; height: 46
                        anchors.verticalCenter: parent.verticalCenter
                        opacity: 0.92
                        Rectangle { anchors.fill: parent; radius: 11; visible: !ico.ready; color: modelData.tint || "#26304a"
                                    Text { anchors.centerIn: parent; text: modelData.kind === "input" ? "HDMI" : (modelData.title || "?").charAt(0); color: home.sand
                                           font.family: home.tk.type.body; font.pixelSize: modelData.kind === "input" ? 11 : 22 } }
                        RoundedImage { id: ico; anchors.fill: parent; radius: 11; source: modelData.art || "" }
                    }
                    Text {
                        anchors.verticalCenter: parent.verticalCenter
                        width: 440; elide: Text.ElideRight
                        text: modelData.title + (modelData.kind === "input" && modelData.port ? "  ·  HDMI " + foyer.i18n.digitsOf(String(modelData.port)) : "")
                        color: row.on ? home.gold : home.sand
                        font.family: home.tk.type.body; font.weight: Font.Light
                        font.pixelSize: 34 * home.ks
                        horizontalAlignment: Text.AlignLeft
                        Behavior on color { ColorAnimation { duration: 300 } }
                    }
                }
                Rectangle {   // the gold underline, drawn from the start
                    anchors.left: parent.left; anchors.leftMargin: 22
                    y: parent.height - 5
                    width: (parent.width - 22) * 0.76; height: 1
                    transformOrigin: home.ar ? Item.Right : Item.Left
                    scale: row.on ? 1 : 0
                    Behavior on scale { NumberAnimation { duration: 400; easing.type: Easing.Bezier; easing.bezierCurve: [0.2, 0, 0, 1, 1, 1] } }
                    gradient: Gradient { orientation: Gradient.Horizontal
                        GradientStop { position: 0; color: home.ar ? "#00d6b06a" : home.gold }
                        GradientStop { position: 1; color: home.ar ? home.gold : "#00d6b06a" } }
                }
            }
        }
    }

    // ---- the time, the dates, a greeting, and what is on the focused app ---------------------------------------
    readonly property var now: foyer.clock.now
    readonly property var tp: hd.timeParts(now)
    // Line boxes follow the web build (1.4 unless it sets one), the text centred in each as CSS does: Qt would
    // otherwise use Amiri's own, much taller, line spacing and the column would run into the prayers.
    Column {
        anchors.right: parent.right; anchors.rightMargin: 150
        y: 168; width: 780
        spacing: 0
        Row {
            anchors.horizontalCenter: parent.horizontalCenter
            spacing: 14
            Text { id: clk; text: home.tp.hm; color: home.sand; font.family: home.serif; font.pixelSize: 178 * home.ks
                   height: Math.round(font.pixelSize * 1.12); verticalAlignment: Text.AlignVCenter }
            Text { anchors.baseline: clk.baseline; text: home.tp.dp; color: home.gold; font.family: home.serif; font.pixelSize: 178 * home.ks * 0.3 }
        }
        Item { width: 1; height: 4 }
        Text { anchors.horizontalCenter: parent.horizontalCenter; text: foyer.i18n.date(home.now, "dddd d MMMM"); color: home.sand; font.family: home.serif
               font.pixelSize: 34 * home.ks; height: Math.round(font.pixelSize * 1.4); verticalAlignment: Text.AlignVCenter }
        Item { width: 1; height: 6 }
        Text { anchors.horizontalCenter: parent.horizontalCenter; visible: text !== ""; text: foyer.clock.hijri; color: home.gold; font.family: home.serif
               font.pixelSize: 28 * home.ks; height: Math.round(font.pixelSize * 1.4); verticalAlignment: Text.AlignVCenter }
        Item { width: 1; height: 18 }
        Text { anchors.horizontalCenter: parent.horizontalCenter; text: home.t.welcome; color: home.gold; font.family: home.ruqaa
               font.pixelSize: 58 * home.ks; height: Math.round(font.pixelSize * 1.3); verticalAlignment: Text.AlignVCenter }
        Item { width: 1; height: 26 }
        // the focused app: up to three posters of what streams on it, or what OK does
        Row {
            anchors.horizontalCenter: parent.horizontalCenter
            spacing: 22
            visible: home.spotItems.length > 0
            Repeater {
                model: home.spotItems.slice(0, 3)
                Column {
                    width: 104; spacing: 8
                    Rectangle {
                        width: 104; height: 156; radius: 3
                        color: "transparent"; border.width: 1; border.color: Qt.rgba(214 / 255, 176 / 255, 106 / 255, 0.5)
                        RoundedImage { anchors.fill: parent; anchors.margins: 1; radius: 3; source: modelData.x && modelData.x.poster ? modelData.x.poster : modelData.art }
                    }
                    Text { width: 104; height: 40; text: modelData.title; color: home.sand; font.family: home.tk.type.body; font.pixelSize: 16
                           wrapMode: Text.Wrap; maximumLineCount: 2; elide: Text.ElideRight; horizontalAlignment: Text.AlignHCenter }
                }
            }
            Text {
                anchors.verticalCenter: parent.verticalCenter
                width: 220; wrapMode: Text.Wrap
                text: home.current ? home.t.spotOn + " " + home.current.title : ""
                color: home.gold; font.family: home.tk.type.body; font.pixelSize: 19 * home.ks
                horizontalAlignment: Text.AlignLeft
            }
        }
        Text {
            anchors.horizontalCenter: parent.horizontalCenter
            visible: home.spotItems.length === 0 && home.current !== null
            width: 520; wrapMode: Text.Wrap; horizontalAlignment: Text.AlignHCenter
            text: !home.current ? "" : home.current.kind === "input" ? hd.inputNote({ label: home.current.title, port: home.current.port }) : home.t.spotNothing
            color: home.dim; font.family: home.tk.type.body; font.pixelSize: 19 * home.ks
        }
    }

    // ---- the five prayers (sunrise left out), the next one marked ----------------------------------------------
    Item {
        id: prayers
        anchors.left: parent.left; anchors.right: parent.right; anchors.leftMargin: 96; anchors.rightMargin: 96
        anchors.bottom: parent.bottom; anchors.bottomMargin: 82
        height: 22 + strip.height
        readonly property var p: hd.nextPrayer(home.now)
        readonly property var names: home.t.prayers || []
        Rectangle { width: parent.width; height: 1; color: Qt.rgba(214 / 255, 176 / 255, 106 / 255, 0.42) }
        Row {
            id: strip
            y: 22
            width: parent.width
            readonly property var times: prayers.p.all || []
            spacing: (width - 5 * 220) / 4
            Repeater {
                model: [0, 2, 3, 4, 5]
                Item {
                    id: pp
                    width: 220; height: col.height
                    readonly property bool nx: modelData === prayers.p.i
                    Rectangle {   // the next prayer's diamond, on the line above
                        anchors.horizontalCenter: parent.horizontalCenter
                        y: -28
                        width: 11; height: 11; rotation: 45; color: home.gold; antialiasing: true
                        visible: pp.nx
                    }
                    Column {
                        id: col
                        width: 220; spacing: 2
                        Text { anchors.horizontalCenter: parent.horizontalCenter; text: prayers.names[modelData] || ""; color: pp.nx ? home.gold : home.dim
                               font.family: home.tk.type.body; font.pixelSize: 24 * home.ks
                               height: Math.round(font.pixelSize * 1.4); verticalAlignment: Text.AlignVCenter }
                        Text { anchors.horizontalCenter: parent.horizontalCenter
                               text: { var d = strip.times[modelData]; if (!d) return ""; var q = hd.timeParts(d); return q.hm + " " + q.dp }
                               color: pp.nx ? "#ffffff" : home.sand; font.family: home.serif; font.pixelSize: 34 * home.ks
                               height: Math.round(font.pixelSize * 1.4); verticalAlignment: Text.AlignVCenter }
                        Text { anchors.horizontalCenter: parent.horizontalCenter; visible: pp.nx; text: hd.inMins(prayers.p.mins); color: home.gold
                               font.family: home.tk.type.body; font.pixelSize: 19 * home.ks
                               height: Math.round(font.pixelSize * 1.4); verticalAlignment: Text.AlignVCenter }
                    }
                }
            }
        }
    }

    // the photograph's credit
    Text {
        anchors.left: parent.left; anchors.leftMargin: 110
        anchors.bottom: parent.bottom; anchors.bottomMargin: 44
        text: home.photo ? [home.photo.title, home.photo.credit, home.photo.licence].filter(function (s) { return !!s }).join(" · ") : ""
        color: Qt.rgba(239 / 255, 227 / 255, 200 / 255, 0.55)
        font.family: home.tk.type.body; font.pixelSize: 15
    }

    Text {   // nothing to show
        visible: home.apps.length === 0 && foyer.apps.state !== "loading"
        anchors.left: parent.left; anchors.leftMargin: 110
        y: 240
        text: foyer.apps.state === "refused" ? home.t.appsRefused : home.t.appsNone
        color: home.dim
        font.family: home.tk.type.body
        font.pixelSize: 24
    }
}
