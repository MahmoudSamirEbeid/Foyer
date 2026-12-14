// Native Foyer: one process. Qt Quick draws the interface; C++ services talk to the TV over the Luna bus.
// Start-up order matters for the launch time: bus and lifecycle first (they answer while QML loads), then the state,
// strings and theme the first frame needs, then the QML. Everything that is not needed for the first frame waits.
#include "app/Foyer.h"
#include "core/BackdropImages.h"
#include "core/Clock.h"
#include "core/ContentPack.h"
#include "core/FrameStats.h"
#include "core/I18n.h"
#include "core/Store.h"
#include "core/Theme.h"
#include "platform/Host.h"
#include "platform/Lifecycle.h"
#include "platform/LunaBus.h"
#include "system/Apps.h"
#include "system/Probe.h"
#include "system/HomeHelper.h"
#include "system/LauncherTest.h"
#include "system/HomeSetting.h"
#include "system/ScreenSaver.h"
#include "system/Tv.h"

#include <QFile>
#include <QFontDatabase>
#include <QJsonArray>
#include <QJsonDocument>
#include <QJsonObject>
#include <QSet>
#include <QGuiApplication>
#include <QProcess>
#include <QRegularExpression>
#include <QStandardPaths>
#include <QDir>
#include <QQmlApplicationEngine>
#include <QQmlContext>
#include <QQuickWindow>
#include <QTimer>
#include <QUrl>
#include <cstring>
#include <memory>
#include <unistd.h>

QVariantMap Foyer::bus() const { return LunaBus::instance()->status().toVariantMap(); }

// Fonts: only the families the current theme uses are registered (each costs start-up time and memory); the rest
// when a theme that needs them is chosen. fonts/fonts.json is written by native/tools/fonts.py.
static void loadFonts(const QString &appDir, const QVariantMap &tokens, const QString &preset)
{
    static QSet<QString> loaded;
    static QJsonObject families;
    static bool read = false;
    if (!read) {
        read = true;
        QFile f(appDir + QStringLiteral("/fonts/fonts.json"));
        if (f.open(QIODevice::ReadOnly)) families = QJsonDocument::fromJson(f.readAll()).object().value(QStringLiteral("families")).toObject();
        else Host::log(QStringLiteral("fonts: no fonts.json, the TV's fonts are used"));
    }
    const QVariantMap type = tokens.value(QStringLiteral("type")).toMap();
    QStringList want = { type.value(QStringLiteral("display")).toString(), type.value(QStringLiteral("body")).toString(),
                         type.value(QStringLiteral("arabic")).toString(), QStringLiteral("Readex Pro") };
    if (preset == QLatin1String("diwan")) want << QStringLiteral("Aref Ruqaa");   // Diwan's wordmark and greeting
    for (const QString &family : want) {
        if (family.isEmpty() || loaded.contains(family) || !families.contains(family)) continue;
        loaded.insert(family);
        for (const QJsonValue &file : families.value(family).toArray())
            if (QFontDatabase::addApplicationFont(appDir + QStringLiteral("/fonts/") + file.toString()) < 0)
                Host::log(QStringLiteral("fonts: could not load ") + file.toString());
    }
}

static void toLog(QtMsgType type, const QMessageLogContext &, const QString &msg)
{
    static const char *kinds[] = { "debug", "warning", "critical", "fatal", "info" };
    Host::log(QStringLiteral("qt-%1 %2").arg(QLatin1String(kinds[qBound(0, int(type), 4)]), msg));
}

extern "C" int foyer_home_main(int argc, char **argv);   // native/helper/foyer-home.c

