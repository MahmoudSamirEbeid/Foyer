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

    Shell {
        anchors.fill: parent
        focus: true
        backKey: WebOS.Key_webOS_Back
    }
}
