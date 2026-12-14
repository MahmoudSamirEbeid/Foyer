// The TV's installed apps (launch points) and the app in front, kept current by subscriptions, and launching.
// Measured on the reference TV: listLaunchPoints, getForegroundAppInfo and launch are allowed to a compiled app that
// registers under its own app ID (they are refused to web apps).
#pragma once
#include <QAbstractListModel>
#include <QVariantMap>

class AppsModel : public QAbstractListModel {
    Q_OBJECT
    Q_PROPERTY(int count READ rowCount NOTIFY countChanged)
public:
    enum Role { IdRole = Qt::UserRole + 1, LaunchPointIdRole, TitleRole, IconRole, LargeIconRole, BgImageRole, BgColorRole, RemovableRole, SystemRole };
    using QAbstractListModel::QAbstractListModel;
    int rowCount(const QModelIndex &parent = QModelIndex()) const override { return parent.isValid() ? 0 : m_rows.size(); }
    QVariant data(const QModelIndex &index, int role) const override;
    QHash<int, QByteArray> roleNames() const override;
    void reset(const QVariantList &points);
    void upsert(const QVariantMap &point);
    void remove(const QString &launchPointId);
    Q_INVOKABLE QVariantMap get(int row) const { return row >= 0 && row < m_rows.size() ? m_rows.at(row) : QVariantMap(); }
    Q_INVOKABLE int indexOf(const QString &appId) const;

signals:
    void countChanged();

private:
    static QVariantMap normalised(const QVariantMap &p);
    QList<QVariantMap> m_rows;
};

class Apps : public QObject {
    Q_OBJECT
    Q_PROPERTY(QObject *model READ model CONSTANT)
    Q_PROPERTY(QString foreground READ foreground NOTIFY foregroundChanged)
    Q_PROPERTY(QString state READ state NOTIFY stateChanged)   // loading | ready | refused | unavailable
public:
    explicit Apps(QObject *parent = nullptr);
    void start();
    QObject *model() { return &m_model; }
    QString foreground() const { return m_foreground; }
    QString state() const { return m_state; }

    // Opens an app or input by ID. The result arrives as launched(id, ok, error).
    Q_INVOKABLE void launch(const QString &appId, const QVariantMap &params = QVariantMap());
    Q_INVOKABLE void checkLauncherRoles(bool recover);
    // true/false when the TV says whether an app is installed, through installedResult(appId, installed)
    Q_INVOKABLE void checkInstalled(const QString &appId);

signals:
    void foregroundChanged();
    void stateChanged();
    void launched(const QString &appId, bool ok, const QString &error);
    void installedResult(const QString &appId, bool installed);

private:
    void setState(const QString &s) { if (s != m_state) { m_state = s; emit stateChanged(); } }
    AppsModel m_model;
    void launchThroughSam(const QString &appId, const QVariantMap &params);
    QString m_foreground, m_state = QStringLiteral("loading");
};
