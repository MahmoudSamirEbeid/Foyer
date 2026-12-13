// Interface text in English and Arabic. The strings come from the web build's src/core/i18n.js (exported at build time
// to i18n/strings.json), so both builds say the same thing. QML binds to `t` (the current language's strings), which
// changes as a whole when the language changes.
#pragma once
#include <QLocale>
#include <QObject>
#include <QVariantMap>

class I18n : public QObject {
    Q_OBJECT
    Q_PROPERTY(QString lang READ lang WRITE setLang NOTIFY changed)
    Q_PROPERTY(QString digits READ digits WRITE setDigits NOTIFY changed)
    Q_PROPERTY(bool rtl READ rtl NOTIFY changed)
    Q_PROPERTY(QVariantMap t READ t NOTIFY changed)
    Q_PROPERTY(QVariantMap genres READ genres NOTIFY changed)
public:
    explicit I18n(const QString &stringsFile, QObject *parent = nullptr);
    QString lang() const { return m_lang; }
    QString digits() const { return m_digits; }
    bool rtl() const { return m_lang == QLatin1String("ar"); }
    QVariantMap t() const { return m_t; }
    QVariantMap genres() const { return m_genres; }
    void setLang(const QString &l);
    void setDigits(const QString &d);

    // "{name}" placeholders filled from vars, as the web build's tf()
    Q_INVOKABLE QString tf(const QString &key, const QVariantMap &vars) const;
    // Numbers in the current language and digit style (Arabic-Indic digits in Arabic unless "latn" is chosen)
    Q_INVOKABLE QString num(double n, int decimals = 0) const;
    Q_INVOKABLE QString digitsOf(const QString &s) const;
    // Localised dates and times (Gregorian), QLocale formats such as "dddd d MMMM"
    Q_INVOKABLE QString date(const QDateTime &d, const QString &format) const;
    QLocale locale() const;

signals:
    void changed();

private:
    void rebuild();
    QVariantMap m_all;   // key -> [en, ar]
    QVariantMap m_t, m_genres, m_allGenres;
    QString m_lang = QStringLiteral("en"), m_digits = QStringLiteral("arab");
};
