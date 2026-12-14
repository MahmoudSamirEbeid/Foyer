// Starts and stops the Home-button helper (native/helper/foyer-home.c, run as `bin/foyer --home-helper`;
// docs/native/home-replacement.md, Stage 3). The helper runs in its own session, so it outlives Foyer when the TV
// closes Foyer.
//
// Only the read-only "observe" mode can be started from here, and only in development packages: it measures what the
// helper would see (Home presses, the app in front, power changes) and what it costs, without changing anything.
// The "relay" mode, which makes the Home button open Foyer, needs the owner's separate approval; nothing in Foyer
// starts it until that approval is given.
#pragma once
#include <QObject>

class HomeHelper : public QObject {
    Q_OBJECT
public:
    HomeHelper(const QString &appDir, const QString &dataDir, const QString &appId, bool dev, QObject *parent = nullptr);
    // A running helper's pid and mode ("1234 observe"), or "" when none is running
    Q_INVOKABLE QString running() const;
    // Starts the observer for `seconds` (at most a day). False when not a development package, or one is running.
    Q_INVOKABLE bool observe(int seconds);
    // Asks a running helper to stop (SIGTERM; it releases everything and exits)
    Q_INVOKABLE void stop();
    // Development packages only: one key press (Home is 773) on the Magic Remote's input device after delayMs, from a
    // detached process, so a test can press Home while another app is in front and Foyer has been closed
    Q_INVOKABLE bool pressLater(int code, int delayMs);

private:
    int runningPid() const;
    QString m_bin, m_dataDir, m_appId;
    bool m_dev;
};
