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

HomeSetting::HomeSetting(const QString &dataDir, const QString &appId, bool dev, QObject *parent)
    : QObject(parent), m_file(dataDir + QStringLiteral("/home-setting.json")),
      m_countFile(dataDir + QStringLiteral("/starts-without-frame")), m_appId(appId), m_dev(dev)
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
    m_leaseHours = qBound(m_dev ? 0 : 1, o.value(QStringLiteral("leaseHours")).toInt(24), 168);
    m_persist = o.value(QStringLiteral("persistLease")).toBool(true);
}

void HomeSetting::save()
{
    QJsonObject o { { "on", m_on }, { "leaseHours", m_leaseHours }, { "persistLease", m_persist },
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

QJsonObject HomeSetting::withFoyer() const
{
    QJsonObject a = m_original;
    a.insert(QStringLiteral("home"), m_appId);
    return a;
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
    if (!m_dev) return;
    if (ask == QLatin1String("on")) { turnOn(p.value(QStringLiteral("leaseHours"), 24).toInt(), !(m_dev && p.value(QStringLiteral("leaseTest")).toBool())); return; }
    if (!m_on) return;
    // On: renew the lease. If the record no longer names Foyer (the lease fired, or the TV rewrote the record at
    // boot), the setting is still on, so Foyer is put back.
    readRecord([this](bool ok, const QJsonObject &apps) {
        if (ok && apps.value(QStringLiteral("home")).toString() != m_appId) {
            Host::log(QStringLiteral("home setting: on, but the record is %1; setting it again").arg(text(apps)));
            turnOn(m_leaseHours, m_persist);
            return;
        }
        if (!ok) Host::log(QStringLiteral("home setting: could not read the record; the lease is renewed anyway"));
        armLease();
    });
}

void HomeSetting::turnOn(int leaseHours, bool persistLease)
{
    if (!m_dev) return;
    m_leaseHours = qBound(m_dev ? 0 : 1, leaseHours, 168);   // 0: a two-minute lease, development packages only
    m_persist = persistLease || !m_dev;   // only a development package may keep a lease out of the store
    readRecord([this](bool ok, const QJsonObject &apps) {
        if (!ok) { Host::log(QStringLiteral("home setting: the TV did not answer; still off")); setStatus(QStringLiteral("off: the TV did not answer")); return; }
        if (apps.value(QStringLiteral("home")).toString() != m_appId) { m_original = apps; m_haveOriginal = true; }
        else if (!m_haveOriginal) { m_original = apps; m_original.remove(QStringLiteral("home")); m_haveOriginal = true; }
        m_on = true;
        save();   // the original is on disk before the record changes
        writeRecord(withFoyer(), [this](bool wrote) {
            readRecord([this, wrote](bool rok, const QJsonObject &now) {
                const bool good = wrote && rok && now.value(QStringLiteral("home")).toString() == m_appId;
                Host::log(QStringLiteral("home setting: on %1; original %2, record now %3")
                          .arg(good ? QStringLiteral("(verified)") : QStringLiteral("FAILED"), text(m_original), text(now)));
                if (!good) { restoreAttempt(1, QStringLiteral("turning on failed")); return; }
                armLease();
                setStatus(QStringLiteral("on"));
            });
        });
    });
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

void HomeSetting::armLease()
{
    const qint64 secs = m_leaseHours > 0 ? qint64(m_leaseHours) * 3600 : 120;
    const QString start = QDateTime::currentDateTime().addSecs(secs).toString(QStringLiteral("yyyy-MM-dd HH:mm:ss"));
    const QJsonObject activity {
        { "name", QString(m_appId + QStringLiteral(".homelease")) },
        { "description", QStringLiteral("Foyer: give the Home key back to LG Home if Foyer has not started for %1 h").arg(m_leaseHours) },
        { "type", QJsonObject { { "foreground", true }, { "persist", m_persist } } },
        { "schedule", QJsonObject { { "start", start }, { "local", true } } },
        { "callback", QJsonObject { { "method", QString(kSettings + QStringLiteral("setSystemSettings")) },
                                    { "params", QJsonObject { { "category", "general" }, { "settings", QJsonObject { { "defaultApps", restoreRecord() } } } } } } },
    };
    LunaBus::instance()->call(kActivity + QStringLiteral("create"), QJsonObject { { "activity", activity }, { "start", true }, { "replace", true } },
                              [this, start](bool ok, const QJsonObject &r) {
        Host::log(QStringLiteral("home setting: lease %1 until %2 (%3): %4").arg(ok ? QStringLiteral("set") : QStringLiteral("NOT set"), start,
                  m_persist ? QStringLiteral("kept across restarts") : QStringLiteral("test lease, not stored"), text(r)));
    }, 8000);
}

void HomeSetting::cancelLease()
{
    LunaBus::instance()->call(kActivity + QStringLiteral("cancel"), QJsonObject { { "activityName", QString(m_appId + QStringLiteral(".homelease")) } },
                              [](bool ok, const QJsonObject &r) {
        Host::log(QStringLiteral("home setting: lease cancel %1 %2").arg(ok ? QStringLiteral("ok") : QStringLiteral("(none to cancel)"), text(r)));
    }, 8000);
}
