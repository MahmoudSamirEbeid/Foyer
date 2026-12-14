#include "system/HomeHelper.h"
#include "platform/Host.h"

#include <QDir>
#include <QFile>
#include <QFileInfo>
#include <cstdio>
#include <cstring>
#include <csignal>
#include <ctime>
#include <fcntl.h>
#include <linux/input.h>
#include <sys/wait.h>
#include <unistd.h>

HomeHelper::HomeHelper(const QString &appDir, const QString &dataDir, const QString &appId, bool dev, QObject *parent)
    : QObject(parent), m_bin(appDir + QStringLiteral("/bin/foyer")), m_dataDir(dataDir), m_appId(appId), m_dev(dev) {}

int HomeHelper::runningPid() const
{
    QFile f(m_dataDir + QStringLiteral("/helper.pid"));
    if (!f.open(QIODevice::ReadOnly)) return 0;
    const int pid = QString::fromUtf8(f.readAll()).section(QLatin1Char(' '), 0, 0).toInt();
    if (pid <= 0) return 0;
    // the pid is ours only if that process is still foyer-home
    QFile cmd(QStringLiteral("/proc/%1/cmdline").arg(pid));
    if (!cmd.open(QIODevice::ReadOnly) || !cmd.readAll().contains("--home-helper")) return 0;
    return pid;
}

QString HomeHelper::running() const
{
    if (!runningPid()) return QString();
    QFile f(m_dataDir + QStringLiteral("/helper.pid"));
    return f.open(QIODevice::ReadOnly) ? QString::fromUtf8(f.readAll()).trimmed() : QString();
}

bool HomeHelper::observe(int seconds)
{
    if (!m_dev) return false;
    if (runningPid()) { Host::log(QStringLiteral("helper: already running (%1)").arg(running())); return false; }
    if (!QFileInfo(m_bin).isExecutable()) { Host::log(QStringLiteral("helper: %1 is missing").arg(m_bin)); return false; }
    const QByteArray bin = m_bin.toUtf8(), data = m_dataDir.toUtf8(), app = m_appId.toUtf8(), secs = QByteArray::number(qBound(10, seconds, 86400));
    // Two forks: the first child starts a new session (out of the process group the TV's app manager ends) and
    // exits at once, so the helper is not left as Foyer's child.
    const pid_t first = fork();
    if (first < 0) { Host::log(QStringLiteral("helper: fork failed")); return false; }
    if (first == 0) {
        setsid();
        if (fork() == 0) {
            const int null = open("/dev/null", O_RDWR);
            if (null >= 0) { dup2(null, 0); dup2(null, 1); dup2(null, 2); }
            for (int fd = 3; fd < 1024; fd++) close(fd);
            execl(bin.constData(), "foyer", "--home-helper", "observe", data.constData(), app.constData(), secs.constData(), static_cast<char *>(nullptr));
            _exit(127);
        }
        _exit(0);
    }
    waitpid(first, nullptr, 0);
    Host::log(QStringLiteral("helper: observer started for %1 s").arg(QString::fromLatin1(secs)));
    return true;
}

void HomeHelper::stop()
{
    if (const int pid = runningPid()) { ::kill(pid, SIGTERM); Host::log(QStringLiteral("helper: asked %1 to stop").arg(pid)); }
}

bool HomeHelper::pressLater(int code, int delayMs)
{
    if (!m_dev || code <= 0 || code > 0xfff) return false;
    QByteArray dev;
    for (const QString &e : QDir(QStringLiteral("/sys/class/input")).entryList({ QStringLiteral("event*") })) {
        QFile n(QStringLiteral("/sys/class/input/") + e + QStringLiteral("/device/name"));
        if (n.open(QIODevice::ReadOnly) && QString::fromUtf8(n.readAll()).trimmed() == QLatin1String("LGE M-RCU - Builtin [0]"))
            dev = (QStringLiteral("/dev/input/") + e).toUtf8();
    }
    if (dev.isEmpty()) { Host::log(QStringLiteral("pressLater: no Magic Remote device")); return false; }
    const QByteArray log = (m_dataDir + QStringLiteral("/run.log")).toUtf8();
    const useconds_t wait = useconds_t(qBound(100, delayMs, 120000)) * 1000u;
    const pid_t first = fork();
    if (first < 0) return false;
    if (first == 0) {
        setsid();
        if (fork() == 0) {
            // plain system calls only from here: this copy of Foyer must not touch Qt
            for (int fd = 0; fd < 1024; fd++) close(fd);
            usleep(wait);
            const int fd = open(dev.constData(), O_WRONLY | O_NONBLOCK | O_CLOEXEC);
            auto put = [fd, code](int value) {
                input_event ev[2];
                std::memset(ev, 0, sizeof ev);
                ev[0].type = EV_KEY; ev[0].code = quint16(code); ev[0].value = value;
                ev[1].type = EV_SYN; ev[1].code = SYN_REPORT;
                return fd >= 0 && write(fd, ev, sizeof ev) == ssize_t(sizeof ev);
            };
            const bool down = put(1);
            usleep(100000);
            const bool up = put(0);
            if (fd >= 0) close(fd);
            const int lf = open(log.constData(), O_WRONLY | O_APPEND | O_CLOEXEC);
            if (lf >= 0) {
                timespec ts; clock_gettime(CLOCK_REALTIME, &ts);
                tm t; localtime_r(&ts.tv_sec, &t);
                char line[160];
                const int n = std::snprintf(line, sizeof line, "%02d:%02d:%02d.%03ld pressLater: key %d on %s: press %s, release %s\n",
                    t.tm_hour, t.tm_min, t.tm_sec, ts.tv_nsec / 1000000, code, dev.constData(), down ? "ok" : "FAILED", up ? "ok" : "FAILED");
                if (n > 0) (void)!write(lf, line, size_t(n));
                close(lf);
            }
            _exit(0);
        }
        _exit(0);
    }
    waitpid(first, nullptr, 0);
    Host::log(QStringLiteral("pressLater: key %1 in %2 ms").arg(code).arg(wait / 1000));
    return true;
}
