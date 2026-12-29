// builds the text we send to the model

export function buildPrompt({ vibe, seeds, refs, tasteContext, swap }) {
  return [
    "You are a music expert. You must respond with ONLY a JSON object.",
    "Do not write any explanation, greeting, or text before or after the JSON.",
    "",
    "Vibe: " + (vibe || "not specified"),
    "Seed artists: " + (seeds || "not specified"),
    "Reference songs/albums: " + (refs || "not specified"),
    "",
    ...(tasteContext
      ? ["Listener taste notes (apply these to your picks):", tasteContext, ""]
      : []),
    "Return this exact structure:",
    `{
  "artists": [
    {
      "name": "Artist Name",
      "genre": "specific genre",
      "vibe": "3-4 word descriptor",
      "why": "one sentence why this matches",
      "tracks": [
        { "title": "Track Name", "year": 2020 }
      ],
      "albums": [
        { "title": "Album Name", "year": 2021 }
      ]
    }
  ]
}`,
    "",
    "Rules:",
    swap ? "- exactly 3 artists" : "- exactly 10 artists",
    "- NEVER include any of the seed artists or artists named in the reference songs/albums",
    "- underground and niche only, no mainstream, prefer artists with very small followings",
    "- only recommend real artists that actually exist",
    "- only list tracks and albums you are certain really exist. Fewer is better than invented ones",
    "- 2-3 tracks per artist",
    "- 1-2 albums per artist",
    "- return ONLY the JSON, nothing else"
  ].join("\n")
}