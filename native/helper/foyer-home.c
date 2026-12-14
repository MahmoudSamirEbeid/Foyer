/* foyer-home: Foyer's Home-button helper (docs/native/home-replacement.md, Stage 3). A small C program with no Qt and
   no script engine. Between events it waits in the kernel and uses no CPU.

   It is linked into Foyer's executable and run as `bin/foyer --home-helper <mode> ...`: the TV grants the system bus
   by executable and refused a separate program (measured 14 Dec 2026).

     foyer-home observe <dataDir> <appId> [seconds]
         Reads only. Logs the Magic Remote's Home presses, the app in front and the TV's power state, which bus
         names and calls the TV allows it, and its own memory and CPU time, to <dataDir>/helper.log. It never grabs
         a device and never launches anything. It exits after [seconds] (default 1800, at most 86400).

     foyer-home relay <dataDir> <appId>
         The Home button opens Foyer, from any app or input. Turning this on needs the owner's approval; Foyer has no
         way to start it until then. The rules are in filter.c. Safeguards: three quick Home presses let go of the
         remote and open LG Home; holding Home is passed to the TV; the remote is released before standby and when the
         kernel reports lost events; a stalled helper is ended by the kernel after four seconds (alarm), and the kernel
         drops the grab whenever the process ends.

   Foyer starts it (HomeHelper.cpp) in a new session, so the TV's app manager does not end it with Foyer. SIGTERM
   stops it cleanly. GLib and the Luna bus library are part of the TV's firmware and are opened at run time. */
#define _GNU_SOURCE
#include "filter.h"
#include <dirent.h>
#include <dlfcn.h>
#include <errno.h>
#include <fcntl.h>
#include <linux/input.h>
#include <signal.h>
#include <stdarg.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <sys/inotify.h>
#include <sys/ioctl.h>
#include <sys/resource.h>
#include <sys/stat.h>
#include <time.h>
#include <unistd.h>

/* ---------- GLib and libluna-service2, declared by hand ---------- */
typedef int gboolean;
typedef unsigned int guint;
typedef struct GMainLoop GMainLoop;
typedef struct GMainContext GMainContext;
typedef gboolean (*GSourceFunc)(void *);
typedef gboolean (*GUnixFDSourceFunc)(int fd, int condition, void *);
enum { G_IO_IN = 1, G_IO_ERR = 8, G_IO_HUP = 16 };
static struct {
    GMainLoop *(*loop_new)(GMainContext *, gboolean);
    void (*loop_run)(GMainLoop *);
    void (*loop_quit)(GMainLoop *);
    GMainContext *(*context_default)(void);
    guint (*timeout_add)(guint, GSourceFunc, void *);
    guint (*unix_fd_add)(int, int, GUnixFDSourceFunc, void *);
    guint (*unix_signal_add)(int, GSourceFunc, void *);
    gboolean (*source_remove)(guint);
} g;

typedef struct LSHandle LSHandle;
typedef struct LSMessage LSMessage;
typedef unsigned long LSMessageToken;
typedef struct { int error_code; char *message; const char *file; int line; const char *func; void *padding; unsigned long magic; char spare[64]; } LSError;
typedef int (*LSFilterFunc)(LSHandle *, LSMessage *, void *);
static struct {
    int (*Register)(const char *, LSHandle **, LSError *);
    int (*GmainContextAttach)(LSHandle *, GMainContext *, LSError *);
    int (*Call)(LSHandle *, const char *, const char *, LSFilterFunc, void *, LSMessageToken *, LSError *);
    int (*CallOneReply)(LSHandle *, const char *, const char *, LSFilterFunc, void *, LSMessageToken *, LSError *);
    const char *(*Payload)(LSMessage *);
    void (*ErrorInit)(LSError *);
    void (*ErrorFree)(LSError *);
} ls;

/* ---------- state ---------- */
static int relay;                       /* 0 observe, 1 relay */
static char data_dir[256], app_id[128], bus_name[160];
static GMainLoop *loop;
static LSHandle *bus;
static FILE *logf_;
static char fg_app[128];                 /* the app in front, as the TV last said */
static char power_state[64];
static long long t0;

static long long now_ms(void) { struct timespec t; clock_gettime(CLOCK_MONOTONIC, &t); return (long long)t.tv_sec * 1000 + t.tv_nsec / 1000000; }

