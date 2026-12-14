// Stand-in for the C++ `foyer` object in the desktop preview (native/tools/preview.mjs). It serves the same
// properties and calls from data generated at preview time (mock.js): the real theme files, strings, fonts and,
// if given, a content pack. It never talks to a TV: launches are only logged.
import QtQuick 2.12
import "mock.js" as Mock

QtObject {
    id: root
    property string lang: Mock.config.lang
    property string digits: Mock.config.digits
    property string preset: Mock.config.theme

    property QtObject host: QtObject {
        property string appId: "io.github.mahmoudsamirebeid.foyernative"
        property bool onTv: false
        property bool dev: false
        property var launchParams: ({})
        function note(s) { console.log("note: " + s) }
        function sendKey(k) {}
        function mark(name) { console.log("mark: " + name) }
        function quit(why) { console.log("quit: " + why) }
    }
    property QtObject frames: QtObject { property bool running: false; function start() {} function stop() { return {} } function now() { return 0 } function input() {} }
    property QtObject probe: QtObject { function run(files, ms) { console.log("probe " + files) } function injectKey(code) { console.log("inject " + code) } function call(u, j) { console.log("call " + u) } }
    // The TV's screensaver question never comes on the desktop; Ambient Mode starts after the theme's idle minutes,
    // or with the dev step "ambient".
    property QtObject homeHelper: QtObject { function running() { return "" } function observe(s) { return false } function stop() {} function pressLater(c, d) { return false } }
    property QtObject homeSetting: QtObject { property bool on: false; property string status: "off"; function turnOn(h, p) { on = true; status = "on" } function turnOff(why) { on = false; status = "off" } }
    property QtObject launcherTest: QtObject { function read(t) {} function begin(t) {} function noop() {} function apply(s) {} function restore() {} function journal() { return "" } function forgetJournalFile() {} }
    property QtObject screenSaver: QtObject {
        property bool hold: false
        property string state: "unavailable"
        property int requests: 0
        property double since: Date.now()
        signal requested(bool held)
        signal activity(bool key)
        function idleMs() { return Date.now() - since }
    }
    property QtObject lifecycle: QtObject { signal closing(string reason); signal relaunched(var params) }
    property QtObject store: QtObject {
        property var settings: ({ motion: Mock.config.motion, theme: root.preset, lang: root.lang, digits: root.digits })
        property var view: ({})
        function get(k, d) { return settings[k] !== undefined ? settings[k] : d }
        function set(k, v) { var s = settings; s[k] = v; settings = s }
        function setView(k, v) { var o = view; o[k] = v; view = o; console.log("view saved: " + JSON.stringify(v)) }
    }
    property QtObject theme: QtObject {
        property string preset: root.preset
        property string id: root.preset
        property var tokens: Mock.themes[root.preset].tokens
        property var ambient: Mock.themes[root.preset].ambient || ({})
        property var current: Mock.themes[root.preset]
        function select(p) { console.log("theme " + p) }
        signal changed()
    }
    property QtObject i18n: QtObject {
        property string lang: root.lang
        property string digits: root.digits
        property bool rtl: lang === "ar"
        property var t: { var o = {}, i = rtl ? 1 : 0; for (var k in Mock.strings.strings) o[k] = Mock.strings.strings[k][i]; return o; }
        property var genres: { var o = {}; for (var k in Mock.strings.genres) o[k] = rtl ? Mock.strings.genres[k] : k; return o; }
        signal changed()
        function digitsOf(s) {
            s = String(s);
            if (rtl && digits !== "latn") return s.replace(/[0-9]/g, function (d) { return "٠١٢٣٤٥٦٧٨٩".charAt(+d) });
            return s.replace(/[٠-٩]/g, function (d) { return String("٠١٢٣٤٥٦٧٨٩".indexOf(d)) });
        }
        function num(n, dec) { return digitsOf(Number(n).toFixed(dec || 0)) }
        function date(d, f) { return digitsOf(d.toLocaleString(Qt.locale(rtl ? "ar_EG" : "en_GB"), f)) }
        function tf(k, vars) { return String(t[k]).replace(/\{(\w+)\}/g, function (m, n) { return vars[n] !== undefined ? vars[n] : m }) }
    }
    property QtObject clock: QtObject {
        property var now: new Date(Mock.config.now)
        property string daypart: "night"
        property string hijri: root.lang === "ar" ? Mock.config.hijri[1] : Mock.config.hijri[0]
        property bool hijriAvailable: true
    }
    property QtObject pack: QtObject {
        property bool loaded: Mock.pack !== null
        property string error: ""
        property var data: Mock.pack
        property string baseUrl: Mock.packUrl
    }
    property QtObject apps: QtObject {
        property string state: "ready"
        property string foreground: ""
        signal launched(string appId, bool ok, string error)
        function launch(id, p) { console.log("launch " + id) }
        function checkLauncherRoles(recover) { console.log("launcher roles unavailable in preview") }
        property QtObject model: QtObject {
            property var rows: Mock.apps.map(function (r) { var m = Object.assign({}, r); m.appId = r.id; return m })   // as AppsModel::normalised
            property int count: rows.length
            function get(i) { return rows[i] }
            function indexOf(id) { for (var i = 0; i < rows.length; i++) if (rows[i].appId === id) return i; return -1 }
            signal modelReset()
            signal rowsInserted()
            signal rowsRemoved()
            signal dataChanged()
        }
    }
    property QtObject inputs: QtObject {
        property var list: Mock.inputs
        property string state: "ready"
        signal changed()
    }
}
