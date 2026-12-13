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

    Backdrop {
        id: backdrop
        anchors.fill: parent
        source: home.item ? home.item.backdrop : ""
        kenBurns: shell.motion && shell.tk.motion.profile === "full"
        mirrored: shell.rtl
    }

    Loader {
        id: home
        anchors.fill: parent
        focus: true
        source: "themes/PremiereHome.qml"
        onLoaded: {
            if (foyer.store.view.home) item.restoreView(foyer.store.view.home)
            foyer.host.mark("home")   // Home built and its view restored: the end of the cold-start measurement
        }
    }

    // Positions are anchors, not x, so that the whole screen mirrors in Arabic
    TopBar { anchors.left: parent.left; anchors.right: parent.right; anchors.leftMargin: 96; anchors.rightMargin: 96; y: 44; height: 92; opacity: home.item && home.item.deep ? 0 : 1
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
    function saveView() { if (home.item) foyer.store.setView("home", home.item.view()) }
    Connections { target: foyer.lifecycle; onClosing: shell.saveView() }
    Connections { target: Qt.application; onStateChanged: if (Qt.application.state !== Qt.ApplicationActive) shell.saveView() }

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
