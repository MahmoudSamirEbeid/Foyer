#include "platform/Lifecycle.h"
#include "platform/Host.h"
#include "platform/LunaBus.h"

void Lifecycle::start()
{
    // registerApp answers like a subscription: "registered" first, then one message per event.
    LunaBus::instance()->subscribe(QStringLiteral("luna://com.webos.applicationManager/registerApp"), {}, [this](bool ok, const QJsonObject &p) {
        const QVariantMap m = p.toVariantMap();
        const QString ev = m.value(QStringLiteral("event")).toString();
        Host::log(QStringLiteral("lifecycle %1 %2").arg(ok ? ev : QStringLiteral("refused"), ok ? m.value(QStringLiteral("reason")).toString() : m.value(QStringLiteral("errorText")).toString()));
        if (!ok) return;
        emit lifecycleEvent(ev, m);
        if (ev == QLatin1String("registered")) { m_registered = true; emit registeredChanged(); }
        else if (ev == QLatin1String("relaunch")) emit relaunched(m.value(QStringLiteral("parameters")).toMap());
        else if (ev == QLatin1String("close")) emit closing(m.value(QStringLiteral("reason")).toString());
    }, false);
}
