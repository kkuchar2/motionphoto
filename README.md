# Motionphoto

Minimal browser player for **Samsung Motion Photos** and **Apple Live Photos**.

Processing stays on-device — files never leave your browser.

## Usage

1. Choose a Motion Photo / Live Photo via the file input.
2. Samsung / Google: one `.jpg` / `.jpeg` with embedded video.
3. Apple: select the still (`.jpg` / `.heic`) **and** the paired `.mov` together.
4. Click the preview to play.

## Dev

```bash
pnpm install
pnpm dev
```

Build for Cloudflare Pages (`dist/`):

```bash
pnpm build
```

Powered by [`motion-photo`](https://github.com/wjsoj/motion-photo).
