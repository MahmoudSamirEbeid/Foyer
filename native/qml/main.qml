// The TV window. Everything Foyer draws is in Shell.qml, which also runs in the desktop preview (native/dev).
import QtQuick 2.12
import Eos.Window 0.1
import WebOS.Global 1.0

WebOSWindow {
    id: win
    width: 1920; height: 1080
    visible: true
    color: "#000000"
    appId: foyer.host.appId
    windowType: "_WEBOS_WINDOW_TYPE_CARD"

    // The remote keys Foyer handles itself while this window is in front (Stage 1, docs/native/home-replacement.md):
    // Back goes up a level inside Foyer, and Home brings Foyer's Home to the top instead of opening LG's. These are
    // properties of Foyer's own window and end with it; outside Foyer the TV's keys behave as before. Three quick Home
    // presses open LG's Home, and five Backs close Foyer. The map takes one key at a time (a whole map is refused).
    Component.onCompleted: {
        var want = { "_WEBOS_ACCESS_POLICY_KEYS_BACK": "true", "_WEBOS_ACCESS_POLICY_KEYS_HOME": "true", "_WEBOS_ACCESS_POLICY_RIBBON": "false" };
        for (var k in want) {
            try { windowProperties[k] = want[k]; } catch (e) { foyer.host.note("window property " + k + " refused: " + e); }
        }
        foyer.host.note("window keys back=" + windowProperties["_WEBOS_ACCESS_POLICY_KEYS_BACK"] + " home=" + windowProperties["_WEBOS_ACCESS_POLICY_KEYS_HOME"]
                        + " ribbon=" + windowProperties["_WEBOS_ACCESS_POLICY_RIBBON"]);
    }

    Shell {
        anchors.fill: parent
        focus: true
        backKey: WebOS.Key_webOS_Back
    }
}
