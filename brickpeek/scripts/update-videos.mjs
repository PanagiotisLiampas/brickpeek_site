// Reads the channel's official YouTube RSS feed and writes the newest regular
// videos (Shorts excluded) to data/youtube.json. Node 20+, no dependencies.
// If anything fails, the previous data/youtube.json stays untouched.

import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'data', 'youtube.json');
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36';

const cfg = JSON.parse(await readFile(path.join(ROOT, 'data', 'config.json'), 'utf8'));
const decode = (s) => s.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'");
const tag = (xml, name) => xml.match(new RegExp(`<${name}>([\\s\\S]*?)</${name}>`))?.[1] ?? '';

const res = await fetch(`https://www.youtube.com/feeds/videos.xml?channel_id=${cfg.channelId}`, {
  headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(25000)
});
if (!res.ok) throw new Error(`RSS responded ${res.status}`);
const entries = [...(await res.text()).matchAll(/<entry>([\s\S]*?)<\/entry>/g)].map((m) => m[1]);

const videos = [];
for (const e of entries) {
  if (videos.length >= cfg.videosToKeep) break;
  const id = tag(e, 'yt:videoId');
  if (!id) continue;
  let short = false;
  try { // Shorts answer 200 on /shorts/ID, regular videos redirect
    const r = await fetch(`https://www.youtube.com/shorts/${id}`, { method: 'HEAD', redirect: 'manual', headers: { 'User-Agent': UA } });
    short = r.status === 200;
  } catch { /* treat as regular video */ }
  if (!short) videos.push({ id, title: decode(tag(e, 'title')), published: tag(e, 'published') || null });
}
if (!videos.length) throw new Error('No videos found in the feed');

let prev = [];
try { prev = JSON.parse(await readFile(OUT, 'utf8')).items; } catch { /* first run */ }
if (JSON.stringify(prev) === JSON.stringify(videos)) {
  console.log('No changes.');
} else {
  await writeFile(OUT, JSON.stringify({ updated: new Date().toISOString(), items: videos }, null, 2) + '\n');
  console.log(`Updated: ${videos.length} videos. Newest: ${videos[0].title}`);
}
