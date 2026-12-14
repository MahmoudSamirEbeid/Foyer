#include "system/Probe.h"
#include "platform/Host.h"
#include "platform/LunaBus.h"

#include <QDir>
#include <QFile>
#include <QFileInfo>
#include <QJsonArray>
#include <QJsonDocument>
#include <QTimer>
#include <cerrno>
#include <cstring>
#include <fcntl.h>
#include <linux/input.h>
#include <unistd.h>

namespace {
void logReply(const QString &what, bool ok, const QJsonObject &p)
{
    QString text = QString::fromUtf8(QJsonDocument(p).toJson(QJsonDocument::Compact));
    if (text.size() > 900) text = text.left(900) + QStringLiteral("…");
    Host::log(QStringLiteral("probe %1 %2 %3").arg(ok ? QStringLiteral("ok") : QStringLiteral("REFUSED"), what, text));
}

void read(const QString &service, const QString &method, const QJsonObject &params)
{
    const QString uri = QStringLiteral("luna://") + service + QLatin1Char('/') + method;
    const QString what = service.section(QLatin1Char('.'), -1) + QLatin1Char('/') + method + QLatin1Char(' ')
                       + QString::fromUtf8(QJsonDocument(params).toJson(QJsonDocument::Compact));
    LunaBus::instance()->call(uri, params, [what](bool ok, const QJsonObject &p) { logReply(what, ok, p); }, 8000);
}
}

void Probe::run(const QStringList &files, int watchMs)
{
    if (!m_enabled) return;
    Host::log(QStringLiteral("probe start (read-only)"));
    const QString ss = QStringLiteral("com.webos.settingsservice"), am = QStringLiteral("com.webos.applicationManager");

    // Settings, one key per call: a refused key then shows which keys the TV lets this app read.
    const QList<QPair<QString, QString>> keys = {
        { "general", "homeAutoLaunch" }, { "general", "checkHomeAutoLaunchValue" }, { "general", "homePromotion" },
        { "general", "screenSaverEnabled" }, { "general", "lastAppHandlerPolicy" }, { "general", "defaultApps" },
        { "general", "powerOnScreen" }, { "general", "aiNudge" }, { "general", "screenSaverAd" },
        { "option", "quickStartMode" }, { "option", "screenSaverTimer" },
        { "picture", "pictureMode" }, { "picture", "energySaving" }, { "sound", "soundOutput" },
    };
    for (const auto &k : keys)
        read(ss, QStringLiteral("getSystemSettings"), QJsonObject { { "category", k.first }, { "keys", QJsonArray { k.second } } });

    read(am, QStringLiteral("getAppInfo"), QJsonObject { { "id", "com.webos.app.home" } });
    read(am, QStringLiteral("getForegroundAppInfo"), QJsonObject { { "extraInfo", true } });
    read(QStringLiteral("com.webos.service.config"), QStringLiteral("getConfigs"), QJsonObject { { "configNames", QJsonArray {
        "com.webos.surfacemanager.disableHome", "com.webos.applicationManager.keepAliveApps",
        "com.webos.memorymanager.clearBackgroundApp", "com.webos.memorymanager.KeepOnLaunchEx",
        "com.webos.service.preloadmanager.supportAppList", "com.webos.service.tvpower.fullHomeBootingPowerOnReasons" } } });
    read(QStringLiteral("com.webos.service.systemprofile"), QStringLiteral("getProfiles"),
         QJsonObject { { "names", QJsonArray { "defaultApps", "idleApp", "keepAliveApps", "preloadApp" } } });
    read(QStringLiteral("com.webos.service.eim"), QStringLiteral("getLastInput"), {});
    read(QStringLiteral("com.webos.service.eim"), QStringLiteral("getCurrentInput"), {});
    read(QStringLiteral("com.webos.service.tvpower"), QStringLiteral("power/getPowerOnReason"), {});
    read(QStringLiteral("com.webos.memorymanager"), QStringLiteral("getCurrentMemState"), {});
    read(QStringLiteral("com.webos.service.preloadmanager"), QStringLiteral("getPreloadPolicy"), {});
    read(QStringLiteral("com.webos.settingsservice"), QStringLiteral("getSystemSettingDesc"),
         QJsonObject { { "category", "option" }, { "keys", QJsonArray { "screenSaverTimer" } } });

    // Files, by access check only: nothing is opened on the input devices.
    QStringList inputs;
    for (const QString &e : QDir(QStringLiteral("/sys/class/input")).entryList({ QStringLiteral("event*") })) {
        QFile n(QStringLiteral("/sys/class/input/") + e + QStringLiteral("/device/name"));
        const QString name = n.open(QIODevice::ReadOnly) ? QString::fromUtf8(n.readAll()).trimmed() : QStringLiteral("?");
        const QByteArray dev = QStringLiteral("/dev/input/%1").arg(e).toUtf8();
        inputs << QStringLiteral("%1 \"%2\" r=%3 w=%4").arg(e, name).arg(::access(dev.constData(), R_OK) == 0).arg(::access(dev.constData(), W_OK) == 0);
    }
    Host::log(QStringLiteral("probe input devices: ") + inputs.join(QStringLiteral("; ")));
    Host::log(QStringLiteral("probe /dev/uinput writable=%1").arg(::access("/dev/uinput", W_OK) == 0));
    for (const QString &f : files) {
        QFile x(f);
        const bool ok = x.open(QIODevice::ReadOnly);
        Host::log(QStringLiteral("probe file %1 exists=%2 readable=%3 bytes=%4").arg(f).arg(QFileInfo::exists(f)).arg(ok).arg(ok ? x.size() : -1));
    }

    // App life events for a while: launch, foreground, background, close, with reasons.
    if (watchMs > 0) {
        const qint64 id = LunaBus::instance()->subscribe(QStringLiteral("luna://com.webos.applicationManager/getAppLifeEvents"), {},
            [](bool ok, const QJsonObject &p) { logReply(QStringLiteral("lifeEvent"), ok, p); });
        QTimer::singleShot(watchMs, [id] { LunaBus::instance()->cancel(id); Host::log(QStringLiteral("probe life events stopped")); });
    }
}

