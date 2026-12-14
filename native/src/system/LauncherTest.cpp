#include "system/LauncherTest.h"
#include "platform/Host.h"
#include "platform/LunaBus.h"

#include <QDateTime>
#include <QFile>
#include <QJsonArray>
#include <QJsonDocument>
#include <QSaveFile>

namespace {
const QString kSettings = QStringLiteral("luna://com.webos.settingsservice/");
const QString kConfig = QStringLiteral("luna://com.webos.service.config/");
const QString kDisableHome = QStringLiteral("com.webos.surfacemanager.disableHome");
const QString kLgHome = QStringLiteral("com.webos.app.home");

QString compact(const QJsonValue &v)
{
    QString t = v.isObject() ? QString::fromUtf8(QJsonDocument(v.toObject()).toJson(QJsonDocument::Compact))
              : v.isArray() ? QString::fromUtf8(QJsonDocument(v.toArray()).toJson(QJsonDocument::Compact))
              : v.isString() ? QLatin1Char('"') + v.toString() + QLatin1Char('"')
              : v.isBool() ? QString::fromLatin1(v.toBool() ? "true" : "false")
              : v.isDouble() ? QString::number(v.toDouble()) : QStringLiteral("null");
    return t.size() > 1500 ? t.left(1500) + QStringLiteral("…") : t;
}
void say(const QString &line) { Host::log(QStringLiteral("stage5: ") + line); }
bool isHomeTest(const QString &t) { return t == QLatin1String("home") || t == QLatin1String("homesettings") || t == QLatin1String("homemissing"); }
const QString kPreload = QStringLiteral("luna://com.webos.service.preloadmanager/");
const QStringList kTests = { "home", "homesettings", "homemissing", "lastapp", "disablehome", "preload" };
}

LauncherTest::LauncherTest(const QString &dataDir, const QString &appId, bool dev, QObject *parent)
    : QObject(parent), m_path(dataDir + QStringLiteral("/stage5.json")), m_appId(appId), m_dev(dev)
{
    m_limit.setSingleShot(true);
    connect(&m_limit, &QTimer::timeout, this, [this] { restoreAttempt(0, QStringLiteral("time limit")); });
}

LauncherTest::Call LauncherTest::readCall(const QString &test) const
{
    if (test == QLatin1String("disablehome"))
        return { kConfig + QStringLiteral("getConfigs"), QJsonObject { { "configNames", QJsonArray { kDisableHome } } } };
    if (test == QLatin1String("preload")) return { kPreload + QStringLiteral("getPreloadPolicy"), QJsonObject {} };
    const QString key = isHomeTest(test) ? QStringLiteral("defaultApps") : QStringLiteral("lastAppHandlerPolicy");
    return { kSettings + QStringLiteral("getSystemSettings"), QJsonObject { { "category", "general" }, { "keys", QJsonArray { key } } } };
}

QJsonValue LauncherTest::valueOf(const QString &test, const QJsonObject &reply, bool *present) const
{
    if (test == QLatin1String("preload")) {   // LG Home's entry in the preload policy: its isEnabled
        for (const QJsonValue &a : reply.value(QStringLiteral("applications")).toArray())
            if (a.toObject().value(QStringLiteral("id")).toString() == kLgHome) {
                *present = a.toObject().contains(QStringLiteral("isEnabled"));
                return a.toObject().value(QStringLiteral("isEnabled"));
            }
        *present = false;
        return QJsonValue();
    }
    const QJsonObject box = test == QLatin1String("disablehome") ? reply.value(QStringLiteral("configs")).toObject()
                                                                 : reply.value(QStringLiteral("settings")).toObject();
    const QString key = test == QLatin1String("disablehome") ? kDisableHome
                      : isHomeTest(test) ? QStringLiteral("defaultApps") : QStringLiteral("lastAppHandlerPolicy");
    *present = box.contains(key);
    return box.value(key);
}

