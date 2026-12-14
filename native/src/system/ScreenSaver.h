// The TV's screensaver while Foyer is on screen (docs/native/home-replacement.md, Stage 2). Before it starts its
// screensaver, the TV asks every client subscribed to registerScreenSaverRequest. Foyer answers "not now" only when
// all of these hold: Ambient Mode is wanted (QML sets `hold`), Foyer is the active window, and the remote was used in
// Foyer within the last two hours. Foyer then shows its own Ambient Mode. In every other case, and whenever Foyer does
// not answer in time (about 3 s), the TV's screensaver starts as usual. The subscription ends with the process.
//
// It also notes when Foyer was last used (a key, a pointer move or a click in Foyer's window), for Ambient Mode.
#pragma once
#include <QElapsedTimer>
#include <QJsonValue>
#include <QObject>

class ScreenSaver : public QObject {
    Q_OBJECT
    Q_PROPERTY(bool hold READ hold WRITE setHold NOTIFY changed)
    Q_PROPERTY(QString state READ state NOTIFY changed)   // off | subscribing | ready | refused | unavailable
    Q_PROPERTY(int requests READ requests NOTIFY changed)   // how many times the TV asked in this run
public:
    explicit ScreenSaver(QObject *parent = nullptr);
    void start(const QString &appId);
    bool hold() const { return m_hold; }
    void setHold(bool h);
    QString state() const { return m_state; }
    int requests() const { return m_requests; }
    // Milliseconds since Foyer was last used
    Q_INVOKABLE double idleMs() const { return double(m_lastInput.elapsed()); }
    // Foyer never holds the TV's screensaver back after this long without the remote: the TV's own screensaver and
    // energy settings then apply again.
    static constexpr int kMaxHoldMinutes = 120;

signals:
    void changed();
    // The TV was about to start its screensaver. held: Foyer answered "not now" (and shows Ambient Mode).
    void requested(bool held);
    // The first input after at least a second without any. key: a key press (QML lets the focused item handle
    // keys; a pointer move or click wakes Ambient Mode through this signal).
    void activity(bool key);

protected:
    bool eventFilter(QObject *watched, QEvent *event) override;

private:
    void answer(const QJsonValue &timestamp);
    QString m_client, m_state = QStringLiteral("off");
    bool m_hold = false;
    int m_requests = 0;
    QElapsedTimer m_lastInput;
};
