// Read-only probes for the Home-replacement research (docs/native/home-replacement.md, Stage 0). Development packages
// only. Every call in run() reads; none sets, launches or closes anything. Each reply or refusal goes to run.log.
#pragma once
#include <QObject>
#include <QStringList>

class Probe : public QObject {
    Q_OBJECT
public:
    explicit Probe(bool enabled, QObject *parent = nullptr) : QObject(parent), m_enabled(enabled) {}
    // files: a few app icon paths to test whether Foyer may read them. watchMs: how long to log app life events.
    Q_INVOKABLE void run(const QStringList &files, int watchMs);
    // One press and release of an evdev key code (773 Home, 412 Back), written to the Magic Remote's input device so
    // that it takes the TV's own path (compositor, LG's Home handling) as a real press would. The device is opened,
    // written and closed; nothing is grabbed or held. Used to test the Home key policy (Stage 1) without the owner.
    Q_INVOKABLE void injectKey(int code);
    // Development packages only: one Luna call, its whole reply in the log (research; the caller chooses the call)
    Q_INVOKABLE void call(const QString &uri, const QString &json);

private:
    bool m_enabled;
};
