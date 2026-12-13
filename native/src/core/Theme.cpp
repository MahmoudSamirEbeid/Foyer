#include "core/Theme.h"
#include "platform/Host.h"

#include <QDir>
#include <QFile>
#include <QJsonDocument>
#include <QJsonObject>
#include <QRegularExpression>

namespace {
// Recursively converts every colour string under tokens.color (and nested maps) to Qt's notation.
QVariant convertColours(const QVariant &v)
{
    if (v.type() == QVariant::Map) {
        QVariantMap m = v.toMap();
        for (auto it = m.begin(); it != m.end(); ++it) it.value() = convertColours(it.value());
        return m;
    }
    if (v.type() == QVariant::String) return Theme::qtColor(v.toString());
    return v;
}

QVariantMap merged(QVariantMap base, const QVariantMap &over)
{
    for (auto it = over.begin(); it != over.end(); ++it) {
        if (it.value().type() == QVariant::Map && base.value(it.key()).type() == QVariant::Map)
            base.insert(it.key(), merged(base.value(it.key()).toMap(), it.value().toMap()));
        else
            base.insert(it.key(), it.value());
    }
    return base;
}
}

QString Theme::qtColor(const QString &css)
{
    static const QRegularExpression rgba(QStringLiteral("^#([0-9a-fA-F]{6})([0-9a-fA-F]{2})$"));
    const auto m = rgba.match(css);
    return m.hasMatch() ? QLatin1Char('#') + m.captured(2) + m.captured(1) : css;
}

Theme::Theme(const QString &dir, QObject *parent) : QObject(parent)
{
    const QStringList order { QStringLiteral("premiere"), QStringLiteral("arena"), QStringLiteral("mirage"), QStringLiteral("diwan") };
    for (const QString &sub : QDir(dir).entryList(QDir::Dirs | QDir::NoDotAndDotDot)) {
        QFile f(dir + QLatin1Char('/') + sub + QStringLiteral("/theme.json"));
        if (!f.open(QIODevice::ReadOnly)) continue;
        QVariantMap t = QJsonDocument::fromJson(f.readAll()).object().toVariantMap();
        if (t.value(QStringLiteral("format")).toString() != QLatin1String("foyer-theme/2")) { Host::log(QStringLiteral("theme: skipped ") + sub); continue; }
        QVariantMap tokens = t.value(QStringLiteral("tokens")).toMap();
        tokens.insert(QStringLiteral("color"), convertColours(tokens.value(QStringLiteral("color"))));
        t.insert(QStringLiteral("tokens"), tokens);
        m_themes.insert(t.value(QStringLiteral("preset")).toString(), t);
    }
    QStringList presets = m_themes.keys();
    std::sort(presets.begin(), presets.end(), [&](const QString &a, const QString &b) {
        const int ia = order.indexOf(a), ib = order.indexOf(b);
        return (ia < 0 ? 99 : ia) < (ib < 0 ? 99 : ib);
    });
    for (const QString &p : presets) {
        const QVariantMap t = m_themes.value(p).toMap();
        m_list << QVariantMap { { "id", t.value(QStringLiteral("id")) }, { "preset", p }, { "name", t.value(QStringLiteral("name")) },
                                { "description", t.value(QStringLiteral("description")) },
                                { "accent", t.value(QStringLiteral("tokens")).toMap().value(QStringLiteral("color")).toMap().value(QStringLiteral("accent")) } };
    }
    select(QStringLiteral("premiere"));
}

void Theme::select(const QString &presetId)
{
    const QString p = m_themes.contains(presetId) ? presetId : QStringLiteral("premiere");
    if (m_id == p && m_current.value(QStringLiteral("preset")).toString() == p) return;
    m_current = m_themes.value(p).toMap();
    m_id = p;
    emit changed();
}

void Theme::applyCustom(const QVariantMap &custom)
{
    const QString p = custom.value(QStringLiteral("preset")).toString();
    if (!m_themes.contains(p)) { Host::log(QStringLiteral("theme: custom theme with unknown preset ") + p); return; }
    QVariantMap t = m_themes.value(p).toMap();
    QVariantMap over = custom.value(QStringLiteral("tokens")).toMap();
    if (over.contains(QStringLiteral("color"))) over.insert(QStringLiteral("color"), convertColours(over.value(QStringLiteral("color"))));
    t.insert(QStringLiteral("tokens"), merged(t.value(QStringLiteral("tokens")).toMap(), over));
    if (custom.contains(QStringLiteral("name"))) t.insert(QStringLiteral("name"), custom.value(QStringLiteral("name")));
    t.insert(QStringLiteral("id"), custom.value(QStringLiteral("id")));
    m_current = t;
    m_id = custom.value(QStringLiteral("id")).toString();
    emit changed();
}