// The Home record has three ways back, tried in turn: the original record with "home": null when it had no "home"
// (Home Chooser: this restores the record), applicationManager/setDefaultApp with LG Home, and the original record
// with "home" naming LG Home. The last two leave a record that names LG Home, which is what the TV uses when there is
// none. The original written as it was, without "home", is not one of them: the settings service then reports the
// record without "home", but the stored record keeps the old value and it comes back at the next restart (measured
// 14 Dec 2026, Stage V0).
LauncherTest::Call LauncherTest::writeCall(int what, int attempt) const
{
    const QString setSettings = kSettings + QStringLiteral("setSystemSettings");
    const bool restoring = what >= 2;
    if (isHomeTest(m_test)) {
        if (what == 0 && m_test == QLatin1String("home"))
            return { QStringLiteral("luna://com.webos.applicationManager/setDefaultApp"), QJsonObject { { "category", "home" }, { "appId", m_appId } } };
        if (restoring && attempt % 4 == 2)
            return { QStringLiteral("luna://com.webos.applicationManager/setDefaultApp"), QJsonObject { { "category", "home" }, { "appId", kLgHome } } };
        QJsonObject apps = m_original.toObject();
        // homemissing: an app that is not installed, as after Developer Mode expiry, a removal or a failed update
        if (what == 0) apps.insert(QStringLiteral("home"), m_test == QLatin1String("homemissing") ? m_appId + QStringLiteral(".missing") : m_appId);
        // The no-op (what 1) writes what a restore writes, so it proves the way back that will be used
        else if (what >= 1 && !apps.contains(QStringLiteral("home")))
            apps.insert(QStringLiteral("home"), restoring && attempt % 4 == 3 ? QJsonValue(kLgHome) : QJsonValue(QJsonValue::Null));
        return { setSettings, QJsonObject { { "category", "general" }, { "settings", QJsonObject { { "defaultApps", apps } } } } };
    }
    // preload: volatile in the preload manager (Home Chooser: kept in memory only), so a restart restores it anyway
    if (m_test == QLatin1String("preload"))
        return { kPreload + QStringLiteral("setPreloadPolicy"), QJsonObject { { "application", QJsonObject {
                 { "id", kLgHome }, { "isEnabled", what == 0 ? QJsonValue(false) : m_original } } } } };
    if (m_test == QLatin1String("lastapp"))
        return { setSettings, QJsonObject { { "category", "general" },
                 { "settings", QJsonObject { { "lastAppHandlerPolicy", what == 0 ? QJsonValue(QStringLiteral("lastInputApp")) : m_original } } } } };
    // disablehome: volatile only, so a restart of the TV always clears it. When the key was absent, false stands for it.
    const QJsonValue v = what == 0 ? QJsonValue(true) : (m_originalPresent ? m_original : QJsonValue(false));
    return { kConfig + QStringLiteral("setConfigs"), QJsonObject { { "configs", QJsonObject { { kDisableHome, v } } }, { "volatile", true } } };
}

bool LauncherTest::restored(const QString &test, const QJsonValue &now, bool nowPresent, QString *how) const
{
    // A Home record read back without "home" is not enough when the original had none: see writeCall
    const bool homeUnset = isHomeTest(test) && !m_original.toObject().contains(QStringLiteral("home"));
    if (!homeUnset && nowPresent == m_originalPresent && now == m_original) { *how = QStringLiteral("exactly"); return true; }
    if (homeUnset && now.isObject()) {
        QJsonObject o = now.toObject();
        const QJsonValue home = o.value(QStringLiteral("home"));
        if (o.contains(QStringLiteral("home")) && (home.isNull() || home.toString() == kLgHome)) {
            o.remove(QStringLiteral("home"));
            if (QJsonValue(o) == QJsonValue(m_original.toObject())) {
                *how = home.isNull() ? QStringLiteral("in effect: \"home\" is null, which the TV reads as no record")
                                     : QStringLiteral("in effect: the record names LG Home, which the TV uses when there is none");
                return true;
            }
        }
    }
    if (test == QLatin1String("disablehome") && !m_originalPresent && now == QJsonValue(false)) {
        *how = QStringLiteral("in effect: false, volatile, gone at the next restart");
        return true;
    }
    return false;
}

void LauncherTest::read(const QString &test)
{
    const Call c = readCall(test);
    LunaBus::instance()->call(c.uri, c.params, [this, test](bool ok, const QJsonObject &p) {
        bool present = false;
        const QJsonValue v = valueOf(test, p, &present);
        say(QStringLiteral("read %1: %2 %3").arg(test, ok ? QStringLiteral("ok") : QStringLiteral("REFUSED"), present ? compact(v) : QStringLiteral("(absent) ") + compact(p)));
    }, 8000);
}

void LauncherTest::begin(const QString &test)
{
    if (!m_dev) return;
    if (m_haveJournal) { say(QStringLiteral("begin %1 refused: the journal still holds %2; restore first").arg(test, m_test)); return; }
    if (!kTests.contains(test)) {
        say(QStringLiteral("begin: unknown test %1").arg(test));
        return;
    }
    const Call c = readCall(test);
    LunaBus::instance()->call(c.uri, c.params, [this, test](bool ok, const QJsonObject &p) {
        if (!ok) { say(QStringLiteral("begin %1: the original cannot be read (%2); nothing will be written").arg(test, compact(p))); return; }
        m_test = test;
        m_original = valueOf(test, p, &m_originalPresent);
        m_applied = m_noopOk = false;
        m_deadline = 0;
        m_haveJournal = saveJournal();
        if (!m_haveJournal) return;
        say(QStringLiteral("begin %1: original %2, journal written").arg(test, m_originalPresent ? compact(m_original) : QStringLiteral("(absent)")));
    }, 8000);
}

