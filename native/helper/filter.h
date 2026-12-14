/* The Home-button rules of foyer-home's relay mode, kept apart from the device and bus code so that they can be
   tested on any computer (native/helper/test-filter.c).

   Every event from the Magic Remote goes through fh_filter(). Everything except the Home key is passed on unchanged.
   Home is held back, and what it means is reported:
     FH_HOME       a tap (released within FH_LONG_MS): open Foyer
     FH_RELEASE    the third tap within FH_TRIPLE_MS: the way out; the helper lets go of the remote and opens LG Home
     FH_LONG_DOWN  Home held for FH_LONG_MS (from fh_tick): Home is handed to the TV as a press...
     FH_LONG_UP    ...and released when the key is, so holding Home still does what it does on the TV */
#ifndef FOYER_HOME_FILTER_H
#define FOYER_HOME_FILTER_H

#define FH_KEY_HOME 773     /* the Magic Remote's Home on LG's kernel (above the standard KEY_MAX) */
#define FH_LONG_MS 1000
#define FH_TRIPLE_MS 2000

typedef struct { unsigned short type, code; int value; long long ms; } fh_event;
enum { FH_PASS = 0, FH_DROP = 1 };
enum { FH_NONE = 0, FH_HOME, FH_RELEASE, FH_LONG_DOWN, FH_LONG_UP };

typedef struct {
    int down;               /* Home is pressed now */
    long long down_ms;
    int long_sent;          /* this press was handed to the TV */
    long long taps[3];
    int ntaps;
} fh_state;

void fh_init(fh_state *s);
/* FH_PASS or FH_DROP for this event; *report gets FH_NONE, FH_HOME, FH_RELEASE or FH_LONG_UP */
int fh_filter(fh_state *s, const fh_event *e, int *report);
/* Call at least every 100 ms while Home is down: FH_LONG_DOWN once when the press becomes long, else FH_NONE */
int fh_tick(fh_state *s, long long now_ms);

/* When to open Foyer because an app left (relay mode; observe mode only logs it). The TV reports the app in front
   (getForegroundAppInfo) and app life events (getAppLifeEvents). Measured on the TV (14 Dec 2026): the front is
   briefly empty during an ordinary switch (up to 1.9 s), and a closing app can report "foreground" after it has
   stopped. So:
     LG Home in front    -> open Foyer
     nothing in front    -> check every FR_EMPTY_MS; open Foyer once nothing is in front and no app is starting
   An app (not LG Home) is starting from its "splash" or "launch" event until its own "foreground", "stop" or "close"
   event, and for FR_START_MS at most. */
#define FR_EMPTY_MS 500
#define FR_START_MS 10000
#define FR_LG_HOME "com.webos.app.home"

typedef struct {
    char front[128];        /* the app in front, "" for nothing */
    char starting[128];     /* the app starting, "" for none */
    long long starting_ms;
} fr_state;
enum { FR_NONE = 0, FR_WAIT, FR_OPEN_HOME_CAME, FR_OPEN_EMPTY };

void fr_init(fr_state *s);
void fr_life(fr_state *s, const char *event, const char *app, long long ms);
/* A new app in front: FR_OPEN_HOME_CAME, FR_WAIT (call fr_check after FR_EMPTY_MS), or FR_NONE */
int fr_front(fr_state *s, const char *app, long long ms);
/* After FR_WAIT: FR_OPEN_EMPTY, FR_WAIT again (check again later), or FR_NONE */
int fr_check(fr_state *s, long long ms);

#endif