static void say(const char *fmt, ...)
{
    if (!logf_) return;
    if (ftell(logf_) > 256 * 1024) {    /* one old log is kept */
        char a[300], b[300];
        snprintf(a, sizeof a, "%s/helper.log", data_dir);
        snprintf(b, sizeof b, "%s/helper.log.1", data_dir);
        fclose(logf_);
        rename(a, b);
        logf_ = fopen(a, "a");
        if (!logf_) return;
        setvbuf(logf_, NULL, _IOLBF, 0);
    }
    struct timespec ts; clock_gettime(CLOCK_REALTIME, &ts);
    struct tm tm; localtime_r(&ts.tv_sec, &tm);
    fprintf(logf_, "%02d:%02d:%02d.%03ld ", tm.tm_hour, tm.tm_min, tm.tm_sec, ts.tv_nsec / 1000000);
    va_list ap; va_start(ap, fmt); vfprintf(logf_, fmt, ap); va_end(ap);
    fputc('\n', logf_);
}

/* the value of "key" in a flat JSON reply: a string (into out) or a literal such as true or 42 */
static int json_get(const char *js, const char *key, char *out, size_t n)
{
    char pat[80];
    snprintf(pat, sizeof pat, "\"%s\"", key);
    const char *p = js ? strstr(js, pat) : NULL;
    if (!p) return 0;
    p += strlen(pat);
    while (*p == ' ' || *p == ':') p++;
    size_t i = 0;
    if (*p == '"') { p++; while (*p && *p != '"' && i + 1 < n) { if (*p == '\\' && p[1]) p++; out[i++] = *p++; } }
    else while (*p && *p != ',' && *p != '}' && *p != ' ' && i + 1 < n) out[i++] = *p++;
    out[i] = 0;
    return 1;
}

/* ---------- the bus ---------- */
static const char *err_text(LSError *e) { static char t[200]; snprintf(t, sizeof t, "%d %s", e->error_code, e->message ? e->message : "?"); ls.ErrorFree(e); return t; }

static int bus_open(void)
{
    void *lib = dlopen("libluna-service2.so.3", RTLD_NOW | RTLD_GLOBAL), *gl = dlopen("libglib-2.0.so.0", RTLD_NOW | RTLD_GLOBAL);
    if (!lib || !gl) { say("bus: libraries not found"); return 0; }
#define BIND(lib_, field, name) *(void **)&field = dlsym(lib_, name); if (!field) { say("bus: %s missing", name); return 0; }
    BIND(gl, g.loop_new, "g_main_loop_new") BIND(gl, g.loop_run, "g_main_loop_run") BIND(gl, g.loop_quit, "g_main_loop_quit")
    BIND(gl, g.context_default, "g_main_context_default") BIND(gl, g.timeout_add, "g_timeout_add")
    BIND(gl, g.unix_fd_add, "g_unix_fd_add") BIND(gl, g.unix_signal_add, "g_unix_signal_add") BIND(gl, g.source_remove, "g_source_remove")
    BIND(lib, ls.Register, "LSRegister") BIND(lib, ls.GmainContextAttach, "LSGmainContextAttach") BIND(lib, ls.Call, "LSCall")
    BIND(lib, ls.CallOneReply, "LSCallOneReply") BIND(lib, ls.Payload, "LSMessageGetPayload")
    BIND(lib, ls.ErrorInit, "LSErrorInit") BIND(lib, ls.ErrorFree, "LSErrorFree")
#undef BIND
    loop = g.loop_new(NULL, 0);
    /* Never the app ID itself: Foyer needs that name for its own permissions */
    char name[160];
    snprintf(name, sizeof name, "%s-home", app_id);
    const char *names[] = { name, NULL };
    for (int i = 0; i < 2; i++) {
        LSError e; ls.ErrorInit(&e);
        if (ls.Register(names[i], &bus, &e)) { snprintf(bus_name, sizeof bus_name, "%s", names[i] ? names[i] : "(anonymous)"); break; }
        say("bus: name %s refused: %s", names[i] ? names[i] : "(anonymous)", err_text(&e));
        bus = NULL;
    }
    if (!bus) return 0;
    LSError e; ls.ErrorInit(&e);
    if (!ls.GmainContextAttach(bus, g.context_default(), &e)) { say("bus: attach failed: %s", err_text(&e)); bus = NULL; return 0; }
    say("bus: registered as %s", bus_name);
    return 1;
}

