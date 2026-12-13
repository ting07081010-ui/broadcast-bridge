// Run offline with local copies named <RSS GUID>.mp3. Only commit the small amplitude arrays.
import { execFileSync } from "node:child_process";
import { basename } from "node:path";
const files = process.argv.slice(2).sort();
if (!files.length) throw Error("Usage: node scripts/episode-peaks.mjs <GUID>.mp3 [...]");
const output = {};
for (const file of files) {
  const id = basename(file, ".mp3");
  if (!/^[a-f0-9-]{36}$/i.test(id)) throw Error("Expected a SoundOn GUID as filename");
  const pcm = execFileSync(
    "ffmpeg",
    [
      "-v",
      "error",
      "-xerror",
      "-i",
      file,
      "-vn",
      "-ac",
      "1",
      "-ar",
      "8000",
      "-f",
      "s16le",
      "pipe:1",
    ],
    { maxBuffer: 128 * 1024 ** 2 },
  );
  const count = pcm.length / 2;
  if (count < 8000) throw Error("Short audio");
  // RMS over 108 equal time intervals. Increase contrast within each episode.
  const rms = Array.from({ length: 108 }, (_, i) => {
    const start = Math.floor((count * i) / 108),
      end = Math.floor((count * (i + 1)) / 108);
    let sum = 0;
    for (let j = start; j < end; j++) sum += pcm.readInt16LE(j * 2) ** 2;
    return Math.sqrt(sum / (end - start));
  });
  const max = Math.max(...rms);
  if (!max) throw Error("Silent audio");
  output[id] = {
    seconds: Math.round(count / 8000),
    bars: rms.map((n) => Math.round(100 * (n / max) ** 2)),
  };
}
console.log(JSON.stringify(output));
