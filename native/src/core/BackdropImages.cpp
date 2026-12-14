#include "core/BackdropImages.h"
#include "platform/Host.h"

#include <QElapsedTimer>
#include <QImageReader>
#include <QStringList>
#include <QUrl>
#include <QVector>

float BackdropImages::ramp(float x, const float r[4])
{
    // the same piecewise-linear ramp as the fallback shader in Scrim.qml
    if (x < r[2]) return r[0] + (r[1] - r[0]) * (x / r[2]);
    if (x < r[3]) return r[1] * (1.0f - (x - r[2]) / (r[3] - r[2]));
    return 0.0f;
}

namespace {
bool parseRamp(const QString &s, float out[4])
{
    const QStringList p = s.split(QLatin1Char(','));
    if (p.size() != 4) return false;
    for (int i = 0; i < 4; ++i) { bool ok = false; out[i] = p.at(i).toFloat(&ok); if (!ok) return false; }
    return out[2] > 0 && out[3] > out[2];
}
}

QImage BackdropImages::requestImage(const QString &id, QSize *size, const QSize &requestedSize)
{
    QElapsedTimer t; t.start();
    // id: side/bottom/top/mirrored/url. The URL is percent-encoded by Backdrop.qml, but the engine may hand it over
    // decoded (measured on the TV), so everything after the fourth "/" is the URL.
    const QStringList parts = id.split(QLatin1Char('/'));
    float side[4], bottom[4], top[4];
    if (parts.size() < 5 || !parseRamp(parts[0], side) || !parseRamp(parts[1], bottom) || !parseRamp(parts[2], top)) {
        Host::log(QStringLiteral("backdrop: bad id ") + id.left(200));
        return QImage();
    }
    const bool mirrored = parts[3] == QLatin1String("1");
    const QUrl url(QUrl::fromPercentEncoding(parts.mid(4).join(QLatin1Char('/')).toUtf8()));
    const QString file = url.isLocalFile() ? url.toLocalFile() : url.toString();
    const QSize out = requestedSize.isValid() && !requestedSize.isEmpty() ? requestedSize : QSize(1920, 1080);

    // Decode straight to the screen's size, cropped to fill it (as PreserveAspectCrop would)
    QImageReader reader(file);
    reader.setAutoTransform(true);
    const QSize src = reader.size();
    if (src.isValid() && !src.isEmpty()) {
        const QSize cover = src.scaled(out, Qt::KeepAspectRatioByExpanding);
        if (cover != src) reader.setScaledSize(cover);
        reader.setScaledClipRect(QRect((cover.width() - out.width()) / 2, (cover.height() - out.height()) / 2, out.width(), out.height()));
    }
    QImage img = reader.read();
    if (img.isNull()) { Host::log(QStringLiteral("backdrop: cannot read %1: %2").arg(file, reader.errorString())); return QImage(); }
    if (img.size() != out) img = img.scaled(out, Qt::IgnoreAspectRatio, Qt::SmoothTransformation);
    img = img.convertToFormat(QImage::Format_RGB32);

    // The scrim is separable: darkening = (1 - side(x)) * (1 - bottom(y)) * (1 - top(y)), in 8.8 fixed point
    const int w = img.width(), h = img.height();
    QVector<quint32> col(w), row(h);
    for (int x = 0; x < w; ++x) {
        const float u = (x + 0.5f) / w;
        col[x] = quint32(256.0f * (1.0f - ramp(mirrored ? 1.0f - u : u, side)) + 0.5f);
    }
    for (int y = 0; y < h; ++y) {
        const float v = (y + 0.5f) / h;
        row[y] = quint32(256.0f * (1.0f - ramp(1.0f - v, bottom)) * (1.0f - ramp(v, top)) + 0.5f);
    }
    for (int y = 0; y < h; ++y) {
        auto *p = reinterpret_cast<quint32 *>(img.scanLine(y));
        const quint32 ry = row[y];
        for (int x = 0; x < w; ++x) {
            const quint32 f = (col[x] * ry) >> 8;   // 0..256
            const quint32 c = p[x];
            const quint32 rb = (((c & 0x00ff00ffu) * f) >> 8) & 0x00ff00ffu;
            const quint32 g = (((c & 0x0000ff00u) * f) >> 8) & 0x0000ff00u;
            p[x] = 0xff000000u | rb | g;
        }
    }
    if (size) *size = img.size();
    if (Host::verbose()) Host::log(QStringLiteral("backdrop %1 ms %2").arg(t.elapsed()).arg(file.section(QLatin1Char('/'), -2)));
    return img;
}