int main(int argc, char **argv)
{
    // The Home-button helper runs from this same executable (the TV grants the system bus by executable). It starts
    // before anything of Qt's is set up.
    if (argc > 1 && std::strcmp(argv[1], "--home-helper") == 0) return foyer_home_main(argc - 1, argv + 1);
    if (argc > 1 && std::strcmp(argv[1], "--premain") == 0) return 0;   // measures the loader alone
    const double tMain = Host::sinceProcessStart();

    // The TV starts every app with QML_DISABLE_DISK_CACHE=1. With the cache, QML is compiled once instead of on every
    // launch (0.6-0.7 s faster, measured). FOYER_NO_QML_CACHE=1 keeps it off for comparisons.
    const QString samCache = qEnvironmentVariable("QML_DISABLE_DISK_CACHE", QStringLiteral("(unset)"));
    // What the TV sets for every app (cold-start research): Qt, QML, scene graph, loader and cache variables
    QStringList startEnv;
    for (const QByteArray &kv : QProcess::systemEnvironment().join(QLatin1Char('\n')).toUtf8().split('\n'))
        if (QRegularExpression(QStringLiteral("^(QT_|QML|QSG|QV4|LD_|XDG_|HOME=|EGL|MESA|WAYLAND)")).match(QString::fromUtf8(kv)).hasMatch())
            startEnv << QString::fromUtf8(kv);
    if (!qEnvironmentVariableIsSet("FOYER_NO_QML_CACHE")) qunsetenv("QML_DISABLE_DISK_CACHE");
    if (!qEnvironmentVariableIsSet("XDG_RUNTIME_DIR")) qputenv("XDG_RUNTIME_DIR", "/tmp/xdg");
    if (!qEnvironmentVariableIsSet("QT_QPA_PLATFORM")) qputenv("QT_QPA_PLATFORM", "wayland-egl");
    if (!qEnvironmentVariableIsSet("WEBOS_WINDOW_BASE_GEOMETRY")) qputenv("WEBOS_WINDOW_BASE_GEOMETRY", "1920x1080");

    QGuiApplication app(argc, argv);
    QCoreApplication::setOrganizationName(QStringLiteral("foyer"));
    QCoreApplication::setApplicationName(QStringLiteral("foyer"));
    Host host(argc, argv);
    qInstallMessageHandler(toLog);
    host.mark(QStringLiteral("main"), tMain);
    host.mark(QStringLiteral("app"));
    Host::log(QStringLiteral("start %1 %2, main at %3 ms, sam disk cache %4").arg(host.appId(), host.version()).arg(tMain, 0, 'f', 0).arg(samCache));
    // How the TV started Foyer (its icon, a launch with parameters, or the Home key once Foyer is the home app)
    if (argc > 1) Host::log(QStringLiteral("launch request ") + QString::fromUtf8(argv[1]).left(400));

    // Bus and lifecycle first: replies arrive while QML is still loading.
    LunaBus::instance()->open(host.appId());
    QObject::connect(LunaBus::instance(), &LunaBus::failed, [](const QString &uri, const QString &err) { Host::log(QStringLiteral("refused %1: %2").arg(uri, err)); });
    host.mark(QStringLiteral("bus"));
    Host::log(QStringLiteral("bus ") + QString::fromUtf8(QJsonDocument(LunaBus::instance()->status()).toJson(QJsonDocument::Compact)));
    Lifecycle lifecycle;
    lifecycle.start();
    // Stage 5 recovery first, before anything that could fail: a launcher setting a test left behind is put back now
    // (or when its test's time runs out). A launch with {"restore5": true} restores at once.
    LauncherTest launcherTest(host.dataDir(), host.appId(), host.dev());
    launcherTest.restorePending(host.launchParams().contains(QStringLiteral("restore5")) ? QStringLiteral("asked at launch") : QStringLiteral("start"));
    // Foyer as the Home-key app (trial mode): crash guard, launch requests, the lease (HomeSetting.h)
    HomeSetting homeSetting(host.dataDir(), host.appId(), host.dev());
    homeSetting.atStart(host.launchParams());

    Store store(host.dataDir() + QStringLiteral("/state.json"));
    store.load();
    I18n i18n(host.appDir() + QStringLiteral("/i18n/strings.json"));
    i18n.setLang(store.get(QStringLiteral("lang"), QStringLiteral("en")).toString());
    i18n.setDigits(store.get(QStringLiteral("digits"), QStringLiteral("arab")).toString());
    Theme theme(host.appDir() + QStringLiteral("/themes"));
    if (store.get(QStringLiteral("useCustom")).toBool() && store.get(QStringLiteral("custom")).toMap().contains(QStringLiteral("preset")))
        theme.applyCustom(store.get(QStringLiteral("custom")).toMap());
    else
        theme.select(store.get(QStringLiteral("theme"), QStringLiteral("premiere")).toString());
    loadFonts(host.appDir(), theme.tokens(), theme.preset());
    QObject::connect(&theme, &Theme::changed, [&host, &theme] { loadFonts(host.appDir(), theme.tokens(), theme.preset()); });
    host.mark(QStringLiteral("fonts"));
    Clock clock(&i18n);
    ContentPack pack(host.appDir() + QStringLiteral("/content"), host.dataDir() + QStringLiteral("/pack-cache.json"));
    Apps apps; Inputs inputs; Audio audio; Power power; TvSettings tvSettings; FrameStats frames;
    Probe probe(host.dev());
    // Every input to Foyer's window passes this filter first (Ambient Mode and the screensaver answer need it)
    ScreenSaver screenSaver;
    app.installEventFilter(&screenSaver);
    screenSaver.start(host.appId());
    HomeHelper homeHelper(host.appDir(), host.dataDir(), host.appId(), host.dev());

    Foyer foyer;
    foyer.host = &host; foyer.lifecycle = &lifecycle; foyer.store = &store; foyer.theme = &theme; foyer.i18n = &i18n;
    foyer.clock = &clock; foyer.pack = &pack; foyer.apps = &apps; foyer.inputs = &inputs; foyer.audio = &audio;
    foyer.power = &power; foyer.tvSettings = &tvSettings; foyer.frames = &frames; foyer.probe = &probe;
    foyer.screenSaver = &screenSaver; foyer.homeHelper = &homeHelper; foyer.launcherTest = &launcherTest; foyer.homeSetting = &homeSetting;

    // Close: QML saves its view in its own handler on lifecycle.closing; this one was connected first, so it only
    // schedules the write and exit for after the signal has reached QML. A watchdog makes sure the process is gone
    // well before the TV would kill it (about 1 s after close, measured).
    QObject::connect(&lifecycle, &Lifecycle::closing, &app, [&store](const QString &reason) {
        QTimer::singleShot(0, qApp, [&store, reason] {
            const bool ok = store.flush();
            Host::log(QStringLiteral("close %1: state %2, exiting").arg(reason, ok ? QStringLiteral("saved") : QStringLiteral("NOT saved")));
            QCoreApplication::quit();
        });
        QTimer::singleShot(400, [] { Host::log(QStringLiteral("exit forced")); ::_exit(0); });
    });

    QQmlApplicationEngine engine;
    engine.rootContext()->setContextProperty(QStringLiteral("foyer"), &foyer);
    engine.addImageProvider(QStringLiteral("backdrop"), new BackdropImages);   // the engine owns it
    host.mark(QStringLiteral("engine"));
    engine.load(QUrl::fromLocalFile(host.appDir() + QStringLiteral("/qml/main.qml")));
    host.mark(QStringLiteral("loaded"));
    if (engine.rootObjects().isEmpty()) { Host::log(QStringLiteral("QML failed to load")); return 2; }
    if (auto *win = qobject_cast<QQuickWindow *>(engine.rootObjects().first())) {
        frames.attach(win);
        // frameSwapped comes from the render thread, so several calls can already be queued when the first one runs:
        // the connection is shared and the work done once (deleting it in the first call crashed the second).
        auto once = std::make_shared<QMetaObject::Connection>();
        *once = QObject::connect(win, &QQuickWindow::frameSwapped, &host, [&host, &homeSetting, once, startEnv] {
            if (!*once) return;
            QObject::disconnect(*once);
            *once = QMetaObject::Connection();
            host.mark(QStringLiteral("firstFrame"));
            homeSetting.firstFrame();
            {
                const QString cache = QStandardPaths::writableLocation(QStandardPaths::CacheLocation);
                // the TV's QSG_PROGRAM_BINARY_STORE folder does not exist and pointing it elsewhere stored nothing
                // (4 launches, 14 Dec 2026), so shaders compile on every start; the QML cache does work
                Host::log(QStringLiteral("caches: qml %1 files").arg(QDir(cache + QStringLiteral("/qmlcache")).entryList(QDir::Files).size()));
                if (host.dev()) Host::log(QStringLiteral("start env: ") + startEnv.join(QStringLiteral(", ")));
            }
            Host::log(QStringLiteral("first frame %1 ms; marks %2").arg(host.timings().value(QStringLiteral("firstFrame")).toString(),
                QString::fromUtf8(QJsonDocument(QJsonObject::fromVariantMap(host.timings())).toJson(QJsonDocument::Compact))));
        }, Qt::QueuedConnection);
    }

    // A relaunch (the app's icon, the Home key once Foyer is the home, or a launch with parameters) brings the
    // window forward; QML reads the new parameters from host.launchParams.
    // On webOS a window behind another app is minimised by the compositor; asking for full screen again is what
    // brings it back to the front (requestActivate is not supported on the TV's Wayland).
    QObject::connect(&lifecycle, &Lifecycle::relaunched, &host, [&host, &engine, &launcherTest, &homeSetting](const QVariantMap &params) {
        host.setLaunchParams(params);
        Host::log(QStringLiteral("relaunch parameters ") + QString::fromUtf8(QJsonDocument(QJsonObject::fromVariantMap(params)).toJson(QJsonDocument::Compact)));
        if (params.contains(QStringLiteral("restore5"))) launcherTest.restorePending(QStringLiteral("asked by relaunch"));
        homeSetting.request(params);
        if (auto *w = qobject_cast<QQuickWindow *>(engine.rootObjects().value(0))) {
            Host::log(QStringLiteral("relaunch: window state %1, app state %2").arg(int(w->windowStates())).arg(int(QGuiApplication::applicationState())));
            if (QGuiApplication::applicationState() != Qt::ApplicationActive) w->showFullScreen();
            w->raise();
        }
    });
    if (auto *w = qobject_cast<QQuickWindow *>(engine.rootObjects().value(0)))
        QObject::connect(w, &QWindow::windowStateChanged, [](Qt::WindowState s) { Host::log(QStringLiteral("window state %1").arg(int(s))); });

    // Services that are not needed for the first frame start right after it is scheduled.
    QTimer::singleShot(0, [&] { apps.start(); inputs.start(); audio.start(); power.start(); });
    QObject::connect(&app, &QGuiApplication::applicationStateChanged, &clock, [&clock](Qt::ApplicationState s) {
        Host::log(QStringLiteral("app state %1").arg(int(s)));
        clock.setActive(s == Qt::ApplicationActive);
    });

    const int rc = app.exec();
    store.flush();
    Host::log(QStringLiteral("exit %1").arg(rc));
    return rc;
}
