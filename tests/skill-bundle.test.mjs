import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { createServer } from 'node:http';
import { once } from 'node:events';
import path from 'node:path';
import { GROUNDING_VERSION } from '../server/agent-grounding.mjs';
import { createAgentApi } from '../server/agent-api.mjs';
import { createAstrologyService } from '../server/astrology.mjs';
import { localWorkerFixture } from './fixtures/kerykeion.mjs';

const execFileAsync = promisify(execFile);
const skillDir = path.resolve('skills/myaeon');

function collectMarkdownFiles(dir) {
  const results = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...collectMarkdownFiles(full));
    } else if (entry.isFile() && entry.name.endsWith('.md')) {
      results.push(full);
    }
  }
  return results;
}

test('myaeon skill bundle includes valid SKILL.md, grounded references, 7 traditions, 6 workflows, unbroken links, and stop lines', () => {
  const skillPath = path.join(skillDir, 'SKILL.md');
  assert.ok(existsSync(skillPath));
  const skill = readFileSync(skillPath, 'utf8');

  assert.equal(GROUNDING_VERSION, '3');
  assert.match(skill, /^---\nname:\s*myaeon\ndescription:\s*.+\n---/s);
  assert.match(skill, /Write text directly in chat/i);
  assert.match(skill, /Never call DeepSeek.*offer PDFs/i);
  assert.match(skill, /synthesize_reading_audio/i);
  assert.match(skill, /recurring readings|optional routine/i);
  assert.match(skill, /Zeus/);
  assert.match(skill, /Aeon/);

  const skillRefs = [
    'references/astrological-framework.md',
    'references/voice-and-guardrails.md',
    'references/reading-formats.md',
    'references/api-and-handoff.md',
    'references/traditions/index.md',
  ];
  for (const rel of skillRefs) {
    assert.ok(skill.includes(rel), `SKILL.md must reference ${rel}`);
    assert.ok(existsSync(path.join(skillDir, rel)), `Missing ${rel}`);
  }
  const apiGuide = readFileSync(path.join(skillDir, 'references/api-and-handoff.md'), 'utf8');
  assert.ok(apiGuide.includes(`version ${GROUNDING_VERSION}`), `api-and-handoff.md must note version ${GROUNDING_VERSION}`);
  assert.ok(apiGuide.includes('scripts/myaeon-cli.mjs'), 'api-and-handoff.md must reference scripts/myaeon-cli.mjs');
  assert.ok(existsSync(path.join(skillDir, 'scripts/myaeon-cli.mjs')), 'Missing scripts/myaeon-cli.mjs');

  const traditionFiles = [
    'index.md',
    'core-thesis.md',
    'principles.md',
    'anti-patterns.md',
    'frameworks.md',
    'techniques.md',
    'leo.md',
    'parashara.md',
    'lilly.md',
    'voice.md',
  ];
  for (const name of traditionFiles) {
    assert.ok(existsSync(path.join(skillDir, 'references/traditions', name)), `Missing tradition ref ${name}`);
  }

  const workflowFiles = [
    'weigh-a-consideration.md',
    'read-a-nativity.md',
    'time-a-period.md',
    'heliocentric-mentality.md',
    'judge-a-horary.md',
    'diagnose-by-correspondence.md',
  ];
  for (const name of workflowFiles) {
    assert.ok(existsSync(path.join(skillDir, 'workflows', name)), `Missing workflow ${name}`);
  }

  const allMdFiles = collectMarkdownFiles(skillDir);
  assert.ok(allMdFiles.length >= 21);
  const mdLinkPattern = /\[[^\]]*\]\(([^)#\s]+\.md)(?:#[^)]*)?\)/g;
  for (const mdFile of allMdFiles) {
    const content = readFileSync(mdFile, 'utf8');
    for (const match of content.matchAll(mdLinkPattern)) {
      const target = match[1];
      if (/^https?:\/\//i.test(target)) continue;
      const resolved = path.resolve(path.dirname(mdFile), target);
      assert.ok(existsSync(resolved), `Broken relative link "${target}" in ${path.relative(skillDir, mdFile)}`);
    }
  }

  const framework = readFileSync(path.join(skillDir, 'references/astrological-framework.md'), 'utf8');
  for (const term of ['Tropical zodiac', 'Apparent Geocentric', 'Placidus', '6° orb', 'heliocentric', 'Earth']) {
    assert.ok(framework.includes(term), `astrological-framework.md missing ${term}`);
  }

  const guardrails = readFileSync(path.join(skillDir, 'references/voice-and-guardrails.md'), 'utf8');
  for (const term of ['Zeus', 'Aeon', 'under 120 words', 'Your energy is low', 'caffeine', 'Never Offer PDFs']) {
    assert.ok(guardrails.includes(term), `voice-and-guardrails.md missing ${term}`);
  }

  const traditionsIndex = readFileSync(path.join(skillDir, 'references/traditions/index.md'), 'utf8');
  for (const stopTerm of ['PDF', 'clinical diagnosis', 'death date', 'ayanamsa', 'geocentric', 'Parashara', 'Vedra', 'Lilly', 'Where they agree']) {
    assert.ok(traditionsIndex.includes(stopTerm), `traditions/index.md missing ${stopTerm}`);
  }

  const formats = readFileSync(path.join(skillDir, 'references/reading-formats.md'), 'utf8');
  for (const domain of ['Love & Connection', 'Purpose & Work', 'Body & Energy', 'Inner World', 'Agreement', 'Contradiction', 'kind: "theory"']) {
    assert.ok(formats.includes(domain), `reading-formats.md missing ${domain}`);
  }
});

test('myaeon-cli.mjs executes health, sky, and standard + comparative theory brief commands against the agent API', async (t) => {
  const apiKey = 'synthetic-cli-test-key-0123456789';
  const api = createAgentApi({
    astrology: createAstrologyService({ enabled: true, worker: async (job) => localWorkerFixture(job) }),
    apiKeys: [apiKey],
  });
  const server = createServer(async (req, res) => {
    if (!(await api.handle(req, res))) {
      res.writeHead(404);
      res.end();
    }
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => new Promise((resolve) => server.close(resolve)));

  const baseUrl = `http://127.0.0.1:${server.address().port}`;
  const cli = path.join(skillDir, 'scripts/myaeon-cli.mjs');
  const env = { ...process.env, MYAEON_BASE_URL: baseUrl, MYAEON_API_KEY: apiKey };

  const healthRun = await execFileAsync(process.execPath, [cli, 'health'], { env, encoding: 'utf8' });
  const health = JSON.parse(healthRun.stdout);
  assert.equal(health.pdfOffered, false);
  assert.equal(health.groundingVersion, GROUNDING_VERSION);

  const skyRun = await execFileAsync(process.execPath, [cli, 'sky', '--date', '2026-12-16', '--planet', 'venus'], { env, encoding: 'utf8' });
  assert.equal(JSON.parse(skyRun.stdout).focusedPlanet.id, 'venus');

  const briefRun = await execFileAsync(process.execPath, [cli, 'brief', '--kind', 'today', '--date', '2026-12-16', '--focus', 'work', '--capacity', 'low'], { env, encoding: 'utf8' });
  const brief = JSON.parse(briefRun.stdout);
  assert.equal(brief.outputMode, 'text-only');
  assert.equal(brief.pdfOffered, false);
  assert.equal(brief.readerContext.preferences.capacity, 'low');

  const theoryRun = await execFileAsync(process.execPath, [cli, 'brief', '--kind', 'theory', '--frame', 'parashara', '--date', '2026-12-16'], { env, encoding: 'utf8' });
  const theoryBrief = JSON.parse(theoryRun.stdout);
  assert.equal(theoryBrief.kind, 'theory');
  assert.equal(theoryBrief.frame, 'parashara');
  assert.equal(theoryBrief.outputMode, 'text-only');
  assert.equal(theoryBrief.pdfOffered, false);
  assert.ok(theoryBrief.instructions.apiCalculationBoundaryWarnings.some((line) => /sidereal/i.test(line) && /ayanamsa/i.test(line)));
});
