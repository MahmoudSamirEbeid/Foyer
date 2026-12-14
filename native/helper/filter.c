#include "filter.h"
#include <string.h>

#define EV_KEY_TYPE 1

void fh_init(fh_state *s) { memset(s, 0, sizeof *s); }

int fh_filter(fh_state *s, const fh_event *e, int *report)
{
    *report = FH_NONE;
    if (e->type != EV_KEY_TYPE || e->code != FH_KEY_HOME) return FH_PASS;
    if (e->value == 1) {                       /* press */
        s->down = 1;
        s->down_ms = e->ms;
        s->long_sent = 0;
        return FH_DROP;
    }
    if (e->value == 2) return FH_DROP;         /* auto-repeat */
    if (!s->down) return FH_DROP;              /* a release without its press (the helper started mid-press) */
    s->down = 0;
    if (s->long_sent) { *report = FH_LONG_UP; return FH_DROP; }
    if (e->ms - s->down_ms >= FH_LONG_MS) { *report = FH_LONG_UP; return FH_DROP; }   /* no tick came: still the TV's */
    /* a tap: keep the taps of the last FH_TRIPLE_MS */
    int n = 0;
    long long keep[3];
    for (int i = 0; i < s->ntaps; i++) if (e->ms - s->taps[i] < FH_TRIPLE_MS) keep[n++] = s->taps[i];
    if (n == 3) { keep[0] = keep[1]; keep[1] = keep[2]; n = 2; }
    keep[n++] = e->ms;
    memcpy(s->taps, keep, sizeof keep);
    s->ntaps = n;
    if (n >= 3) { s->ntaps = 0; *report = FH_RELEASE; }
    else *report = FH_HOME;
    return FH_DROP;
}

int fh_tick(fh_state *s, long long now_ms)
{
    if (s->down && !s->long_sent && now_ms - s->down_ms >= FH_LONG_MS) { s->long_sent = 1; return FH_LONG_DOWN; }
    return FH_NONE;
}

/* ---------- opening Foyer when an app leaves ---------- */
static void copy(char *to, const char *from, size_t n) { size_t i = 0; for (; from && from[i] && i + 1 < n; i++) to[i] = from[i]; to[i] = 0; }
static int same(const char *a, const char *b) { while (*a && *a == *b) { a++; b++; } return *a == *b; }

void fr_init(fr_state *s) { s->front[0] = 0; s->starting[0] = 0; s->starting_ms = 0; }

static int starting(const fr_state *s, long long ms) { return s->starting[0] && ms - s->starting_ms < FR_START_MS; }

void fr_life(fr_state *s, const char *event, const char *app, long long ms)
{
    if (!event || !app) return;
    if ((same(event, "splash") || same(event, "launch")) && !same(app, FR_LG_HOME)) {
        if (!same(s->starting, app) || !starting(s, ms)) s->starting_ms = ms;
        copy(s->starting, app, sizeof s->starting);
    } else if (same(app, s->starting) && (same(event, "foreground") || same(event, "stop") || same(event, "close")))
        s->starting[0] = 0;
}

int fr_front(fr_state *s, const char *app, long long ms)
{
    (void)ms;
    if (!app) app = "";
    if (same(app, s->front)) return FR_NONE;
    copy(s->front, app, sizeof s->front);
    if (same(app, FR_LG_HOME)) return FR_OPEN_HOME_CAME;
    return app[0] ? FR_NONE : FR_WAIT;
}

int fr_check(fr_state *s, long long ms)
{
    if (s->front[0]) return FR_NONE;
    return starting(s, ms) ? FR_WAIT : FR_OPEN_EMPTY;
}
