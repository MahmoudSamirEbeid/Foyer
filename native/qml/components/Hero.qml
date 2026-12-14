// The large block above the rows: what the focused item is. For a title, its logo (or name), year, genres,
// length and rating, its overview and where it streams; for an app, the app and, when the content pack knows
// one, a title streaming on it. Grows upward from its bottom edge, so long text never reaches the rows.
import QtQuick 2.12

FocusScope {
    id: hero
    property var item: null            // { kind, title, x (title), app (launch point), icon }
    property var actions: []           // [{ label, icon, primary, run }]
    property alias currentAction: acts.currentIndex
    property int overviewLines: 3
    property int logoMax: 190        // the tallest a logo may be; wide logos are at most 116
    signal hoveredAction()

    readonly property var tk: foyer.theme.tokens
    readonly property var t: foyer.i18n.t
    readonly property bool ar: foyer.i18n.rtl
    readonly property string displayFace: ar ? tk.type.arabic : tk.type.display
    readonly property bool italic: !ar && foyer.theme.preset === "premiere"
    readonly property var x_: item && item.x ? item.x : null
    readonly property string logoSrc: x_ ? (ar && x_.logoAr ? x_.logoAr : (x_.logo || "")) : ""

    function d(s) { return foyer.i18n.digitsOf(String(s)) }
    function titleOf(x) { return ar && x.titleAr ? x.titleAr : (x.title || x.name || "") }
    function meta(x) {
        if (!x) return [];
        var bits = [];
        if (x.year) bits.push(d(x.year));
        (x.genres || []).slice(0, 2).forEach(function (g) { bits.push(foyer.i18n.genres[g] || g) });
        if (x.dev) bits.push(x.dev);   // games: the studio
        if (x.kind === "tv" && x.seasons) bits.push(d(x.seasons) + " " + (x.seasons === 1 ? t.season : t.seasons));
        else if (x.runtime) bits.push(ar ? d(Math.floor(x.runtime / 60)) + " س " + d(x.runtime % 60) + " د" : Math.floor(x.runtime / 60) + " h " + x.runtime % 60 + " min");
        return bits;
    }
    function overview(x) { return x ? (ar && x.overviewAr ? x.overviewAr : (x.overview || "")) : "" }

    Column {
        id: col
        anchors.bottom: parent.bottom
        width: parent.width
        spacing: 0

        // kicker: "Featured", or the app's icon and "On <app>"
        Row {
            anchors.left: parent.left
            spacing: 14
            height: 34 * hero.tk.type.scale + 20
            visible: kick.text !== ""
            RoundedImage { width: 46; height: 46; radius: 12; visible: !!(hero.item && hero.item.icon); source: hero.item && hero.item.icon ? hero.item.icon : "" }
            Text {
                id: kick
                anchors.verticalCenter: parent.verticalCenter
                // an item can set its own kicker, "" for none (games)
                text: !hero.item ? "" : hero.item.kind === "still" ? hero.t.featured : hero.item.kicker !== undefined ? hero.item.kicker : hero.t.spotOn + " " + hero.item.title
                color: hero.item && hero.item.kind === "still" ? hero.tk.color.accent : hero.tk.color.ink
                font.family: hero.item && hero.item.kind === "still" ? hero.displayFace : hero.tk.type.body
                font.italic: hero.item && hero.item.kind === "still" && hero.italic
                font.pixelSize: (hero.item && hero.item.kind === "still" ? 34 : 24) * hero.tk.type.scale
            }
        }
        Item { width: 1; height: 20; visible: kick.text !== "" }

        // the title's logo, or its name set large. A dark logo (the pack marks it) is drawn white, as the web build's
        // .logo.ink does.
        Item {
            id: logoBox
            anchors.left: parent.left
            visible: hero.logoSrc !== "" && logo.status === Image.Ready
            width: 640; height: logo.wide ? Math.min(116, hero.logoMax) : hero.logoMax
            Image {
                id: logo
                anchors.fill: parent
                visible: !ink
                source: hero.logoSrc
                asynchronous: true
                fillMode: Image.PreserveAspectFit
                horizontalAlignment: hero.ar ? Image.AlignRight : Image.AlignLeft
                verticalAlignment: Image.AlignBottom
                readonly property bool wide: implicitHeight > 0 && implicitWidth / implicitHeight > 3.2
                readonly property bool ink: !!(hero.x_ && hero.x_.logoDark && !(hero.ar && hero.x_.logoAr))
                sourceSize: Qt.size(640, 190)
            }
            ShaderEffect {
                visible: logo.ink
                // the picture's painted box inside the logo's box (aligned to the start and the bottom)
                width: logo.paintedWidth; height: logo.paintedHeight
                x: hero.ar ? logoBox.width - width : 0; y: logoBox.height - height
                property variant source: logo
                fragmentShader: "
                    varying highp vec2 qt_TexCoord0;
                    uniform sampler2D source;
                    uniform lowp float qt_Opacity;
                    void main() { gl_FragColor = vec4(1.0) * (texture2D(source, qt_TexCoord0).a * qt_Opacity); }"
            }
        }
        Text {
            visible: !logoBox.visible
            anchors.left: parent.left
            width: Math.min(implicitWidth, 900)
            text: hero.x_ ? hero.titleOf(hero.x_) : hero.item ? hero.item.title : ""
            color: hero.tk.color.ink
            font.family: hero.displayFace
            font.italic: hero.italic
            font.pixelSize: 80 * hero.tk.type.scale
            wrapMode: Text.Wrap
            maximumLineCount: 2
            elide: Text.ElideRight
        }

        // year | genres | length   [TMDB 7.9]
        Item { width: 1; height: 22; visible: metaRow.visible }
        Row {
            id: metaRow
            anchors.left: parent.left
            visible: hero.x_ !== null
            spacing: 0
            Repeater {
                model: hero.meta(hero.x_)
                Row {
                    spacing: 0
                    Rectangle { visible: index > 0; width: 1; height: 26; color: "#47ffffff"; anchors.verticalCenter: parent.verticalCenter }
                    Text {
                        readonly property real startPad: index > 0 ? 18 : 0   // padding does not mirror by itself
                        leftPadding: hero.ar ? 18 : startPad; rightPadding: hero.ar ? startPad : 18
                        text: modelData
                        color: hero.tk.color.inkDim
                        font.family: hero.tk.type.body
                        font.pixelSize: 24 * hero.tk.type.scale
                    }
                }
            }
            Rectangle {
                visible: !!(hero.x_ && hero.x_.vote)
                width: vote.width + 20; height: vote.height + 6; radius: 8
                color: "transparent"; border.color: "#66ffffff"; border.width: 1
                anchors.verticalCenter: parent.verticalCenter
                Text {
                    id: vote; anchors.centerIn: parent
                    text: hero.x_ && hero.x_.vote ? "TMDB " + foyer.i18n.num(Math.round(hero.x_.vote * 10) / 10, 1) : ""
                    color: hero.tk.color.inkDim
                    font.family: hero.tk.type.body
                    font.pixelSize: 19 * hero.tk.type.scale
                }
            }
        }

        Item { width: 1; height: 18 }
        Text {
            anchors.left: parent.left
            width: Math.min(800, hero.width)
            text: hero.x_ ? hero.overview(hero.x_) : hero.item ? hero.item.note || "" : ""
            visible: text !== ""
            color: "#dbffffff"
            font.family: hero.tk.type.body
            font.pixelSize: 28 * hero.tk.type.scale
            lineHeightMode: Text.FixedHeight   // CSS line-height: 1.45 of the font size
            lineHeight: Math.round(28 * hero.tk.type.scale * 1.45)
            wrapMode: Text.Wrap
            maximumLineCount: hero.overviewLines
            elide: Text.ElideRight
            horizontalAlignment: Text.AlignLeft
        }

        Item { width: 1; height: 34; visible: acts.count > 0 }
        ListView {
            id: acts
            anchors.left: parent.left
            width: hero.width
            height: count ? 72 : 0
            orientation: ListView.Horizontal
            spacing: 18
            interactive: false
            focus: true
            keyNavigationEnabled: true
            model: hero.actions
            delegate: PillButton {
                label: modelData.label
                icon: modelData.icon || ""
                primary: !!modelData.primary
                on: ListView.isCurrentItem && hero.activeFocus
                onHovered: { acts.currentIndex = index; hero.hoveredAction() }
                onActivated: modelData.run()
            }
            Keys.onReturnPressed: if (hero.actions[currentIndex]) hero.actions[currentIndex].run()
            Keys.onEnterPressed: if (hero.actions[currentIndex]) hero.actions[currentIndex].run()
        }
    }
}