static int call(const char *uri, const char *payload, LSFilterFunc cb, void *ctx, int subscribe)
{
    if (!bus) return 0;
    LSError e; ls.ErrorInit(&e);
    LSMessageToken tok;
    int ok = subscribe ? ls.Call(bus, uri, payload, cb, ctx, &tok, &e) : ls.CallOneReply(bus, uri, payload, cb, ctx, &tok, &e);
    if (!ok) say("bus: call %s failed: %s", uri, err_text(&e));
    return ok;
}

/* ---------- the remote ---------- */
static int find_input(const char *want, char *path, size_t n)
{
    DIR *d = opendir("/sys/class/input");
    if (!d) return 0;
    struct dirent *de;
    int found = 0;
    while (!found && (de = readdir(d))) {
        if (strncmp(de->d_name, "event", 5) != 0) continue;
        char f[300], name[128] = "";
        snprintf(f, sizeof f, "/sys/class/input/%s/device/name", de->d_name);
        FILE *fp = fopen(f, "r");
        if (!fp) continue;
        if (fgets(name, sizeof name, fp)) name[strcspn(name, "\n")] = 0;
        fclose(fp);
        if (strcmp(name, want) == 0) { snprintf(path, n, "/dev/input/%s", de->d_name); found = 1; }
    }
    closedir(d);
    return found;
}

static int in_fd = -1, out_fd = -1;
static guint in_watch, reopen_timer;
static int grabbed;
static fh_state fh;
static unsigned char held[0x1000 / 8];   /* keys pressed through the relay and not yet released */
static long long last_launch;
static int ir_fd = -1;
static guint hold_timer;
static gboolean hold_tick(void *unused);

static void put_key(int code, int value)
{
    struct input_event ev[2];
    memset(ev, 0, sizeof ev);
    ev[0].type = EV_KEY; ev[0].code = code; ev[0].value = value;
    ev[1].type = EV_SYN; ev[1].code = SYN_REPORT;
    if (out_fd >= 0 && write(out_fd, ev, sizeof ev) != (ssize_t)sizeof ev) say("relay: write failed: %s", strerror(errno));
}

static void input_close(const char *why)
{
    if (in_watch) { g.source_remove(in_watch); in_watch = 0; }
    if (grabbed && out_fd >= 0) {
        /* nothing stays pressed on the TV's side */
        for (int c = 0; c < 0x1000; c++) if (held[c / 8] & (1 << (c % 8))) put_key(c, 0);
    }
    memset(held, 0, sizeof held);
    if (in_fd >= 0) { if (grabbed) ioctl(in_fd, EVIOCGRAB, 0); close(in_fd); }
    if (out_fd >= 0) close(out_fd);
    if (in_fd >= 0) say("%s: remote %s (%s)", relay ? "relay" : "observe", grabbed ? "released" : "closed", why);
    in_fd = out_fd = -1;
    grabbed = 0;
    fh_init(&fh);
}

static void launch(const char *id, const char *why);
static void stop(const char *why);

/* Observe mode: what a Home press costs the TV, read from /proc. CPU time of the whole system, of LG Home and of Foyer,
   and the memory and swap still free, at the press, 10 s later and 20 s later; the second window shows the quiet rate
   to compare with. Nothing is written anywhere but the log. */
typedef struct { long long busy, total, home_t, foyer_t; long home_rss, home_swap, foyer_rss, foyer_swap, avail, swapfree; int home_pid, foyer_pid; } snap_t;
static snap_t snaps[3];
static int snap_n;
static guint cost_timer;

static long long proc_ticks(int pid)
{
    char p[64], b[1024];
    snprintf(p, sizeof p, "/proc/%d/stat", pid);
    FILE *f = pid > 0 ? fopen(p, "r") : NULL;
    if (!f) return 0;
    size_t n = fread(b, 1, sizeof b - 1, f);
    fclose(f);
    b[n] = 0;
    const char *s = strrchr(b, ')');
    unsigned long ut = 0, st = 0;
    /* after the name: state ppid pgrp session tty tpgid flags minflt cminflt majflt cmajflt utime stime */
    if (!s || sscanf(s + 2, "%*c %*d %*d %*d %*d %*d %*u %*u %*u %*u %*u %lu %lu", &ut, &st) != 2) return 0;
    return (long long)ut + st;
}

