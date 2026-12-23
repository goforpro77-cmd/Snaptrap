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
