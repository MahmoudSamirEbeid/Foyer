#include "core/ContentPack.h"
#include "platform/Host.h"

#include <QElapsedTimer>
#include <QFile>
#include <QJSEngine>
#include <QJsonDocument>
#include <QJsonObject>
#include <QUrl>

ContentPack::ContentPack(const QString &dir, QObject *parent) : QObject(parent)
{
    const QString file = dir + QStringLiteral("/pack.js");
    QFile f(file);
    if (!f.open(QIODevice::ReadOnly)) { m_error = QStringLiteral("no content pack"); return; }
    QElapsedTimer t; t.start();
    {
        QJSEngine js;   // no extensions: no console, no timers, no network, nothing of Foyer's
        js.globalObject().setProperty(QStringLiteral("window"), js.newObject());
        const QJSValue r = js.evaluate(QString::fromUtf8(f.readAll()), file);
        if (r.isError()) { m_error = r.toString(); Host::log(QStringLiteral("pack: ") + m_error); return; }
        const QJSValue json = js.evaluate(QStringLiteral("JSON.stringify(window.FOYER_PACK || null)"));
        QJsonParseError e;
        const QJsonDocument doc = QJsonDocument::fromJson(json.toString().toUtf8(), &e);
        if (e.error != QJsonParseError::NoError || !doc.isObject()) { m_error = QStringLiteral("pack.js did not set window.FOYER_PACK"); return; }
        m_data = doc.object().toVariantMap();
    }
    if (m_data.value(QStringLiteral("format")).toString() != QLatin1String("foyer-pack/1")) {
        m_error = QStringLiteral("unsupported pack format: ") + m_data.value(QStringLiteral("format")).toString();
        m_data.clear();
        return;
    }
    m_baseUrl = QUrl::fromLocalFile(file).toString();
    Host::log(QStringLiteral("pack: %1 read in %2 ms").arg(m_data.value(QStringLiteral("name")).toString()).arg(t.elapsed()));
}
