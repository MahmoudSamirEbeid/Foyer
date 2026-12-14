// Desktop preview of the native interface (native/tools/preview.mjs runs it with Qt 5.12's qmlscene, the same
// QML engine as the TV). It loads the fonts, shows Shell with the stand-in services, plays the steps from mock.js
// and saves a PNG after each "shot". The window is invisible and never takes focus or clicks.
import QtQuick 2.12
import QtQuick.Window 2.12
import "mock.js" as Mock

Window {
    id: win
    width: 1920; height: 1080
    // On screen (Windows does not draw a window placed off-screen), but invisible, under every other window, and
    // unable to take focus or clicks: screenshots are rendered offscreen by grabToImage.
    x: 0; y: 0
    opacity: 0
    flags: Qt.Tool | Qt.FramelessWindowHint | Qt.WindowDoesNotAcceptFocus | Qt.WindowTransparentForInput | Qt.WindowStaysOnBottomHint
    visible: true
    color: "#000000"

    MockFoyer { id: foyer }

    Repeater { model: Mock.fonts; Item { FontLoader { source: modelData } } }

    Shell { id: shell; width: 1920; height: 1080; focus: true }

    property int stepIndex: 0
    Timer { id: next; interval: 10; onTriggered: win.run() }
    function run() {
        if (stepIndex >= Mock.config.steps.length) { console.log("preview done"); Qt.quit(); return; }
        var s = Mock.config.steps[stepIndex++];
        if (s.wait) { next.interval = s.wait; next.start(); return; }
        if (s.go === "ambient") shell.enterAmbient("preview");
        else if (s.go && shell.ambient) { if (s.go === "left" || s.go === "right") shell.ambientStep(s.go === "right" ? 1 : -1); else shell.leaveAmbient("key"); }
        else if (s.go) shell.homeItem.step(s.go);
        if (s.shot) {
            var ok = shell.grabToImage(function (r) { r.saveToFile(Mock.config.out + "/" + s.shot); console.log("shot " + s.shot); next.interval = 10; next.start(); }, Qt.size(1920, 1080));
            if (!ok) { console.log("shot failed: " + s.shot + " (" + win.width + "x" + win.height + ", shell " + shell.width + "x" + shell.height + ")"); next.interval = 10; next.start(); }
            return;
        }
        next.interval = 10; next.start();
    }
    Component.onCompleted: { next.interval = Mock.config.startMs; next.start(); }
    Timer { interval: 60000; running: true; onTriggered: { console.log("preview timed out"); Qt.quit(); } }
}
