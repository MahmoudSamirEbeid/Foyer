// Backdrops prepared once, when the picture is decoded, instead of in every frame.
//
//   image://backdrop/scrim/<side>/<bottom>/<top>/<colour>/<mirrored>/<url-encoded file URL>
//     the picture at screen size with the theme's scrim (the darkening that keeps text readable) applied.
//     Measured on the TV: a scrim pass over a 1080p picture in every frame (separate, or inside the picture's shader)
//     dropped frames while focus moved; a picture with the scrim already in it is one opaque texture.
//   image://backdrop/glass/<side>/<bottom>/<top>/<colour>/<mirrored>/<url>
//     the same picture, small and blurred (480 x 270), for frosted-glass panels: the GPU's filtering when it is
//     drawn large finishes the blur, so a panel costs one small texture instead of a blur pass per frame.
//
// Each ramp is four numbers joined by commas: alpha at the edge, alpha at the middle stop, middle stop, end stop
// (the stops of the web theme's CSS gradients). The colour is the scrim's, rrggbb (black for most themes).
// Decoding runs on Qt's image threads, never the UI thread.
#pragma once
#include <QQuickImageProvider>

class BackdropImages : public QQuickImageProvider {
public:
    BackdropImages() : QQuickImageProvider(QQuickImageProvider::Image, QQuickImageProvider::ForceAsynchronousImageLoading) {}
    QImage requestImage(const QString &id, QSize *size, const QSize &requestedSize) override;

    // The scrim's alpha (0..1) along one axis: the same piecewise-linear ramp as the shader in Scrim.qml
    static float ramp(float x, const float r[4]);
};
