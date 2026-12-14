// Read-only probes for the Home-replacement research (docs/native/home-replacement.md, Stage 0). Development packages
// only. Every call here reads; none sets, launches or closes anything. Each reply or refusal goes to run.log.
#pragma once
#include <QObject>
#include <QStringList>

class Probe : public QObject {
    Q_OBJECT
public:
    explicit Probe(bool enabled, QObject *parent = nullptr) : QObject(parent), m_enabled(enabled) {}
    // files: a few app icon paths to test whether Foyer may read them. watchMs: how long to log app life events.
    Q_INVOKABLE void run(const QStringList &files, int watchMs);

private:
    bool m_enabled;
};
