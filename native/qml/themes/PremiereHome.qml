// Premiere, the screening room: the hero fills the wall, the rows wait below it. Rows come from the TV (its apps
// and inputs, live) and, when a content pack is installed, from the pack (featured titles). Nothing is invented:
// without a pack there is no featured row, and an app with nothing known about it says only that it opens on its
// own home screen.
import QtQuick 2.12
import "../components"
import "../lib/foyer.js" as Lib

FocusScope {
    id: home
    readonly property var tk: foyer.theme.tokens
    readonly property var t: foyer.i18n.t
    readonly property bool ar: foyer.i18n.rtl
    readonly property var lib: Lib.FoyerLib
    readonly property bool deep: false
    signal toast(string text)

    property bool packOk: false
    property var rows: []                 // [{ id, title, items: [{ kind, title, art, ... }] }]
    property int row: 0
    property bool inHero: false
    property var mem: ({})                // row id -> key of the item last focused in it
    property var current: null
    property var heroItem: null
    property var heroActions: []
    // Behind a title, its backdrop; behind an app with nothing known to stream on it, the pack's photograph for
    // this part of the day (as the web app does); without a pack, the theme's background colour.
    readonly property url backdrop: heroItem && heroItem.x && heroItem.x.backdrop ? heroItem.x.backdrop : heroItem ? photo(foyer.clock.daypart) : ""
    function photo(part) {
        if (!packOk) return "";
        var k = (lib.C.PHOTOS[part] || [])[0] || Object.keys(lib.A.photos)[0], p = k && lib.A.photos[k];
        return p && p.full ? p.full : "";
    }

    // ---- data -------------------------------------------------------------------------------------------------
    Component.onCompleted: {
        if (foyer.pack.loaded) {
            try { lib.usePack(foyer.pack.data, foyer.pack.baseUrl); packOk = true; }
            catch (e) { foyer.host.note("content pack not used: " + e); }
        }
        build();
    }
    Timer { id: rebuild; interval: 120; onTriggered: home.build() }
    Connections {
        target: foyer.apps.model
        onModelReset: rebuild.restart()
        onRowsInserted: rebuild.restart()
        onRowsRemoved: rebuild.restart()
        onDataChanged: rebuild.restart()
    }
    Connections { target: foyer.inputs; onChanged: rebuild.restart() }
    Connections { target: foyer.i18n; onChanged: rebuild.restart() }
    Connections {
        target: foyer.apps
        onLaunched: if (!ok) home.toast(home.t.openFailed)
    }

    function ttl(x) { return ar && x.titleAr ? x.titleAr : x.title }
    function keyOf(it) { return it ? (it.key || it.appId || "") : "" }
    // the content pack's entry for an installed app, matched through the web app's table of webOS app ids
    function packApp(appId) {
        if (!packOk) return null;
        for (var k in lib.WEBOS_IDS) if (lib.WEBOS_IDS[k].indexOf(appId) >= 0) {
            var a = lib.C.ALL.filter(function (x) { return x.id === k })[0];
            return a || null;
        }
        return null;
    }
    function packIcon(a) { var ic = a && a.icon && lib.A.icons[a.icon]; return ic ? ic.icon : "" }
    function provIcon(p) { var k = lib.C.PROV_ICON[p], ic = k && lib.A.icons[k]; return ic ? ic.icon : "" }

    function build() {
        var out = [];
        if (packOk && lib.C.FEATURED.length)
            out.push({ id: "featured", title: t.featured, items: lib.C.FEATURED.map(function (k) {
                var x = lib.A.titles[k];
                return { kind: "still", key: k, title: ttl(x), art: x.still || x.backdrop || "", x: x };
            }) });
        var m = foyer.apps.model, apps = [], seen = {};
        for (var i = 0; i < m.count; i++) {
            var lp = m.get(i);
            if (!lp.appId || lp.appId.indexOf("io.github.mahmoudsamirebeid.foyer") === 0) continue;
            var pa = packApp(lp.appId), pic = packIcon(pa);
            seen[lp.appId] = true;
            apps.push({ kind: "app", appId: lp.appId, title: lp.title, art: pic || lp.largeIcon || lp.icon || "",
                        icon: pic || lp.icon || "", tint: lp.bgColor || "", packApp: pa });
        }
        // The pack's apps first, in its order (as the web build lists them), then the TV's others in the TV's order
        var rank = function (a) { var i = a.packApp && packOk ? lib.C.ALL.indexOf(a.packApp) : -1; return i < 0 ? 1e6 : i; };
        apps = apps.map(function (a, i) { return { a: a, k: rank(a), i: i } })
                   .sort(function (x, y) { return x.k - y.k || x.i - y.i }).map(function (x) { return x.a });
        if (apps.length) out.push({ id: "apps", title: t.apps, items: apps });
        var ins = (foyer.inputs.list || []).filter(function (x) { return x.appId && !seen[x.appId] }).map(function (x) {
            return { kind: "input", appId: x.appId, title: x.label, port: x.port, art: "", icon: "", tint: x.connected ? "#2a3550" : "#1a1f2b" };
        });
        if (ins.length) out.push({ id: "inputs", title: t.inputs, items: ins });

        var keepRow = wantRow || (rows[row] ? rows[row].id : null);
        rows = out;
        for (var r = 0; r < out.length; r++) {
            var s = shelves.itemAt(r), key = mem[out[r].id];
            if (!s || !key) continue;
            for (var j = 0; j < out[r].items.length; j++) if (keyOf(out[r].items[j]) === key) { s.currentIndex = j; break; }
        }
        var nr = 0;
        for (var q = 0; q < out.length; q++) if (out[q].id === keepRow) { nr = q; if (keepRow === wantRow) wantRow = ""; }
        go(nr, inHero);
    }

    // ---- focus ------------------------------------------------------------------------------------------------
    function go(r, toHero) {
        if (!rows.length) { row = 0; current = null; refresh(); return; }
        row = Math.max(0, Math.min(r, rows.length - 1));
        inHero = !!toHero && heroActions.length > 0;
        if (inHero) hero.forceActiveFocus();
        else if (shelves.itemAt(row)) shelves.itemAt(row).forceActiveFocus();
        refresh();
    }
    function refresh() {
        var s = shelves.itemAt(row);
        current = s ? s.current : null;
        if (current && rows[row]) { var m2 = mem; m2[rows[row].id] = keyOf(current); mem = m2; }
        var h = heroFor(current);
        heroItem = h.item;
        heroActions = h.actions;
    }
    function heroFor(c) {
        if (!c) return { item: null, actions: [] };
        if (c.kind === "still") {
            var provs = ((c.x.providersEG && c.x.providersEG.flatrate) || []).slice(0, 3);
            return { item: c, actions: provs.map(function (p, i) {
                return { label: t.watchOn + " " + p.replace(" VIP", ""), icon: provIcon(p), primary: i === 0, run: function () { home.watch(p) } };
            }) };
        }
        if (c.kind === "input") {
            // As the web build says it: consoles start their games themselves; other inputs just switch
            var port = c.port ? "HDMI " + c.port : c.title;
            var isConsole = /playstation|ps[345]|xbox|nintendo|switch|console/i.test(c.title);
            return {
                item: { kind: "input", title: c.title, icon: "", x: null, kicker: port,
                        note: isConsole ? foyer.i18n.tf("consoleHow", { port: port, name: c.title }) : foyer.i18n.tf("inputHow", { port: port }) },
                actions: [{ label: t.spotOpen + " " + c.title, icon: "", primary: true, run: function () { home.open(c) } }]
            };
        }
        var s = c.packApp && c.packApp.prov ? lib.spot(c.packApp)[0] : null;
        return {
            item: { kind: c.kind, title: c.title, icon: c.icon || "", x: s || null, note: s ? "" : (c.kind === "app" ? t.spotNothing : "") },
            actions: [{ label: t.spotOpen + " " + c.title, icon: "", primary: true, run: function () { home.open(c) } }]
        };
    }

    // ---- actions ----------------------------------------------------------------------------------------------
    function open(c) { if (c && c.appId) foyer.apps.launch(c.appId, {}); }
    function watch(p) {   // as the web app does: open the provider's app (no deep link)
        var k = lib.C.PROV_ICON[p], ids = (k && lib.WEBOS_IDS[k]) || [];
        for (var i = 0; i < ids.length; i++) if (foyer.apps.model.indexOf(ids[i]) >= 0) { foyer.apps.launch(ids[i], {}); return; }
        home.toast(p + ": " + t.notOnTVSub);
    }
    function activate(it) {
        if (!it) return;
        if (it.kind === "still") { var f = heroFor(it).actions[0]; if (f) f.run(); }
        else open(it);
    }

    // Back: from the buttons to the rows, then to the first row's first item. False when already there.
    function back() {
        if (inHero) { go(row, false); return true; }
        var s = shelves.itemAt(row);
        if (row > 0 || (s && s.currentIndex > 0)) { if (shelves.itemAt(0)) shelves.itemAt(0).currentIndex = 0; go(0, false); return true; }
        return false;
    }
    function view() { return { row: rows[row] ? rows[row].id : "", mem: mem, hero: inHero }; }
    // The saved row may not exist yet (the apps and inputs rows arrive from the TV after Home is built): it is
    // remembered and taken when it appears, unless a key was pressed first.
    property string wantRow: ""
    function restoreView(v) {
        if (!v) return;
        mem = v.mem || {};
        wantRow = v.row || "";
        build();
        var nr = -1;
        for (var i = 0; i < rows.length; i++) if (rows[i].id === v.row) nr = i;
        if (nr >= 0) { wantRow = ""; go(nr, !!v.hero); }
    }

    // One step of navigation ("up", "down", "left", "right"); the keys call it, and so does the desktop preview
    function step(dir) {
        wantRow = "";
        if (dir === "up") { if (inHero) return; if (row > 0) go(row - 1, false); else if (heroActions.length) go(row, true); }
        else if (dir === "down") { if (inHero) go(row, false); else if (row < rows.length - 1) go(row + 1, false); }
        else {
            var forward = (dir === "right") !== ar, s = inHero ? null : shelves.itemAt(row);
            if (inHero) hero.currentAction = Math.max(0, Math.min(heroActions.length - 1, hero.currentAction + (forward ? 1 : -1)));
            else if (s) s.currentIndex = Math.max(0, Math.min(s.items.length - 1, s.currentIndex + (forward ? 1 : -1)));
        }
    }
    Keys.onUpPressed: step("up")
    Keys.onDownPressed: step("down")

    // ---- layout -----------------------------------------------------------------------------------------------
    Hero {
        id: hero
        anchors.left: parent.left; anchors.leftMargin: 96
        y: 160
        width: 960; height: 504
        item: home.heroItem
        actions: home.heroActions
        onHoveredAction: if (!home.inHero) home.go(home.row, true)
    }

    Item {
        id: rowsArea
        width: parent.width
        y: 700 - (shelves.itemAt(home.row) ? shelves.itemAt(home.row).y : 0)
        Behavior on y { NumberAnimation { duration: 500; easing.type: Easing.Bezier; easing.bezierCurve: [0.2, 0, 0, 1, 1, 1] } }
        Column {
            width: parent.width
            Repeater {
                id: shelves
                model: home.rows
                Shelf {
                    title: modelData.title
                    items: modelData.items
                    opacity: index < home.row ? 0 : 1
                    Behavior on opacity { NumberAnimation { duration: 350 } }
                    onCurrentChanged: if (index === home.row) home.refresh()
                    onActivated: home.activate(item)
                    onHovered: if (home.row !== index || home.inHero) home.go(index, false)
                }
            }
        }
    }

    Text {   // the TV did not answer (or refused) the app list, and there is nothing else to show
        visible: home.rows.length === 0 && foyer.apps.state !== "loading"
        anchors.left: parent.left; anchors.leftMargin: 96
        y: 720
        text: foyer.apps.state === "refused" ? home.t.appsRefused : home.t.appsNone
        color: home.tk.color.inkDim
        font.family: home.tk.type.body
        font.pixelSize: 24
    }
}
