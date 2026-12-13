// The only code that talks to the Luna Service Bus. libluna-service2 and GLib are opened at run time (they are part of
// the TV's firmware, never shipped or linked), and the bus handle is attached to the GLib main context that Qt's event
// loop runs on the TV. Off the TV every call fails with "no-bus", asynchronously, so callers behave the same way.
#pragma once
#include <QHash>
#include <QJsonObject>
#include <QObject>
#include <functional>

class LunaBus : public QObject {
    Q_OBJECT
public:
    // ok is false when the service refused (returnValue:false), the call timed out or there is no bus.
    using Reply = std::function<void(bool ok, const QJsonObject &payload)>;

    static LunaBus *instance();
    // Register under the app ID (the TV grants a Developer Mode app its permissions only then). Falls back to an
    // anonymous handle, which the bus treats with the public policy. Returns true when any handle was obtained.
    bool open(const QString &appId);
    bool ready() const { return m_handle != nullptr; }
    QJsonObject status() const { return m_status; }

    // One request, first reply only. The callback runs once, on the main thread: reply, refusal or timeout.
    qint64 call(const QString &uri, const QJsonObject &params, Reply cb, int timeoutMs = 5000);
    // A subscription: the callback runs for every reply until cancel(). Adds "subscribe": true to the params unless
    // addSubscribeKey is false (registerApp streams events without it).
    qint64 subscribe(const QString &uri, const QJsonObject &params, Reply cb, bool addSubscribeKey = true);
    void cancel(qint64 id);

    // Internal: called from the bus callback with our id as context.
    void deliver(qint64 id, const char *payload);

signals:
    // Every refusal and timeout, for the run log and the reality labels.
    void failed(const QString &uri, const QString &error);

private:
    explicit LunaBus(QObject *parent = nullptr);
    struct Pending { QString uri; Reply cb; unsigned long token = 0; bool once = true; };
    qint64 send(const QString &uri, QJsonObject params, Reply cb, bool once, int timeoutMs);
    void finish(qint64 id, bool ok, const QJsonObject &payload);

    void *m_handle = nullptr;
    qint64 m_next = 1;
    QHash<qint64, Pending> m_pending;
    QJsonObject m_status;
};
