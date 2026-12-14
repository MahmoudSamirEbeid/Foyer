// Registers Foyer's lifecycle with the TV's application manager (SAM). The TV then tells Foyer when it is launched again
// while running (relaunch: the Home button or a Home integration) and when it must close (close: another app or input
// took the screen; reason "memoryReclaim" on this TV). Foyer never stays resident: on close it saves and exits.
#pragma once
#include <QObject>
#include <QVariantMap>

class Lifecycle : public QObject {
    Q_OBJECT
    Q_PROPERTY(bool registered READ registered NOTIFY registeredChanged)
public:
    using QObject::QObject;
    void start();
    bool registered() const { return m_registered; }

signals:
    void registeredChanged();
    void relaunched(const QVariantMap &params);
    // Emitted before Foyer exits: QML saves its view state in handlers connected to this signal.
    void closing(const QString &reason);
    void lifecycleEvent(const QString &name, const QVariantMap &payload);

private:
    bool m_registered = false;
};
