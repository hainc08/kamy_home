#!/usr/bin/env bash
# Chạy chup.mjs chia 8 phần song song. Ví dụ: bash design/src/chup-het.sh do
cd "$(dirname "$0")/../.." && t=$(mktemp -d); for i in 1 2 3 4 5 6 7 8; do PHAN=$i/8 node design/src/chup.mjs "$@" >"$t/$i" 2>&1 & done; wait; cat "$t"/*
