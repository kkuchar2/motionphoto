# Motionphoto

Play **Samsung Motion Photos** and **Apple Live Photos** in the browser. Files never leave your device.

## Usage

1. Drop or choose a Motion Photo / Live Photo.
2. Samsung / Google: one `.jpg` with embedded video.
3. Apple: multi-select the still (`.jpg` / `.heic`) and paired `.mov`.
4. Tap the preview to play.

## Dev

```bash
pnpm install
pnpm dev
```

Build for Cloudflare Pages (`dist/`):

```bash
pnpm build
```

See [DESIGN.md](./DESIGN.md) for the visual system. Powered by [`motion-photo`](https://github.com/wjsoj/motion-photo).
