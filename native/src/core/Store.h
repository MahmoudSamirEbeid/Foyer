// Foyer's saved state, one JSON file (format foyer-native-state/1):
//   settings  the owner's choices, the same keys as the web build's settings (theme, lang, digits, apps, ...)
//   view      where Foyer was when it closed (screen, focused item, row positions), restored on the next launch
// Writes are debounced and atomic (a temporary file, then a rename), and forced on close.
#pragma once
#include <QObject>
#include <QTimer>
#include <QVariantMap>

class Store : public QObject {
    Q_OBJECT
    Q_PROPERTY(QVariantMap settings READ settings NOTIFY settingsChanged)
    Q_PROPERTY(QVariantMap view READ view NOTIFY viewChanged)
    Q_PROPERTY(bool restored READ restored CONSTANT)
public:
    explicit Store(const QString &path, QObject *parent = nullptr);
    void load();
    QVariantMap settings() const { return m_settings; }
    QVariantMap view() const { return m_view; }
    bool restored() const { return m_restored; }

    Q_INVOKABLE QVariant get(const QString &key, const QVariant &fallback = QVariant()) const { return m_settings.value(key, fallback); }
    Q_INVOKABLE void set(const QString &key, const QVariant &value);
    Q_INVOKABLE void replaceSettings(const QVariantMap &all);
    Q_INVOKABLE void setView(const QString &key, const QVariant &value);
    Q_INVOKABLE bool flush();   // writes now if anything changed; true on success

signals:
    void settingsChanged();
    void viewChanged();

private:
    void touch();
    QString m_path;
    QVariantMap m_settings, m_view;
    bool m_dirty = false, m_restored = false;
    QTimer m_debounce;
};
