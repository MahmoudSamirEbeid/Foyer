#include "core/FrameStats.h"

#include <QQuickWindow>

void FrameStats::attach(QQuickWindow *w)
{
    m_clock.start();
    connect(w, &QQuickWindow::frameSwapped, this, &FrameStats::frame, Qt::DirectConnection);
}

void FrameStats::start()
{
    m_frames = m_over33 = m_over50 = 0;
    m_worst = 0;
    m_begin = m_last = m_clock.nsecsElapsed();
    m_running = true;
    emit runningChanged();
}

void FrameStats::frame()
{
    if (!m_running) return;
    const qint64 now = m_clock.nsecsElapsed();
    const double ms = double(now - m_last) / 1e6;
    m_last = now;
    ++m_frames;
    if (ms > m_worst) m_worst = ms;
    if (ms > 33.4) ++m_over33;
    if (ms > 50) ++m_over50;
}

QVariantMap FrameStats::stop()
{
    m_running = false;
    emit runningChanged();
    const double ms = double(m_last - m_begin) / 1e6;
    return { { "frames", m_frames }, { "ms", qRound(ms) }, { "fps", ms > 0 ? qRound(m_frames * 10000.0 / ms) / 10.0 : 0 },
             { "worstMs", qRound(m_worst * 10) / 10.0 }, { "over33", m_over33 }, { "over50", m_over50 } };
}