void LauncherTest::noop()
{
    if (!m_dev || !m_haveJournal) { say(QStringLiteral("noop: no journal; begin first")); return; }
    m_noopOk = false;
    const Call w = writeCall(1);
    say(QStringLiteral("noop %1: %2 %3").arg(m_test, w.uri, compact(w.params)));
    LunaBus::instance()->call(w.uri, w.params, [this](bool ok, const QJsonObject &p) {
        say(QStringLiteral("noop reply: %1 %2").arg(ok ? QStringLiteral("ok") : QStringLiteral("REFUSED"), compact(p)));
        if (!ok) { say(QStringLiteral("noop %1: writing is refused, so the test value will not be written").arg(m_test)); return; }
        const Call r = readCall(m_test);
        LunaBus::instance()->call(r.uri, r.params, [this](bool ok, const QJsonObject &p) {
            bool present = false;
            const QJsonValue now = valueOf(m_test, p, &present);
            QString how;
            m_noopOk = ok && restored(m_test, now, present, &how);
            say(QStringLiteral("noop %1 read back: %2 (%3)").arg(m_test, present ? compact(now) : QStringLiteral("(absent)"),
                m_noopOk ? QStringLiteral("the original, ") + how : QStringLiteral("NOT the original; the test value will not be written")));
        }, 8000);
    }, 8000);
}

void LauncherTest::apply(int keepSeconds)
{
    if (!m_dev || !m_haveJournal) { say(QStringLiteral("apply: no journal; begin first")); return; }
    if (m_applied) { say(QStringLiteral("apply: already applied")); return; }
    if (!m_noopOk) { say(QStringLiteral("apply %1 refused: the no-op write has not been accepted and read back").arg(m_test)); return; }
    keepSeconds = qBound(5, keepSeconds, 300);
    m_applied = true;
    m_deadline = QDateTime::currentMSecsSinceEpoch() + keepSeconds * 1000LL;
    if (!saveJournal()) {   // keep the original journal, but never apply without a durable deadline
        m_applied = m_noopOk = false;
        m_deadline = 0;
        return;
    }
    m_limit.start(keepSeconds * 1000);
    const Call w = writeCall(0);
    say(QStringLiteral("apply %1 (restored within %2 s): %3 %4").arg(m_test).arg(keepSeconds).arg(w.uri, compact(w.params)));
    LunaBus::instance()->call(w.uri, w.params, [this](bool ok, const QJsonObject &p) {
        say(QStringLiteral("apply reply: %1 %2").arg(ok ? QStringLiteral("ok") : QStringLiteral("REFUSED"), compact(p)));
        read(m_test);
    }, 8000);
}

void LauncherTest::restore()
{
    m_limit.stop();
    restoreAttempt(0, QStringLiteral("asked"));
}

void LauncherTest::restorePending(const QString &why)
{
    QFile f(m_path);
    if (!f.open(QIODevice::ReadOnly)) {
        if (why != QLatin1String("start")) clearOwnRecord(why);
        return;
    }
    const QJsonObject j = QJsonDocument::fromJson(f.readAll()).object();
    m_test = j.value(QStringLiteral("test")).toString();
    m_original = j.value(QStringLiteral("original"));
    m_originalPresent = j.value(QStringLiteral("originalPresent")).toBool();
    m_applied = j.value(QStringLiteral("applied")).toBool();
    m_deadline = qint64(j.value(QStringLiteral("deadline")).toDouble());
    m_haveJournal = !m_test.isEmpty();
    if (!m_haveJournal) { clearJournal(); return; }
    const qint64 left = m_deadline - QDateTime::currentMSecsSinceEpoch();
    if (why == QLatin1String("start") && m_applied && left > 0 && left <= 300000) {
        say(QStringLiteral("journal holds %1; the test runs on, restore in %2 s").arg(m_test).arg(left / 1000));
        m_limit.start(int(left));
        return;
    }
    say(QStringLiteral("journal holds %1 (%2): restoring").arg(m_test, why));
    restoreAttempt(0, why);
}

