/* Tests for the Home-button rules (filter.c). Built and run on the build computer by native/tools/build.mjs --lint:
   zig cc native/helper/test-filter.c native/helper/filter.c -o test-filter && ./test-filter */
#include "filter.h"
#include <stdio.h>

static int failures;
#define CHECK(cond, what) do { if (!(cond)) { printf("FAIL %s (line %d)\n", what, __LINE__); failures++; } } while (0)

static int send(fh_state *s, unsigned short type, unsigned short code, int value, long long ms, int *report)
{
    fh_event e = { type, code, value, ms };
    return fh_filter(s, &e, report);
}

int main(void)
{
    fh_state s;
    int r;

    /* other keys, pointer motion and sync pass unchanged */
    fh_init(&s);
    CHECK(send(&s, 1, 412, 1, 0, &r) == FH_PASS && r == FH_NONE, "Back passes");
    CHECK(send(&s, 2, 0, 5, 0, &r) == FH_PASS && r == FH_NONE, "pointer motion passes");
    CHECK(send(&s, 0, 0, 0, 0, &r) == FH_PASS && r == FH_NONE, "sync passes");
    CHECK(send(&s, 1, 28, 1, 0, &r) == FH_PASS, "OK passes");

    /* a tap opens Foyer; press, repeat and release are all held back */
    fh_init(&s);
    CHECK(send(&s, 1, FH_KEY_HOME, 1, 1000, &r) == FH_DROP && r == FH_NONE, "Home press held back");
    CHECK(send(&s, 1, FH_KEY_HOME, 2, 1100, &r) == FH_DROP && r == FH_NONE, "Home repeat held back");
    CHECK(send(&s, 1, FH_KEY_HOME, 0, 1150, &r) == FH_DROP && r == FH_HOME, "Home tap opens Foyer");

    /* three taps within two seconds: the third lets go */
    fh_init(&s);
    send(&s, 1, FH_KEY_HOME, 1, 0, &r);    send(&s, 1, FH_KEY_HOME, 0, 100, &r);  CHECK(r == FH_HOME, "tap 1");
    send(&s, 1, FH_KEY_HOME, 1, 500, &r);  send(&s, 1, FH_KEY_HOME, 0, 600, &r);  CHECK(r == FH_HOME, "tap 2");
    send(&s, 1, FH_KEY_HOME, 1, 1000, &r); send(&s, 1, FH_KEY_HOME, 0, 1100, &r); CHECK(r == FH_RELEASE, "tap 3 lets go");
    send(&s, 1, FH_KEY_HOME, 1, 1500, &r); send(&s, 1, FH_KEY_HOME, 0, 1600, &r); CHECK(r == FH_HOME, "counting starts again");

    /* taps spread over more than two seconds never let go */
    fh_init(&s);
    for (int i = 0; i < 6; i++) {
        send(&s, 1, FH_KEY_HOME, 1, i * 1100, &r);
        send(&s, 1, FH_KEY_HOME, 0, i * 1100 + 100, &r);
        CHECK(r == FH_HOME, "slow taps open Foyer");
    }

    /* holding Home hands it to the TV: down after a second, up on release */
    fh_init(&s);
    send(&s, 1, FH_KEY_HOME, 1, 0, &r);
    CHECK(fh_tick(&s, 500) == FH_NONE, "not long yet");
    CHECK(fh_tick(&s, 1000) == FH_LONG_DOWN, "long press handed to the TV");
    CHECK(fh_tick(&s, 1200) == FH_NONE, "handed over once");
    CHECK(send(&s, 1, FH_KEY_HOME, 0, 2500, &r) == FH_DROP && r == FH_LONG_UP, "release follows");
    send(&s, 1, FH_KEY_HOME, 1, 3000, &r); send(&s, 1, FH_KEY_HOME, 0, 3100, &r);
    CHECK(r == FH_HOME, "a long press is not counted as a tap");

    /* a long press with no tick is still the TV's */
    fh_init(&s);
    send(&s, 1, FH_KEY_HOME, 1, 0, &r);
    CHECK(send(&s, 1, FH_KEY_HOME, 0, 1500, &r) == FH_DROP && r == FH_LONG_UP, "late release without tick");

    /* a release whose press came before the helper started is ignored */
    fh_init(&s);
    CHECK(send(&s, 1, FH_KEY_HOME, 0, 10, &r) == FH_DROP && r == FH_NONE, "stray release");

    /* ---- opening Foyer when an app leaves: event sequences recorded on the TV, 14 Dec 2026 ---- */
    const char *NAT = "io.github.mahmoudsamirebeid.foyernative", *WEB = "io.github.mahmoudsamirebeid.foyer";
    fr_state f;

    /* native Foyer -> web Foyer: the front is empty for 3.7 s while the web app starts; Foyer must not open */
    fr_init(&f);
    CHECK(fr_front(&f, NAT, 8018) == FR_NONE, "Foyer in front");
    fr_life(&f, "splash", WEB, 13728); fr_life(&f, "close", NAT, 13851); fr_life(&f, "stop", NAT, 13951);
    fr_life(&f, "foreground", NAT, 13988);   /* late, from the app that just stopped */
    CHECK(fr_front(&f, "", 13990) == FR_WAIT, "switch: empty front waits");
    fr_life(&f, "launch", WEB, 14033);
    CHECK(fr_check(&f, 14490) == FR_WAIT, "switch: an app is starting, keep waiting");
    CHECK(fr_check(&f, 16990) == FR_WAIT, "switch: still starting");
    fr_life(&f, "foreground", WEB, 17705);
    CHECK(fr_front(&f, WEB, 17707) == FR_NONE, "switch: the new app came forward");

    /* web Foyer -> native Foyer: the closing app reports "foreground" after it stopped; Foyer must not open */
    fr_life(&f, "splash", NAT, 35937); fr_life(&f, "close", WEB, 36051); fr_life(&f, "stop", WEB, 36243);
    fr_life(&f, "launch", NAT, 36377);
    fr_life(&f, "foreground", WEB, 36902);   /* late, from the app that just stopped */
    CHECK(fr_front(&f, "", 36903) == FR_WAIT, "switch 2: empty front waits");
    CHECK(fr_check(&f, 37404) == FR_WAIT, "switch 2: the late event did not end the start");
    fr_life(&f, "foreground", NAT, 38424);
    CHECK(fr_front(&f, NAT, 38424) == FR_NONE, "switch 2: Foyer came forward");

    /* LG Home comes forward: Foyer opens (Foyer stops the relay before it opens LG Home on purpose) */
    fr_life(&f, "launch", FR_LG_HOME, 42482); fr_life(&f, "background", NAT, 42574); fr_life(&f, "foreground", FR_LG_HOME, 42574);
    CHECK(fr_front(&f, FR_LG_HOME, 42574) == FR_OPEN_HOME_CAME, "LG Home came forward");
    CHECK(fr_front(&f, FR_LG_HOME, 42600) == FR_NONE, "the same front again changes nothing");

    /* an app exits and nothing starts (LG Home starting does not count): Foyer opens after the wait */
    fr_init(&f);
    fr_front(&f, "netflix", 0);
    fr_life(&f, "close", "netflix", 1000); fr_life(&f, "stop", "netflix", 1100);
    CHECK(fr_front(&f, "", 1150) == FR_WAIT, "exit: empty front waits");
    fr_life(&f, "launch", FR_LG_HOME, 1300);
    CHECK(fr_check(&f, 1650) == FR_OPEN_EMPTY, "exit: Foyer opens");

    /* an app that never comes forward stops counting as starting after FR_START_MS */
    fr_init(&f);
    fr_front(&f, "a", 0);
    fr_life(&f, "launch", "b", 100);
    CHECK(fr_front(&f, "", 200) == FR_WAIT, "stuck start: waits");
    CHECK(fr_check(&f, 5000) == FR_WAIT, "stuck start: still within the limit");
    CHECK(fr_check(&f, 100 + FR_START_MS) == FR_OPEN_EMPTY, "stuck start: Foyer opens after the limit");

    /* a start that fails ("stop" before "foreground") ends at once */
    fr_init(&f);
    fr_front(&f, "a", 0);
    fr_life(&f, "launch", "b", 100); fr_life(&f, "stop", "b", 400);
    fr_front(&f, "", 450);
    CHECK(fr_check(&f, 950) == FR_OPEN_EMPTY, "failed start: Foyer opens");

    printf(failures ? "%d failed\n" : "filter: all passed\n", failures);
    return failures ? 1 : 0;
}
