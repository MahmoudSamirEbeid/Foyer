// A titled row of cards that scrolls sideways under focus.
import QtQuick 2.12

FocusScope {
    id: shelf
    property string title
    property var items: []
    property alias currentIndex: list.currentIndex
    property bool hot: activeFocus
    signal activated(var item, int index)
    signal hovered(int index)

    readonly property var tk: foyer.theme.tokens
    readonly property real cardHeight: items.length ? (items[0].kind === "still" ? 216 : items[0].kind === "cover" ? 300 : 150) : 150
    readonly property var current: items[list.currentIndex] || null
    width: parent ? parent.width : 1920
    height: header.height + 16 + cardHeight + 54

    Text {
        id: header
        anchors.left: parent.left; anchors.leftMargin: 96
        width: parent.width - 192
        text: shelf.title
        color: shelf.hot ? shelf.tk.color.ink : shelf.tk.color.inkDim
        font.family: shelf.tk.type.body
        font.weight: Font.Medium
        font.pixelSize: 24 * shelf.tk.type.scale
        Behavior on color { ColorAnimation { duration: 200 } }
    }

    ListView {
        id: list
        y: header.height + 16
        width: parent.width
        height: shelf.cardHeight
        orientation: ListView.Horizontal
        spacing: 28
        leftMargin: 96; rightMargin: 96
        focus: true
        clip: false
        model: shelf.items
        cacheBuffer: 400
        boundsBehavior: Flickable.StopAtBounds
        keyNavigationEnabled: true
        highlightRangeMode: ListView.ApplyRange
        preferredHighlightBegin: 96
        preferredHighlightEnd: width - 96 - 150
        highlightMoveDuration: 450
        highlightMoveVelocity: -1
        delegate: Card {
            item: modelData
            on: ListView.isCurrentItem && shelf.activeFocus
            hot: shelf.hot
            onHovered: { list.currentIndex = index; shelf.hovered(index) }
            onActivated: shelf.activated(modelData, index)
        }
        Keys.onReturnPressed: shelf.activated(shelf.current, currentIndex)
        Keys.onEnterPressed: shelf.activated(shelf.current, currentIndex)
    }
}