static void proc_mem(int pid, long *rss, long *swap)
{
    char p[64], line[128];
    *rss = *swap = 0;
    snprintf(p, sizeof p, "/proc/%d/status", pid);
    FILE *f = pid > 0 ? fopen(p, "r") : NULL;
    while (f && fgets(line, sizeof line, f)) {
        if (!strncmp(line, "VmRSS:", 6)) *rss = atol(line + 6);
        else if (!strncmp(line, "VmSwap:", 7)) *swap = atol(line + 7);
    }
    if (f) fclose(f);
}

static void find_pids(int *home, int *foyer)
{
    DIR *d = opendir("/proc");
    struct dirent *e;
    *home = *foyer = 0;
    while (d && (e = readdir(d))) {
        if (e->d_name[0] < '0' || e->d_name[0] > '9') continue;
        char p[64], c[512];
        snprintf(p, sizeof p, "/proc/%s/cmdline", e->d_name);
        int fd = open(p, O_RDONLY | O_CLOEXEC);
        if (fd < 0) continue;
        ssize_t n = read(fd, c, sizeof c - 1);
        close(fd);
        if (n <= 0) continue;
        for (ssize_t i = 0; i < n; i++) if (!c[i]) c[i] = ' ';
        c[n] = 0;
        if (!*home && strstr(c, "flutter-client") && strstr(c, "-i com.webos.app.home ")) *home = atoi(e->d_name);
        else if (!*foyer && strstr(c, "/bin/foyer") && strstr(c, app_id) && !strstr(c, "--home-helper")) *foyer = atoi(e->d_name);
    }
    if (d) closedir(d);
}

static void snap(snap_t *s)
{
    memset(s, 0, sizeof *s);
    char line[256];
    FILE *f = fopen("/proc/stat", "r");
    if (f && fgets(line, sizeof line, f)) {
        unsigned long long v[10] = { 0 };
        int k = sscanf(line, "cpu %llu %llu %llu %llu %llu %llu %llu %llu %llu %llu", &v[0], &v[1], &v[2], &v[3], &v[4], &v[5], &v[6], &v[7], &v[8], &v[9]);
        for (int i = 0; i < k && i < 8; i++) s->total += (long long)v[i];   /* guest time is already in user */
        s->busy = s->total - (long long)v[3] - (long long)v[4];
    }
    if (f) fclose(f);
    f = fopen("/proc/meminfo", "r");
    while (f && fgets(line, sizeof line, f)) {
        if (!strncmp(line, "MemAvailable:", 13)) s->avail = atol(line + 13);
        else if (!strncmp(line, "SwapFree:", 9)) s->swapfree = atol(line + 9);
    }
    if (f) fclose(f);
    find_pids(&s->home_pid, &s->foyer_pid);
    s->home_t = proc_ticks(s->home_pid);
    s->foyer_t = proc_ticks(s->foyer_pid);
    proc_mem(s->home_pid, &s->home_rss, &s->home_swap);
    proc_mem(s->foyer_pid, &s->foyer_rss, &s->foyer_swap);
}

static gboolean cost_tick(void *unused)
{
    (void)unused;
    const snap_t *a = &snaps[snap_n];
    snap(&snaps[++snap_n]);
    const snap_t *b = &snaps[snap_n];
    const long long dt = b->total - a->total;
    /* a process that started inside the window counts from its start */
    const long long home = b->home_t - (b->home_pid == a->home_pid ? a->home_t : 0);
    const long long foyer = b->foyer_t - (b->foyer_pid == a->foyer_pid ? a->foyer_t : 0);
    say("cost %s: system %.1f%% busy (%lld of %lld ticks, all cores), LG Home %+lld ticks (pid %d, rss %ld kB, swap %ld kB), "
        "Foyer %+lld ticks (pid %d, rss %ld kB, swap %ld kB), available %ld -> %ld kB, swap free %ld -> %ld kB",
        snap_n == 1 ? "0-10 s after Home" : "10-20 s after Home (quiet)", dt > 0 ? 100.0 * (b->busy - a->busy) / dt : 0.0,
        b->busy - a->busy, dt, home, b->home_pid, b->home_rss, b->home_swap, foyer, b->foyer_pid, b->foyer_rss, b->foyer_swap,
        a->avail, b->avail, a->swapfree, b->swapfree);
    if (snap_n < 2) return 1;
    cost_timer = 0;
    return 0;
}

