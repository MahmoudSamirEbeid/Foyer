#include "core/I18n.h"
#include "platform/Host.h"

#include <QDateTime>
#include <QFile>
#include <QJsonDocument>
#include <QJsonObject>
#include <QRegularExpression>

I18n::I18n(const QString &stringsFile, QObject *parent) : QObject(parent)
{
    QFile f(stringsFile);
    if (f.open(QIODevice::ReadOnly)) {
        const QVariantMap doc = QJsonDocument::fromJson(f.readAll()).object().toVariantMap();
        m_all = doc.value(QStringLiteral("strings")).toMap();
        m_allGenres = doc.value(QStringLiteral("genres")).toMap();
    } else {
        Host::log(QStringLiteral("i18n: missing ") + stringsFile);
    }
    rebuild();
}

void I18n::setLang(const QString &l)
{
    const QString v = l == QLatin1String("ar") ? l : QStringLiteral("en");
    if (v == m_lang) return;
    m_lang = v;
    rebuild();
}

void I18n::setDigits(const QString &d)
{
    const QString v = d == QLatin1String("latn") ? d : QStringLiteral("arab");
    if (v == m_digits) return;
    m_digits = v;
    rebuild();
}

void I18n::rebuild()
{
    const int i = rtl() ? 1 : 0;
    m_t.clear();
    for (auto it = m_all.cbegin(); it != m_all.cend(); ++it) {
        const QVariantList pair = it.value().toList();
        if (pair.size() == 2) m_t.insert(it.key(), pair.at(i));
    }
    m_genres.clear();
    for (auto it = m_allGenres.cbegin(); it != m_allGenres.cend(); ++it) m_genres.insert(it.key(), rtl() ? it.value() : QVariant(it.key()));
    emit changed();
}

QString I18n::tf(const QString &key, const QVariantMap &vars) const
{
    QString s = m_t.value(key).toString();
    static const QRegularExpression re(QStringLiteral("\\{(\\w+)\\}"));
    QString out;
    int last = 0;
    for (auto it = re.globalMatch(s); it.hasNext();) {
        const auto m = it.next();
        out += s.midRef(last, m.capturedStart() - last);
        out += vars.contains(m.captured(1)) ? vars.value(m.captured(1)).toString() : m.captured(0);
        last = m.capturedEnd();
    }
    return out + s.midRef(last);
}

QLocale I18n::locale() const
{
    return rtl() ? QLocale(QLocale::Arabic, QLocale::Egypt) : QLocale(QLocale::English, QLocale::UnitedKingdom);
}

QString I18n::digitsOf(const QString &s) const
{
    if (!rtl() || m_digits == QLatin1String("latn")) {
        QString o = s;   // Arabic-Indic digits back to Latin when Latin digits are chosen
        for (QChar &c : o) if (c.unicode() >= 0x0660 && c.unicode() <= 0x0669) c = QChar(u'0' + (c.unicode() - 0x0660));
        return o;
    }
    QString o = s;
    for (QChar &c : o) if (c >= QLatin1Char('0') && c <= QLatin1Char('9')) c = QChar(0x0660 + (c.unicode() - u'0'));
    return o;
}

QString I18n::num(double n, int decimals) const
{
    QLocale l = locale();
    l.setNumberOptions(QLocale::OmitGroupSeparator);
    return digitsOf(l.toString(n, 'f', decimals));
}

QString I18n::date(const QDateTime &d, const QString &format) const
{
    return digitsOf(locale().toString(d, format));
}
