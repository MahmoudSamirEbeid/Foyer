// Backdrops with the theme's scrim applied once, when the picture is decoded, instead of in every frame.
// Measured on the TV: a scrim pass over a 1080p picture (separate, or inside the picture's shader) cost frames while
// focus moved; a picture with the scrim already in it is one opaque texture, drawn as cheaply as anything can be.
//
//   image://backdrop/<side>/<bottom>/<top>/<mirrored>/<url-encoded file URL>
//
// Each ramp is four numbers joined by commas: alpha at the edge, alpha at the middle stop, middle stop, end stop
// (the stops of the web theme's CSS gradients). Decoding runs on Qt's image thread pool, never the UI thread.
#pragma once
#include <QQuickImageProvider>

class BackdropImages : public QQuickImageProvider {
public:
    BackdropImages() : QQuickImageProvider(QQuickImageProvider::Image, QQuickImageProvider::ForceAsynchronousImageLoading) {}
    QImage requestImage(const QString &id, QSize *size, const QSize &requestedSize) override;

    // The scrim's darkening factor (0..256) along one axis, for tests and for the shader fallback to agree.
    static float ramp(float x, const float r[4]);
};
