#!/bin/bash
# Rebuilds the 3D house: model -> light -> web files in public/house.
#   python -m venv .venv && .venv/bin/pip install bpy numpy opencv-python-headless pyoidn
#   npm i --no-save @gltf-transform/core @gltf-transform/extensions @gltf-transform/functions meshoptimizer
#   PY=.venv/bin/python tools/house/build.sh [resolution] [samples]
# A draft (512 24) takes a few minutes on four cores, the published quality (2048 80) about an hour.
set -e
cd "$(dirname "$0")/../.."
PY=${PY:-python3}; RES=${1:-2048}; SPP=${2:-80}; H=tools/house; WEB=public/house
$PY $H/pack.py
node $H/compress.mjs $H/out/house.glb $H/out/house.min.glb
gzip -9 -n -c $H/out/house.min.glb > $WEB/house.bin
for mood in noon morning evening night; do for atlas in arch furn; do $PY $H/bake.py $atlas $mood $RES $SPP; done; done
$PY $H/encode.py $RES $WEB 1024,2048 76
# After a visible change, refresh the pictures too: npm run dev, then node tools/house/stills.cjs
