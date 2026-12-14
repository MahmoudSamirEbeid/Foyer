// The one object QML sees: `foyer`, with every service under it (foyer.apps, foyer.theme, foyer.i18n, ...).
#pragma once
#include <QObject>
#include <QVariantMap>

class Foyer : public QObject {
    Q_OBJECT
    Q_PROPERTY(QObject *host MEMBER host CONSTANT)
    Q_PROPERTY(QObject *lifecycle MEMBER lifecycle CONSTANT)
    Q_PROPERTY(QObject *store MEMBER store CONSTANT)
    Q_PROPERTY(QObject *theme MEMBER theme CONSTANT)
    Q_PROPERTY(QObject *i18n MEMBER i18n CONSTANT)
    Q_PROPERTY(QObject *clock MEMBER clock CONSTANT)
    Q_PROPERTY(QObject *pack MEMBER pack CONSTANT)
    Q_PROPERTY(QObject *apps MEMBER apps CONSTANT)
    Q_PROPERTY(QObject *inputs MEMBER inputs CONSTANT)
    Q_PROPERTY(QObject *audio MEMBER audio CONSTANT)
    Q_PROPERTY(QObject *power MEMBER power CONSTANT)
    Q_PROPERTY(QObject *tvSettings MEMBER tvSettings CONSTANT)
    Q_PROPERTY(QObject *frames MEMBER frames CONSTANT)
    Q_PROPERTY(QObject *probe MEMBER probe CONSTANT)
    Q_PROPERTY(QObject *screenSaver MEMBER screenSaver CONSTANT)
    Q_PROPERTY(QObject *homeHelper MEMBER homeHelper CONSTANT)
    Q_PROPERTY(QObject *launcherTest MEMBER launcherTest CONSTANT)
    Q_PROPERTY(QObject *homeSetting MEMBER homeSetting CONSTANT)
    Q_PROPERTY(QVariantMap bus READ bus CONSTANT)
public:
    using QObject::QObject;
    QVariantMap bus() const;
    QObject *host = nullptr, *lifecycle = nullptr, *store = nullptr, *theme = nullptr, *i18n = nullptr, *clock = nullptr,
            *pack = nullptr, *apps = nullptr, *inputs = nullptr, *audio = nullptr, *power = nullptr, *tvSettings = nullptr, *frames = nullptr,
            *probe = nullptr, *screenSaver = nullptr, *homeHelper = nullptr, *launcherTest = nullptr,
            *homeSetting = nullptr;
};
