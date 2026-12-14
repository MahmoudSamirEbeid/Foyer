#include "system/Apps.h"
#include "platform/Host.h"
#include "platform/LunaBus.h"

#include <QFileInfo>
#include <QUrl>

static const QString kAm = QStringLiteral("luna://com.webos.applicationManager/");

QHash<int, QByteArray> AppsModel::roleNames() const
{
    return { { IdRole, "appId" }, { LaunchPointIdRole, "launchPointId" }, { TitleRole, "title" }, { IconRole, "icon" },
             { LargeIconRole, "largeIcon" }, { BgImageRole, "bgImage" }, { BgColorRole, "bgColor" }, { RemovableRole, "removable" },
             { SystemRole, "systemApp" } };
}

QVariant AppsModel::data(const QModelIndex &index, int role) const
{
    if (!index.isValid() || index.row() >= m_rows.size()) return QVariant();
    const QVariantMap &r = m_rows.at(index.row());
    switch (role) {
    case IdRole: return r.value(QStringLiteral("id"));
    case LaunchPointIdRole: return r.value(QStringLiteral("launchPointId"));
    case TitleRole: return r.value(QStringLiteral("title"));
    case IconRole: return r.value(QStringLiteral("icon"));
    case LargeIconRole: return r.value(QStringLiteral("largeIcon"));
    case BgImageRole: return r.value(QStringLiteral("bgImage"));
    case BgColorRole: return r.value(QStringLiteral("bgColor"));
    case RemovableRole: return r.value(QStringLiteral("removable"));
    case SystemRole: return r.value(QStringLiteral("systemApp"));
    }
    return QVariant();
}

// Icon paths arrive as plain file paths; QML wants URLs. Measured on the TV: store apps' icons (/media/cryptofs)
// and some system icons are outside what a Developer Mode app may read, so unreadable paths are dropped here and
// the card shows its letter tile instead of failing to load.
QVariantMap AppsModel::normalised(const QVariantMap &p)
{
    QVariantMap m = p;
    for (const char *k : { "icon", "largeIcon", "bgImage" }) {
        const QString v = m.value(QLatin1String(k)).toString();
        if (v.startsWith(QLatin1Char('/'))) m.insert(QLatin1String(k), QFileInfo(v).isReadable() ? QUrl::fromLocalFile(v).toString() : QString());
    }
    if (!m.contains(QStringLiteral("launchPointId"))) m.insert(QStringLiteral("launchPointId"), m.value(QStringLiteral("id")));
    // The TV names the app "id"; QML reads rows through get() as well as through roles, and both say "appId".
    if (m.contains(QStringLiteral("id"))) m.insert(QStringLiteral("appId"), m.value(QStringLiteral("id")));
    return m;
}

void AppsModel::reset(const QVariantList &points)
{
    beginResetModel();
    m_rows.clear();
    for (const QVariant &p : points) m_rows << normalised(p.toMap());
    endResetModel();
    emit countChanged();
}

void AppsModel::upsert(const QVariantMap &point)
{
    const QVariantMap p = normalised(point);
    const QString lp = p.value(QStringLiteral("launchPointId")).toString();
    for (int i = 0; i < m_rows.size(); ++i) {
        if (m_rows.at(i).value(QStringLiteral("launchPointId")).toString() == lp) {
            QVariantMap merged = m_rows.at(i);
            for (auto it = p.begin(); it != p.end(); ++it) merged.insert(it.key(), it.value());
            m_rows[i] = merged;
            emit dataChanged(index(i), index(i));
            return;
        }
    }
    beginInsertRows(QModelIndex(), m_rows.size(), m_rows.size());
    m_rows << p;
    endInsertRows();
    emit countChanged();
}

void AppsModel::remove(const QString &launchPointId)
{
    for (int i = 0; i < m_rows.size(); ++i) {
        if (m_rows.at(i).value(QStringLiteral("launchPointId")).toString() == launchPointId) {
            beginRemoveRows(QModelIndex(), i, i);
            m_rows.removeAt(i);
            endRemoveRows();
            emit countChanged();
            return;
        }
    }
}

int AppsModel::indexOf(const QString &appId) const
{
    for (int i = 0; i < m_rows.size(); ++i) if (m_rows.at(i).value(QStringLiteral("id")).toString() == appId) return i;
    return -1;
}

Apps::Apps(QObject *parent) : QObject(parent) {}

void Apps::start()
{
    auto *bus = LunaBus::instance();
    if (!bus->ready()) { setState(QStringLiteral("unavailable")); return; }
    // The first reply carries the whole list; later replies carry one change (added, removed, updated).
    bus->subscribe(kAm + QStringLiteral("listLaunchPoints"), {}, [this](bool ok, const QJsonObject &p) {
        if (!ok) { setState(QStringLiteral("refused")); return; }
        const QVariantMap m = p.toVariantMap();
        if (m.contains(QStringLiteral("launchPoints"))) { m_model.reset(m.value(QStringLiteral("launchPoints")).toList()); setState(QStringLiteral("ready")); return; }
        const QString change = m.value(QStringLiteral("change")).toString();
        if (change == QLatin1String("removed")) m_model.remove(m.value(QStringLiteral("launchPointId")).toString());
        else if (!change.isEmpty()) m_model.upsert(m);
    });
    bus->subscribe(kAm + QStringLiteral("getForegroundAppInfo"), {}, [this](bool ok, const QJsonObject &p) {
        if (!ok) return;
        const QString id = p.value(QStringLiteral("appId")).toString();
        if (id != m_foreground) { m_foreground = id; emit foregroundChanged(); }
    });
}

void Apps::launch(const QString &appId, const QVariantMap &params)
{
    QJsonObject req { { "id", appId } };
    if (!params.isEmpty()) req.insert(QStringLiteral("params"), QJsonObject::fromVariantMap(params));
    Host::log(QStringLiteral("launch ") + appId);
    LunaBus::instance()->call(kAm + QStringLiteral("launch"), req, [this, appId](bool ok, const QJsonObject &p) {
        emit launched(appId, ok, ok ? QString() : p.value(QStringLiteral("errorText")).toString());
    });
}

void Apps::checkInstalled(const QString &appId)
{
    LunaBus::instance()->call(kAm + QStringLiteral("getAppLoadStatus"), { { "appId", appId } }, [this, appId](bool ok, const QJsonObject &p) {
        if (ok) emit installedResult(appId, p.value(QStringLiteral("exist")).toBool());
    }, 3000);
}
