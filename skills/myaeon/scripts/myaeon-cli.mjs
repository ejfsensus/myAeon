#!/usr/bin/env node
/**
 * Zero-dependency CLI helper for myAeon's Turnstile-free /agent/v1/* endpoints.
 * Env:
 *   MYAEON_BASE_URL (default: https://myaeon.acuity.institute)
 *   MYAEON_API_KEY  (or ACUITY_API_KEY: Acuity member acy_ key or Bearer token)
 */

import { readFileSync } from 'node:fs';

function parseArgs(argv) {
  const [command = 'help', ...rest] = argv;
  const flags = {};
  for (let i = 0; i < rest.length; i += 1) {
    const token = rest[i];
    if (!token.startsWith('--')) continue;
    const key = token.slice(2);
    const next = rest[i + 1];
    if (!next || next.startsWith('--')) {
      flags[key] = 'true';
    } else {
      flags[key] = next;
      i += 1;
    }
  }
  return { command, flags };
}

function readJsonInput(flags) {
  if (flags.json) return JSON.parse(flags.json);
  if (flags.file) return JSON.parse(readFileSync(flags.file, 'utf8'));
  return null;
}

async function request(baseUrl, apiKey, path, { method = 'GET', body } = {}) {
  const headers = { Accept: 'application/json' };
  if (apiKey) headers.Authorization = `Bearer ${apiKey}`;
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
  });
  const text = await res.text();
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error(`myAeon returned HTTP ${res.status} without JSON. Check the agent service or open the myAeon app.`);
  }
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    throw new Error('Unexpected myAeon response. Check the configured agent service.');
  }
  if (!res.ok || data.error || data.ok === false) {
    console.error(JSON.stringify({ status: res.status, ...data }, null, 2));
    process.exit(1);
  }
  console.log(JSON.stringify(data, null, 2));
}