static void measure_home(void)
{
    if (cost_timer) return;                 /* one measurement at a time; a second press inside it is in the numbers */
    snap_n = 0;
    snap(&snaps[0]);
    cost_timer = g.timeout_add(10000, cost_tick, NULL);
}

static gboolean on_input(int fd, int cond, void *unused)
{
    (void)unused;
    struct input_event ev[64];
    ssize_t n = read(fd, ev, sizeof ev);
    if (n < 0 && errno == EAGAIN) return 1;
    if (n <= 0 || (cond & (G_IO_ERR | G_IO_HUP))) {
        in_watch = 0;
        input_close(n < 0 ? strerror(errno) : "device gone");
        return 0;
    }
    int count = n / sizeof ev[0], pass = 0;
    struct input_event out[64];
    for (int i = 0; i < count; i++) {
        const struct input_event *e = &ev[i];
        if (e->type == EV_SYN && e->code == SYN_DROPPED) {
            say("%s: the kernel dropped events", relay ? "relay" : "observe");
            if (relay) { in_watch = 0; input_close("lost events"); stop("lost events"); return 0; }
            continue;
        }
        if (!relay) {
            if (e->type == EV_KEY && e->code == FH_KEY_HOME) {
                say("observe: Home %s (front: %s)", e->value == 1 ? "pressed" : e->value == 0 ? "released" : "repeat", fg_app[0] ? fg_app : "?");
                if (e->value == 1) measure_home();
            }
            continue;
        }
        fh_event fe = { e->type, e->code, e->value, now_ms() };
        int report, verdict = fh_filter(&fh, &fe, &report);
        if (fh.down && !hold_timer) hold_timer = g.timeout_add(100, hold_tick, NULL);
        if (verdict == FH_PASS) {
            out[pass++] = *e;
            if (e->type == EV_KEY && e->code < 0x1000) {
                if (e->value == 1) held[e->code / 8] |= 1 << (e->code % 8);
                else if (e->value == 0) held[e->code / 8] &= ~(1 << (e->code % 8));
            }
        }
        if (report == FH_HOME) launch(app_id, "Home");
        else if (report == FH_LONG_UP) put_key(FH_KEY_HOME, 0);
        else if (report == FH_RELEASE) {
            if (pass && write(out_fd, out, pass * sizeof out[0]) < 0) say("relay: write failed: %s", strerror(errno));
            in_watch = 0;
            input_close("three Home presses");
            launch("com.webos.app.home", "three Home presses");
            stop("three Home presses: LG Home until Foyer is opened again");
            return 0;
        }
    }
    if (pass && write(out_fd, out, pass * sizeof out[0]) != (ssize_t)(pass * sizeof out[0])) say("relay: write failed: %s", strerror(errno));
    return 1;
}

static int same_caps(int a, int b)
{
    for (int t = 0; t < EV_ABS + 1; t++) {
        unsigned char ba[96] = { 0 }, bb[96] = { 0 };
        if (ioctl(a, EVIOCGBIT(t, sizeof ba), ba) < 0 || ioctl(b, EVIOCGBIT(t, sizeof bb), bb) < 0) return 0;
        if (memcmp(ba, bb, sizeof ba) != 0) return 0;
    }
    return 1;
}

static int keys_down(int fd)
{
    unsigned char k[0x1000 / 8] = { 0 };
    if (ioctl(fd, EVIOCGKEY(sizeof k), k) < 0) return 0;
    for (size_t i = 0; i < sizeof k; i++) if (k[i]) return 1;
    return 0;
}

