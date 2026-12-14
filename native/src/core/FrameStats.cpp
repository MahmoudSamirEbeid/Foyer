#include "core/FrameStats.h"

#include <QQuickWindow>

#include <algorithm>

void FrameStats::attach(QQuickWindow *w)
{
    m_clock.start();
    connect(w, &QQuickWindow::frameSwapped, this, &FrameStats::frame, Qt::DirectConnection);
}

double FrameStats::now() const
{
    QMutexLocker l(&m_lock);
    return double(m_clock.nsecsElapsed() - m_begin) / 1e6;
}

void FrameStats::start()
{
    QMutexLocker l(&m_lock);
    m_slow.clear();
    m_keyMs.clear();
    m_inputAt = 0;
    m_frames = m_over33 = m_over50 = m_idle = 0;
    m_worst = 0;
    m_begin = m_last = m_clock.nsecsElapsed();
    m_running = true;
    l.unlock();
    emit runningChanged();
}

void FrameStats::input()
{
    QMutexLocker l(&m_lock);
    if (m_running && !m_inputAt) m_inputAt = m_clock.nsecsElapsed();
}

void FrameStats::frame()
{
    QMutexLocker l(&m_lock);
    if (!m_running) return;
    const qint64 now = m_clock.nsecsElapsed();
    const double ms = double(now - m_last) / 1e6;
    m_last = now;
    ++m_frames;
    if (m_inputAt) { m_keyMs.append(double(now - m_inputAt) / 1e6); m_inputAt = 0; }
    if (ms > 250) { ++m_idle; return; }
    if (ms > m_worst) m_worst = ms;
    if (ms > 33.4) { ++m_over33; if (m_slow.size() < 60) m_slow.append({ qRound(double(now - m_begin) / 1e5) / 10.0, qRound(ms * 10) / 10.0 }); }
    if (ms > 50) ++m_over50;
}

QVariantMap FrameStats::stop()
{
    QMutexLocker l(&m_lock);
    m_running = false;
    const double ms = double(m_last - m_begin) / 1e6;
    QVariantList slow;
    for (const auto &s : m_slow) slow << QVariant(QVariantList { s.first, s.second });
    QVector<double> k = m_keyMs;
    std::sort(k.begin(), k.end());
    const QVariantMap keys { { "n", k.size() }, { "median", k.isEmpty() ? 0 : qRound(k.at(k.size() / 2) * 10) / 10.0 },
                             { "max", k.isEmpty() ? 0 : qRound(k.last() * 10) / 10.0 } };
    const QVariantMap r { { "frames", m_frames }, { "ms", qRound(ms) }, { "worstMs", qRound(m_worst * 10) / 10.0 },
                          { "over33", m_over33 }, { "over50", m_over50 }, { "idle", m_idle }, { "slow", slow }, { "keyMs", keys } };
    l.unlock();
    emit runningChanged();
    return r;
}
