// A content pack (format foyer-pack/1): a folder with pack.js, which sets window.FOYER_PACK, and its artwork. The same
// packs as the web build. pack.js is evaluated in a separate, empty JavaScript engine that has no access to Foyer or the
// system, and only the resulting data is kept. Packs with private artwork stay out of Git and out of releases.
#pragma once
#include <QObject>
#include <QVariantMap>

class ContentPack : public QObject {
    Q_OBJECT
    Q_PROPERTY(bool loaded READ loaded CONSTANT)
    Q_PROPERTY(QString error READ error CONSTANT)
    Q_PROPERTY(QVariantMap data READ data CONSTANT)
    Q_PROPERTY(QString baseUrl READ baseUrl CONSTANT)
public:
    // cacheFile: where the pack's evaluated data is kept between starts (empty: none). pack.js is run in a JS engine
    // only when the cache is missing or was made from a different pack.js (SHA-1); that saves ~100 ms a start.
    explicit ContentPack(const QString &dir, const QString &cacheFile = QString(), QObject *parent = nullptr);
    bool loaded() const { return !m_data.isEmpty(); }
    QString error() const { return m_error; }
    QVariantMap data() const { return m_data; }
    QString baseUrl() const { return m_baseUrl; }   // file:///.../content/pack.js, for resolving relative asset paths

private:
    QVariantMap m_data;
    QString m_error, m_baseUrl;
};
