#!/usr/bin/env node
// Tayang render command: push the project and let GitHub Actions render it.
// Usage: node scripts/github-render.mjs <output.mp4>
// Prints "Rendered done/total" while it waits, then writes the artifact to <output>.
import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const output = path.resolve(process.argv[2] ?? 'renders/video.mp4');
const workflow = process.env.TAYANG_WORKFLOW ?? 'render.yml';
const timeoutMs = Number(process.env.TAYANG_RENDER_TIMEOUT_MS ?? 4 * 60 * 60 * 1000);
const api = 'https://api.github.com';

const git = (...args) => execFileSync('git', args, { encoding: 'utf8' }).trim();

function token() {
  const out = spawnSync('git', ['credential', 'fill'], {
    input: 'protocol=https\nhost=github.com\n\n',
    encoding: 'utf8',
  }).stdout ?? '';
  const m = /^password=(.+)$/m.exec(out);
  if (!m) throw new Error('No GitHub credential on this laptop. Sign in to GitHub first.');
  return m[1];
}

const auth = { Authorization: `Bearer ${token()}`, Accept: 'application/vnd.github+json' };
const call = async (url, init = {}) => {
  const res = await fetch(url, { ...init, headers: { ...auth, ...(init.headers ?? {}) } });
  if (!res.ok) throw new Error(`${init.method ?? 'GET'} ${url} -> ${res.status} ${await res.text()}`);
  return res;
};

const remote = git('remote', 'get-url', 'origin');
const repo = /github\.com[:/]([^/]+)\/([^/.]+)(?:\.git)?$/.exec(remote);
if (!repo) throw new Error(`origin is not a GitHub repo: ${remote}`);
const slug = `${repo[1]}/${repo[2]}`;
const branch = git('rev-parse', '--abbrev-ref', 'HEAD') || 'main';

console.log(`Pushing ${branch} to https://github.com/${slug}`);
git('push', '-u', 'origin', branch);
const sha = git('rev-parse', 'HEAD');

console.log(`Starting ${workflow} on GitHub`);
await call(`${api}/repos/${slug}/actions/workflows/${workflow}/dispatches`, {
  method: 'POST',
  body: JSON.stringify({ ref: branch }),
});

const started = Date.now();
let run = null;
while (Date.now() - started < timeoutMs) {
  const runs = await call(`${api}/repos/${slug}/actions/workflows/${workflow}/runs?branch=${branch}&per_page=10`).then((r) => r.json());
  run = runs.workflow_runs.find((r) => r.head_sha === sha && new Date(r.created_at).getTime() >= started - 120000);
  if (run) break;
  await new Promise((r) => setTimeout(r, 5000));
}
if (!run) throw new Error('GitHub did not start the render workflow');
console.log(`Run ${run.id}: ${run.html_url}`);

let last = '';
let finished = false;
while (Date.now() - started < timeoutMs) {
  const current = await call(`${api}/repos/${slug}/actions/runs/${run.id}`).then((r) => r.json());
  const jobs = await call(`${api}/repos/${slug}/actions/runs/${run.id}/jobs?per_page=100`).then((r) => r.json());
  const list = jobs.jobs ?? [];
  const done = list.filter((j) => j.status === 'completed').length;
  const line = `Rendered ${done}/${list.length}`;
  if (line !== last) console.log(line), (last = line);

  if (current.status === 'completed') {
    if (current.conclusion !== 'success') {
      const failed = list.filter((j) => j.conclusion === 'failure').map((j) => j.name).join(', ');
      throw new Error(`Render failed (${current.conclusion})${failed ? `: ${failed}` : ''}. See ${run.html_url}`);
    }
    finished = true;
    break;
  }
  await new Promise((r) => setTimeout(r, 15000));
}
if (!finished) throw new Error(`Render timed out. See ${run.html_url}`);
console.log('Downloading the video from GitHub');

const arts = await call(`${api}/repos/${slug}/actions/runs/${run.id}/artifacts`).then((r) => r.json());
const art = (arts.artifacts ?? []).reverse().find((a) => a.name === 'final') ?? (arts.artifacts ?? []).reverse()[0];
if (!art) throw new Error('The render produced no artifact');

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'tayang-render-'));
const zip = path.join(tmp, 'final.zip');
fs.writeFileSync(zip, Buffer.from(await (await call(art.archive_download_url)).arrayBuffer()));
fs.mkdirSync(path.dirname(output), { recursive: true });
const unzip = spawnSync('tar', ['-xf', zip, '-C', tmp], { encoding: 'utf8' });
if (unzip.status !== 0) {
  spawnSync('powershell', ['-NoProfile', '-Command', `Expand-Archive -LiteralPath '${zip}' -DestinationPath '${tmp}' -Force`], { stdio: 'inherit' });
}
const mp4 = fs.readdirSync(tmp, { recursive: true }).map(String).find((f) => /\.mp4$/i.test(f));
if (!mp4) throw new Error('The artifact had no MP4');
fs.copyFileSync(path.join(tmp, mp4), output);
fs.rmSync(tmp, { recursive: true, force: true });
console.log(`Video saved to ${output}`);
