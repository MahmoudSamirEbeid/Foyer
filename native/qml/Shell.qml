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
    // In Ambient Mode the backdrop shows Ambient's pictures, with a lighter scrim, a slow drift and the theme's colour
    readonly property bool ambientPicture: ambient && ambientItem !== null
    Backdrop {
        id: backdrop
        anchors.fill: parent
        source: shell.ambientPicture ? shell.ambientItem.src : home.item ? home.item.backdrop : ""
        kenBurns: shell.ambient ? shell.motion && shell.ambientDrift : shell.motion && shell.tk.motion.profile === "full" && !(home.item && home.item.kenBurns === false)
        driftMs: shell.ambient ? 60000 : home.item && home.item.driftMs ? home.item.driftMs : 20000
        fadeMs: shell.ambient ? 1300 : 500
        mirrored: shell.rtl
        sideRamp: shell.ambient ? Qt.vector4d(0.50, 0.22, 0.25, 0.50) : shell.homeScrim ? shell.homeScrim.side : Qt.vector4d(0.86, 0.55, 0.32, 0.62)
        bottomRamp: shell.ambient ? Qt.vector4d(0.70, 0.30, 0.22, 0.45) : shell.homeScrim ? shell.homeScrim.bottom : Qt.vector4d(0.94, 0.50, 0.30, 0.52)
        topRamp: shell.ambient ? Qt.vector4d(0.30, 0.10, 0.10, 0.25) : shell.homeScrim ? shell.homeScrim.top : Qt.vector4d(0.70, 0.35, 0.14, 0.30)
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
        // hidden, not unloaded, in Ambient Mode, so that leaving it is immediate
        opacity: shell.ambient ? 0 : 1
        visible: opacity > 0
        Behavior on opacity { NumberAnimation { duration: 600; easing.type: Easing.Bezier; easing.bezierCurve: [0.2, 0, 0, 1, 1, 1] } }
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
        visible: !(home.item && home.item.ownClock) && opacity > 0   // Mirage and Diwan set their own clock
        opacity: shell.ambient || (home.item && home.item.deep) ? 0 : 1
        Behavior on opacity { NumberAnimation { duration: 350; easing.type: Easing.Bezier; easing.bezierCurve: [0.2, 0, 0, 1, 1, 1] } } }

    property alias homeItem: home.item

    // ---- Ambient Mode (Stage 2) ------------------------------------------------------------------------------------
    // Foyer's own screensaver. It starts when the TV is about to start its screensaver and Foyer holds the TV's back
    // (ScreenSaver.cpp decides, and answers the TV), or after the theme's idle minutes in Foyer, whichever comes first.
    // Turned off with the setting ambient: "off"; the TV's own screensaver then applies.
    readonly property var ambientTok: {
        var a = foyer.theme.ambient || {};
        return { source: a.source || "daypart-photos", clock: a.clock || "start-bottom", idleMinutes: a.idleMinutes > 0 ? a.idleMinutes : 10,
                 driftMinutes: a.driftMinutes >= 0 ? a.driftMinutes : 5 };
    }
    property bool ambient: false
    // The pictures drift slowly for the first minutes, while someone may be looking. After that they stay still and
    // only cross-fade once a minute: a drifting picture redraws the screen 60 times a second (measured on the TV:
    // about 11% of one core), a still one only when something changes.
    property bool ambientDrift: true
    property double ambientSince: 0
    property var ambientItems: []
    property int ambientIndex: 0
    readonly property var ambientItem: ambient && ambientItems.length ? ambientItems[ambientIndex % ambientItems.length] : null
    HomeData { id: shellData }
    Binding { target: foyer.screenSaver; property: "hold"; value: foyer.store.settings.ambient !== "off" }
    function enterAmbient(why) {
        if (ambient || foyer.store.settings.ambient === "off") return;
        ambientItems = shellData.ambient(ambientTok.source, preset);
        ambientIndex = 0;
        ambientSince = Date.now();
        ambientDrift = ambientTok.driftMinutes > 0;
        ambientBuilt = true;
        ambient = true;
        ambientLayer.forceActiveFocus();
        foyer.host.note("ambient on (" + why + "), " + ambientItems.length + " pictures");
    }
    function ambientStep(dir) { if (ambientItems.length) ambientIndex = (ambientIndex + dir + ambientItems.length) % ambientItems.length; }
    function leaveAmbient(why) {
        if (!ambient) return;
        ambient = false;
        ambientItems = [];
        if (home.item) home.item.forceActiveFocus();
        foyer.host.note("ambient off (" + why + ")");
    }
    Connections {
        target: foyer.screenSaver; ignoreUnknownSignals: true
        onRequested: if (held) shell.enterAmbient("tv")
        onActivity: if (!key) shell.leaveAmbient("pointer")
    }
    Timer {   // Foyer's own idle time
        interval: 30000; repeat: true
        running: !shell.ambient && foyer.screenSaver.hold
        onTriggered: if (Qt.application.state === Qt.ApplicationActive && foyer.screenSaver.idleMs() > shell.ambientTok.idleMinutes * 60000) shell.enterAmbient("idle")
    }
    Timer {   // a new picture every minute
        interval: 60000; repeat: true
        running: shell.ambient && shell.ambientItems.length > 1
        onTriggered: {
            if (shell.ambientDrift && Date.now() - shell.ambientSince >= shell.ambientTok.driftMinutes * 60000) shell.ambientDrift = false;
            shell.ambientIndex = (shell.ambientIndex + 1) % shell.ambientItems.length;
        }
    }
    // Built the first time Ambient Mode starts, not at start-up: one thing less before Foyer's first frame
    property bool ambientBuilt: false
    Loader {
        id: ambientLayer
        anchors.fill: parent
        active: shell.ambientBuilt
        visible: opacity > 0
        opacity: shell.ambient ? 1 : 0
        Behavior on opacity { NumberAnimation { duration: 600 } }
        sourceComponent: Component {
            Ambient {
                focus: true
                backdrop: backdrop
                item: shell.ambientItem
                clock: shell.ambientTok.clock || "start-bottom"
                onLeave: shell.leaveAmbient(why)
                onStep: shell.ambientStep(dir)
            }
        }
    }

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
        if (Qt.application.state !== Qt.ApplicationActive) { shell.saveView(); shell.leaveAmbient("inactive"); }
    } }

    // Development packages: a relaunch with {"dev": "down,right,wait:500,shot:apps,fstart,right,right,fstop"} plays
    // remote keys and records screenshots (data/shot-<name>.jpg) and frame timing (run.log). Ignored otherwise.
    property var devSteps: []
    Connections {
        target: foyer.host; ignoreUnknownSignals: true
        onLaunchParamsChanged: {
            var p = foyer.host.launchParams;
            // the Home-button helper, or the TV itself once Foyer is the Home key's app (Stage 5: launchType "homeKey")
            if (p.from === "home-button" || p.launchType === "homeKey") { shell.leaveAmbient("home"); shell.toTop(); }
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
            // a key through the TV's own input path (Probe.injectKey): home, back or an evdev code
            // one Luna call for research: "luna:" + base64 of "luna://service/method {json}" (commas would split the steps)
            else if (c === "luna") { var lc = Qt.atob(a), sp = lc.indexOf(" "); foyer.probe.call(lc.slice(0, sp), lc.slice(sp + 1)); gap = 600; }
            else if (c === "ikey") { foyer.probe.injectKey(({ home: 773, back: 412 })[a] || +a || 0); gap = devNext.keyGap; }
            else if (c === "ambient") { shell.enterAmbient("dev"); if (a === "still") shell.ambientDrift = false; gap = 1500; }
            // the Home-button helper's read-only observer (HomeHelper.cpp), for a number of seconds; "helperstop" ends it
            else if (c === "helper") foyer.host.note("helper observe " + foyer.homeHelper.observe(+a || 600) + " " + foyer.homeHelper.running());
            else if (c === "helperstop") foyer.homeHelper.stop();
            // one key press from a detached process after a delay, "presslater:home:8000" (outlives Foyer)
            else if (c === "presslater") { var pl = a.split(":"); foyer.host.note("presslater " + foyer.homeHelper.pressLater(({ home: 773, back: 412 })[pl[0]] || +pl[0] || 0, +pl[1] || 5000)); }
            // Stage 5 (LauncherTest.cpp): s5read:TEST, s5begin:TEST, s5noop, s5apply:SECONDS, s5restore, s5forget, s5journal
            else if (c === "s5read") foyer.launcherTest.read(a);
            else if (c === "s5begin") { foyer.launcherTest.begin(a); gap = 1500; }
            else if (c === "s5noop") { foyer.launcherTest.noop(); gap = 2500; }
            else if (c === "s5apply") { foyer.launcherTest.apply(+a || 20); gap = 2500; }
            else if (c === "s5restore") { foyer.launcherTest.restore(); gap = 3000; }
            else if (c === "s5forget") foyer.launcherTest.forgetJournalFile();
            // trial mode (HomeSetting.h): homeon:HOURS (a test lease, not stored; 0 = two minutes), homeoff, homestatus
            else if (c === "homeon") { foyer.homeSetting.turnOn(a === "" ? 1 : parseInt(a), false); gap = 2500; }
            else if (c === "homeoff") { foyer.homeSetting.turnOff("asked"); gap = 2500; }
            else if (c === "homestatus") foyer.host.note("home setting: " + foyer.homeSetting.status);
            else if (c === "s5journal") foyer.host.note("stage5 journal: " + (foyer.launcherTest.journal() || "empty"));
            else if (c === "idle") foyer.host.note("idle " + Math.round(foyer.screenSaver.idleMs()) + " ms, screensaver " + foyer.screenSaver.state + ", requests " + foyer.screenSaver.requests + ", ambient " + shell.ambient);
            else if (c === "theme") { shell.useTheme(a); gap = 2500; }
            devNext.interval = keys[c] !== undefined ? devNext.keyGap : gap;
            devNext.restart();
        }
        property int keyGap: 350
    }

    // Back goes up a level inside Home. Five presses within three seconds at the top level close Foyer: a way out
    // that always works, whatever state the screen is in.
    property var backTimes: []
    // Home inside Foyer (Stage 1, main.qml claims the key for Foyer's window): back to the top of Home. Three presses
    // within two seconds open LG's Home, the same way out the Home-button helper keeps.
    readonly property var homeKeys: [Qt.Key_Super_L, Qt.Key_Super_R, Qt.Key_Meta, Qt.Key_HomePage, Qt.Key_Home]
    property var homeTimes: []
    function homeKey() {
        var now = Date.now(), recent = homeTimes.filter(function (t) { return now - t < 2000; });
        recent.push(now);
        homeTimes = recent;
        if (recent.length >= 3) {
            homeTimes = [];
            saveView();
            // the Home-button helper would bring Foyer straight back, so it stops first (relay mode only)
            if (foyer.homeHelper.running().indexOf("relay") >= 0) foyer.homeHelper.stop();
            foyer.host.note("home x3: opening LG Home");
            foyer.apps.launch("com.webos.app.home");
            return;
        }
        toTop();
    }
    function toTop() { for (var i = 0; i < 8 && home.item && home.item.back(); i++) {} }
    Keys.onPressed: {
        if (foyer.host.dev) foyer.host.note("key 0x" + event.key.toString(16) + " scan " + event.nativeScanCode);
        if (homeKeys.indexOf(event.key) >= 0) { event.accepted = true; homeKey(); return; }
        if (event.key !== backKey && event.key !== Qt.Key_Escape && event.key !== Qt.Key_Back) return;
        event.accepted = true;
        if (home.item && home.item.back()) { backTimes = []; return; }
        var now = Date.now(), recent = backTimes.filter(function (t) { return now - t < 3000; });
        recent.push(now);
        backTimes = recent;
        if (recent.length >= 5) { shell.saveView(); foyer.host.quit("back x5"); }
    }
}
