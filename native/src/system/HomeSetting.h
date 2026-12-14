#pragma once
// Recovery only for pre-existing Home trials. Never create or renew a scheduled activity.
#include <QJsonObject>
#include <QObject>
#include <QVariantMap>
#include <functional>

class HomeSetting : public QObject {
    Q_OBJECT
    Q_PROPERTY(bool on READ on NOTIFY changed)
    Q_PROPERTY(QString status READ status NOTIFY changed)
public:
    HomeSetting(const QString &dataDir, const QString &appId, QObject *parent = nullptr);
    bool on() const { return m_on; }
    QString status() const { return m_status; }

    // At start, before QML: the crash guard, then request()
    void atStart(const QVariantMap &launchParams);
    // Explicit off and restore requests only.
    void request(const QVariantMap &launchParams);
    // Foyer's window showed its first frame: the start counts as a good one
    void firstFrame();

    Q_INVOKABLE void turnOff(const QString &why);

signals:
    void changed();

private:
    using Apps = std::function<void(bool ok, const QJsonObject &apps)>;
    void readRecord(const Apps &done);
    void writeRecord(const QJsonObject &apps, const std::function<void(bool ok)> &done);
    void restoreAttempt(int attempt, const QString &why);
    QJsonObject restoreRecord() const;
    void cancelLease();
    void load();
    void save();
    void setStatus(const QString &s);

    QString m_file, m_countFile, m_appId, m_status;
    bool m_on = false, m_haveOriginal = false;
    QJsonObject m_original;   // general.defaultApps exactly as it was before Foyer first took the Home key
};
