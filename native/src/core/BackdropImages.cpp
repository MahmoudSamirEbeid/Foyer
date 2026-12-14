#include "core/BackdropImages.h"
#include "platform/Host.h"

#include <QElapsedTimer>
#include <QImageReader>
#include <QStringList>
#include <QUrl>
#include <QVector>

float BackdropImages::ramp(float x, const float r[4])
{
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

// Decode straight to the given size, cropped to fill it (as Image.PreserveAspectCrop would)
QImage readCover(const QString &file, const QSize &out)
{
    QImageReader reader(file);
    reader.setAutoTransform(true);
    const QSize src = reader.size();
    if (src.isValid() && !src.isEmpty()) {
        const QSize cover = src.scaled(out, Qt::KeepAspectRatioByExpanding);
        if (cover != src) reader.setScaledSize(cover);
        reader.setScaledClipRect(QRect((cover.width() - out.width()) / 2, (cover.height() - out.height()) / 2, out.width(), out.height()));
    }
    QImage img = reader.read();
    if (img.isNull()) { Host::log(QStringLiteral("backdrop: cannot read %1: %2").arg(file, reader.errorString())); return img; }
    if (img.size() != out) img = img.scaled(out, Qt::IgnoreAspectRatio, Qt::SmoothTransformation);
    return img.convertToFormat(QImage::Format_RGB32);
}

// One pass of a box blur along rows (horizontal) or columns, radius r, edges clamped
void boxBlur(QImage &img, int r, bool horizontal)
{
    const int w = img.width(), h = img.height(), n = horizontal ? w : h, lines = horizontal ? h : w;
    QVector<quint32> src(n);
    for (int l = 0; l < lines; ++l) {
        auto at = [&](int i) -> quint32 & {
            return horizontal ? reinterpret_cast<quint32 *>(img.scanLine(l))[i] : reinterpret_cast<quint32 *>(img.scanLine(i))[l];
        };
        for (int i = 0; i < n; ++i) src[i] = at(i);
        int sr = 0, sg = 0, sb = 0;
        for (int i = -r; i <= r; ++i) { const quint32 c = src[qBound(0, i, n - 1)]; sr += (c >> 16) & 0xff; sg += (c >> 8) & 0xff; sb += c & 0xff; }
        const int div = 2 * r + 1;
        for (int i = 0; i < n; ++i) {
            at(i) = 0xff000000u | quint32(sr / div) << 16 | quint32(sg / div) << 8 | quint32(sb / div);
            const quint32 out = src[qBound(0, i - r, n - 1)], in = src[qBound(0, i + r + 1, n - 1)];
            sr += int((in >> 16) & 0xff) - int((out >> 16) & 0xff);
            sg += int((in >> 8) & 0xff) - int((out >> 8) & 0xff);
            sb += int(in & 0xff) - int(out & 0xff);
        }
    }
}
}

QImage BackdropImages::requestImage(const QString &id, QSize *size, const QSize &requestedSize)
{
    QElapsedTimer t; t.start();
    // id: mode/side/bottom/top/colour/mirrored/url. Backdrop.qml percent-encodes the URL, but the engine may hand it
    // over decoded (measured on the TV), so everything after the sixth "/" is the URL.
    const QStringList parts = id.split(QLatin1Char('/'));
    float side[4], bottom[4], top[4];
    if (parts.size() < 7 || !parseRamp(parts[1], side) || !parseRamp(parts[2], bottom) || !parseRamp(parts[3], top)) {
        Host::log(QStringLiteral("backdrop: bad id ") + id.left(200));
        return QImage();
    }
    const bool glass = parts[0] == QLatin1String("glass");
    bool okColour = false;
    const quint32 colour = parts[4].toUInt(&okColour, 16) & 0xffffffu;
    const bool mirrored = parts[5] == QLatin1String("1");
    const QUrl url(QUrl::fromPercentEncoding(parts.mid(6).join(QLatin1Char('/')).toUtf8()));
    const QString file = url.isLocalFile() ? url.toLocalFile() : url.toString();

    if (glass) {
        QImage img = readCover(file, QSize(480, 270));
        if (img.isNull()) return img;
        for (int pass = 0; pass < 3; ++pass) { boxBlur(img, 6, true); boxBlur(img, 6, false); }   // three boxes: close to a Gaussian
        if (size) *size = img.size();
        if (Host::verbose()) Host::log(QStringLiteral("backdrop glass %1 ms %2").arg(t.elapsed()).arg(file.section(QLatin1Char('/'), -2)));
        return img;
    }

    const QSize out = requestedSize.isValid() && !requestedSize.isEmpty() ? requestedSize : QSize(1920, 1080);
    QImage img = readCover(file, out);
    if (img.isNull()) return img;

    // The scrim is separable: keep = (1 - side(x)) * (1 - bottom(y)) * (1 - top(y)), in 8.8 fixed point; the picture
    // is mixed toward the scrim's colour by 1 - keep.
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
    const quint32 kr = okColour ? (colour >> 16) & 0xff : 0, kg = okColour ? (colour >> 8) & 0xff : 0, kb = okColour ? colour & 0xff : 0;
    const bool black = !kr && !kg && !kb;
    for (int y = 0; y < h; ++y) {
        auto *p = reinterpret_cast<quint32 *>(img.scanLine(y));
        const quint32 ry = row[y];
        for (int x = 0; x < w; ++x) {
            const quint32 f = (col[x] * ry) >> 8;   // 0..256: how much of the picture is kept
            const quint32 c = p[x];
            if (black) {
                const quint32 rb = (((c & 0x00ff00ffu) * f) >> 8) & 0x00ff00ffu;
                const quint32 g = (((c & 0x0000ff00u) * f) >> 8) & 0x0000ff00u;
                p[x] = 0xff000000u | rb | g;
            } else {
                const quint32 k = 256 - f;
                const quint32 r = (((c >> 16) & 0xff) * f + kr * k) >> 8, g = (((c >> 8) & 0xff) * f + kg * k) >> 8, b = ((c & 0xff) * f + kb * k) >> 8;
                p[x] = 0xff000000u | r << 16 | g << 8 | b;
            }
        }
    }
    if (size) *size = img.size();
    if (Host::verbose()) Host::log(QStringLiteral("backdrop %1 ms %2").arg(t.elapsed()).arg(file.section(QLatin1Char('/'), -2)));
    return img;
}
