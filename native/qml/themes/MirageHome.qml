// Mirage: liquid glass over a living photograph. The time set large, glances of frosted glass (the next prayer and
// what is on the focused app), and a floating dock that magnifies as focus moves. As the web build
// (src/screens/mirage.js, styles/themes/mirage.css). The weather glance waits for a native weather service: it is
// left out rather than shown empty or invented.
import QtQuick 2.12
import "../components"

FocusScope {
    id: home
    readonly property var tk: foyer.theme.tokens
    readonly property var t: foyer.i18n.t
    readonly property bool ar: foyer.i18n.rtl
    readonly property bool deep: false
    readonly property bool ownClock: true
    readonly property bool usesGlass: true
    signal toast(string text)

    // ---- what the Shell reads ---------------------------------------------------------------------------------
    readonly property var photo: hd.photo(foyer.clock.daypart)
    readonly property url backdrop: photo && photo.full ? photo.full : ""
    // the web theme's soft scrim: darker toward the clock's corner and the bottom
    readonly property var scrim: ({ side: Qt.vector4d(0.42, 0.21, 0.31, 0.62), bottom: Qt.vector4d(0.42, 0.21, 0.21, 0.42),
                                     top: Qt.vector4d(0.30, 0.15, 0.25, 0.50), color: "#000000" })
    readonly property int driftMs: 30000
    readonly property Item backdropItem: home.parent && home.parent.parent ? home.parent.parent.backdropItem || null : null

    HomeData { id: hd; onChanged: home.build() }

    property var apps: []
    property int index: 0
    property var mem: ({})
    readonly property var current: apps[index] || null
    readonly property var spotItems: current ? hd.spotFor(current) : []

    Component.onCompleted: build()
    function build() {
        var keep = hd.keyOf(current) || mem.dock || "";
        var a = hd.apps();
        a = a.concat(hd.inputs(a));
        apps = a;
        var ni = 0;
        for (var i = 0; i < a.length; i++) if (keep && hd.keyOf(a[i]) === keep) { ni = i; break; }
        index = ni;
    }

    // ---- focus ------------------------------------------------------------------------------------------------
    function step(dir) {
        if (dir !== "left" && dir !== "right") return;
        var forward = (dir === "right") !== ar;
        var i = Math.max(0, Math.min(apps.length - 1, index + (forward ? 1 : -1)));
        if (i !== index) { index = i; var m = mem; m.dock = hd.keyOf(apps[i]); mem = m; }
    }
    function activate() { var c = current; if (c && c.appId) foyer.apps.launch(c.appId, {}) }
    Connections { target: foyer.apps; onLaunched: if (!ok) home.toast(home.t.openFailed) }
    function back() { if (index > 0) { index = 0; return true; } return false; }
    function view() { return { dock: hd.keyOf(current), mem: mem } }
    function restoreView(v) { if (!v) return; mem = v.mem || {}; if (v.dock) mem.dock = v.dock; build(); }
    Keys.onLeftPressed: step("left")
    Keys.onRightPressed: step("right")
    Keys.onReturnPressed: activate()
    Keys.onEnterPressed: activate()

    // ---- the time ---------------------------------------------------------------------------------------------
    readonly property var now: foyer.clock.now
    readonly property var tp: hd.timeParts(now)
    Column {
        anchors.left: parent.left; anchors.leftMargin: 96
        y: 30
        spacing: 0
        Row {
            spacing: 12
            Text {
                id: bigTime
                text: home.tp.hm
                color: "#ffffff"
                font.family: home.tk.type.display; font.weight: Font.ExtraLight
                font.pixelSize: 176 * home.tk.type.scale
            }
            Text {
                anchors.baseline: bigTime.baseline
                text: home.tp.dp
                color: "#e6ffffff"
                font.family: home.tk.type.display; font.weight: Font.Light
                font.pixelSize: 46 * home.tk.type.scale
            }
        }
        Text {
            text: foyer.i18n.date(home.now, "dddd d MMMM")
            color: "#ffffff"
            font.family: home.tk.type.body; font.weight: Font.Light
            font.pixelSize: 34 * home.tk.type.scale
        }
        Text {
            visible: text !== ""
            text: foyer.clock.hijri
            color: "#ccffffff"
            font.family: home.tk.type.body
            font.pixelSize: 24 * home.tk.type.scale
        }
    }

    // ---- glances ----------------------------------------------------------------------------------------------
    Row {
        id: glances
        anchors.left: parent.left; anchors.leftMargin: 96
        y: 1080 - 330 - 156
        spacing: 26

        // The next prayer, and a ring that fills over the six hours before it
        GlassPanel {
            id: prayerPanel
            backdrop: home.backdropItem
            width: 440; height: 156; radius: 38
            readonly property var p: hd.nextPrayer(home.now)
            readonly property real frac: Math.max(0.04, 1 - Math.min(1, p.mins / 360))
            Row {
                anchors.left: parent.left; anchors.leftMargin: 34
                anchors.verticalCenter: parent.verticalCenter
                spacing: 24
                Item {
                    width: 78; height: 78
                    anchors.verticalCenter: parent.verticalCenter
                    Rectangle { anchors.fill: parent; radius: 39; color: "transparent"; border.width: 5; border.color: "#2effffff" }
                    ShaderEffect {   // the filled arc, drawn in one pass
                        anchors.fill: parent
                        property real frac: prayerPanel.frac
                        property real mirror: home.ar ? 1 : 0
                        fragmentShader: "
                            varying highp vec2 qt_TexCoord0;
                            uniform lowp float qt_Opacity;
                            uniform highp float frac;
                            uniform highp float mirror;
                            void main() {
                                highp vec2 p = qt_TexCoord0 * 2.0 - 1.0;
                                p.x = mix(p.x, -p.x, mirror);
                                highp float r = length(p);
                                highp float band = smoothstep(0.82, 0.84, r) * (1.0 - smoothstep(0.98, 1.0, r));
                                highp float a = atan(p.x, -p.y) / 6.2831853;
                                if (a < 0.0) a += 1.0;
                                highp float on = step(a, frac);
                                gl_FragColor = vec4(1.0) * band * on * qt_Opacity;
                            }"
                    }
                }
                Column {
                    anchors.verticalCenter: parent.verticalCenter
                    spacing: 4
                    Text { text: home.t.nextPrayer; color: "#bfffffff"; font.family: home.tk.type.body; font.pixelSize: 19 }
                    Row {
                        spacing: 10
                        Text { text: prayerPanel.p.name || ""; color: "#ffffff"; font.family: home.tk.type.body; font.pixelSize: 34 }
                        Text { anchors.baseline: parent.children[0].baseline; text: { var q = hd.timeParts(prayerPanel.p.time); return q.hm + " " + q.dp }
                               color: "#ffffff"; font.family: home.tk.type.body; font.weight: Font.Light; font.pixelSize: 34 }
                    }
                    Text { text: hd.inMins(prayerPanel.p.mins); color: "#bfffffff"; font.family: home.tk.type.body; font.pixelSize: 19 }
                }
            }
        }

        // What is on the focused app (the pack's spotlight), or what OK does
        GlassPanel {
            id: spotPanel
            backdrop: home.backdropItem
            width: 700; height: 156; radius: 38
            readonly property var c: home.current
            readonly property var s: home.spotItems.length ? home.spotItems[0] : null
            Column {
                anchors.left: parent.left; anchors.right: parent.right; anchors.leftMargin: 34; anchors.rightMargin: 34
                anchors.verticalCenter: parent.verticalCenter
                spacing: 10
                Row {
                    spacing: 10
                    RoundedImage { width: 34; height: 34; radius: 9; visible: !!(spotPanel.c && spotPanel.c.icon); source: spotPanel.c && spotPanel.c.icon ? spotPanel.c.icon : "" }
                    Text { anchors.verticalCenter: parent.verticalCenter; color: "#bfffffff"; font.family: home.tk.type.body; font.pixelSize: 19
                           text: spotPanel.c ? home.t.spotOn + " " + spotPanel.c.title : "" }
                }
                Row {
                    visible: spotPanel.s !== null
                    spacing: 22
                    RoundedImage { width: 150; height: 84; radius: 14; source: spotPanel.s ? spotPanel.s.art : "" }
                    Column {
                        anchors.verticalCenter: parent.verticalCenter
                        spacing: 8
                        Text { width: 430; elide: Text.ElideRight; text: spotPanel.s ? spotPanel.s.title : ""; color: "#ffffff"; font.family: home.tk.type.body; font.pixelSize: 34; horizontalAlignment: Text.AlignLeft }
                        Text { width: 430; elide: Text.ElideRight; color: "#bfffffff"; font.family: home.tk.type.body; font.pixelSize: 19; horizontalAlignment: Text.AlignLeft
                               text: { var x = spotPanel.s ? spotPanel.s.x : null; if (!x) return ""; var b = []; if (x.year) b.push(foyer.i18n.digitsOf(String(x.year)));
                                       (x.genres || []).slice(0, 2).forEach(function (g) { b.push(foyer.i18n.genres[g] || g) }); return b.join("  ·  ") } }
                    }
                }
                Text {
                    visible: spotPanel.s === null && spotPanel.c !== null
                    width: parent.width; wrapMode: Text.Wrap; maximumLineCount: 2; elide: Text.ElideRight
                    color: "#ccffffff"; font.family: home.tk.type.body; font.pixelSize: 21; horizontalAlignment: Text.AlignLeft
                    text: !spotPanel.c ? "" : spotPanel.c.kind === "input" ? hd.inputNote({ label: spotPanel.c.title, port: spotPanel.c.port }) : home.t.spotNothing
                }
            }
        }
    }

    // ---- the dock ---------------------------------------------------------------------------------------------
    // Icons 96 px; the focused one rises and grows by a third, its neighbours a little, its name above it. Up to
    // thirteen fit; with more the row scrolls inside the dock.
    readonly property int dockSlots: Math.min(apps.length, 13)
    GlassPanel {
        id: dock
        backdrop: home.backdropItem
        anchors.horizontalCenter: parent.horizontalCenter
        y: 1080 - 74 - 150
        width: Math.max(1, home.dockSlots) * 96 + Math.max(0, home.dockSlots - 1) * 22 + 60
        height: 150; radius: 48
        visible: home.apps.length > 0
    }
    Item {   // the icons, above the dock and clipped to its width (with room above for the focused one to rise)
        id: dockClip
        // 24 px of margin each side inside the clip: the focused icon grows past its slot
        x: dock.x + 6; width: dock.width - 12
        y: dock.y - 90; height: dock.height + 90
        clip: true
        ListView {
            id: dockList
            anchors.fill: parent
            orientation: ListView.Horizontal
            interactive: false
            spacing: 22
            leftMargin: 24; rightMargin: 24
            model: home.apps
            currentIndex: home.index
            highlightRangeMode: ListView.ApplyRange
            preferredHighlightBegin: 24 + 2 * 118; preferredHighlightEnd: width - 24 - 2 * 118
            highlightMoveDuration: 280; highlightMoveVelocity: -1
            boundsBehavior: Flickable.StopAtBounds
            cacheBuffer: 400
            delegate: Item {
                id: slot
                width: 96; height: dockClip.height
                readonly property int dist: Math.abs(index - home.index)
                readonly property real lift: dist === 0 ? 22 : dist === 1 ? 8 : 0
                readonly property real grow: dist === 0 ? 1.34 : dist === 1 ? 1.12 : 1
                z: dist === 0 ? 2 : 1
                Item {
                    id: icon
                    width: 96; height: 96
                    y: slot.height - 27 - 96 - slot.lift
                    transformOrigin: Item.Bottom
                    scale: slot.grow
                    Behavior on y { NumberAnimation { duration: 280; easing.type: Easing.Bezier; easing.bezierCurve: [0.2, 0, 0, 1, 1, 1] } }
                    Behavior on scale { NumberAnimation { duration: 280; easing.type: Easing.Bezier; easing.bezierCurve: [0.2, 0, 0, 1, 1, 1] } }
                    Rectangle {   // the glow behind the focused icon
                        visible: slot.dist === 0
                        anchors.centerIn: parent; width: 140; height: 140; radius: 70
                        gradient: Gradient { GradientStop { position: 0; color: "#00ffffff" } GradientStop { position: 0.5; color: "#30ffffff" } GradientStop { position: 1; color: "#00ffffff" } }
                    }
                    Rectangle {
                        anchors.fill: parent; radius: 24
                        visible: !art.ready
                        color: modelData.tint || "#2a3040"
                        Text { anchors.centerIn: parent; width: parent.width - 12; horizontalAlignment: Text.AlignHCenter; elide: Text.ElideRight
                               text: modelData.kind === "input" ? (modelData.port ? "HDMI " + modelData.port : modelData.title) : (modelData.title || "?").charAt(0)
                               color: "#ffffff"; font.family: home.tk.type.body; font.pixelSize: modelData.kind === "input" ? 17 : 40 }
                    }
                    RoundedImage { id: art; anchors.fill: parent; radius: 24; source: modelData.art || "" }
                }
            }
        }
    }
    // the focused icon's name, above it (outside the clipped row so it is never cut)
    Rectangle {
        readonly property Item cur: dockList.currentItem
        visible: cur !== null && home.apps.length > 0
        x: cur ? dockClip.x + cur.x - dockList.contentX + 48 - width / 2 : 0
        // the focused icon's top: its bottom (27 px above the dock's), lifted 22 px, grown to 1.34 times; 16 px gap
        y: dock.y + 123 - 22 - 96 * 1.34 - 16 - height
        width: capText.implicitWidth + 28; height: capText.implicitHeight + 12; radius: 12
        color: "#8c0a0c12"
        Behavior on x { NumberAnimation { duration: 280; easing.type: Easing.Bezier; easing.bezierCurve: [0.2, 0, 0, 1, 1, 1] } }
        Text { id: capText; anchors.centerIn: parent; text: home.current ? home.current.title : ""; color: "#ffffff"; font.family: home.tk.type.body; font.pixelSize: 17 }
    }
    // the puck: a short glowing bar under the focused icon
    Rectangle {
        readonly property Item cur: dockList.currentItem
        visible: cur !== null && home.apps.length > 0
        width: 140; height: 8; radius: 4
        x: cur ? dockClip.x + cur.x - dockList.contentX + 48 - width / 2 : 0
        y: dock.y + dock.height - 9 - height
        gradient: Gradient { orientation: Gradient.Horizontal
            GradientStop { position: 0; color: "#00ffffff" } GradientStop { position: 0.5; color: "#f2ffffff" } GradientStop { position: 1; color: "#00ffffff" } }
        Behavior on x { NumberAnimation { duration: 320; easing.type: Easing.Bezier; easing.bezierCurve: [0.2, 0, 0, 1, 1, 1] } }
    }

    // the photograph's credit
    Text {
        anchors.left: parent.left; anchors.leftMargin: 96
        anchors.bottom: parent.bottom; anchors.bottomMargin: 22
        text: home.photo ? [home.photo.title, home.photo.credit, home.photo.licence].filter(function (s) { return !!s }).join(" · ") : ""
        color: "#99ffffff"
        font.family: home.tk.type.body; font.pixelSize: 15
    }

    Text {   // nothing to show
        visible: home.apps.length === 0 && foyer.apps.state !== "loading"
        anchors.horizontalCenter: parent.horizontalCenter
        y: 900
        text: foyer.apps.state === "refused" ? home.t.appsRefused : home.t.appsNone
        color: home.tk.color.inkDim
        font.family: home.tk.type.body
        font.pixelSize: 24
    }
}
