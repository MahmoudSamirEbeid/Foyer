// What every theme's Home reads, worked out once: the content pack (when one is installed), the TV's apps and
// inputs as the TV reports them, and the prayer times. Nothing is invented: without a pack there are no titles,
// games or photographs, and an app the pack does not know is shown with what the TV says about it.
// `changed` fires (at most every 120 ms) when the TV's apps or inputs or the language change.
import QtQuick 2.12
import "../lib/foyer.js" as Lib

Item {
    id: data
    visible: false
    readonly property var lib: Lib.FoyerLib
    readonly property var t: foyer.i18n.t
    readonly property bool ar: foyer.i18n.rtl
    // The pack is taken in as this object is made, before the Home that uses it builds its rows
    readonly property bool packOk: usePack()
    function usePack() {
        if (!foyer.pack.loaded) return false;
        try { lib.usePack(foyer.pack.data, foyer.pack.baseUrl); return true; }
        catch (e) { foyer.host.note("content pack not used: " + e); return false; }
    }
    signal changed()
    Timer { id: debounce; interval: 120; onTriggered: data.changed() }
    Connections {
        target: foyer.apps.model
        onModelReset: debounce.restart()
        onRowsInserted: debounce.restart()
        onRowsRemoved: debounce.restart()
        onDataChanged: debounce.restart()
    }
    Connections { target: foyer.inputs; onChanged: debounce.restart() }
    Connections { target: foyer.i18n; onChanged: debounce.restart() }

    function ttl(x) { return ar && x.titleAr ? x.titleAr : (x.title || x.name || "") }
    function keyOf(it) { return it ? (it.key || it.appId || "") : "" }

    // ---- the pack ---------------------------------------------------------------------------------------------
    // the pack's entry for an installed app, matched through the web app's table of webOS app ids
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
    function titles() {
        if (!packOk) return [];
        return lib.C.FEATURED.map(function (k) { var x = lib.A.titles[k]; return { kind: "still", key: k, title: ttl(x), art: x.still || x.backdrop || "", x: x }; });
    }
    function games() {
        if (!packOk) return [];
        return lib.C.GAMES.map(function (k) { var g = lib.A.games[k]; return { kind: "game", key: k, title: g.name, art: g.tile || g.cover || "", g: g }; });
    }
    // what is known to stream on an app (the pack's spotlight), as title items
    function spotFor(item) {
        var pa = item && item.packApp;
        if (!pa || !pa.prov) return [];
        return lib.spot(pa).map(function (x) { return { kind: "still", key: x.key, title: ttl(x), art: x.still || x.backdrop || "", x: x }; });
    }
    // the photograph for a part of the day: { full, title, credit, licence }, or null without a pack
    function photo(part) {
        if (!packOk) return null;
        var k = (lib.C.PHOTOS[part] || [])[0] || Object.keys(lib.A.photos)[0];
        return k ? lib.A.photos[k] : null;
    }
    function photoNamed(key) { return packOk && lib.A.photos[key] ? lib.A.photos[key] : null }
    // Ambient Mode's pictures for the theme's ambient source, as the web build picks them: Premiere's featured
    // titles, Arena's games, Diwan's Egyptian photographs, otherwise the photographs of this part of the day first.
    // [{ src, caption, x }], where x is the title or game (for its logo) and null for a photograph.
    function ambient(source, preset) {
        if (!packOk) return [];
        var has = function (i) { return i.src !== "" };
        if (source === "featured-titles") return lib.C.FEATURED.map(function (k) {
            var x = lib.A.titles[k]; return { src: x.backdrop || x.still || "", caption: ttl(x), x: x };
        }).filter(has);
        if (source === "game-heroes") return lib.C.GAMES.map(function (k) {
            var g = lib.A.games[k]; return { src: g.hero || g.cover || "", caption: g.name, x: g };
        }).filter(has);
        var mine = preset === "diwan" ? ["felucca", "luxor", "cairodawn", "zamalek", "siwa", "sinai", "deltanight", "cairospace"].filter(function (k) { return lib.A.photos[k] }) : [];
        var first = mine.length ? mine : (lib.C.PHOTOS[foyer.clock.daypart] || []);
        var keys = first.concat(mine.length ? [] : Object.keys(lib.A.photos).filter(function (k) { return first.indexOf(k) < 0 }));
        return keys.filter(function (k) { return lib.A.photos[k] }).map(function (k) {
            var p = lib.A.photos[k];
            return { src: p.full || "", caption: [p.title, p.credit, p.licence].filter(function (s) { return !!s }).join(" · "), x: null };
        }).filter(has);
    }

    // ---- the TV -----------------------------------------------------------------------------------------------
    // The installed apps: the pack's apps first, in its order (as the web build lists them), then the TV's others in
    // the TV's order. Foyer itself is left out.
    function apps() {
        var m = foyer.apps.model, out = [];
        for (var i = 0; i < m.count; i++) {
            var lp = m.get(i);
            if (!lp.appId || lp.appId.indexOf("io.github.mahmoudsamirebeid.foyer") === 0) continue;
            var pa = packApp(lp.appId), pic = packIcon(pa);
            out.push({ kind: "app", appId: lp.appId, title: lp.title, art: pic || lp.largeIcon || lp.icon || "",
                       icon: pic || lp.icon || "", tint: lp.bgColor || "", packApp: pa });
        }
        var rank = function (a) { var r = a.packApp && packOk ? lib.C.ALL.indexOf(a.packApp) : -1; return r < 0 ? 1e6 : r; };
        return out.map(function (a, i) { return { a: a, k: rank(a), i: i } })
                  .sort(function (x, y) { return x.k - y.k || x.i - y.i }).map(function (x) { return x.a });
    }
    // The TV's inputs that are not already listed as apps
    function inputs(appsList) {
        var seen = {};
        (appsList || []).forEach(function (a) { seen[a.appId] = true });
        return (foyer.inputs.list || []).filter(function (x) { return x.appId && !seen[x.appId] }).map(function (x) {
            return { kind: "input", appId: x.appId, title: x.label, port: x.port, art: "", icon: "", tint: x.connected ? "#2a3550" : "#1a1f2b" };
        });
    }
    readonly property var consoleRe: /playstation|ps[345]|xbox|nintendo|switch|console/i
    // The input a games console is on, as the TV names it (the PS5 on this TV), or null
    function consoleInput() {
        var l = foyer.inputs.list || [];
        for (var i = 0; i < l.length; i++) if (l[i].appId && consoleRe.test(l[i].label || "")) return l[i];
        return null;
    }
    function portText(x) { return x && x.port ? "HDMI " + x.port : (x ? x.label || x.title || "" : "") }
    // What OK on an input does, in the web build's words
    function inputNote(x) {
        var port = portText(x), name = x.label || x.title || "";
        return consoleRe.test(name) ? foyer.i18n.tf("consoleHow", { port: port, name: name }) : foyer.i18n.tf("inputHow", { port: port });
    }

    // ---- prayer times (computed on the TV, Cairo by default, as the web build) --------------------------------
    readonly property var place: {
        var p = foyer.store.settings.place;
        return p && typeof p.lat === "number" && typeof p.lon === "number" ? p : lib.CAIRO;
    }
    function nextPrayer(now) { return lib.nextPrayer(now, t.prayers || [], place) }
    function inMins(m) {
        var d = function (n) { return foyer.i18n.digitsOf(String(n)) };
        if (m <= 0) return t.now;
        return ar ? t["in"] + " " + (m >= 60 ? d(Math.floor(m / 60)) + " س " : "") + d(m % 60) + " د"
                  : t["in"] + " " + (m >= 60 ? Math.floor(m / 60) + " h " : "") + (m % 60) + " min";
    }
    // "9:41" and "pm" (or "٩:٤١" and "م"), for setting the day period smaller
    function timeParts(d) {
        var full = foyer.i18n.date(d, "h:mm AP"), i = full.lastIndexOf(" ");
        return { hm: full.slice(0, i), dp: ar ? full.slice(i + 1) : full.slice(i + 1).toLowerCase() };
    }
}