static int input_open(void)
{
    char in_path[64], out_path[64];
    if (!find_input("LGE M-RCU - Builtin [0]", in_path, sizeof in_path)) { say("remote: no Magic Remote device yet"); return 0; }
    in_fd = open(in_path, O_RDONLY | O_NONBLOCK | O_CLOEXEC);
    if (in_fd < 0) { say("remote: open %s: %s", in_path, strerror(errno)); return 0; }
    if (relay) {
        if (!find_input("LGE M-RCU - Builtin [1]", out_path, sizeof out_path)) { say("relay: no second remote device"); input_close("no output"); return 0; }
        out_fd = open(out_path, O_RDWR | O_CLOEXEC);
        if (out_fd < 0) { say("relay: open %s: %s", out_path, strerror(errno)); input_close("no output"); return 0; }
        if (!same_caps(in_fd, out_fd)) { say("relay: the two remote devices differ; not relaying"); input_close("devices differ"); return 0; }
        /* never start in the middle of a press, and never replay an old one */
        for (int i = 0; i < 50 && (keys_down(in_fd) || keys_down(out_fd)); i++) usleep(100000);
        if (keys_down(in_fd)) { say("relay: a key is still held; not relaying"); input_close("key held"); return 0; }
        struct input_event junk[64];
        while (read(in_fd, junk, sizeof junk) > 0) {}
        if (ioctl(in_fd, EVIOCGRAB, 1) < 0) { say("relay: grab %s: %s", in_path, strerror(errno)); input_close("grab refused"); return 0; }
        grabbed = 1;
        say("relay: Home opens Foyer (%s -> %s)", in_path, out_path);
    } else say("observe: reading %s (no grab)", in_path);
    in_watch = g.unix_fd_add(in_fd, G_IO_IN | G_IO_ERR | G_IO_HUP, on_input, NULL);
    return 1;
}

static gboolean on_ir(int fd, int cond, void *unused)
{
    (void)unused;
    struct input_event ev[16];
    ssize_t n = read(fd, ev, sizeof ev);
    if (n <= 0 || (cond & (G_IO_ERR | G_IO_HUP))) { close(fd); ir_fd = -1; return 0; }
    /* Only Home is logged by name. Other keys are only counted, so digits (a PIN, say) never reach the log. */
    static unsigned others;
    for (int i = 0; i < (int)(n / sizeof ev[0]); i++) {
        if (ev[i].type != EV_KEY || ev[i].value != 1) continue;
        if (ev[i].code == FH_KEY_HOME || ev[i].code == KEY_HOME || ev[i].code == KEY_HOMEPAGE)
            say("observe: IR Home (code %d, front: %s, %u other IR keys before it)", ev[i].code, fg_app[0] ? fg_app : "?", others);
        else others++;
    }
    return 1;
}

/* the remote's devices disappear in deep standby and come back on wake */
static gboolean reopen(void *unused) { (void)unused; reopen_timer = 0; if (in_fd < 0 && strcmp(power_state, "Active") == 0) input_open(); return 0; }
static gboolean on_devices(int fd, int cond, void *unused)
{
    (void)cond; (void)unused;
    char buf[1024];
    ssize_t n = read(fd, buf, sizeof buf);
    for (char *p = buf; n > 0 && p < buf + n;) {
        struct inotify_event *ie = (struct inotify_event *)p;
        if (ie->len && strncmp(ie->name, "event", 5) == 0) say("devices: %s %s", ie->name, ie->mask & IN_CREATE ? "added" : "removed");
        p += sizeof *ie + ie->len;
    }
    if (in_fd < 0 && !reopen_timer) reopen_timer = g.timeout_add(500, reopen, NULL);
    return 1;
}

/* ---------- what the TV says ---------- */
static long long launches_since;
static int launches;
static gboolean on_launch_reply(LSHandle *sh, LSMessage *m, void *ctx)
{
    (void)sh;
    char ok[8] = "";
    const char *p = ls.Payload(m);
    json_get(p, "returnValue", ok, sizeof ok);
    if (strcmp(ok, "true") != 0) say("launch %s refused: %.200s", (const char *)ctx, p);
    return 1;
}
static void launch(const char *id, const char *why)
{
    long long t = now_ms();
    if (strcmp(id, app_id) == 0 && t - last_launch < 600) return;   /* one press, one launch */
    last_launch = t;
    char payload[256];
    snprintf(payload, sizeof payload, "{\"id\":\"%s\",\"params\":{\"from\":\"home-button\"}}", id);
    say("launch %s (%s; front: %s)", id, why, fg_app[0] ? fg_app : "?");
    call("luna://com.webos.applicationManager/launch", payload, on_launch_reply, (void *)id, 0);
}

/* Opening Foyer when an app leaves. In relay mode Foyer opens; in observe mode the decision is only logged, so the
   rule can be checked on the TV without acting. At most four openings a minute, so a fault cannot loop. */
static void open_foyer(const char *why)
{
    long long t = now_ms();
    if (t - launches_since > 60000) { launches_since = t; launches = 0; }
    if (++launches > 4) { say("not opening Foyer again this minute (%s)", why); return; }
    if (relay) launch(app_id, why);
    else say("observe: relay would open Foyer (%s)", why);
}

