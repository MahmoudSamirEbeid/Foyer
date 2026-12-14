#include "system/HomeSetting.h"
#include "platform/Host.h"
#include "platform/LunaBus.h"

#include <QDateTime>
#include <QFile>
#include <QJsonArray>
#include <QJsonDocument>
#include <QSaveFile>
#include <QTimer>

namespace {
const QString kSettings = QStringLiteral("luna://com.webos.settingsservice/");
const QString kActivity = QStringLiteral("luna://com.palm.activitymanager/");
const int kGuardStarts = 3;
QString text(const QJsonObject &o) { return QString::fromUtf8(QJsonDocument(o).toJson(QJsonDocument::Compact)); }
}

HomeSetting::HomeSetting(const QString &dataDir, const QString &appId, QObject *parent)
    : QObject(parent), m_file(dataDir + QStringLiteral("/home-setting.json")),
      m_countFile(dataDir + QStringLiteral("/starts-without-frame")), m_appId(appId)
{
    load();
    m_status = m_on ? QStringLiteral("on") : QStringLiteral("off");
}

void HomeSetting::load()
{
    QFile f(m_file);
    if (!f.open(QIODevice::ReadOnly)) return;
    const QJsonObject o = QJsonDocument::fromJson(f.readAll()).object();
    m_on = o.value(QStringLiteral("on")).toBool();
    m_haveOriginal = o.value(QStringLiteral("original")).isObject();
    m_original = o.value(QStringLiteral("original")).toObject();
}

void HomeSetting::save()
{
    QJsonObject o { { "on", m_on },
                    { "written", QDateTime::currentDateTime().toString(Qt::ISODate) } };
    if (m_haveOriginal) o.insert(QStringLiteral("original"), m_original);
    QSaveFile f(m_file);
    if (!f.open(QIODevice::WriteOnly) || f.write(QJsonDocument(o).toJson(QJsonDocument::Compact)) < 0 || !f.commit())
        Host::log(QStringLiteral("home setting: could NOT save ") + m_file);
}

void HomeSetting::setStatus(const QString &s)
{
    m_status = s;
    emit changed();
}

void HomeSetting::readRecord(const Apps &done)
{
    LunaBus::instance()->call(kSettings + QStringLiteral("getSystemSettings"),
                              QJsonObject { { "category", "general" }, { "keys", QJsonArray { "defaultApps" } } },
                              [done](bool ok, const QJsonObject &r) {
        const QJsonValue v = r.value(QStringLiteral("settings")).toObject().value(QStringLiteral("defaultApps"));
        done(ok && (v.isObject() || v.isUndefined() || v.isNull()), v.toObject());
    }, 8000);
}

void HomeSetting::writeRecord(const QJsonObject &apps, const std::function<void(bool)> &done)
{
    LunaBus::instance()->call(kSettings + QStringLiteral("setSystemSettings"),
                              QJsonObject { { "category", "general" }, { "settings", QJsonObject { { "defaultApps", apps } } } },
                              [done](bool ok, const QJsonObject &r) { done(ok && r.value(QStringLiteral("returnValue")).toBool(true)); }, 8000);
}

void HomeSetting::atStart(const QVariantMap &p)
{
    if (!m_on) { request(p); return; }
    int count = 0;
    { QFile f(m_countFile); if (f.open(QIODevice::ReadOnly)) count = f.readAll().trimmed().toInt(); }
    { QSaveFile f(m_countFile); if (f.open(QIODevice::WriteOnly)) { f.write(QByteArray::number(count + 1)); f.commit(); } }
    if (m_on && count >= kGuardStarts) {
        Host::log(QStringLiteral("home setting: %1 starts in a row without a first frame; giving the Home key back to LG Home").arg(count));
        turnOff(QStringLiteral("%1 starts without a first frame").arg(count));
        return;
    }
    request(p);
}

void HomeSetting::firstFrame()
{
    if (!m_on) return;
    QSaveFile f(m_countFile);
    if (f.open(QIODevice::WriteOnly)) { f.write("0"); f.commit(); }
}

void HomeSetting::request(const QVariantMap &p)
{
    const QString ask = p.value(QStringLiteral("foyerHome")).toString();
    // An inactive trial may still have an old snapshot. Leave Stage 5 recovery to its own journal.
    if (p.contains(QStringLiteral("restore5")) && !m_on && ask != QLatin1String("off")) return;
    if (ask == QLatin1String("off") || p.contains(QStringLiteral("restore5"))) { turnOff(ask == QLatin1String("off") ? QStringLiteral("asked") : QStringLiteral("restore5")); return; }
}

void HomeSetting::turnOff(const QString &why)
{
    if (m_on && m_haveOriginal) { restoreAttempt(1, why); return; }
    // Never turned on here: only make sure the record does not name Foyer
    readRecord([this, why](bool ok, const QJsonObject &apps) {
        if (!ok) { Host::log(QStringLiteral("home setting: TV did not answer; off NOT VERIFIED")); return; }
        if (apps.value(QStringLiteral("home")).toString() == m_appId) {
            m_original = apps;
            m_original.remove(QStringLiteral("home"));
            m_haveOriginal = true;
            restoreAttempt(1, why);
            return;
        }
        if (apps.value(QStringLiteral("home")).isNull()) {
            Host::log(QStringLiteral("home setting: off (%1) verified after read; home is null").arg(why));
        }
        cancelLease();
        m_on = false;
        save();
        setStatus(QStringLiteral("off"));
    });
}

// The record to write back. When the original has no "home", it gets "home": null. Writing the record without the key
// changes only the value the TV reports: the stored record keeps "home" and it comes back at the next restart
// (measured 14 Dec 2026, Stage V0).
QJsonObject HomeSetting::restoreRecord() const
{
    QJsonObject apps = m_original;
    if (!apps.contains(QStringLiteral("home"))) apps.insert(QStringLiteral("home"), QJsonValue::Null);
    return apps;
}

void HomeSetting::restoreAttempt(int attempt, const QString &why)
{
    writeRecord(restoreRecord(), [this, attempt, why](bool) {
        readRecord([this, attempt, why](bool ok, const QJsonObject &now) {
            const bool back = ok && QJsonValue(now) == QJsonValue(restoreRecord())
                              && now.value(QStringLiteral("home")).toString() != m_appId;
            if (back || attempt >= 6) {
                Host::log(QStringLiteral("home setting: off (%1) %2 after %3 attempt(s); record now %4")
                          .arg(why, back ? QStringLiteral("verified") : QStringLiteral("NOT VERIFIED, the lease stays"))
                          .arg(attempt).arg(text(now)));
                if (back) { cancelLease(); m_on = false; save(); }
                setStatus(back ? QStringLiteral("off") : QStringLiteral("on: could not turn off"));
                return;
            }
            QTimer::singleShot(500 * attempt, this, [this, attempt, why] { restoreAttempt(attempt + 1, why); });
        });
    });
}

void HomeSetting::cancelLease()
{
    LunaBus::instance()->call(kActivity + QStringLiteral("cancel"), QJsonObject { { "activityName", QString(m_appId + QStringLiteral(".homelease")) } },
                              [](bool ok, const QJsonObject &r) {
        Host::log(QStringLiteral("home setting: lease cancel %1 %2").arg(ok ? QStringLiteral("ok") : QStringLiteral("(none to cancel)"), text(r)));
    }, 8000);
}
