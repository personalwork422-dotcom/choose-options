# SAT Academy — Programmatic Explainer

A silent, 60-second, 1920×1080 Remotion video built from React components. It is designed for a separately recorded voice-over; no generated presenter or stock video is required.

## Scenes

1. Cinematic introduction
2. Student experience and practice dashboard
3. Teacher workspace and assignments
4. AI question generation and learning support
5. Academy administration overview
6. Closing title

## Run locally

From the repository root:

```bash
cd video
npm install
npm run studio
```

Render the silent MP4:

```bash
npm run render
```

Output: `video/out/academy-explainer.mp4`

## Add the voice-over later

Place the approved voice-over file in `video/public/voiceover.wav`. Then add this inside the `AcademyExplainer` composition in `src/Video.tsx`:

```tsx
import {Audio, staticFile} from "remotion";

// Inside AcademyExplainer's AbsoluteFill:
<Audio src={staticFile("voiceover.wav")} />
```

The scenes are currently paced as six 10-second chapters. Once the voice-over is supplied, adjust the scene start frames to match its actual pauses and emphasis.

## Notes

- The sample SAT question is original demonstration content.
- Dashboard figures are illustrative mock data, not live academy data.
- The video is intentionally silent until the voice-over is supplied.
