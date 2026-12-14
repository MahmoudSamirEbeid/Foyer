#include "core/Clock.h"
#include "core/I18n.h"
#include "platform/Host.h"

#include <dlfcn.h>

namespace {
// The ICU C API (stable since ICU 4), looked up at run time with ICU's version suffix (udat_open_70 and so on).
typedef void *(*UdatOpen)(int, int, const char *, const char16_t *, int32_t, const char16_t *, int32_t, int *);
typedef int32_t (*UdatFormat)(const void *, double, char16_t *, int32_t, void *, int *);
typedef void (*UdatClose)(void *);
struct Icu { UdatOpen open = nullptr; UdatFormat format = nullptr; UdatClose close = nullptr; bool tried = false; };

Icu &icu()
{
    static Icu i;
    if (i.tried) return i;
    i.tried = true;
    for (int v = 80; v >= 60 && !i.open; --v) {
        const QByteArray lib = "libicui18n.so." + QByteArray::number(v);
        void *h = dlopen(lib.constData(), RTLD_NOW | RTLD_GLOBAL);
        if (!h) continue;
        const QByteArray s = "_" + QByteArray::number(v);
        i.open = reinterpret_cast<UdatOpen>(dlsym(h, QByteArray("udat_open" + s).constData()));
        i.format = reinterpret_cast<UdatFormat>(dlsym(h, QByteArray("udat_format" + s).constData()));
        i.close = reinterpret_cast<UdatClose>(dlsym(h, QByteArray("udat_close" + s).constData()));
        if (!(i.open && i.format && i.close)) i.open = nullptr;
        else Host::log(QStringLiteral("hijri: ICU %1").arg(v));
    }
    return i;
}
const int UDAT_LONG = 1, UDAT_NONE = -1;
}

Clock::Clock(I18n *i18n, QObject *parent) : QObject(parent), m_i18n(i18n)
{
    m_timer.setSingleShot(true);
    m_timer.setTimerType(Qt::CoarseTimer);
    connect(&m_timer, &QTimer::timeout, this, [this] { m_now = QDateTime::currentDateTime(); emit tick(); arm(); });
    connect(i18n, &I18n::changed, this, &Clock::tick);   // the Hijri text follows the language
    arm();
}

void Clock::arm()
{
    const QTime t = QTime::currentTime();
    m_timer.start(qMax(200, (60 - t.second()) * 1000 - t.msec() + 50));
}

void Clock::setActive(bool on)
{
    if (on) { m_now = QDateTime::currentDateTime(); emit tick(); arm(); }
    else m_timer.stop();
}

QString Clock::daypart() const
{
    const int h = m_now.time().hour();
    return h >= 5 && h < 8 ? QStringLiteral("dawn") : h >= 8 && h < 16 ? QStringLiteral("day") : h >= 16 && h < 19 ? QStringLiteral("dusk") : QStringLiteral("night");
}

bool Clock::hijriAvailable() const { return icu().open != nullptr; }

QString Clock::hijriOf(const QDateTime &d) const
{
    Icu &i = icu();
    if (!i.open) return QString();
    // As the web build: ar-EG or en-GB with the Umm al-Qura calendar; Latin digits in Arabic when chosen
    QByteArray loc = m_i18n->rtl() ? "ar_EG@calendar=islamic-umalqura" : "en_GB@calendar=islamic-umalqura";
    if (m_i18n->rtl() && m_i18n->digits() == QLatin1String("latn")) loc += ";numbers=latn";
    int status = 0;
    void *fmt = i.open(UDAT_NONE, UDAT_LONG, loc.constData(), nullptr, -1, nullptr, -1, &status);
    if (!fmt || status > 0) return QString();
    char16_t buf[128];
    status = 0;
    const int32_t n = i.format(fmt, double(d.toMSecsSinceEpoch()), buf, 128, nullptr, &status);
    i.close(fmt);
    return status > 0 ? QString() : QString::fromUtf16(buf, qMin(n, 127));
}
