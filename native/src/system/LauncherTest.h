// Stage 5 of docs/native/home-replacement.md: three launcher-related system settings, each tried once on the owner's
// approval, read back, and restored to its original value at once.
//
//   home         applicationManager/setDefaultApp {category: "home", appId: Foyer}: the TV's Home key opens Foyer
//   homesettings the same record written through the settings service (general.defaultApps)
//   lastapp      general.lastAppHandlerPolicy "lastInputApp": when the front empties, the last input instead of LG Home
//   disablehome  configd com.webos.surfacemanager.disableHome, volatile only: the compositor ignores Home
//   homemissing  the Home record naming an app that is not installed (what Developer Mode expiry would leave)
//   preload      LG Home's entry in the preload manager's policy, isEnabled false (kept in memory only)
//
// Recovery comes first. Before anything is written, the original value goes to a journal (stage5.json in Foyer's data
// folder). Every start of Foyer restores what the journal still holds and checks it by reading it back; while Foyer
// runs, a timer restores it after the test's time limit; a relaunch with {"restore5": true} restores it at once. That
// request also works without the journal: a Home record that names Foyer is then cleared all the same.
// Writing is possible from development packages only; the restore runs in every build.
#pragma once
#include <QJsonObject>
#include <QJsonValue>
#include <QObject>
#include <QTimer>

class LauncherTest : public QObject {
    Q_OBJECT
public:
    LauncherTest(const QString &dataDir, const QString &appId, bool dev, QObject *parent = nullptr);

    // At start, and on a relaunch with restore5: restores whatever the journal holds (or schedules it, while a test
    // that is still inside its time limit runs)
    void restorePending(const QString &why);

    Q_INVOKABLE void read(const QString &test);
    // Reads the original value and writes the journal. Nothing on the TV changes.
    Q_INVOKABLE void begin(const QString &test);
    // Writes the original value back unchanged: tells whether writing is allowed at all, and proves the restore path
    Q_INVOKABLE void noop();
    // Writes the test value; it is restored after keepSeconds (5 to 300) at the latest. Refused unless the no-op was
    // accepted and read back as the original: the way back has to be proven before anything changes.
    Q_INVOKABLE void apply(int keepSeconds);
    Q_INVOKABLE void restore();
    Q_INVOKABLE QString journal() const;
    // Development packages only: deletes the journal file and keeps the test's timer, to test the restore without it
    Q_INVOKABLE void forgetJournalFile();

private:
    struct Call { QString uri; QJsonObject params; };
    Call readCall(const QString &test) const;
    QJsonValue valueOf(const QString &test, const QJsonObject &reply, bool *present) const;
    // what: 0 the test value, 1 the original unchanged (the no-op), 2 and up the restore, one way per attempt
    Call writeCall(int what, int attempt = 0) const;
    bool restored(const QString &test, const QJsonValue &now, bool nowPresent, QString *how) const;
    void clearOwnRecord(const QString &why);
    bool saveJournal();
    void clearJournal();
    void restoreAttempt(int attempt, const QString &why);

    QString m_path, m_appId;
    bool m_dev;
    // the journal
    QString m_test;
    QJsonValue m_original;
    bool m_originalPresent = false, m_applied = false, m_haveJournal = false, m_noopOk = false;
    qint64 m_deadline = 0;
    QTimer m_limit;
};
