# Round 18: review mode (notes on any frame)

The user asked to "go through the film in free camera and otherwise, basically take notes on any one scene/frame, whatever. annotate basically". The code is in src/17zr_review.js.

## Using it

- **Opening it:** the **REVIEW** button sits under HIDE CONTROLS, and there is a **Review** button on the title screen. It hides with the controls (K) and in clean mode (H).
- **The bar:**
  - Play/Pause;
  - −1 s and −1 frame (1/30 s), the scrubber over the whole film, +1 frame and +1 s, and the time to 0.01 s;
  - the shot's name;
  - speed 0.25×, 0.5× or 1×;
  - Film cam or Free cam;
  - + Note (N), Notes, Close.
- **Keys:** `,` and `.` step a frame; with Shift they step a second. Space plays and pauses. N adds a note. Esc closes.
- **Free camera:** the film's own free camera. WASD flies along the view, Q/E go down and up, Shift is faster, drag turns the view, and the wheel or a pinch zooms. It has no collision, so it goes inside and outside the creature, and it keeps its pose while you scrub.
- **Adding a note** pauses the film. Type the note, optionally click the frame to mark a point (an orange ring), then Save (or Ctrl+Enter).
- **A note keeps:**
  - the time and the shot;
  - film or free camera, with position, target and fov;
  - the model, and every Run setup value that differs from its default;
  - a 192-pixel JPEG of the frame, with the ring drawn on.

  Notes are kept in localStorage under `snaptrap-review-notes`.
- **The Notes panel:** each note has a thumbnail. Click it, or Go, to jump to the exact time and camera. Edit, Done/Reopen, and Delete (press twice; there are no dialogs in the artifact frame).
- **Copy all:** uses the clipboard, with a textarea fallback. **Import** reads such text back: status and text update by #n when the time matches, otherwise a new note is added.

## Text format, one line per note

```
#1 t=66.40 shot="Her face: it is choosing" cam=free pos=[-2.842,-7.603,-5.621] look=[-2.366,-7.374,-6.015] fov=55 pt=[0.31,0.61] settings=models:ps1,stosize:classic status=open : the note text ( \n for line breaks)
```

To reproduce a note: `__st.setT(t)`, then `__st.camAt(pos, look)` (or `__st.review.goto(i)`).

## For tools

`window.__st.review` = { `notes()` (thumbnails as byte counts, plus `line`), `goto(i)`, `open()`, `close()`, `text()`, `isOpen()` }.

## Cost and checks

- **Closed, nothing runs:** no frame hook and no timers. Only the buttons and hidden panels are in the page.
- **still_ab** against v40.34 at 5, 22, 46, 66 and 78 s: 0.000%.
- **seek_test:** OK.

## Demo

`docs/img/r18/review/review_demo.mp4` (about 110 s, headless and slow): scrub, play, frame steps, the free camera (drag and fly), a note with a point, a note in the film camera, the list, Copy all, and Go.

## Known

- A free-camera note's position includes that frame's camera shake, so Go can land a few mm off.

## Polish (on v40.37)

- **Free-cam note pose stored before shake.**
  - 17_game copies the lens into `camBase` just before the handheld shake and the dread camera, and `camNow` reads that copy.
  - Two notes taken 1.3 s apart (real time) at 25.3 s in free cam now match to 0.000 mm. v40.37 gave 7.4 mm for the position and 6.9 mm for the look point.
- **Review from the title** lands paused at t=0, with the transport button reading "Play". v40.37 started at t=0 but showed "Pause".
- **Done notes** are greyed (opacity .5, grayscale, struck through) and sorted last. Their #n numbers stay the same, so Copy all and Import are unchanged.
- **Test:** `tools/review_test.js <html> <list.png>`.
- **Gates:**
  - still_ab against v40.37 at 22, 35, 46, 55, 66 and 76 s: 0.000% on both models;
  - seek_test: OK on both models.

![notes list with a done note](img/r18/review/notes_done.png)

## Drawing on the frame (round 18)

The user asked: "I need to be able to draw on the screen and leave notes that you can read so you can see specific problem areas."

**Drawing in the note editor.** While the note editor is open (press N), the frame becomes a drawing surface.
- **Pens:** freehand, by mouse or touch, in red, yellow or cyan.
- **Arrow** toggle: a stroke drawn with it on ends in an arrowhead.
- **Undo** (or Ctrl+Z) removes the last stroke. **Clear** removes every stroke and the ring.
- A **tap** with no drag still marks the orange point ring.
- The editor now sits at the right, under the REVIEW button, so most of the frame is free to draw on.

**How strokes are saved.**
- Each stroke is stored in 0–1 frame coordinates, simplified with Ramer–Douglas–Peucker and rounded to 3 decimals.
- Each stroke is capped at 40 points.
- If one note's draw text is over 1.5 KB, the tolerance is raised for all its strokes until it fits.
- The thumbnail is 320 px wide, with the strokes and ring drawn in.

**Go** shows the note's marks over its frame. They clear on the next step, scrub, play or camera change. Edit opens the note at its frame with its strokes, which can be added to or undone.

**Export format.** Copy all adds `draw=[[c,x,y,x,y,...],...]` to each line.
- `c` is `r`, `y` or `c`; upper case means the stroke ends in an arrowhead.
- Import reads it back.
- A demo note with a 25-point loop, an arrow and a squiggle came to 578 bytes for the whole line.

**`tools/review_render.js`.** Paste the Copy all text into a file (or pipe it on stdin) and run:

```
node tools/review_render.js notes.txt --out review_out [--w 960 --h 540]
```

For each note it:
- loads the page with that note's `settings=`, set as localStorage `snaptrap-<k>`, with one page per distinct settings string;
- freezes the clock and turns off shake (S.hand 0), since notes store the lens from before the shake;
- places the film camera at t, or the free camera's stored position, look point and fov, using `review.place`, the same call Go uses;
- draws the strokes and ring with review mode's own painter, plus a caption strip: #n, t, shot, camera, status and the text.

It writes `note_<n>.png` for each note and `contact.png` with all of them.

**Gates.**
- Review mode closed: still_ab against v40.37 at 5, 22, 35, 46, 55, 66 and 76 s gives 0.000% on both models, except jungle noise at 5 s (0.04% / 0.001%).
- seek_test: OK on both models.
- `tools/review_draw_test.js` checks drawing, the ring, undo, export, the parse round trip, Go showing the marks and a step clearing them.

**Demo files.**
- Clip: `img/r18/review/review_draw_demo.mp4`. It is sped up 8×, because the software renderer redraws the scene on every pointer move.
- Render: `img/r18/review/review_render_contact.png`.

![render contact sheet](img/r18/review/review_render_contact.png)
