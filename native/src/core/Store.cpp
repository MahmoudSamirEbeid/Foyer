#include "core/Store.h"
#include "platform/Host.h"

#include <QDateTime>
#include <QFile>
#include <QJSValue>
#include <QJsonDocument>
#include <QJsonObject>
#include <QSaveFile>

static const char kFormat[] = "foyer-native-state/1";

// A JavaScript object passed from QML arrives as a QJSValue inside the QVariant, which the JSON writer turns into
// null (measured on the TV: the saved view was null). Convert it to plain maps and lists first.
static QVariant plain(const QVariant &v)
{
    return v.userType() == qMetaTypeId<QJSValue>() ? v.value<QJSValue>().toVariant() : v;
}

Store::Store(const QString &path, QObject *parent) : QObject(parent), m_path(path)
{
    m_debounce.setSingleShot(true);
    m_debounce.setInterval(400);
    connect(&m_debounce, &QTimer::timeout, this, [this] { flush(); });
}

void Store::load()
{
    QFile f(m_path);
    if (!f.open(QIODevice::ReadOnly)) return;
    QJsonParseError e;
    const QJsonObject o = QJsonDocument::fromJson(f.readAll(), &e).object();
    if (e.error != QJsonParseError::NoError || o.value(QStringLiteral("format")).toString() != QLatin1String(kFormat)) {
        Host::log(QStringLiteral("state: unreadable %1, starting fresh").arg(m_path));
        return;
    }
    m_settings = o.value(QStringLiteral("settings")).toObject().toVariantMap();
    m_view = o.value(QStringLiteral("view")).toObject().toVariantMap();
    m_restored = true;
}

void Store::set(const QString &key, const QVariant &raw)
{
    const QVariant value = plain(raw);
    if (m_settings.value(key) == value) return;
    m_settings.insert(key, value);
    emit settingsChanged();
    touch();
}

void Store::replaceSettings(const QVariantMap &all)
{
    if (all == m_settings) return;
    m_settings = all;
    emit settingsChanged();
    touch();
}

void Store::setView(const QString &key, const QVariant &raw)
{
    const QVariant value = plain(raw);
    if (m_view.value(key) == value) return;
    m_view.insert(key, value);
    emit viewChanged();
    touch();
}

void Store::touch()
{
    m_dirty = true;
    m_debounce.start();
}

bool Store::flush()
{
    m_debounce.stop();
    if (!m_dirty) return true;
    QJsonObject o {
        { "format", QLatin1String(kFormat) },
        { "savedAt", QDateTime::currentDateTimeUtc().toString(Qt::ISODate) },
        { "settings", QJsonObject::fromVariantMap(m_settings) },
        { "view", QJsonObject::fromVariantMap(m_view) },
    };
    QSaveFile f(m_path);
    if (!f.open(QIODevice::WriteOnly) || f.write(QJsonDocument(o).toJson(QJsonDocument::Compact)) < 0 || !f.commit()) {
        Host::log(QStringLiteral("state: write failed %1").arg(m_path));
        return false;
    }
    m_dirty = false;
    return true;
}
