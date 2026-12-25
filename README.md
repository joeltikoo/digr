# DIGR

Find underground and niche music you've never heard of.

Describe a vibe, drop some artists you already like, and DIGR uses AI to surface niche artist recommendations the algorithm never shows you, with real obscurity scores, 30-second previews, and tracks and albums to start with.

**Live at: [https://digr.cc.cd](https://digr.cc.cd) || [digrai.vercel.app](https://digrai.vercel.app)**

---

## Features

- Describe a vibe in plain text and get matched underground artists
- Drop seed artists or reference songs/albums for more precise results
- Obscurity rating for each artist, based on Deezer fan counts
- 30-second audio previews and artist photos, right on the card
- Similar artist suggestions
- Track and album recommendations for each artist
- Light and dark mode
- Clean, minimal UI. No account needed, free to use

## Tech Stack

- **Next.js**: frontend and API routes
- **Tailwind CSS**: styling
- **Groq API** (`openai/gpt-oss-120b`): AI recommendations engine
- **Deezer public API**: artist enrichment (fan counts, previews, similar artists). No API key needed
- **Vercel**: deployment

## Running Locally

**1. Clone the repo**
```bash
git clone https://github.com/joeltikoo/digr.git
cd digr
```

**2. Install dependencies**
```bash
npm install
```

**3. Add your API key**

Create a `.env.local` file in the root:
```
GROQ_API_KEY=your_key_here
```

Optional: override the model without touching code (useful when Groq retires models):
```
GROQ_MODEL=openai/gpt-oss-120b
```

Get a free Groq API key at [console.groq.com](https://console.groq.com). Deezer needs no key.

**4. Run the dev server**
```bash
npm run dev
```

Open [localhost:3000](http://localhost:3000)

## Contributing

Contributions are welcome. Check the [Issues](https://github.com/joeltikoo/digr/issues) tab for open tasks and read [CONTRIBUTING.md](./CONTRIBUTING.md) to get started.

## License

MIT