/* When the front is empty, the rule (filter.c, fr_*) is checked every FR_EMPTY_MS until something comes forward */
static fr_state fr;                  /* zero is the start state (fr_init) */
static guint empty_timer;
static gboolean on_empty(void *unused)
{
    (void)unused;
    int r = fr_check(&fr, now_ms());
    if (r == FR_WAIT) return 1;
    empty_timer = 0;
    if (r == FR_OPEN_EMPTY) open_foyer("nothing in front");
    return 0;
}

static gboolean on_life(LSHandle *sh, LSMessage *m, void *ctx)
{
    (void)sh; (void)ctx;
    const char *p = ls.Payload(m);
    char ok[8] = "", ev[32] = "", id[128] = "";
    if (json_get(p, "returnValue", ok, sizeof ok) && strcmp(ok, "false") == 0) { say("life events: refused: %.200s", p); return 1; }
    if (!json_get(p, "event", ev, sizeof ev) || !json_get(p, "appId", id, sizeof id)) return 1;
    fr_life(&fr, ev, id, now_ms());
    if (!relay && strcmp(ev, "preload") != 0) say("life: %s %s", ev, id);
    return 1;
}

static gboolean on_foreground(LSHandle *sh, LSMessage *m, void *ctx)
{
    (void)sh; (void)ctx;
    const char *p = ls.Payload(m);
    char ok[8] = "", id[128] = "";
    if (json_get(p, "returnValue", ok, sizeof ok) && strcmp(ok, "false") == 0) { say("foreground: refused: %.200s", p); return 1; }
    if (!json_get(p, "appId", id, sizeof id)) return 1;
    if (strcmp(id, fg_app) == 0) return 1;
    say("front: %s", id[0] ? id : "(nothing)");
    snprintf(fg_app, sizeof fg_app, "%s", id);
    if (empty_timer) { g.source_remove(empty_timer); empty_timer = 0; }
    /* LG Home came forward (an app closed, or Home was pressed where the helper does not see it): Foyer instead.
       Foyer stops the relay before it opens LG Home on purpose, so that case never reaches here. */
    int r = fr_front(&fr, id, now_ms());
    if (r == FR_OPEN_HOME_CAME) open_foyer("LG Home came forward");
    else if (r == FR_WAIT) empty_timer = g.timeout_add(FR_EMPTY_MS, on_empty, NULL);
    return 1;
}

static gboolean on_power(LSHandle *sh, LSMessage *m, void *ctx)
{
    (void)sh; (void)ctx;
    const char *p = ls.Payload(m);
    char ok[8] = "", st[64] = "", proc[64] = "";
    if (json_get(p, "returnValue", ok, sizeof ok) && strcmp(ok, "false") == 0) { say("power: refused: %.200s", p); return 1; }
    if (!json_get(p, "state", st, sizeof st)) return 1;
    json_get(p, "processing", proc, sizeof proc);
    say("power: %s %s", st, proc);
    snprintf(power_state, sizeof power_state, "%s", st);
    /* let go of the remote before standby (a held grab across standby froze remotes on this family) */
    if (grabbed && (strstr(st, "Standby") || strstr(st, "Suspend") || strstr(proc, "Power Off") || strstr(proc, "Suspend"))) input_close("standby");
    else if (in_fd < 0 && strcmp(st, "Active") == 0 && !reopen_timer) reopen_timer = g.timeout_add(1500, reopen, NULL);
    return 1;
}

/* ---------- the process ---------- */
static gboolean tick(void *unused)
{
    (void)unused;
    alarm(4);   /* the watchdog: if this loop stalls for four seconds, SIGALRM ends the process and the kernel releases the remote */
    return 1;
}
/* while Home is held (relay mode only): a press held for a second is handed to the TV */
static gboolean hold_tick(void *unused)
{
    (void)unused;
    if (fh_tick(&fh, now_ms()) == FH_LONG_DOWN) put_key(FH_KEY_HOME, 1);
    if (fh.down && !fh.long_sent) return 1;
    hold_timer = 0;
    return 0;
}