void Probe::call(const QString &uri, const QString &json)
{
    if (!m_enabled || !uri.startsWith(QLatin1String("luna://"))) return;
    QJsonParseError err;
    const QJsonDocument doc = QJsonDocument::fromJson(json.toUtf8(), &err);
    if (!doc.isObject()) { Host::log(QStringLiteral("probe call %1: bad JSON (%2)").arg(uri, err.errorString())); return; }
    const QString what = uri.mid(7) + QLatin1Char(' ') + QString::fromUtf8(doc.toJson(QJsonDocument::Compact));
    LunaBus::instance()->call(uri, doc.object(), [what](bool ok, const QJsonObject &p) {
        Host::log(QStringLiteral("probe call %1 %2 => %3").arg(ok ? QStringLiteral("ok") : QStringLiteral("REFUSED"), what,
                                                                 QString::fromUtf8(QJsonDocument(p).toJson(QJsonDocument::Compact))));
    }, 8000);
}

void Probe::injectKey(int code)
{
    if (!m_enabled || code <= 0 || code > 0xfff) return;   // LG's kernel has codes above KEY_MAX (Home is 773)
    static_assert(sizeof(input_event) == 16, "the TV's kernel reads 16-byte input events");
    QString path, names;
    for (const QString &e : QDir(QStringLiteral("/sys/class/input")).entryList({ QStringLiteral("event*") })) {
        QFile n(QStringLiteral("/sys/class/input/") + e + QStringLiteral("/device/name"));
        if (!n.open(QIODevice::ReadOnly)) continue;
        const QString name = QString::fromUtf8(n.readAll()).trimmed();
        names += e + QLatin1Char('=') + name + QStringLiteral("; ");
        if (name == QLatin1String("LGE M-RCU - Builtin [0]")) path = QStringLiteral("/dev/input/") + e;
    }
    Host::log(QStringLiteral("inject: devices ") + names);
    if (path.isEmpty()) { Host::log(QStringLiteral("inject: no Magic Remote device")); return; }
    const int fd = ::open(path.toUtf8().constData(), O_WRONLY | O_NONBLOCK | O_CLOEXEC);
    if (fd < 0) { Host::log(QStringLiteral("inject: open %1 failed: %2").arg(path, QString::fromLocal8Bit(std::strerror(errno)))); return; }
    auto put = [fd, code](int value) {
        input_event ev[2];
        std::memset(ev, 0, sizeof ev);
        ev[0].type = EV_KEY; ev[0].code = quint16(code); ev[0].value = value;
        ev[1].type = EV_SYN; ev[1].code = SYN_REPORT;
        return ::write(fd, ev, sizeof ev) == ssize_t(sizeof ev);
    };
    const bool down = put(1);
    // A short tap, as a person presses it; the release always follows, even if the press failed
    QTimer::singleShot(100, this, [fd, put, code, path, down] {
        const bool up = put(0);
        ::close(fd);
        Host::log(QStringLiteral("inject: key %1 on %2: press %3, release %4").arg(code).arg(path).arg(down ? QStringLiteral("ok") : QStringLiteral("FAILED"), up ? QStringLiteral("ok") : QStringLiteral("FAILED")));
    });
}
