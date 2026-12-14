#include "system/ScreenSaver.h"
#include "platform/Host.h"
#include "platform/LunaBus.h"
#include <QEvent>
#include <QGuiApplication>
#include <QJsonObject>

static const QString kPower = QStringLiteral("luna://com.webos.service.tvpower/power/");

ScreenSaver::ScreenSaver(QObject *parent) : QObject(parent)
{
    m_lastInput.start();   // a launch counts as use
}

void ScreenSaver::setHold(bool h)
{
    if (h == m_hold) return;
    m_hold = h;
    emit changed();
}

void ScreenSaver::start(const QString &appId)
{
    if (!LunaBus::instance()->ready()) { m_state = QStringLiteral("unavailable"); emit changed(); return; }
    m_client = appId;
    m_state = QStringLiteral("subscribing");
    emit changed();
    LunaBus::instance()->subscribe(kPower + QStringLiteral("registerScreenSaverRequest"), { { "clientName", m_client } },
                                   [this](bool ok, const QJsonObject &p) {
        if (!ok) {
            Host::log(QStringLiteral("screensaver: subscription refused: ") + p.value(QStringLiteral("errorText")).toString());
            m_state = QStringLiteral("refused");
            emit changed();
            return;
        }
        if (m_state != QLatin1String("ready")) { m_state = QStringLiteral("ready"); emit changed(); }
        if (p.contains(QStringLiteral("timestamp"))) answer(p.value(QStringLiteral("timestamp")));
    });
}

void ScreenSaver::answer(const QJsonValue &timestamp)
{
    const bool active = QGuiApplication::applicationState() == Qt::ApplicationActive;
    const double idle = idleMs();
    const bool held = m_hold && active && idle < kMaxHoldMinutes * 60000.0;
    ++m_requests;
    // ack:false holds the TV's screensaver back; ack:true lets it start. The timestamp goes back unchanged.
    const QJsonObject reply { { "clientName", m_client }, { "ack", !held }, { "timestamp", timestamp } };
    LunaBus::instance()->call(kPower + QStringLiteral("responseScreenSaverRequest"), reply, [held](bool ok, const QJsonObject &p) {
        if (!ok) Host::log(QStringLiteral("screensaver: answer refused (%1): ").arg(held ? QStringLiteral("hold") : QStringLiteral("let through"))
                           + p.value(QStringLiteral("errorText")).toString());
    }, 2500);
    Host::log(QStringLiteral("screensaver: request %1, %2 (hold wanted %3, active %4, idle %5 s)")
                  .arg(m_requests).arg(held ? QStringLiteral("held back") : QStringLiteral("let through"))
                  .arg(m_hold).arg(active).arg(idle / 1000.0, 0, 'f', 0));
    emit changed();
    emit requested(held);
}

bool ScreenSaver::eventFilter(QObject *watched, QEvent *event)
{
    // Only events addressed to a window: each press reaches the window once, before Qt passes it to items
    if (!watched->isWindowType()) return false;
    switch (event->type()) {
    case QEvent::KeyPress: case QEvent::MouseMove: case QEvent::MouseButtonPress: case QEvent::Wheel: case QEvent::TouchBegin: {
        const bool quiet = m_lastInput.elapsed() > 1000;
        m_lastInput.restart();
        if (quiet) emit activity(event->type() == QEvent::KeyPress);
        break;
    }
    default: break;
    }
    return false;
}
