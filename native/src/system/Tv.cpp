#include "system/Tv.h"
#include "platform/Host.h"
#include "platform/LunaBus.h"

#include <QJsonArray>

void Inputs::start()
{
    auto *bus = LunaBus::instance();
    if (!bus->ready()) { m_state = QStringLiteral("unavailable"); emit changed(); return; }
    bus->subscribe(QStringLiteral("luna://com.webos.service.eim/getAllInputStatus"), {}, [this](bool ok, const QJsonObject &p) {
        if (!ok) { m_state = QStringLiteral("refused"); emit changed(); return; }
        QVariantList list;
        for (const QJsonValue &v : p.value(QStringLiteral("devices")).toArray()) {
            const QJsonObject d = v.toObject();
            list << QVariantMap { { "id", d.value(QStringLiteral("id")).toString() }, { "port", d.value(QStringLiteral("port")).toVariant() },
                                  { "label", d.value(QStringLiteral("label")).toString() }, { "connected", d.value(QStringLiteral("connected")).toBool() },
                                  { "appId", d.value(QStringLiteral("appId")).toString() } };
        }
        if (list.isEmpty() && !p.contains(QStringLiteral("devices"))) return;   // an acknowledgement without data
        m_list = list;
        m_state = QStringLiteral("ready");
        emit changed();
    });
}

// Both com.webos.audio and com.webos.service.audio answered on the reference TV; the first is what the web build uses.
static const QString kAudio = QStringLiteral("luna://com.webos.audio/");

void Audio::apply(const QJsonObject &p)
{
    const QJsonObject s = p.contains(QStringLiteral("volumeStatus")) ? p.value(QStringLiteral("volumeStatus")).toObject() : p;
    if (!s.contains(QStringLiteral("volume"))) return;
    m_volume = s.value(QStringLiteral("volume")).toInt();
    m_muted = s.contains(QStringLiteral("muteStatus")) ? s.value(QStringLiteral("muteStatus")).toBool() : s.value(QStringLiteral("muted")).toBool();
    m_known = true;
    emit changed();
}

void Audio::start()
{
    if (!LunaBus::instance()->ready()) return;
    LunaBus::instance()->subscribe(kAudio + QStringLiteral("getVolume"), {}, [this](bool ok, const QJsonObject &p) { if (ok) apply(p); });
}

void Audio::setVolume(int v)
{
    v = qBound(0, v, 100);
    LunaBus::instance()->call(kAudio + QStringLiteral("setVolume"), { { "volume", v } }, [this](bool ok, const QJsonObject &) {
        if (!ok) emit refused(QStringLiteral("volume"));
    }, 3000);
}

void Audio::setMuted(bool m)
{
    LunaBus::instance()->call(kAudio + QStringLiteral("setMuted"), { { "muted", m } }, [this](bool ok, const QJsonObject &) {
        if (!ok) emit refused(QStringLiteral("mute"));
    }, 3000);
}

void Power::start()
{
    if (!LunaBus::instance()->ready()) return;
    LunaBus::instance()->subscribe(QStringLiteral("luna://com.webos.service.tvpower/power/getPowerState"), {}, [this](bool ok, const QJsonObject &p) {
        if (!ok || !p.contains(QStringLiteral("state"))) return;
        m_state = p.value(QStringLiteral("state")).toString();
        Host::log(QStringLiteral("power ") + m_state + QLatin1Char(' ') + p.value(QStringLiteral("processing")).toString());
        emit changed();
    });
}

void TvSettings::get(const QString &category, const QStringList &keys)
{
    LunaBus::instance()->call(QStringLiteral("luna://com.webos.settingsservice/getSystemSettings"),
                              { { "category", category }, { "keys", QJsonArray::fromStringList(keys) } },
                              [this, category](bool ok, const QJsonObject &p) {
        emit read(category, p.value(QStringLiteral("settings")).toObject().toVariantMap(), ok);
    }, 3000);
}