async function main() {
  const { command, flags } = parseArgs(process.argv.slice(2));
  const baseUrl = (flags['base-url'] || process.env.MYAEON_BASE_URL || 'https://myaeon.acuity.institute').trim().replace(/\/+$/, '');
  const apiKey = (flags['api-key'] || process.env.MYAEON_API_KEY || process.env.ACUITY_API_KEY || '').trim();

  if (command === 'help' || flags.help) {
    console.log([
      'Usage: myaeon-cli.mjs <command> [options]',
      '',
      'Commands:',
      '  health                                   Check /agent/v1/health',
      '  methodology                              Fetch /agent/v1/methodology',
      '  sky [--date YYYY-MM-DD] [--at ISO] [--planet id]',
      '  snapshot [--date YYYY-MM-DD] [--at ISO] [--planet id] [--theme dark|light] [--format svg|png] [--width 250-2000 | --scale 0.5-4] [--out file]',
      '  locations --q "City"                     Search birthplace coordinates & timezone',
      '  chart --file payload.json | --json "{}"  Calculate stateless natal/transit chart',
      '  brief [--kind today|full|natal-profile|planet-insight|conversation|theory] [--frame myaeon|comparative|valens|1856|heindel|vedra|leo|parashara|lilly|ptolemy|albiruni|bonatti|tajaka|carter] [--date YYYY-MM-DD] [--depth standard|deep] [--planet id] [--focus connection|work|rest|inner] [--capacity low|steady|full] [--birth-date YYYY-MM-DD] [--file request.json]',
      '  audio --file payload.json | --json "{}"  Opt-in narration via POST /agent/v1/audio',
      '  handoff --file handoff.json | --json "{}"',
    ].join('\n'));
    return;
  }

  if (command === 'health') {
    await request(baseUrl, apiKey, '/agent/v1/health');
    return;
  }
  if (command === 'methodology') {
    await request(baseUrl, apiKey, '/agent/v1/methodology');
    return;
  }
  if (command === 'sky') {
    const qs = new URLSearchParams();
    if (flags.date) qs.set('date', flags.date);
    if (flags.at) qs.set('at', flags.at);
    if (flags.planet) qs.set('planet', flags.planet);
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    await request(baseUrl, apiKey, `/agent/v1/sky${suffix}`);
    return;
  }
  if (command === 'snapshot') {
    const qs = new URLSearchParams();
    if (flags.date) qs.set('date', flags.date);
    if (flags.at) qs.set('at', flags.at);
    if (flags.planet) qs.set('planet', flags.planet);
    if (flags.theme) qs.set('theme', flags.theme);
    const format = flags.format || 'svg';
    if (format !== 'svg' && format !== 'png') {
      console.error('--format must be svg or png');
      process.exit(2);
    }
    if (format === 'png') {
      if (flags.width) qs.set('width', flags.width);
      if (flags.scale) qs.set('scale', flags.scale);
    }
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    const headers = apiKey ? { Authorization: `Bearer ${apiKey}` } : {};
    const res = await fetch(`${baseUrl}/agent/v1/sky/snapshot.${format}${suffix}`, { headers });
    if (format === 'png') {
      const bytes = Buffer.from(await res.arrayBuffer());
      if (!res.ok) {
        console.error(bytes.toString('utf8'));
        process.exit(1);
      }
      if (flags.out) {
        const { writeFileSync } = await import('node:fs');
        writeFileSync(flags.out, bytes);
        console.error(`Wrote ${bytes.length} bytes to ${flags.out}`);
      } else if (process.stdout.isTTY) {
        console.error('PNG output is binary; pass --out <file> or redirect stdout.');
        process.exit(2);
      } else {
        process.stdout.write(bytes);
      }
      return;
    }
    const body = await res.text();
    if (!res.ok) {
      console.error(body);
      process.exit(1);
    }
    if (flags.out) {
      const { writeFileSync } = await import('node:fs');
      writeFileSync(flags.out, body);
      console.error(`Wrote ${Buffer.byteLength(body)} bytes to ${flags.out}`);
      return;
    }
    console.log(body);
    return;
  }
  if (command === 'locations') {
    const q = flags.q || flags.query || '';
    if (!q) {
      console.error('Missing --q "place query"');
      process.exit(2);
    }
    await request(baseUrl, apiKey, `/agent/v1/locations?${new URLSearchParams({ q }).toString()}`);
    return;
  }
  if (command === 'chart') {
    const payload = readJsonInput(flags);
    if (!payload) {
      console.error('Provide --file or --json for chart calculation');
      process.exit(2);
    }
    await request(baseUrl, apiKey, '/agent/v1/chart', { method: 'POST', body: payload });
    return;
  }
  if (command === 'brief') {
    const payload = readJsonInput(flags) || {};
    if (flags.kind) payload.kind = flags.kind;
    if (flags.frame) payload.frame = flags.frame;
    if (flags.depth) payload.depth = flags.depth;
    if (flags.date) payload.date = flags.date;
    if (flags.planet) payload.planet = flags.planet;
    if (flags.name) payload.name = flags.name;
    if (flags['birth-date']) payload.birthDate = flags['birth-date'];
    if (flags.focus || flags.capacity) {
      payload.preferences = {
        ...(payload.preferences || {}),
        ...(flags.focus ? { focus: flags.focus } : {}),
        ...(flags.capacity ? { capacity: flags.capacity } : {}),
      };
    }
    await request(baseUrl, apiKey, '/agent/v1/reading-brief', { method: 'POST', body: payload });
    return;
  }
  if (command === 'audio') {
    const payload = readJsonInput(flags);
    if (!payload) {
      console.error('Provide --file or --json for opt-in audio narration');
      process.exit(2);
    }
    await request(baseUrl, apiKey, '/agent/v1/audio', { method: 'POST', body: payload });
    return;
  }
  if (command === 'handoff') {
    const payload = readJsonInput(flags);
    if (!payload) {
      console.error('Provide --file or --json for handoff creation');
      process.exit(2);
    }
    await request(baseUrl, apiKey, '/agent/v1/handoff', { method: 'POST', body: payload });
    return;
  }

  console.error(`Unknown command: ${command}`);
  process.exit(2);
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : String(err));
  process.exit(1);
});
