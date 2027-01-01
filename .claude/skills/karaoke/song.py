#!/usr/bin/env python3
"""Turn a song into the note list that the Carry the Tune page sings against.

  song.py file  SONG.mp3 --title T [--artist A] --out song.json [--vocals v.wav] [--solo]
  song.py find  WORDS...                     list matching tunes in the folk collection
  song.py tune  "EXACT TITLE" --out song.json   take a tune from that collection
  song.py score MELODY.mid|.abc|.musicxml --title T --out song.json
  song.py notes "C4 D4:0.5 R E4:2" --bpm 100 --title T --out song.json
"""
import argparse, json, os, re, subprocess, sys
from pathlib import Path
import numpy as np

HOME = Path(os.environ.get("KARAOKE_HOME", Path.home() / ".cache/karaoke"))


def load(path, sr=44100):
    """Decode anything ffmpeg can read to float stereo, shape (2, n)."""
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", str(path), "-vn", "-f", "f32le", "-ac", "2", "-ar", str(sr), "-"],
                         check=True, capture_output=True).stdout
    return np.frombuffer(raw, np.float32).reshape(-1, 2).T.copy()


def separate(mix):
    """Isolate the vocal with a UVR MDX-Net model (n_fft 7680, hop 1024, 3072 bins, 256 frames)."""
    import librosa, onnxruntime as ort
    nfft, hop, bins, frames, comp = 7680, 1024, 3072, 256, 1.021
    sess = ort.InferenceSession(str(HOME / "vocals.onnx"), providers=["CPUExecutionProvider"])
    chunk, trim = hop * (frames - 1), nfft // 2
    step = chunk - 2 * trim
    n = mix.shape[1]
    x = np.pad(mix, ((0, 0), (trim, trim + step - n % step)))
    out = np.zeros_like(x)
    starts = range(0, x.shape[1] - 2 * trim, step)
    for k, s in enumerate(starts):
        seg = x[:, s:s + chunk]
        seg = np.pad(seg, ((0, 0), (0, chunk - seg.shape[1])))
        S = librosa.stft(seg, n_fft=nfft, hop_length=hop, window="hann", pad_mode="reflect")[:, :bins]
        inp = np.stack([S[0].real, S[0].imag, S[1].real, S[1].imag])[None].astype(np.float32)
        y = sess.run(None, {"input": inp})[0][0]
        Y = np.zeros((2, nfft // 2 + 1, frames), np.complex64)
        Y[0, :bins], Y[1, :bins] = y[0] + 1j * y[1], y[2] + 1j * y[3]
        w = librosa.istft(Y, hop_length=hop, n_fft=nfft, window="hann", length=chunk) * comp
        e = min(s + chunk - trim, x.shape[1])
        out[:, s + trim:e] = w[:, trim:trim + e - s - trim]
        print(f"\rseparating {100 * (k + 1) // len(starts)}%", end="", file=sys.stderr)
    print(file=sys.stderr)
    return out[:, trim:trim + n]


HOP = 256


def _pyin(y):
    import librosa
    return librosa.pyin(y, sr=22050, fmin=65, fmax=1100, frame_length=2048, hop_length=HOP)[0]


def pitch(voice, sr=44100):
    import librosa
    from concurrent.futures import ProcessPoolExecutor
    y = librosa.resample(voice.mean(0), orig_sr=sr, target_sr=22050)
    hop, size, pad = HOP, HOP * 1700, HOP * 40             # 20 s pieces with half a second of overlap
    starts = range(0, len(y), size)
    with ProcessPoolExecutor(min(4, os.cpu_count() or 1)) as ex:
        parts = list(ex.map(_pyin, [y[max(0, s - pad):s + size + pad] for s in starts]))
    f0 = np.concatenate([p[(40 if s else 0):][:1700] for s, p in zip(starts, parts)])
    rms = librosa.feature.rms(y=y, frame_length=2048, hop_length=hop)[0]
    k = min(len(f0), len(rms))
    f0, rms = f0[:k], rms[:k]
    gate = max(0.004, 0.12 * np.percentile(rms, 95))      # drop the bleed left between phrases
    m = librosa.hz_to_midi(f0)
    m[(rms < gate) | np.isnan(f0)] = np.nan
    return m, hop / 22050


def segment(m, dt, min_dur=0.09, tol=0.75):
    """Group steady pitch into notes. Same rules as segment() in the page."""
    notes, cur, pend, gap = [], None, [], 0

    def close():
        nonlocal cur, pend
        if cur and cur[2] - cur[1] >= min_dur:
            notes.append([float(np.median(cur[0])), cur[1], cur[2] - cur[1]])
        cur, pend = None, []
    for i, p in enumerate(m):
        t = i * dt
        if np.isnan(p):
            gap += 1
            if cur and gap * dt > 0.07:
                close()
            continue
        gap = 0
        if cur is None:
            cur, pend = [[p], t, t], []
            continue
        if abs(p - np.median(cur[0][-20:])) > tol:
            pend.append((p, t))
            if len(pend) >= 4:
                q = pend
                close()
                cur = [[a for a, _ in q], q[0][1], q[-1][1]]
        else:
            pend = []
            cur[0].append(p)
            cur[2] = t
    close()
    return notes


def tidy(notes):
    # slides into a note show up as a short note touching a longer one: give the time to the longer one
    kept = []
    for i, (p, t, d) in enumerate(notes):
        nxt = notes[i + 1] if i + 1 < len(notes) else None
        if d < 0.14 and nxt and nxt[1] - t - d < 0.05 and nxt[2] > 1.5 * d and abs(nxt[0] - p) < 5:
            notes[i + 1] = [nxt[0], t, nxt[1] + nxt[2] - t]
        elif d >= 0.12:
            kept.append([p, t, d])
    return _grid(kept)


def _grid(notes):
    """Put notes on the semitone grid, minus any overall tuning offset, and drop octave slips and stray blips."""
    a = np.array([n[0] for n in notes])
    shift = np.angle(np.exp(2j * np.pi * a).mean()) / (2 * np.pi)
    out = []
    for i, (p, t, d) in enumerate(notes):
        near = [q[0] for q in notes[max(0, i - 6):i + 7]]
        ref = np.median(near)
        if abs(p - ref) > 9 and abs(abs(p - ref) - 12) < 4:
            p -= 12 * np.sign(p - ref)                     # octave slip
        lonely = (i == 0 or t - notes[i - 1][1] - notes[i - 1][2] > 1.5) and (i == len(notes) - 1 or notes[i + 1][1] - t - d > 1.5)
        if lonely and d < 0.3 or abs(p - ref) > 11:
            continue
        p = int(round(p - shift))
        if out and out[-1]["m"] == p and t - out[-1]["t"] - out[-1]["d"] < 0.03:
            out[-1]["d"] = t + d - out[-1]["t"]
        else:
            out.append({"m": p, "t": t, "d": d})
    return out


def finish(notes, a, source, **extra):
    if len(notes) < 6:
        sys.exit("No clear melody found.")
    t0 = notes[0]["t"]
    doc = {"title": a.title, "artist": getattr(a, "artist", "") or "", "source": source,
           "notes": [{"m": int(n["m"]), "t": round(n["t"] - t0, 3), "d": round(max(0.06, n["d"]), 3)} for n in notes], **extra}
    if "offset" in extra:
        doc["offset"] = round(t0, 3)
    Path(a.out).write_text(json.dumps(doc, ensure_ascii=False, separators=(",", ":")))
    ms = [n["m"] for n in notes]
    print(f"{a.out}: {len(notes)} notes, {doc['notes'][-1]['t']:.0f} s, range {name(min(ms))} to {name(max(ms))}")


def name(m):
    return ["C", "C#", "D", "Eb", "E", "F", "F#", "G", "Ab", "A", "Bb", "B"][m % 12] + str(m // 12 - 1)


def from_score(s):
    """Top line of the first part, in seconds."""
    s = s.expandRepeats() if s.hasMeasures() or s.parts else s
    part = s.parts[0] if s.parts else s
    out, marks = [], [x for x in s.flatten().getElementsByClass("MetronomeMark") if x.getQuarterBPM()]
    spq = 60 / (marks[0].getQuarterBPM() if marks else 100)
    for n in part.flatten().stripTies().notes:
        if "ChordSymbol" in n.classes or not n.quarterLength:
            continue
        out.append({"m": max(p.midi for p in n.pitches), "t": float(n.offset) * spq, "d": float(n.quarterLength) * spq * 0.92})
    return out


def tunes():
    for f in sorted((HOME / "nottingham/ABC_cleaned").glob("*.abc")):
        for block in re.split(r"\n(?=X:)", f.read_text(errors="replace")):
            t = re.search(r"^T:\s*(.+)$", block, re.M)
            if t:
                yield t.group(1).strip(), block


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = ap.add_subparsers(dest="cmd", required=True)
    for c, arg in [("file", "path"), ("tune", "query"), ("score", "path"), ("notes", "text")]:
        p = sub.add_parser(c)
        p.add_argument(arg)
        p.add_argument("--title", required=c != "tune")
        p.add_argument("--artist", default="")
        p.add_argument("--out", required=True)
        p.add_argument("--vocals")
        p.add_argument("--solo", action="store_true", help="already an unaccompanied voice")
        p.add_argument("--bpm", type=float, default=100)
    sub.add_parser("find").add_argument("words", nargs="+")
    a = ap.parse_args()
    if a.cmd == "find":
        hits = [t for t, _ in tunes() if all(w.lower() in t.lower() for w in a.words)]
        print("\n".join(hits) or "no match")
    elif a.cmd == "file":
        mix = load(a.path)
        voice = mix if a.solo else separate(mix)
        if a.vocals:
            import soundfile
            soundfile.write(a.vocals, voice.T, 44100)
        m, dt = pitch(voice)
        finish(tidy(segment(m, dt)), a, "file", offset=0)
    elif a.cmd == "tune":
        from music21 import converter
        hit = [(t, b) for t, b in tunes() if t.lower() == a.query.lower()]
        if not hit:
            sys.exit("No tune has exactly that title. Use find first.")
        a.title = a.title or hit[0][0]
        finish(from_score(converter.parse(hit[0][1], format="abc")), a, "tune")
    elif a.cmd == "score":
        from music21 import converter
        finish(from_score(converter.parse(a.path)), a, "tune")
    else:
        t, out = 0.0, []
        for tok in a.text.split():
            n, _, d = tok.partition(":")
            d = float(d or 1) * 60 / a.bpm
            if n != "R":
                g = re.fullmatch(r"([A-G])([#b]?)(-?\d)", n) or sys.exit(f"Bad note {n}")
                m = 12 * (int(g[3]) + 1) + {"C": 0, "D": 2, "E": 4, "F": 5, "G": 7, "A": 9, "B": 11}[g[1]] + {"#": 1, "b": -1, "": 0}[g[2]]
                out.append({"m": m, "t": t, "d": d * 0.9})
            t += d
        finish(out, a, "tune")


if __name__ == "__main__":
    main()
