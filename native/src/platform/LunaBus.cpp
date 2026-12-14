#include "platform/LunaBus.h"

#include <QElapsedTimer>
#include <QJsonDocument>
#include <QJsonValue>
#include <QStringList>
#include <QVariant>
#include <QTimer>
#include <QCoreApplication>
#include <dlfcn.h>
#include <unistd.h>

// The public libluna-service2 C API, declared by hand (no headers or libraries from the TV are needed to build).
namespace {
struct LSHandle;
struct LSMessage;
typedef unsigned long LSMessageToken;
struct LSError { int error_code; char *message; const char *file; int line; const char *func; void *padding; unsigned long magic; char spare[64]; };
typedef bool (*LSFilterFunc)(LSHandle *, LSMessage *, void *);

struct Api {
    bool (*Register)(const char *, LSHandle **, LSError *) = nullptr;
    bool (*GmainContextAttach)(LSHandle *, void *, LSError *) = nullptr;
    bool (*Call)(LSHandle *, const char *, const char *, LSFilterFunc, void *, LSMessageToken *, LSError *) = nullptr;
    bool (*CallOneReply)(LSHandle *, const char *, const char *, LSFilterFunc, void *, LSMessageToken *, LSError *) = nullptr;
    bool (*CallCancel)(LSHandle *, LSMessageToken, LSError *) = nullptr;
    const char *(*MessageGetPayload)(LSMessage *) = nullptr;
    void (*ErrorInit)(LSError *) = nullptr;
    void (*ErrorFree)(LSError *) = nullptr;
    void *(*mainContextDefault)() = nullptr;
    bool complete() const { return Register && GmainContextAttach && Call && CallOneReply && CallCancel && MessageGetPayload && ErrorInit && ErrorFree && mainContextDefault; }
} ls;

QString errorText(LSError &e)
{
    QString t = QStringLiteral("%1 %2").arg(e.error_code).arg(QString::fromUtf8(e.message ? e.message : "?"));
    ls.ErrorFree(&e);
    return t;
}

bool onMessage(LSHandle *, LSMessage *m, void *ctx)
{
    LunaBus::instance()->deliver(qint64(reinterpret_cast<intptr_t>(ctx)), ls.MessageGetPayload(m));
    return true;
}

template <typename T> void bind(void *lib, T &fn, const char *name) { fn = reinterpret_cast<T>(dlsym(lib, name)); }
}

LunaBus *LunaBus::instance()
{
    static LunaBus *bus = new LunaBus(QCoreApplication::instance());
    return bus;
}

LunaBus::LunaBus(QObject *parent) : QObject(parent) {}

bool LunaBus::open(const QString &appId)
{
    QElapsedTimer t; t.start();
    void *lib = dlopen("libluna-service2.so.3", RTLD_NOW | RTLD_GLOBAL);
    void *glib = dlopen("libglib-2.0.so.0", RTLD_NOW | RTLD_GLOBAL);
    if (lib && glib) {
        bind(lib, ls.Register, "LSRegister");
        bind(lib, ls.GmainContextAttach, "LSGmainContextAttach");
        bind(lib, ls.Call, "LSCall");
        bind(lib, ls.CallOneReply, "LSCallOneReply");
        bind(lib, ls.CallCancel, "LSCallCancel");
        bind(lib, ls.MessageGetPayload, "LSMessageGetPayload");
        bind(lib, ls.ErrorInit, "LSErrorInit");
        bind(lib, ls.ErrorFree, "LSErrorFree");
        bind(glib, ls.mainContextDefault, "g_main_context_default");
    }
    if (!lib || !glib || !ls.complete()) {
        m_status = { { "ok", false }, { "error", QStringLiteral("no bus on this system") } };
        return false;
    }
    // The app ID first: that is the identity the TV grants permissions to. Then a per-process name, then anonymous.
    const QString names[] = { appId, appId + QLatin1Char('-') + QString::number(getpid()), QString() };
    QStringList errors;
    LSHandle *h = nullptr;
    QString used;
    for (const QString &n : names) {
        LSError e; ls.ErrorInit(&e);
        const QByteArray name = n.toUtf8();
        if (ls.Register(n.isEmpty() ? nullptr : name.constData(), &h, &e)) { used = n.isEmpty() ? QStringLiteral("(anonymous)") : n; break; }
        errors << errorText(e);
        h = nullptr;
    }
    if (!h) {
        m_status = { { "ok", false }, { "error", errors.join(QStringLiteral("; ")) } };
        return false;
    }
    LSError e; ls.ErrorInit(&e);
    if (!ls.GmainContextAttach(h, ls.mainContextDefault(), &e)) {
        m_status = { { "ok", false }, { "error", QString(QStringLiteral("attach: ") + errorText(e)) } };
        return false;
    }
    m_handle = h;
    m_status = { { "ok", true }, { "name", used }, { "ms", double(t.nsecsElapsed()) / 1e6 }, { "refusedNames", errors.join(QStringLiteral("; ")) } };
    return true;
}

