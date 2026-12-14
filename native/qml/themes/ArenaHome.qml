// Arena, the game center: square tiles along the top (the pack's games, then the TV's apps), the focused game's own
// art behind them, its logo and what it is below, and what there is to know about it underneath. As in the web
// build (src/screens/game-center.js). The cards underneath are information, not buttons: the screenshot viewer and
// the "about" page are not in the native app yet, so nothing here pretends to open them.
import QtQuick 2.12
import "../components"

FocusScope {
    id: home
    readonly property var tk: foyer.theme.tokens
    readonly property var t: foyer.i18n.t
    readonly property bool ar: foyer.i18n.rtl
    readonly property bool deep: false
    signal toast(string text)

    // ---- what the Shell reads ---------------------------------------------------------------------------------
    readonly property url backdrop: current && current.kind === "game" ? (current.g.hero || "") : spotItems.length ? (spotItems[0].x.backdrop || "") : ""
    // the web theme's scrim (styles/themes/arena.css): from the text side, the bottom and the top, in the night colour
    readonly property var scrim: ({ side: Qt.vector4d(0.88, 0.55, 0.34, 0.64), bottom: Qt.vector4d(0.92, 0.30, 0.34, 0.50),
                                     top: Qt.vector4d(0.70, 0.35, 0.15, 0.30), color: "#05070c" })
    readonly property bool kenBurns: false

    HomeData { id: hd; onChanged: home.build() }

    property var tiles: []          // games, a separator, then apps
    property int index: 0
    property bool inHero: false
    property var mem: ({})
    readonly property var current: tiles[index] || null
    readonly property var spotItems: current && current.kind === "app" ? hd.spotFor(current) : []

    Component.onCompleted: build()
    function build() {
        var keep = hd.keyOf(current) || mem.tiles || "";
        var games = hd.games(), apps = hd.apps(), out = games.slice();
        var consoleIn = hd.consoleInput();
        if (games.length && apps.length) out.push({ kind: "sep", key: "" });
        apps.forEach(function (a) { if (!consoleIn || a.appId !== consoleIn.appId) out.push(a) });
        tiles = out;
        var ni = out.length ? (out[0].kind === "sep" ? 1 : 0) : 0;
        for (var i = 0; i < out.length; i++) if (keep && hd.keyOf(out[i]) === keep) { ni = i; break; }
        index = ni;
        if (inHero && !heroActions.length) inHero = false;
    }

    // ---- the hero ---------------------------------------------------------------------------------------------
    readonly property var heroItem: {
        var c = current;
        if (!c) return null;
        if (c.kind === "game")
            return { kind: "game", title: c.g.name, kicker: "", x: { name: c.g.name, logo: c.g.logo || "", logoDark: !!c.g.logoDark, genres: c.g.genres || [], dev: c.g.dev || "", overview: c.g.about || "" } };
        var s = spotItems[0];
        return { kind: "app", title: c.title, icon: c.icon || "", x: s ? s.x : null, note: s ? "" : t.spotNothing };
    }
    readonly property var heroActions: {
        var c = current;
        if (!c) return [];
        if (c.kind === "game") {
            var con = hd.consoleInput();
            return con ? [{ label: t.play, icon: "", primary: true, run: function () { home.play() } }] : [];
        }
        return [{ label: t.spotOpen + " " + c.title, icon: "", primary: true, run: function () { home.open(c) } }];
    }
    function play() {   // games start on the console: OK switches the TV to the console's input
        var con = hd.consoleInput();
        if (con) foyer.apps.launch(con.appId, {}); else home.toast(t.notOnTVSub);
    }
    function open(c) { if (c && c.appId) foyer.apps.launch(c.appId, {}) }
    Connections { target: foyer.apps; onLaunched: if (!ok) home.toast(home.t.openFailed) }

    // ---- focus ------------------------------------------------------------------------------------------------
    function move(d) {
        var i = index + d;
        while (i >= 0 && i < tiles.length && tiles[i].kind === "sep") i += d;
        if (i >= 0 && i < tiles.length) { index = i; var m = mem; m.tiles = hd.keyOf(tiles[i]); mem = m; }
    }
    function step(dir) {
        if (dir === "up") { if (inHero) inHero = false; }
        else if (dir === "down") { if (!inHero && heroActions.length) inHero = true; }
        else {
            var forward = (dir === "right") !== ar;
            if (inHero) hero.currentAction = Math.max(0, Math.min(heroActions.length - 1, hero.currentAction + (forward ? 1 : -1)));
            else move(forward ? 1 : -1);
        }
    }
    onInHeroChanged: if (inHero) hero.forceActiveFocus(); else strip.forceActiveFocus()
    Keys.onUpPressed: step("up")
    Keys.onDownPressed: step("down")
    function activate() {
        if (inHero) { var a = heroActions[hero.currentAction]; if (a) a.run(); return; }
        var c = current;
        if (!c) return;
        if (c.kind === "game") play(); else open(c);
    }
    function back() {
        if (inHero) { inHero = false; return true; }
        var first = tiles.length && tiles[0].kind !== "sep" ? 0 : 1;
        if (index > first) { index = first; return true; }
        return false;
    }
    function view() { return { tile: hd.keyOf(current), hero: inHero, mem: mem } }
    function restoreView(v) {
        if (!v) return;
        mem = v.mem || {};
        if (v.tile) mem.tiles = v.tile;
        build();
    }

    // ---- layout -----------------------------------------------------------------------------------------------
    // The tiles: 128 px squares; the focused one grows to one and a half times from its top corner and the rest make
    // room (the delegate widens), its name under it.
    FocusScope {
        id: strip
        focus: true
        anchors.left: parent.left; anchors.right: parent.right; anchors.leftMargin: 96
        y: 160; height: 250
        Keys.onLeftPressed: home.step("left")
        Keys.onRightPressed: home.step("right")
        Keys.onReturnPressed: home.activate()
        Keys.onEnterPressed: home.activate()
        ListView {
            id: tileList
            anchors.fill: parent
            orientation: ListView.Horizontal
            interactive: false
            spacing: 18
            cacheBuffer: 600
            model: home.tiles
            currentIndex: home.index
            highlightRangeMode: ListView.ApplyRange
            preferredHighlightBegin: 0; preferredHighlightEnd: width - 700
            highlightMoveDuration: 320
            highlightMoveVelocity: -1
            boundsBehavior: Flickable.StopAtBounds
            delegate: Item {
                id: cell
                readonly property bool isSep: modelData.kind === "sep"
                readonly property bool on: index === home.index
                readonly property bool lit: on && !home.inHero
                width: isSep ? 22 : on ? 212 : 128
                height: 250
                Behavior on width { NumberAnimation { duration: 320; easing.type: Easing.Bezier; easing.bezierCurve: [0.2, 0, 0, 1, 1, 1] } }
                Rectangle { visible: cell.isSep; width: 2; height: 84; y: 22; anchors.horizontalCenter: parent.horizontalCenter; color: "#47ffffff" }
                Item {
                    id: face
                    visible: !cell.isSep
                    width: 128; height: 128
                    anchors.left: parent.left
                    transformOrigin: home.ar ? Item.TopRight : Item.TopLeft
                    scale: cell.on ? 1.5 : 1
                    opacity: home.inHero || cell.on ? 1 : 0.78
                    Behavior on scale { NumberAnimation { duration: 320; easing.type: Easing.Bezier; easing.bezierCurve: [0.2, 0, 0, 1, 1, 1] } }
                    Rectangle {   // apps without art: their name's first letter on the TV's colour
                        anchors.fill: parent; radius: 22
                        visible: !art.ready
                        color: modelData.tint || "#1f2633"
                        Text { anchors.centerIn: parent; text: (modelData.title || "?").charAt(0); color: "#ffffff"; font.family: home.tk.type.display; font.pixelSize: 54; font.weight: Font.DemiBold }
                    }
                    RoundedImage { id: art; anchors.fill: parent; radius: 22; source: modelData.art || "" }
                    Rectangle {   // the focus ring, drawn at the grown size so its line stays 3 px
                        visible: cell.lit
                        x: -5 / face.scale; y: -5 / face.scale; width: parent.width + 10 / face.scale; height: parent.height + 10 / face.scale
                        radius: 26 / face.scale
                        color: "transparent"; border.color: "#ffffff"; border.width: 3 / face.scale
                        antialiasing: true
                    }
                }
                Text {
                    visible: cell.on && !cell.isSep
                    anchors.left: parent.left; anchors.leftMargin: 2
                    y: 128 * 1.5 + 10
                    width: 420
                    text: modelData.title || ""
                    color: "#ffffff"
                    font.family: home.tk.type.body; font.pixelSize: 22; font.weight: Font.DemiBold
                    elide: Text.ElideRight
                    horizontalAlignment: Text.AlignLeft
                }
            }
        }
    }

    Hero {
        id: hero
        anchors.left: parent.left; anchors.leftMargin: 96
        y: 300; width: 980; height: 518
        overviewLines: 2   // as the web build's game center
        logoMax: 132       // with Play and the cards, a taller logo would reach the focused tile's name
        item: home.heroItem
        actions: home.heroActions
    }

    // Underneath: for a game, its screenshots, what it is and where it plays; for an app, what is known to stream on
    // it. Information only (see the top of this file).
    Row {
        id: cards
        anchors.left: parent.left; anchors.leftMargin: 96
        y: 836
        spacing: 26
        readonly property var g: home.current && home.current.kind === "game" ? home.current.g : null
        // screenshots
        Item {
            visible: !!(cards.g && cards.g.shots && cards.g.shots.length)
            width: 420; height: 200
            RoundedImage { anchors.fill: parent; radius: 22; source: cards.g && cards.g.shots && cards.g.shots.length ? cards.g.shots[0] : "" }
            Rectangle { anchors.fill: parent; radius: 22; gradient: Gradient { GradientStop { position: 0.4; color: "#00000000" } GradientStop { position: 1; color: "#bf000000" } } }
            Text { anchors.left: parent.left; anchors.bottom: parent.bottom; anchors.margins: 24; color: "#ffffff"; font.family: home.tk.type.body; font.pixelSize: 24; font.weight: Font.DemiBold
                   text: home.t.screenshots + "  " + foyer.i18n.num(cards.g && cards.g.shots ? cards.g.shots.length : 0) }
        }
        // about
        Rectangle {
            visible: !!(cards.g && cards.g.about)
            width: 420; height: 200; radius: 22
            color: "#8c1e222c"; border.color: "#2effffff"; border.width: 1
            Column {
                anchors.fill: parent; anchors.margins: 24; spacing: 8
                Text { text: home.t.about; color: "#ffffff"; font.family: home.tk.type.body; font.pixelSize: 24; font.weight: Font.DemiBold }
                Text { width: parent.width; text: cards.g ? cards.g.about || "" : ""; color: "#ccffffff"; font.family: home.tk.type.body; font.pixelSize: 19
                       wrapMode: Text.Wrap; maximumLineCount: 2; elide: Text.ElideRight; lineHeight: 1.3; horizontalAlignment: Text.AlignLeft }
            }
            Text { anchors.left: parent.left; anchors.bottom: parent.bottom; anchors.margins: 24; color: home.tk.color.inkDim; font.family: home.tk.type.body; font.pixelSize: 17
                   text: cards.g && cards.g.released ? home.t.released + ": " + cards.g.released : "" }
        }
        // where it plays
        Rectangle {
            readonly property var con: hd.consoleInput()
            visible: !!(cards.g && con)
            width: 420; height: 200; radius: 22
            color: "#8c1e222c"; border.color: "#2effffff"; border.width: 1
            Column {
                anchors.fill: parent; anchors.margins: 24; spacing: 8
                Text { text: home.t.onPs5; color: "#ffffff"; font.family: home.tk.type.body; font.pixelSize: 24; font.weight: Font.DemiBold }
                Text { width: parent.width; text: parent.parent.con ? hd.inputNote(parent.parent.con) : ""; color: "#ccffffff"; font.family: home.tk.type.body; font.pixelSize: 19
                       wrapMode: Text.Wrap; maximumLineCount: 3; elide: Text.ElideRight; lineHeight: 1.35; horizontalAlignment: Text.AlignLeft }
            }
        }
        // an app: what streams on it
        Repeater {
            model: home.spotItems.slice(0, 4)
            Item {
                width: 420; height: 200
                RoundedImage { anchors.fill: parent; radius: 22; source: modelData.art }
                Rectangle { anchors.fill: parent; radius: 22; gradient: Gradient { GradientStop { position: 0.4; color: "#00000000" } GradientStop { position: 1; color: "#bf000000" } } }
                Text { anchors.left: parent.left; anchors.right: parent.right; anchors.bottom: parent.bottom; anchors.margins: 24; elide: Text.ElideRight
                       color: "#ffffff"; font.family: home.tk.type.body; font.pixelSize: 22; font.weight: Font.DemiBold; text: modelData.title; horizontalAlignment: Text.AlignLeft }
            }
        }
    }

    // Who made the art behind (the pack's credits)
    Text {
        anchors.left: parent.left; anchors.leftMargin: 96
        anchors.bottom: parent.bottom; anchors.bottomMargin: 18
        readonly property var g: home.current && home.current.kind === "game" ? home.current.g : null
        text: !g ? "" : g.credits && g.credits.hero ? (home.ar ? "فن الغلاف" : "Hero art") + ": " + g.credits.hero + " · SteamGridDB" : g.source || ""
        color: "#80ffffff"
        font.family: home.tk.type.body; font.pixelSize: 15
    }

    Text {   // nothing to show: no pack and the TV did not answer the app list
        visible: home.tiles.length === 0 && foyer.apps.state !== "loading"
        anchors.left: parent.left; anchors.leftMargin: 96
        y: 200
        text: foyer.apps.state === "refused" ? home.t.appsRefused : home.t.appsNone
        color: home.tk.color.inkDim
        font.family: home.tk.type.body
        font.pixelSize: 24
    }
}
