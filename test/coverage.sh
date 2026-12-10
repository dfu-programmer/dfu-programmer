#! /bin/sh
#
# Build dfu-programmer with coverage, run the tests, and write what CI's
# test stats read:
#
#   test-results/*.xml   JUnit results (make check, then the Node tests)
#   coverage.lcov        line and branch coverage of src/
#
# Usage, from the top of the source tree after ./bootstrap.sh:
#
#   test/coverage.sh [node test files or globs...]
#
# With no arguments it runs only the hardware-free Node tests
# (test/standalone.ts). The hardware runner passes "test/*.ts".
#
# The build goes in build-cov/, out of tree, so it never touches an
# optimized in-tree build. Run this before configuring in-tree: configure
# refuses an out-of-tree build once the source tree is configured.
#
# Needs gcovr. Set GCOV to pick the gcov tool, e.g. "llvm-cov gcov" for
# clang ("xcrun llvm-cov gcov" on macOS). CC and the usual configure
# variables pass through.
#
# Exits non-zero if any test fails, after writing the results and the
# coverage report anyway.

set -e
set -x

top=$(pwd)
results="$top/test-results"
build="$top/build-cov"

[ $# -gt 0 ] || set -- test/standalone.ts

mkdir -p "$results" "$build"
rm -f "$results"/*.xml "$top/coverage.lcov"
find "$build" -name '*.gcda' -exec rm -f {} +

cd "$build"
"$top/configure" --disable-dependency-tracking --enable-werror CFLAGS="--coverage -O0 -g"
make -j4

status=0

UNIT_JUNIT_DIR="$results" make -j4 check || {
    status=1
    cat test-suite.log test/unit/*.log || true
}

cd "$top"

bin="$build/src/dfu-programmer"
[ -f "$bin.exe" ] && bin="$bin.exe"
# Native Windows node needs a Windows path, not an MSYS one.
command -v cygpath >/dev/null 2>&1 && bin=$(cygpath -m "$bin")

DFU="$bin" node --test \
    --test-reporter=spec --test-reporter-destination=stdout \
    --test-reporter=junit --test-reporter-destination="$results/node.xml" \
    "$@" || status=1

# Only the program's and the tests' objects: clang leaves configure's
# a-conftest.gcno in $build, which gcov can't resolve.
gcovr --root "$top" --filter src/ --lcov "$top/coverage.lcov" "$build/src" "$build/test"

exit $status
