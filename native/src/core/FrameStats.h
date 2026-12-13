// Frame timing for the performance budget: counts frames between start() and stop() from the window's frameSwapped
// signal and reports frames per second, the worst frame and the frames over 33 ms. Costs nothing when not running.
#pragma once
#include <QElapsedTimer>
#include <QObject>
#include <QVariantMap>

class QQuickWindow;

class FrameStats : public QObject {
    Q_OBJECT
    Q_PROPERTY(bool running READ running NOTIFY runningChanged)
public:
    using QObject::QObject;
    void attach(QQuickWindow *w);
    bool running() const { return m_running; }
    Q_INVOKABLE void start();
    Q_INVOKABLE QVariantMap stop();   // { frames, ms, fps, worstMs, over33, over50 }

signals:
    void runningChanged();

private:
    void frame();
    QElapsedTimer m_clock;
    qint64 m_last = 0, m_begin = 0;
    int m_frames = 0, m_over33 = 0, m_over50 = 0;
    double m_worst = 0;
    bool m_running = false;
};
