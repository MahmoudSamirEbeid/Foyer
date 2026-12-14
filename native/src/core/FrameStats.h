// Frame timing for the performance budget: counts frames between start() and stop() from the window's frameSwapped
// signal and reports the worst frame and the frames over 33 ms. Costs nothing when not running.
//
// Foyer draws nothing while nothing moves, so the time between two frames is only a frame time while something is
// animating. A gap over 250 ms is counted as the scene resting ("idle"), not as a slow frame. What a still scene
// costs on a key press is measured separately: input() marks a key, and the next frame's distance from it is the
// key-to-frame time ("keyMs").
#pragma once
#include <QElapsedTimer>
#include <QMutex>
#include <QVector>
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
    // { frames, ms, worstMs, over33, over50, idle, slow: [[ms since start, frame ms], ...], keyMs: { n, median, max } }
    Q_INVOKABLE QVariantMap stop();
    Q_INVOKABLE void input();         // a key was just delivered: the next frame is its response
    Q_INVOKABLE double now() const;   // ms since start(), on the same clock, to line events up with slow frames

signals:
    void runningChanged();

private:
    void frame();
    QElapsedTimer m_clock;
    qint64 m_last = 0, m_begin = 0;
    qint64 m_inputAt = 0;
    int m_frames = 0, m_over33 = 0, m_over50 = 0, m_idle = 0;
    QVector<double> m_keyMs;
    double m_worst = 0;
    QVector<QPair<double, double>> m_slow;   // the first 60 frames over 33 ms
    mutable QMutex m_lock;                   // frameSwapped arrives on the render thread
    bool m_running = false;
};
