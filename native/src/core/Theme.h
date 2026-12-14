// The Theme Engine on the native side. Reads the same foyer-theme/2 files as the web build (themes/<id>/theme.json,
// copied into the package), converts CSS colours (#rrggbbaa) to Qt's #aarrggbb, and exposes the current theme's tokens.
// A custom theme (an imported theme the owner kept) is a preset plus token overrides, as in the web build.
#pragma once
#include <QObject>
#include <QVariantList>
#include <QVariantMap>

class Theme : public QObject {
    Q_OBJECT
    Q_PROPERTY(QString id READ id NOTIFY changed)
    Q_PROPERTY(QString preset READ preset NOTIFY changed)
    Q_PROPERTY(QVariantMap tokens READ tokens NOTIFY changed)
    Q_PROPERTY(QVariantMap ambient READ ambient NOTIFY changed)   // { source, clock, idleMinutes }: Ambient Mode
    Q_PROPERTY(QVariantMap current READ current NOTIFY changed)
    Q_PROPERTY(QVariantList available READ available CONSTANT)
public:
    explicit Theme(const QString &dir, QObject *parent = nullptr);
    QString id() const { return m_id; }
    QString preset() const { return m_current.value(QStringLiteral("preset")).toString(); }
    QVariantMap tokens() const { return m_current.value(QStringLiteral("tokens")).toMap(); }
    QVariantMap ambient() const { return m_current.value(QStringLiteral("ambient")).toMap(); }
    QVariantMap current() const { return m_current; }
    QVariantList available() const { return m_list; }

    // Selects a built-in theme by preset id (premiere, arena, mirage, diwan). Unknown ids fall back to premiere.
    Q_INVOKABLE void select(const QString &presetId);
    // Applies a custom theme: { id, name, preset, tokens } with tokens overriding the preset's.
    Q_INVOKABLE void applyCustom(const QVariantMap &custom);
    // "#rrggbbaa" -> "#aarrggbb"; other forms unchanged.
    Q_INVOKABLE static QString qtColor(const QString &css);

signals:
    void changed();

private:
    QVariantMap m_themes;   // preset -> theme document (colours already converted)
    QVariantList m_list;
    QVariantMap m_current;
    QString m_id;
};
