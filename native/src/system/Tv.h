// The TV's inputs, sound and power state, kept current by subscriptions while Foyer is on screen, and the TV settings
// Foyer reads. Writes are limited to what has been tested on the reference TV: volume, mute and switching inputs.
// Switching to an input is always the owner's action (a press in Foyer); Foyer never switches inputs by itself.
#pragma once
#include <QJsonObject>
#include <QObject>
#include <QVariantList>
#include <QVariantMap>

class Inputs : public QObject {
    Q_OBJECT
    Q_PROPERTY(QVariantList list READ list NOTIFY changed)   // [{ id: "HDMI_1", port: 1, label, connected, appId }]
    Q_PROPERTY(QString state READ state NOTIFY changed)
public:
    using QObject::QObject;
    void start();
    QVariantList list() const { return m_list; }
    QString state() const { return m_state; }

signals:
    void changed();

private:
    QVariantList m_list;
    QString m_state = QStringLiteral("loading");
};

class Audio : public QObject {
    Q_OBJECT
    Q_PROPERTY(int volume READ volume NOTIFY changed)
    Q_PROPERTY(bool muted READ muted NOTIFY changed)
    Q_PROPERTY(bool known READ known NOTIFY changed)   // false until the TV has answered
public:
    using QObject::QObject;
    void start();
    int volume() const { return m_volume; }
    bool muted() const { return m_muted; }
    bool known() const { return m_known; }
    Q_INVOKABLE void setVolume(int v);
    Q_INVOKABLE void setMuted(bool m);

signals:
    void changed();
    void refused(const QString &what);

private:
    void apply(const QJsonObject &p);
    int m_volume = 0;
    bool m_muted = false, m_known = false;
};

class Power : public QObject {
    Q_OBJECT
    Q_PROPERTY(QString state READ state NOTIFY changed)   // "Active", "Screen Off", "Active Standby", ... as the TV reports
public:
    using QObject::QObject;
    void start();
    QString state() const { return m_state; }

signals:
    void changed();

private:
    QString m_state;
};

class TvSettings : public QObject {
    Q_OBJECT
public:
    using QObject::QObject;
    // Reads keys from one settings category; the answer arrives as read(category, values, ok).
    Q_INVOKABLE void get(const QString &category, const QStringList &keys);

signals:
    void read(const QString &category, const QVariantMap &values, bool ok);
};

