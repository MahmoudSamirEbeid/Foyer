#include "platform/Host.h"

#include <QCoreApplication>
#include <QDateTime>
#include <QDir>
#include <QElapsedTimer>
#include <QFile>
#include <QFileInfo>
#include <QJsonDocument>
#include <QJsonObject>
#include <QTextStream>
#include <QUrl>
#include <time.h>
#include <unistd.h>

namespace {
QString g_logPath;
const qint64 kLogMax = 256 * 1024;

QString readFile(const QString &p)
{
    QFile f(p);
    return f.open(QIODevice::ReadOnly) ? QString::fromUtf8(f.readAll()) : QString();
}
}

Host::Host(int argc, char **argv, QObject *parent) : QObject(parent)
{
    // The executable is <appDir>/bin/foyer
    const QString exe = QFile::symLinkTarget(QStringLiteral("/proc/self/exe"));
    m_appDir = QFileInfo(exe.isEmpty() ? QString::fromLocal8Bit(argv[0]) : exe).absoluteDir().absoluteFilePath(QStringLiteral(".."));
    m_appDir = QDir::cleanPath(m_appDir);
    const QJsonObject info = QJsonDocument::fromJson(readFile(m_appDir + QStringLiteral("/appinfo.json")).toUtf8()).object();
    m_appId = qEnvironmentVariable("APPID", info.value(QStringLiteral("id")).toString(QStringLiteral("io.github.mahmoudsamirebeid.foyernative")));
    m_version = info.value(QStringLiteral("version")).toString();
    m_onTv = QFile::exists(QStringLiteral("/var/run/appinstalld")) || qEnvironmentVariableIsSet("WEBOS_WINDOW_BASE_GEOMETRY") || QFile::exists(QStringLiteral("/usr/palm"));
    // Where the state lives. Measured on the TV: the app folder is writable. Whether it survives an update is checked
    // on the TV (docs/native/validation.md); FOYER_DATA_DIR overrides it.
    m_dataDir = qEnvironmentVariable("FOYER_DATA_DIR", m_appDir + QStringLiteral("/data"));
    QDir().mkpath(m_dataDir);
    g_logPath = m_dataDir + QStringLiteral("/run.log");
    QFileInfo li(g_logPath);
    if (li.exists() && li.size() > kLogMax) { QFile::remove(g_logPath + QStringLiteral(".1")); QFile::rename(g_logPath, g_logPath + QStringLiteral(".1")); }
    // argv[1] is the launch request as JSON; the app's own parameters are under "parameters".
    if (argc > 1) {
        const QVariantMap launch = QJsonDocument::fromJson(QByteArray(argv[1])).object().toVariantMap();
        m_params = launch.value(QStringLiteral("parameters")).toMap();
    }
}

double Host::sinceProcessStart()
{
    // /proc/self/stat field 22: start time in clock ticks since boot; compare with the boot-time clock.
    const QString stat = readFile(QStringLiteral("/proc/self/stat"));
    const QStringList f = stat.mid(stat.lastIndexOf(QLatin1Char(')')) + 2).split(QLatin1Char(' '));
    if (f.size() < 20) return -1;
    const double startTicks = f.at(19).toDouble(), hz = double(sysconf(_SC_CLK_TCK));
    timespec ts; clock_gettime(CLOCK_BOOTTIME, &ts);
    return (double(ts.tv_sec) + double(ts.tv_nsec) / 1e9 - startTicks / hz) * 1000.0;
}

void Host::mark(const QString &name, double at)
{
    m_timings.insert(name, qRound((at < 0 ? sinceProcessStart() : at) * 10) / 10.0);
    emit timingsChanged();
}

void Host::log(const QString &line)
{
    if (g_logPath.isEmpty()) return;
    QFile f(g_logPath);
    if (!f.open(QIODevice::Append | QIODevice::Text)) return;
    QTextStream(&f) << QDateTime::currentDateTime().toString(QStringLiteral("HH:mm:ss.zzz")) << ' ' << line << '\n';
}

QVariantMap Host::usage() const
{
    QVariantMap m;
    for (const QString &l : readFile(QStringLiteral("/proc/self/status")).split(QLatin1Char('\n'))) {
        const QString k = l.section(QLatin1Char(':'), 0, 0);
        if (k == QLatin1String("VmRSS") || k == QLatin1String("VmHWM") || k == QLatin1String("VmSwap") || k == QLatin1String("RssAnon")
            || k == QLatin1String("RssFile") || k == QLatin1String("RssShmem") || k == QLatin1String("Threads"))
            m.insert(k, l.section(QLatin1Char(':'), 1).simplified().section(QLatin1Char(' '), 0, 0).toLongLong());
    }
    for (const QString &l : readFile(QStringLiteral("/proc/self/smaps_rollup")).split(QLatin1Char('\n'))) {
        const QString k = l.section(QLatin1Char(':'), 0, 0);
        if (k == QLatin1String("Pss") || k == QLatin1String("Pss_Anon") || k == QLatin1String("Pss_File") || k == QLatin1String("Shared_Clean"))
            m.insert(k, l.section(QLatin1Char(':'), 1).simplified().section(QLatin1Char(' '), 0, 0).toLongLong());
    }
    const QString stat = readFile(QStringLiteral("/proc/self/stat"));
    const QStringList f = stat.mid(stat.lastIndexOf(QLatin1Char(')')) + 2).split(QLatin1Char(' '));
    if (f.size() > 13) m.insert(QStringLiteral("cpuMs"), (f.at(11).toDouble() + f.at(12).toDouble()) * 1000.0 / double(sysconf(_SC_CLK_TCK)));
    m.insert(QStringLiteral("t"), sinceProcessStart());
    return m;
}

QString Host::readText(const QString &path) const { return readFile(path); }
QString Host::fileUrl(const QString &path) const { return QUrl::fromLocalFile(path).toString(); }

void Host::quit(const QString &why)
{
    log(QStringLiteral("quit ") + why);
    QCoreApplication::quit();
}
