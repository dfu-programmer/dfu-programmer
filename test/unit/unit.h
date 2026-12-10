/*
 * Minimal unit-test helpers for dfu-programmer's `make check`.
 * No framework: each test program includes this, calls CHECK* inside
 * test functions, runs them with RUN() and returns UNIT_RESULT() from
 * main(). Exit status 0 is a pass.
 *
 * If UNIT_JUNIT_DIR is set, UNIT_RESULT() also writes the results as
 * JUnit XML to $UNIT_JUNIT_DIR/<program>.xml, one <testcase> per RUN(),
 * for CI's test stats. Failing to write it fails the program.
 */
#ifndef DFU_UNIT_H
#define DFU_UNIT_H

#include <inttypes.h>
#include <stdarg.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <time.h>

#define UNIT_MAX_TESTS 256
#define UNIT_MSG_LEN 1024

struct unit_case {
    const char *name;
    double seconds;
    int failures;
    char message[UNIT_MSG_LEN]; /* first failure in this test */
};

static int unit_checks = 0;
static int unit_failures = 0;
static int unit_count = 0;
static struct unit_case unit_cases[UNIT_MAX_TESTS];
static struct unit_case *unit_current = NULL;

/* Report one failed check: to stderr, and into the running test's record. */
static inline void unit_fail( const char *file, int line, const char *fmt, ... ) {
    char msg[UNIT_MSG_LEN];
    int n = snprintf( msg, sizeof(msg), "%s:%d: ", file, line );
    if( n < 0 || (size_t) n >= sizeof(msg) )
        n = 0;
    va_list ap;
    va_start( ap, fmt );
    vsnprintf( msg + n, sizeof(msg) - n, fmt, ap );
    va_end( ap );
    unit_failures++;
    fprintf( stderr, "%s\n", msg );
    if( unit_current != NULL && unit_current->failures++ == 0 )
        memcpy( unit_current->message, msg, sizeof(msg) );
}

#define CHECK(cond)                                                         \
    do {                                                                    \
        unit_checks++;                                                      \
        if( !(cond) )                                                       \
            unit_fail( __FILE__, __LINE__, "CHECK failed: %s", #cond );     \
    } while( 0 )

#define CHECK_EQ(actual, expected)                                          \
    do {                                                                    \
        int64_t unit_a = (int64_t) (actual);                                \
        int64_t unit_e = (int64_t) (expected);                              \
        unit_checks++;                                                      \
        if( unit_a != unit_e )                                              \
            unit_fail( __FILE__, __LINE__, "CHECK_EQ failed: %s == %s "     \
                       "(got %" PRId64 " / 0x%" PRIX64                      \
                       ", want %" PRId64 " / 0x%" PRIX64 ")",               \
                       #actual, #expected,                                  \
                       unit_a, (uint64_t) unit_a,                           \
                       unit_e, (uint64_t) unit_e );                         \
    } while( 0 )

static inline void unit_run( void (*test)( void ), const char *name ) {
    if( unit_count == UNIT_MAX_TESTS ) {
        fprintf( stderr, "unit.h: more than %d tests; raise UNIT_MAX_TESTS\n",
                 UNIT_MAX_TESTS );
        exit( 1 );
    }
    unit_current = &unit_cases[unit_count++];
    unit_current->name = name;
    clock_t start = clock();
    test();
    unit_current->seconds = (double) (clock() - start) / CLOCKS_PER_SEC;
    fprintf( stderr, "%s %s\n", unit_current->failures ? "FAIL" : "PASS", name );
    unit_current = NULL;
}

#define RUN(test) unit_run( test, #test )

static inline void unit_xml_text( FILE *f, const char *s ) {
    for( ; *s; s++ ) {
        switch( *s ) {
            case '&': fputs( "&amp;", f ); break;
            case '<': fputs( "&lt;", f ); break;
            case '>': fputs( "&gt;", f ); break;
            case '"': fputs( "&quot;", f ); break;
            default: fputc( *s, f );
        }
    }
}

/* The program's name from its source file: "../test/unit/test_x.c" -> "test_x". */
static inline void unit_suite_name( const char *file, char *out, size_t len ) {
    const char *base = file;
    for( const char *p = file; *p; p++ )
        if( *p == '/' || *p == '\\' )
            base = p + 1;
    snprintf( out, len, "%s", base );
    char *dot = strrchr( out, '.' );
    if( dot != NULL )
        *dot = '\0';
}

/* Returns 0 on success. */
static inline int unit_write_junit( const char *dir, const char *suite ) {
    char path[4096];
    snprintf( path, sizeof(path), "%s/%s.xml", dir, suite );
    FILE *f = fopen( path, "w" );
    if( f == NULL ) {
        fprintf( stderr, "unit.h: can't write JUnit results to %s\n", path );
        return 1;
    }
    double total = 0;
    int failed = 0;
    for( int i = 0; i < unit_count; i++ ) {
        total += unit_cases[i].seconds;
        failed += unit_cases[i].failures ? 1 : 0;
    }
    fprintf( f, "<?xml version=\"1.0\" encoding=\"UTF-8\"?>\n" );
    fprintf( f, "<testsuites>\n" );
    fprintf( f, "  <testsuite name=\"%s\" tests=\"%d\" failures=\"%d\" time=\"%.6f\">\n",
             suite, unit_count, failed, total );
    for( int i = 0; i < unit_count; i++ ) {
        const struct unit_case *c = &unit_cases[i];
        fprintf( f, "    <testcase classname=\"%s\" name=\"%s\" time=\"%.6f\"",
                 suite, c->name, c->seconds );
        if( c->failures == 0 ) {
            fprintf( f, "/>\n" );
            continue;
        }
        fprintf( f, ">\n      <failure message=\"" );
        unit_xml_text( f, c->message );
        fprintf( f, "\">%d failed check%s</failure>\n    </testcase>\n",
                 c->failures, c->failures == 1 ? "" : "s" );
    }
    fprintf( f, "  </testsuite>\n</testsuites>\n" );
    if( fclose( f ) != 0 ) {
        fprintf( stderr, "unit.h: error writing %s\n", path );
        return 1;
    }
    return 0;
}

static inline int unit_result( const char *file ) {
    fprintf( stderr, "%d checks, %d failed\n", unit_checks, unit_failures );
    int status = unit_failures ? 1 : 0;
    const char *dir = getenv( "UNIT_JUNIT_DIR" );
    if( dir != NULL && *dir != '\0' ) {
        char suite[256];
        unit_suite_name( file, suite, sizeof(suite) );
        if( unit_write_junit( dir, suite ) != 0 )
            status = 1;
    }
    return status;
}

#define UNIT_RESULT() unit_result( __FILE__ )

#endif
