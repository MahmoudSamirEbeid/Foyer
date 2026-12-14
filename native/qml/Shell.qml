// Foyer's screen: backdrop, top bar and the current theme's Home. It reads everything from the `foyer` object
// (C++ services on the TV, native/dev/MockFoyer.qml in the preview) and keeps no state of its own beyond the view.
import QtQuick 2.12
import "components"

FocusScope {
    id: shell
    width: 1920; height: 1080

    property int backKey: Qt.Key_Escape        // the remote's Back key; main.qml passes the TV's code
    readonly property var tk: foyer.theme.tokens
    readonly property bool rtl: foyer.i18n.rtl
    readonly property bool motion: foyer.store.settings.motion !== "off"

    LayoutMirroring.enabled: rtl
    LayoutMirroring.childrenInherit: true

    Rectangle { anchors.fill: parent; color: shell.tk.color.background }

    // Each theme's Home may set its own scrim ({ side, bottom, top, color }), Ken Burns drift and drift length
    readonly property var homeScrim: home.item && home.item.scrim ? home.item.scrim : null
    Backdrop {
        id: backdrop
        anchors.fill: parent
        source: home.item ? home.item.backdrop : ""
        kenBurns: shell.motion && shell.tk.motion.profile === "full" && !(home.item && home.item.kenBurns === false)
        driftMs: home.item && home.item.driftMs ? home.item.driftMs : 20000
        mirrored: shell.rtl
        sideRamp: shell.homeScrim ? shell.homeScrim.side : Qt.vector4d(0.86, 0.55, 0.32, 0.62)
        bottomRamp: shell.homeScrim ? shell.homeScrim.bottom : Qt.vector4d(0.94, 0.50, 0.30, 0.52)
        topRamp: shell.homeScrim ? shell.homeScrim.top : Qt.vector4d(0.70, 0.35, 0.14, 0.30)
        scrimColor: shell.homeScrim && shell.homeScrim.color ? shell.homeScrim.color : "#000000"
        glass: !!(home.item && home.item.usesGlass)   // the blurred copy is decoded only for a Home that draws glass
    }
    property alias backdropItem: backdrop   // for glass panels

    // One Home per theme; the saved view is kept per theme
    readonly property var homes: ({ premiere: "PremiereHome", arena: "ArenaHome", mirage: "MirageHome", diwan: "DiwanHome" })
    readonly property string preset: foyer.theme.preset
    readonly property string viewKey: preset === "premiere" ? "home" : "home." + preset
    Loader {
        id: home
        anchors.fill: parent
        focus: true
        source: "themes/" + (shell.homes[shell.preset] || "PremiereHome") + ".qml"
        onLoaded: {
            if (foyer.store.view[shell.viewKey]) item.restoreView(foyer.store.view[shell.viewKey])
            item.forceActiveFocus()
            foyer.host.mark("home")   // Home built and its view restored: the end of the cold-start measurement
        }
    }
    // Choosing a theme: the stored setting, read at start-up (main.cpp); {"theme": "arena"} as a launch parameter
    // changes it. The native app has no settings screen yet.
    function useTheme(id) {
        if (!shell.homes[id] || id === shell.preset) return;
        saveView();
        foyer.store.set("theme", id);
        foyer.theme.select(id);
    }

    // Positions are anchors, not x, so that the whole screen mirrors in Arabic
    TopBar { anchors.left: parent.left; anchors.right: parent.right; anchors.leftMargin: 96; anchors.rightMargin: 96; y: 44; height: 92
        visible: !(home.item && home.item.ownClock)   // Mirage and Diwan set their own clock
        opacity: home.item && home.item.deep ? 0 : 1
        Behavior on opacity { NumberAnimation { duration: 350; easing.type: Easing.Bezier; easing.bezierCurve: [0.2, 0, 0, 1, 1, 1] } } }

    property alias homeItem: home.item

    // Short messages ("The TV did not open it"), bottom centre, gone after four seconds
    Rectangle {
        id: toastBox
        property alias text: toastText.text
        anchors.horizontalCenter: parent.horizontalCenter
        y: 940
        width: Math.min(toastText.implicitWidth + 64, 1400); height: 72; radius: 36
        color: "#e6141414"
        opacity: 0
        Behavior on opacity { NumberAnimation { duration: 250 } }
        Text { id: toastText; anchors.centerIn: parent; width: parent.width - 64; horizontalAlignment: Text.AlignHCenter; elide: Text.ElideRight
            color: "#ffffff"; font.family: shell.tk.type.body; font.pixelSize: 24 }
        Timer { id: toastHide; interval: 4000; onTriggered: toastBox.opacity = 0 }
    }
    function toast(text) { toastBox.text = text; toastBox.opacity = 1; toastHide.restart(); }
    Connections { target: home.item; ignoreUnknownSignals: true; onToast: shell.toast(text) }

    // The view (which row and item had focus) is saved when Foyer goes to the background or closes, not on every
    // key press: the TV's storage is flash.
    function saveView() { if (home.item) foyer.store.setView(viewKey, home.item.view()) }
    Connections { target: foyer.lifecycle; onClosing: shell.saveView() }
    Connections { target: Qt.application; onStateChanged: {
        if (foyer.host.dev) foyer.host.note("app state " + Qt.application.state);
        if (Qt.application.state !== Qt.ApplicationActive) shell.saveView();
    } }

    // Development packages: a relaunch with {"dev": "down,right,wait:500,shot:apps,fstart,right,right,fstop"} plays
    // remote keys and records screenshots (data/shot-<name>.jpg) and frame timing (run.log). Ignored otherwise.
    property var devSteps: []
    Connections {
        target: foyer.host; ignoreUnknownSignals: true
        onLaunchParamsChanged: {
            var p = foyer.host.launchParams;
            if (p.theme) shell.useTheme(String(p.theme));
            if (foyer.host.dev && p.dev) shell.devRun(String(p.dev), String(p.tag || ""));
        }
    }
    Component.onCompleted: {   // the parameters of the launch that started the app (a relaunch arrives as a change)
        var p = foyer.host.launchParams;
        if (p.theme) useTheme(String(p.theme));
        if (foyer.host.dev && p.dev) devRun(String(p.dev), String(p.tag || ""));
    }
    property string devTag: ""
    property var devKeys: []
    function devRun(script, tag) { devTag = tag; foyer.host.note("dev start " + tag); devSteps = script.split(","); devNext.interval = 50; devNext.restart(); }
    Timer {
        id: devNext
        onTriggered: {
            if (!shell.devSteps.length) { foyer.host.note("dev done " + shell.devTag); return; }
            var s = shell.devSteps.shift().trim(), c = s.split(":")[0], a = s.slice(c.length + 1), gap = 350;
            var keys = { up: Qt.Key_Up, down: Qt.Key_Down, left: Qt.Key_Left, right: Qt.Key_Right, ok: Qt.Key_Return, back: shell.backKey };
            if (keys[c] !== undefined) { foyer.host.sendKey(keys[c]); if (foyer.frames.running) { foyer.frames.input(); devKeys.push([Math.round(foyer.frames.now()), c]); } }
            else if (c === "wait") gap = +a || 500;
            else if (c === "shot") {
                var name = a || "shot";
                shell.grabToImage(function (r) { foyer.host.note("shot " + name + " " + r.saveToFile(foyer.host.dataDir + "/shot-" + name + ".jpg")); }, Qt.size(1280, 720));
                gap = 600;
            }
            else if (c === "fstart") { devKeys = []; foyer.frames.start(); }
            else if (c === "fstop") { var fr = foyer.frames.stop(); fr.keys = devKeys; foyer.host.note("frames " + (a ? a + " " : "") + JSON.stringify(fr)); }
            else if (c === "usage") foyer.host.note("usage " + JSON.stringify(foyer.host.usage()));
            else if (c === "view") foyer.host.note("view " + JSON.stringify(home.item ? home.item.view() : null) + " state " + Qt.application.state);
            else if (c === "probe") {   // read-only Luna and file probes; a few app icon paths are tested for reading
                var files = [], m = foyer.apps.model;
                for (var i = 0; i < m.count && files.length < 6; i++) {
                    var r = m.get(i), u = String(r.largeIcon || r.icon || "");
                    if (u.indexOf("file://") === 0) files.push(decodeURIComponent(u.slice(7)));
                }
                foyer.probe.run(files, +a || 0);
            }
            else if (c === "gap") { gap = 0; devNext.keyGap = +a || 350; }
            else if (c === "theme") { shell.useTheme(a); gap = 2500; }
            devNext.interval = keys[c] !== undefined ? devNext.keyGap : gap;
            devNext.restart();
        }
        property int keyGap: 350
    }

    // Back goes up a level inside Home. Five presses within three seconds at the top level close Foyer: a way out
    // that always works, whatever state the screen is in.
    property var backTimes: []
    Keys.onPressed: {
        if (event.key !== backKey && event.key !== Qt.Key_Escape && event.key !== Qt.Key_Back) return;
        event.accepted = true;
        if (home.item && home.item.back()) { backTimes = []; return; }
        var now = Date.now(), recent = backTimes.filter(function (t) { return now - t < 3000; });
        recent.push(now);
        backTimes = recent;
        if (recent.length >= 5) { shell.saveView(); foyer.host.quit("back x5"); }
    }
}