// Reads first: if the value is already the original, nothing is written. Otherwise the original is written back and
// read again. For the Home record the settings write comes first and setDefaultApp(LG Home) second.
void LauncherTest::restoreAttempt(int attempt, const QString &why)
{
    if (!m_haveJournal) { say(QStringLiteral("restore (%1): nothing in the journal").arg(why)); return; }
    const Call r = readCall(m_test);
    LunaBus::instance()->call(r.uri, r.params, [this, attempt, why](bool ok, const QJsonObject &p) {
        bool present = false;
        const QJsonValue now = valueOf(m_test, p, &present);
        QString how;
        if (ok && restored(m_test, now, present, &how)) {
            say(QStringLiteral("restore (%1): %2 is the original %3: %4").arg(why, m_test, how, present ? compact(now) : QStringLiteral("(absent)")));
            m_limit.stop();
            clearJournal();
            return;
        }
        if (attempt >= 8) {
            say(QStringLiteral("RESTORE NOT VERIFIED after %1 attempts (%2): now %3; the journal stays and Foyer tries again at its next start").arg(attempt).arg(m_test, compact(p)));
            return;
        }
        const Call w = writeCall(2, attempt);
        say(QStringLiteral("restore (%1) attempt %2: now %3; writing %4 %5").arg(why).arg(attempt + 1).arg(present ? compact(now) : QStringLiteral("(absent)"), w.uri, compact(w.params)));
        LunaBus::instance()->call(w.uri, w.params, [this, attempt, why](bool ok, const QJsonObject &p) {
            say(QStringLiteral("restore write reply: %1 %2").arg(ok ? QStringLiteral("ok") : QStringLiteral("REFUSED"), compact(p)));
            QTimer::singleShot(ok ? 300 : 3000, this, [this, attempt, why] { restoreAttempt(attempt + 1, why); });
        }, 8000);
    }, 8000);
}

// Without a journal (Foyer's data lost or reinstalled): only the Home record can name Foyer, and the TV's own record
// never does, so "home" is set to null if it names Foyer. Everything else in the record stays as it is.
void LauncherTest::clearOwnRecord(const QString &why)
{
    const Call r = readCall(QStringLiteral("home"));
    LunaBus::instance()->call(r.uri, r.params, [this, why](bool ok, const QJsonObject &p) {
        bool present = false;
        QJsonObject apps = valueOf(QStringLiteral("home"), p, &present).toObject();
        if (!ok || !present) { say(QStringLiteral("restore (%1): cannot verify the Home record").arg(why)); return; }
        const QString home = apps.value(QStringLiteral("home")).toString();
        if (home != m_appId && home != m_appId + QStringLiteral(".missing")) {
            say(QStringLiteral("restore (%1): no journal, and the Home record does not name Foyer: nothing to do (%2)").arg(why, compact(p)));
            return;
        }
        apps.insert(QStringLiteral("home"), QJsonValue::Null);   // not removed: see writeCall
        say(QStringLiteral("restore (%1): no journal, but the Home record names Foyer: writing %2").arg(why, compact(apps)));
        LunaBus::instance()->call(kSettings + QStringLiteral("setSystemSettings"),
            QJsonObject { { "category", "general" }, { "settings", QJsonObject { { "defaultApps", apps } } } },
            [this, why](bool ok, const QJsonObject &p) {
                say(QStringLiteral("restore (%1) write reply: %2 %3").arg(why, ok ? QStringLiteral("ok") : QStringLiteral("REFUSED"), compact(p)));
                read(QStringLiteral("home"));
            }, 8000);
    }, 8000);
}

void LauncherTest::forgetJournalFile()
{
    if (!m_dev) return;
    say(QStringLiteral("journal file deleted for a test: %1").arg(QFile::remove(m_path) ? QStringLiteral("ok") : QStringLiteral("FAILED")));
}

QString LauncherTest::journal() const
{
    return m_haveJournal ? QStringLiteral("%1 applied=%2").arg(m_test).arg(m_applied) : QString();
}

bool LauncherTest::saveJournal()
{
    QSaveFile f(m_path);
    const QByteArray data = QJsonDocument(QJsonObject {
        { "test", m_test }, { "original", m_original }, { "originalPresent", m_originalPresent },
        { "applied", m_applied }, { "deadline", double(m_deadline) },
        { "written", QDateTime::currentDateTimeUtc().toString(Qt::ISODate) } }).toJson(QJsonDocument::Compact);
    if (f.open(QIODevice::WriteOnly) && f.write(data) == data.size() && f.commit()) return true;
    say(QStringLiteral("JOURNAL NOT WRITTEN: %1; test blocked").arg(f.errorString()));
    return false;
}

void LauncherTest::clearJournal()
{
    QFile::remove(m_path);
    m_haveJournal = m_applied = false;
    m_test.clear();
}
