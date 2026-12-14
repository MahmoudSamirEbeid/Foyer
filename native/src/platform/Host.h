// Facts about this run of Foyer: where it is installed, where it keeps its state, how it was launched, how long start-up
// took, and the run log. Also the measurements the performance budget needs (memory, CPU time), read from /proc.
#pragma once
#include <QObject>
#include <QVariantMap>

class Host : public QObject {
    Q_OBJECT
    Q_PROPERTY(QString appId READ appId CONSTANT)
    Q_PROPERTY(QString version READ version CONSTANT)
    Q_PROPERTY(QString appDir READ appDir CONSTANT)
    Q_PROPERTY(QString dataDir READ dataDir CONSTANT)
    Q_PROPERTY(bool onTv READ onTv CONSTANT)
    Q_PROPERTY(bool dev READ dev CONSTANT)
    Q_PROPERTY(bool bakesScrim READ bakesScrim CONSTANT)   // image://backdrop is available (BackdropImages)   // a development package (built with --dev): accepts test commands
    Q_PROPERTY(QVariantMap launchParams READ launchParams NOTIFY launchParamsChanged)
    Q_PROPERTY(QVariantMap timings READ timings NOTIFY timingsChanged)
public:
    Host(int argc, char **argv, QObject *parent = nullptr);

    QString appId() const { return m_appId; }
    QString version() const { return m_version; }
    QString appDir() const { return m_appDir; }
    QString dataDir() const { return m_dataDir; }
    bool dev() const { return m_dev; }
    bool bakesScrim() const { return true; }
    static bool verbose();   // development package: extra detail in run.log
    bool onTv() const { return m_onTv; }
    QVariantMap launchParams() const { return m_params; }
    QVariantMap timings() const { return m_timings; }
    void setLaunchParams(const QVariantMap &p) { m_params = p; emit launchParamsChanged(); }

    // Milliseconds since the kernel started this process (includes the time before main()).
    static double sinceProcessStart();
    Q_INVOKABLE void mark(const QString &name, double at = -1);   // records a start-up milestone (ms since process start)
    static void log(const QString &line);   // one line in run.log (bounded size)

    Q_INVOKABLE void note(const QString &line) { log(QStringLiteral("qml ") + line); }
    // Resident and swapped memory, proportional share, threads and CPU time of this process, from /proc/self.
    Q_INVOKABLE QVariantMap usage() const;
    Q_INVOKABLE QString readText(const QString &path) const;
    Q_INVOKABLE QString fileUrl(const QString &path) const;
    Q_INVOKABLE void quit(const QString &why);
    // Development packages only: delivers a key press and release to Foyer's own window, as the remote would.
    Q_INVOKABLE void sendKey(int key);

signals:
    void launchParamsChanged();
    void timingsChanged();

private:
    QString m_appId, m_version, m_appDir, m_dataDir;
    bool m_onTv = false, m_dev = false;
    QVariantMap m_params, m_timings;
};