qint64 LunaBus::call(const QString &uri, const QJsonObject &params, Reply cb, int timeoutMs)
{
    return send(uri, params, std::move(cb), true, timeoutMs);
}

qint64 LunaBus::subscribe(const QString &uri, const QJsonObject &params, Reply cb, bool addSubscribeKey)
{
    QJsonObject p = params;
    if (addSubscribeKey) p.insert(QStringLiteral("subscribe"), true);
    return send(uri, p, std::move(cb), false, 0);
}

qint64 LunaBus::send(const QString &uri, QJsonObject params, Reply cb, bool once, int timeoutMs)
{
    const qint64 id = m_next++;
    m_pending.insert(id, Pending { uri, std::move(cb), 0, once });
    if (!m_handle) {
        QTimer::singleShot(0, this, [this, id] { finish(id, false, { { "errorText", "no-bus" } }); });
        return id;
    }
    const QByteArray u = uri.toUtf8(), p = QJsonDocument(params).toJson(QJsonDocument::Compact);
    LSError e; ls.ErrorInit(&e);
    LSMessageToken token = 0;
    auto *h = static_cast<LSHandle *>(m_handle);
    void *ctx = reinterpret_cast<void *>(intptr_t(id));
    const bool sent = once ? ls.CallOneReply(h, u.constData(), p.constData(), onMessage, ctx, &token, &e)
                           : ls.Call(h, u.constData(), p.constData(), onMessage, ctx, &token, &e);
    if (!sent) {
        const QString err = errorText(e);
        QTimer::singleShot(0, this, [this, id, err] { finish(id, false, { { "errorText", err } }); });
        return id;
    }
    m_pending[id].token = token;
    if (once && timeoutMs > 0)
        QTimer::singleShot(timeoutMs, this, [this, id] { if (m_pending.contains(id)) finish(id, false, { { "errorText", "timeout" } }); });
    return id;
}

void LunaBus::deliver(qint64 id, const char *payload)
{
    if (!m_pending.contains(id)) return;   // cancelled or timed out: a late reply is dropped
    QJsonParseError pe;
    const QJsonObject o = QJsonDocument::fromJson(QByteArray(payload ? payload : "{}"), &pe).object();
    const bool ok = pe.error == QJsonParseError::NoError && o.value(QStringLiteral("returnValue")).toBool(true);
    finish(id, ok, pe.error == QJsonParseError::NoError ? o : QJsonObject { { "errorText", "bad-response" } });
}

void LunaBus::finish(qint64 id, bool ok, const QJsonObject &payload)
{
    auto it = m_pending.find(id);
    if (it == m_pending.end()) return;
    Reply cb = it->cb;
    const QString uri = it->uri;
    if (it->once) m_pending.erase(it);
    if (!ok) emit failed(uri, payload.value(QStringLiteral("errorText")).toString(payload.value(QStringLiteral("errorCode")).toVariant().toString()));
    if (cb) cb(ok, payload);
}

void LunaBus::cancel(qint64 id)
{
    auto it = m_pending.find(id);
    if (it == m_pending.end()) return;
    if (m_handle && it->token) { LSError e; ls.ErrorInit(&e); if (!ls.CallCancel(static_cast<LSHandle *>(m_handle), it->token, &e)) ls.ErrorFree(&e); }
    m_pending.erase(it);
}
