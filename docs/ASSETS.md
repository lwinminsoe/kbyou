# Assets and sources

| Asset | Source | License / basis | Use |
|---|---|---|---|
| Bricolage Grotesque (variable) | Fontsource `@fontsource-variable/bricolage-grotesque` (Mathieu Triay) | SIL OFL 1.1 | Display type |
| Anuphan (variable) | Fontsource `@fontsource-variable/anuphan` (Cadson Demak) | SIL OFL 1.1 | UI type, Thai + Latin |
| Lucide icons | `lucide-react` | ISC | All icons (single set, one stroke weight) |
| Activity photos (default covers, landing, auth, buddies) | Unsplash, see table below | [Unsplash License](https://unsplash.com/license): free use, no permission needed; not sold unaltered or used to build a competing photo service | Illustrative only, not KBU students |
| KBYOU mark (two half-suns) | Original SVG (`SunMark`, `public/favicon.svg`) | Team-owned | Logo, hero, buddy-connection motion |
| Colour palette (orange `#F45C19`, ink, ivory, peach) | Team design proposal | Not official KBU brand codes | Whole UI |
| KBU club names and venues | https://oia.kbu.ac.th/clubs-activities/, Office of International Affairs, Kasem Bundit University, retrieved 2026-12-11 | Factual names, attributed in app footer, activity detail and seed | Club list, demo venues |

Photos are **self-hosted**: optimized WebP copies (600 px and 1400 px) in `public/photos/<key>-<width>.webp`, served with the app, no request goes to Unsplash at runtime (verified by a browser test that blocks `unsplash.com`). Free Unsplash photos only (Unsplash+ is not used). They are illustrative and never presented as KBU students. While loading, a warm placeholder shows; if a file fails, a branded half-sun fallback replaces it (browser-tested). Title keywords pick a relevant photo (`src/lib/photos.ts`, unit-tested); per-photo focal points keep faces/action in frame.
User-uploaded avatars/covers are the uploader's responsibility (upload UI says "if you have rights to use it").

## Photo credits (Unsplash License)

| Key | Photographer | Unsplash page | Shows |
|---|---|---|---|
| badminton | Muktasim Azlan | https://unsplash.com/photos/rjWfNR_AC5g | Badminton player jumping for a smash on an indoor court |
| basketball | Lukas Janßen | https://unsplash.com/photos/Y36pAJTt-CY | Friends playing street basketball on a blue court |
| basketball2 | Tim Mossholder | https://unsplash.com/photos/8BDsISuooUQ | Pickup basketball game by the sea |
| football | Attareza Naufal | https://unsplash.com/photos/ne_NY-kLJig | Young players in a futsal match on an outdoor court |
| jam | Vitaly Gariev | https://unsplash.com/photos/FNyAbCkd6Tk | Friends on a rooftop playing guitar and singing |
| guitar | Vitaly Gariev | https://unsplash.com/photos/iEFhO20U3u8 | Two friends learning guitar together |
| selfie | Vitaly Gariev | https://unsplash.com/photos/kL58N0MRNY8 | Students taking a selfie in a lecture hall |
| gaming | Vitaly Gariev | https://unsplash.com/photos/y2sYCmdgaPM | Two friends playing video games on a couch |
| cafe | Vitaly Gariev | https://unsplash.com/photos/U3BnuvbkW14 | Friends laughing over coffee in a café |
| talk | Vitaly Gariev | https://unsplash.com/photos/9ZNNeEUM7Q4 | Two people in conversation at an outdoor café table |
| study | Mimi Thian | https://unsplash.com/photos/54uolC2jjm4 | Two students working together at a laptop |
| study2 | Vitaly Gariev | https://unsplash.com/photos/QCNJ3xGnFR4 | Students sharing notes and phones in class |
| painting | Júlia Assis | https://unsplash.com/photos/D9xb8dJYp5E | People painting together at an outdoor art class |
| studio | Vitaly Gariev | https://unsplash.com/photos/blKU4JXultQ | People painting in a bright art studio |
| volunteers | Vitaly Gariev | https://unsplash.com/photos/NGdaKKVt4w0 | Smiling volunteers holding bags after a clean-up |
| cleanup | Vitaly Gariev | https://unsplash.com/photos/U20gjfPjtuI | Volunteers picking up litter in a park |
| nightmarket | Streets of Food | https://unsplash.com/photos/tzpyIQ7tsHs | Busy night market with street food stalls |
| streetfood | Vernon Raineil Cenzon | https://unsplash.com/photos/QAkqxrH6mvc | Street food being cooked at a market stall |
| crowd | jason hu | https://unsplash.com/photos/JSdDBJQlFNg | A large group of students gathered outdoors |

Checked visually before use (contact sheet in the isolated test browser); rejected one blurry image and near-duplicates.

## Brand and GitHub assets (13 Dec 2026)

| File | What it is | Made with |
|---|---|---|
| `docs/brand/banner.svg` | Animated README header. Still when the viewer prefers reduced motion. | `scripts/brand/banner.py`: the app's own fonts (Bricolage Grotesque, Anuphan, SIL OFL) subset and embedded |
| `docs/brand/social-preview.png` | 1280×640 GitHub social preview | The banner on an ivory canvas, screenshotted with Playwright |
| `docs/brand/demo-walkthrough.gif` | Six-step walkthrough | `scripts/brand/demo_gif.py` + ffmpeg, from the real screenshots in `docs/screenshots` |
| `docs/achievements/team-award.jpg` | Photo of the team receiving First Prize at the awards ceremony, supplied by the team | Unchanged |
| `docs/team/projector-x-team.webp` | Team photo of all six members | From the Projector X entry on the official results page, hackathon.kbu.ac.th. Unchanged |
| `docs/brand/projector-x-logo.webp` | The Projector X team logo, supplied by the team | Unchanged |
| `docs/demo/thumbnail.jpg` | Thumbnail for the demo video | A frame at 0:35 of the team's demo video, resized to 1280 px, with a play button added |
| Demo video (release download `kbyou-demo-video.mp4`) | The team's 73-second demo video | Unchanged original (H.264, 1080p) |
| `docs/presentation/cover.jpg` | Title slide of the team's hackathon presentation | Captured from the published Canva deck, cropped to the slide. Not redrawn. |
| `docs/screenshots/readme/*.jpg` | README screenshots | Crops of the browser-test screenshots in `docs/screenshots`, resized to 1200 px (desktop) and 600 px (mobile) |
| `docs/achievements/certificate-original.webp` | Photo of the printed winner certificate, as supplied by the team | Unchanged |
| `docs/achievements/certificate-restored.png`, `certificate-preview.jpg` | Cleaned digital copy (archival PNG, 1200 px JPG for the README) | `scripts/brand/certificate.py`: crop, even lighting, mild contrast, light sharpening. Nothing redrawn. |
