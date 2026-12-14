// The time, ticking once a minute on the minute (no per-second timer: nothing on screen shows seconds), and the Hijri
// date. Hijri dates use ICU's Umm al-Qura calendar, the same data the web build gets from the browser's Intl. ICU is
// already loaded by the TV's Qt (libicui18n.so.70), so this adds no memory; off the TV the Hijri date is empty.
#pragma once
#include <QDateTime>
#include <QObject>
#include <QTimer>

class I18n;

class Clock : public QObject {
    Q_OBJECT
    Q_PROPERTY(QDateTime now READ now NOTIFY tick)
    Q_PROPERTY(QString daypart READ daypart NOTIFY tick)
    Q_PROPERTY(QString hijri READ hijri NOTIFY tick)
    Q_PROPERTY(bool hijriAvailable READ hijriAvailable CONSTANT)
public:
    explicit Clock(I18n *i18n, QObject *parent = nullptr);
    QDateTime now() const { return m_now; }
    QString daypart() const;   // dawn, day, dusk or night, as the web build's photo rotation uses
    QString hijri() const { return hijriOf(m_now); }
    bool hijriAvailable() const;
    Q_INVOKABLE QString hijriOf(const QDateTime &d) const;
    // Runs the minute timer only while Foyer is on screen.
    void setActive(bool on);

signals:
    void tick();

private:
    void arm();
    I18n *m_i18n;
    QDateTime m_now = QDateTime::currentDateTime();
    QTimer m_timer;
};