static gboolean stats(void *unused)
{
    (void)unused;
    char line[128], rss[32] = "?", anon[32] = "?", swap[32] = "?";
    FILE *f = fopen("/proc/self/status", "r");
    while (f && fgets(line, sizeof line, f)) {
        if (!strncmp(line, "VmRSS:", 6)) sscanf(line + 6, "%31s", rss);
        if (!strncmp(line, "RssAnon:", 8)) sscanf(line + 8, "%31s", anon);   /* its own memory; the rest is shared library pages */
        if (!strncmp(line, "VmSwap:", 7)) sscanf(line + 7, "%31s", swap);
    }
    if (f) fclose(f);
    struct rusage ru; getrusage(RUSAGE_SELF, &ru);
    double cpu = ru.ru_utime.tv_sec + ru.ru_stime.tv_sec + (ru.ru_utime.tv_usec + ru.ru_stime.tv_usec) / 1e6;
    say("stats: rss %s kB (own %s kB), swap %s kB, cpu %.3f s in %.0f s, front %s, power %s", rss, anon, swap, cpu, (now_ms() - t0) / 1000.0, fg_app[0] ? fg_app : "?", power_state);
    return 1;
}

static void stop(const char *why)
{
    say("stop: %s", why);
    if (loop) g.loop_quit(loop);
}
static gboolean on_term(void *unused) { (void)unused; stop("asked to stop"); return 0; }
static gboolean on_limit(void *unused) { (void)unused; stop("time limit"); return 0; }

int main(int argc, char **argv)
{
    if (argc < 4 || (strcmp(argv[1], "observe") && strcmp(argv[1], "relay"))) {
        fprintf(stderr, "usage: foyer-home observe|relay <dataDir> <appId> [seconds]\n");
        return 2;
    }
    relay = strcmp(argv[1], "relay") == 0;
    snprintf(data_dir, sizeof data_dir, "%s", argv[2]);
    snprintf(app_id, sizeof app_id, "%s", argv[3]);
    long limit = argc > 4 ? atol(argv[4]) : (relay ? 0 : 1800);
    if (!relay && (limit <= 0 || limit > 86400)) limit = 1800;
    t0 = now_ms();

    char path[300];
    snprintf(path, sizeof path, "%s/helper.log", data_dir);
    logf_ = fopen(path, "a");
    if (logf_) setvbuf(logf_, NULL, _IOLBF, 0);
    say("start %s, pid %d, session %d, group %d, uid %d, limit %ld s", argv[1], getpid(), getsid(0), getpgrp(), getuid(), limit);
    snprintf(path, sizeof path, "%s/helper.pid", data_dir);
    FILE *pf = fopen(path, "w");
    if (pf) { fprintf(pf, "%d %s\n", getpid(), argv[1]); fclose(pf); }

    if (!bus_open()) {
        if (relay) { say("no bus: stopping (relay needs it to open Foyer)"); return 1; }
        say("no bus: observing the remote only");
    }
    if (!loop) return 1;
    g.unix_signal_add(SIGTERM, on_term, NULL);
    g.unix_signal_add(SIGINT, on_term, NULL);
    g.unix_signal_add(SIGHUP, on_term, NULL);
    call("luna://com.webos.applicationManager/getForegroundAppInfo", "{\"subscribe\":true}", on_foreground, NULL, 1);
    call("luna://com.webos.applicationManager/getAppLifeEvents", "{\"subscribe\":true}", on_life, NULL, 1);
    call("luna://com.webos.service.tvpower/power/getPowerState", "{\"subscribe\":true}", on_power, NULL, 1);
    snprintf(power_state, sizeof power_state, "Active");

    input_open();
    if (!relay) {
        char ir[64];
        if (find_input("LGE RCU", ir, sizeof ir) && (ir_fd = open(ir, O_RDONLY | O_NONBLOCK | O_CLOEXEC)) >= 0) g.unix_fd_add(ir_fd, G_IO_IN | G_IO_ERR | G_IO_HUP, on_ir, NULL);
    }
    int ino = inotify_init1(IN_NONBLOCK | IN_CLOEXEC);
    if (ino >= 0 && inotify_add_watch(ino, "/dev/input", IN_CREATE | IN_DELETE) >= 0) g.unix_fd_add(ino, G_IO_IN, on_devices, NULL);

    g.timeout_add(1000, tick, NULL);
    g.timeout_add(60000, stats, NULL);
    if (limit > 0) g.timeout_add((guint)(limit * 1000), on_limit, NULL);
    alarm(4);
    stats(NULL);
    g.loop_run(loop);

    alarm(0);
    input_close("exit");
    stats(NULL);
    say("exit");
    snprintf(path, sizeof path, "%s/helper.pid", data_dir);
    unlink(path);
    return 0;
}
