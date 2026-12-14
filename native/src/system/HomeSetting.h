#pragma once
// Foyer as the TV's Home-key app (the attended trial, docs/native/home-replacement.md, "Trial mode").
//
// On: the TV's own setting general.defaultApps gets home = Foyer, so the Home key starts Foyer (measured in Stage 5).
// Nothing of Foyer's runs between uses: no helper, no watcher. Three things give the Home key back to LG Home
// without Foyer having to run:
//   - a lease: a one-shot entry in the TV's activity manager that writes the original record back at a set time.
//     Every start of Foyer moves it LEASE hours ahead, so it fires only if Foyer has stopped starting (removed,
//     Developer Mode expired, an update that broke it). Measured: such an entry still ran after its app was removed.
//   - a crash guard: three starts in a row without a first frame turn the setting off before QML loads.
//   - {"foyerHome": "off"} or {"restore5": true} as launch parameters (the laptop's tools use these).
// The original record is saved before anything is written, so a crash between two steps loses nothing.
#include <QJsonObject>
#include <QObject>
#include <QVariantMap>
#include <functional>

class HomeSetting : public QObject {
    Q_OBJECT
    Q_PROPERTY(bool on READ on NOTIFY changed)
    Q_PROPERTY(QString status READ status NOTIFY changed)
public:
    HomeSetting(const QString &dataDir, const QString &appId, bool dev, QObject *parent = nullptr);
    bool on() const { return m_on; }
    QString status() const { return m_status; }

    // At start, before QML: the crash guard, then request()
    void atStart(const QVariantMap &launchParams);
    // A launch or relaunch: {"foyerHome": "on"|"off"} (with "leaseHours"), {"restore5": true}; otherwise, when on,
    // the lease is renewed and the record checked (put back if the TV dropped it)
    void request(const QVariantMap &launchParams);
    // Foyer's window showed its first frame: the start counts as a good one
    void firstFrame();

    // leaseHours 1..168. persistLease false keeps the lease out of the activity manager's store (tests only).
    Q_INVOKABLE void turnOn(int leaseHours = 24, bool persistLease = true);
    Q_INVOKABLE void turnOff(const QString &why);

signals:
    void changed();

private:
    using Apps = std::function<void(bool ok, const QJsonObject &apps)>;
    void readRecord(const Apps &done);
    void writeRecord(const QJsonObject &apps, const std::function<void(bool ok)> &done);
    void restoreAttempt(int attempt, const QString &why);
    QJsonObject restoreRecord() const;
    void armLease();
    void cancelLease();
    void load();
    void save();
    void setStatus(const QString &s);
    QJsonObject withFoyer() const;

    QString m_file, m_countFile, m_appId, m_status;
    bool m_dev = false, m_on = false, m_persist = true, m_haveOriginal = false;
    QJsonObject m_original;   // general.defaultApps exactly as it was before Foyer first took the Home key
    int m_leaseHours = 24;
};
