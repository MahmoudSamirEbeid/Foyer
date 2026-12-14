#include "core/ContentPack.h"
#include "platform/Host.h"

#include <QCryptographicHash>
#include <QElapsedTimer>
#include <QFile>
#include <QJSEngine>
#include <QJsonDocument>
#include <QJsonObject>
#include <QSaveFile>
#include <QUrl>

ContentPack::ContentPack(const QString &dir, const QString &cacheFile, QObject *parent) : QObject(parent)
{
    const QString file = dir + QStringLiteral("/pack.js");
    QFile f(file);
    if (!f.open(QIODevice::ReadOnly)) { m_error = QStringLiteral("no content pack"); return; }
    QElapsedTimer t; t.start();
    const QByteArray src = f.readAll();
    const QString sum = QString::fromLatin1(QCryptographicHash::hash(src, QCryptographicHash::Sha1).toHex());
    bool fromCache = false;
    if (!cacheFile.isEmpty()) {
        QFile c(cacheFile);
        if (c.open(QIODevice::ReadOnly)) {
            const QJsonObject o = QJsonDocument::fromJson(c.readAll()).object();
            if (o.value(QStringLiteral("sha1")).toString() == sum && o.value(QStringLiteral("pack")).isObject()) {
                m_data = o.value(QStringLiteral("pack")).toObject().toVariantMap();
                fromCache = true;
            }
        }
    }
    if (!fromCache) {
        QJSEngine js;   // no extensions: no console, no timers, no network, nothing of Foyer's
        js.globalObject().setProperty(QStringLiteral("window"), js.newObject());
        const QJSValue r = js.evaluate(QString::fromUtf8(src), file);
        if (r.isError()) { m_error = r.toString(); Host::log(QStringLiteral("pack: ") + m_error); return; }
        const QJSValue json = js.evaluate(QStringLiteral("JSON.stringify(window.FOYER_PACK || null)"));
        QJsonParseError e;
        const QJsonDocument doc = QJsonDocument::fromJson(json.toString().toUtf8(), &e);
        if (e.error != QJsonParseError::NoError || !doc.isObject()) { m_error = QStringLiteral("pack.js did not set window.FOYER_PACK"); return; }
        m_data = doc.object().toVariantMap();
        if (!cacheFile.isEmpty()) {   // only the TV's own copy of what pack.js already holds, in Foyer's data folder
            QSaveFile c(cacheFile);
            if (c.open(QIODevice::WriteOnly)) {
                c.write(QJsonDocument(QJsonObject { { QStringLiteral("sha1"), sum }, { QStringLiteral("pack"), doc.object() } }).toJson(QJsonDocument::Compact));
                c.commit();
            }
        }
    }
    if (m_data.value(QStringLiteral("format")).toString() != QLatin1String("foyer-pack/1")) {
        m_error = QStringLiteral("unsupported pack format: ") + m_data.value(QStringLiteral("format")).toString();
        m_data.clear();
        return;
    }
    m_baseUrl = QUrl::fromLocalFile(file).toString();
    Host::log(QStringLiteral("pack: %1 read in %2 ms (%3)").arg(m_data.value(QStringLiteral("name")).toString()).arg(t.elapsed())
              .arg(fromCache ? QStringLiteral("from its cache") : QStringLiteral("pack.js evaluated")));
}
