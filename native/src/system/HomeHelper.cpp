#include "system/HomeHelper.h"
#include "platform/Host.h"

#include <QFile>
#include <QFileInfo>
#include <csignal>
#include <fcntl.h>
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
