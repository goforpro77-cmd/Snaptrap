---
name: karaoke
description: Add a song to the user's Carry the Tune singing page so they can sing it and be scored on intervals and pitches. Use when the user names a song they want to sing, says "karaoke", attaches a song to practise, or asks to add, replace or remove a song on that page.
---

# Karaoke: put a song on the Carry the Tune page

The user names a song. Do the rest without asking them to run anything.

The page is the user's own artifact titled "Carry the Tune": find its slug with `list_artifacts`. Songs are documents
in its `songs` collection, and the page shows a new one within seconds. `page.html` here is the page's source.

## 1. Set up (once per container)

`bash .claude/skills/karaoke/setup.sh`, then run `song.py` with `~/.cache/karaoke/venv/bin/python`.

## 2. Get the melody

**The user attached the song, or has a copy they can attach.** Works for any song, including current ones:
`song.py file SONG --title T --artist A --out scratch/song.json --vocals scratch/v.wav`
It isolates the singer and writes the notes sung. Add `--solo` if it is already just a voice. About a minute.

**The tune is in the public domain** (folk songs, hymns, carols, older standards). Needs nothing from the user:
1. `song.py find WORDS`, then `song.py tune "EXACT TITLE" --out ...`
2. Otherwise search the web for a public-domain or openly licensed ABC, MIDI or MusicXML file and use `song.py score`.
3. Otherwise write the melody as `song.py notes "C4 D4:0.5 R" --bpm 100`, and tell the user it came from memory.

Check that the composition itself is public domain, not only the file's upload page.

**A song still in copyright, with no copy attached.** Don't pull it from YouTube, Spotify or a download site, don't
fetch an unlicensed MIDI of it, and don't write its melody from memory. Ask for one thing: the audio file attached to
the chat. Spotify and Apple Music downloads are locked and won't work; a bought MP3 or M4A, or a CD rip, will.

Never add lyrics to a song document.

## 3. Check it

Read the printed summary. A sung range over about two and a half octaves, or under 2 notes per 5 seconds, usually means
backing instruments leaked in or harmonies confused it. Say so instead of calling it done.

## 4. Add it

`db_list` the `songs` collection first. Write the JSON with `db_write_files`, `op: set`, `path: songs/<random id>`.
Replacing a song needs its id and `ifVersion`. Never commit song files: this repository is public.

Finish with one line: the song is there, and how its notes were obtained. In the Claude phone app the live mic is
blocked, so the user taps Record with phone; in Chrome at claude.ai they can sing live. For a song made from a file, they
can also pick that file on the page to hear the real track while singing with headphones.
