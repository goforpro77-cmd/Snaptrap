#!/usr/bin/env bash
# One-time setup per container: Python packages, the vocal-separation model, and a folk-tune collection.
set -euo pipefail
D="${KARAOKE_HOME:-$HOME/.cache/karaoke}"; mkdir -p "$D"
[ -x "$D/venv/bin/python" ] || python3 -m venv "$D/venv"
"$D/venv/bin/python" -c 'import onnxruntime,librosa,music21' 2>/dev/null ||
  "$D/venv/bin/pip" -q install onnxruntime librosa soundfile music21
if [ ! -s "$D/vocals.onnx" ]; then
  curl -fsSL -o "$D/vocals.part" https://github.com/TRvlvr/model_repo/releases/download/all_public_uvr_models/UVR-MDX-NET-Voc_FT.onnx
  mv "$D/vocals.part" "$D/vocals.onnx"
fi
[ -d "$D/nottingham" ] || git clone -q --depth 1 https://github.com/jukedeck/nottingham-dataset "$D/nottingham"
echo "ready: $D/venv/bin/python"
