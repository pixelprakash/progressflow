/**
 * Local only: two teacher accounts for the A/B test, one for each version, holding the same
 * classes and children's paintings, created through the real sync and student APIs.
 * One account per version matters: two phones or data sets in one account would show every
 * class twice and overwrite each other's rubric.
 *
 *   npx tsx apps/server/scripts/seed-ab.ts        (needs the local database and server)
 *
 * Logins and student join codes are written to .versions/ab-logins.txt (git-ignored).
 */
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { demoData } from '../../mobile/src/demo';
import type { AppData, Submission } from '../../mobile/src/domain';
import { toPush } from '../../mobile/src/syncMap';
import type { AuthResponse, ClassDetail, Overview, SyncPushResponse } from '@progressflow/shared';

const BASE = process.env.API ?? 'http://localhost:4000';
if (!/^http:\/\/(localhost|127\.0\.0\.1):/.test(BASE))
  throw new Error('seed-ab only runs against a local server');
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../../..');
const ART = resolve(ROOT, '.versions/ab-art');

// Made-up local test logins. They exist only in the database on this computer.
const ACCOUNTS = [
  { version: 'v1', phone: '+919000000001', password: 'local-ab-test-v1' },
  { version: 'v2', phone: '+919000000002', password: 'local-ab-test-v2' },
];

async function call<T>(
  path: string,
  o: { token?: string; cookie?: string; json?: unknown; body?: Buffer; method?: string } = {},
): Promise<{ status: number; body: T; cookie: string }> {
  const headers: Record<string, string> = {};
  if (o.token) headers.authorization = `Bearer ${o.token}`;
  if (o.cookie) headers.cookie = o.cookie;
  if (o.json !== undefined) headers['content-type'] = 'application/json';
  const res = await fetch(BASE + path, {
    method: o.method ?? (o.json !== undefined ? 'POST' : 'GET'),
    headers,
    body: o.json !== undefined ? JSON.stringify(o.json) : o.body,
  });
  const text = await res.text();
  return {
    status: res.status,
    body: (text ? JSON.parse(text) : null) as T,
    cookie: (res.headers.get('set-cookie') ?? '').split(';')[0]!,
  };
}

/** Width and height from a JPEG's frame header. */
function jpegSize(b: Buffer): { width: number; height: number } {
  for (let i = 2; i < b.length;) {
    const marker = b[i + 1]!;
    if (marker >= 0xc0 && marker <= 0xc3)
      return { height: b.readUInt16BE(i + 5), width: b.readUInt16BE(i + 7) };
    i += 2 + b.readUInt16BE(i + 2);
  }
  throw new Error('not a JPEG');
}

/** The same ids on every run, different for each account. */
const ids = (seed: string) => {
  let n = 0;
  return () => {
    const h = createHash('sha1').update(`${seed}:${n++}`).digest();
    h[6] = (h[6]! & 0x0f) | 0x40;
    h[8] = (h[8]! & 0x3f) | 0x80;
    const x = h.subarray(0, 16).toString('hex');
    return `${x.slice(0, 8)}-${x.slice(8, 12)}-${x.slice(12, 16)}-${x.slice(16, 20)}-${x.slice(20)}`;
  };
};

const TITLES: Record<string, string> = {
  '6-A': 'Flowers in the garden',
  '6-B': 'Tree and hills',
  '7-A': 'Warm and cool colours',
  '7-B': 'After the rain',
  '8-A': 'Animal study',
  '8-B': 'Chameleon study',
};
const NOTE =
  'Your rainbow stands out well against the grey sky. Add more detail to the fence next time.';

function sample(version: string): { data: AppData; files: Map<string, Buffer> } {
  const mk = ids(`ab-${version}`);
  const data = demoData(mk);
  delete data.sample;
  const files = new Map<string, Buffer>();
  for (const c of data.classes) c.assignment = TITLES[`${c.grade}-${c.section}`] ?? c.assignment;

  const attach = (s: Submission, art: string) => {
    const bytes = readFileSync(resolve(ART, `${art}.jpg`));
    const id = mk();
    s.pages = [{ id, uri: 'art.jpg', ...jpegSize(bytes), quality: null }];
    files.set(id, bytes);
    return id;
  };
  const who = (label: string, roll: string) => {
    const c = data.classes.find((x) => `${x.grade}-${x.section}` === label)!;
    return data.students.find((x) => x.classId === c.id && x.rollNo === roll)!.id;
  };
  const of = (studentId: string) =>
    data.submissions
      .filter((s) => s.studentId === studentId)
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt));

  // Aarav's four pieces and Diya's two get their paintings.
  of(who('7-B', '1')).forEach((s, i) => {
    const page = attach(s, ['flowers', 'orange-tree', 'tree-hills', 'rainbow'][i]!);
    if (i === 3) {
      s.note = NOTE;
      s.strokes = {
        [page]: [
          {
            tool: 'circle',
            color: '#FBC02D',
            width: 4,
            points: [
              [0.02, 0.66],
              [0.62, 0.9],
            ],
          },
        ],
      };
    }
  });
  of(who('7-B', '2')).forEach((s, i) => attach(s, ['orange-tree', 'tree-hills'][i]!));

  const piece = (
    label: string,
    roll: string,
    art: string,
    scores: number[] | null,
    date = '2026-11-25T09:00:00.000Z',
  ) => {
    const keys = ['composition', 'colour_theory', 'technical_skill', 'conceptual_depth'];
    const s: Submission = {
      id: mk(),
      studentId: who(label, roll),
      kind: 'assignment',
      createdAt: date,
      updatedAt: date,
      completedAt: scores ? date : null,
      pages: [],
      scores: scores
        ? (Object.fromEntries(keys.map((k, i) => [k, scores[i]])) as Submission['scores'])
        : {},
      strokes: {},
      voice: null,
      attachments: [],
      note: '',
    };
    attach(s, art);
    data.submissions.push(s);
  };
  // Marked work, so every class has a picture and a level.
  piece('7-B', '3', 'chameleon', [3, 2, 3, 3], '2026-11-02T09:00:00.000Z');
  piece('7-B', '5', 'orange-tree', [2, 2, 2, 2], '2026-11-03T09:00:00.000Z');
  piece('6-B', '1', 'tree-hills', [2, 3, 3, 3], '2026-11-18T09:00:00.000Z');
  piece('7-A', '1', 'orange-tree', [3, 2, 3, 3], '2026-11-19T09:00:00.000Z');
  piece('8-B', '1', 'chameleon', [3, 3, 4, 3], '2026-11-20T09:00:00.000Z');
  // Work still waiting to be marked.
  piece('7-B', '4', 'rainbow', null);
  piece('6-A', '1', 'flowers', null, '2026-11-26T09:00:00.000Z');
  piece('8-A', '1', 'fox', null, '2026-11-27T09:00:00.000Z');
  return { data, files };
}

const lines: string[] = [
  'ProgressFlow A/B test: local sample logins (this computer only, made-up data)',
  '',
];

for (const a of ACCOUNTS) {
  let login = await call<AuthResponse>('/v1/auth/login', {
    json: { phone: a.phone, password: a.password },
  });
  if (login.status === 401) {
    await call('/v1/auth/register', {
      json: {
        name: 'Anitha',
        school: 'Sample High School',
        phone: a.phone,
        password: a.password,
        language: 'en',
      },
    });
    login = await call<AuthResponse>('/v1/auth/login', {
      json: { phone: a.phone, password: a.password },
    });
  }
  if (login.status !== 200) throw new Error(`${a.version} sign-in failed: ${login.status}`);
  const token = login.body.token;

  const { data, files } = sample(a.version);
  const push = await call<SyncPushResponse>('/v1/sync/push', { token, json: toPush(data, null) });
  if (push.status !== 200) throw new Error(`${a.version} push failed: ${push.status}`);
  // Every picture, not only the missing ones, so a re-run also refreshes changed sample art.
  for (const [id, bytes] of files) {
    const r = await call(`/v1/media/page/${id}?ext=jpg`, { token, method: 'PUT', body: bytes });
    if (r.status !== 200) throw new Error(`${a.version} upload failed: ${r.status}`);
  }

  // Aarav (7-B, roll 1) has reviewed their own newest piece; a classmate's review waits.
  const overview = await call<Overview>('/v1/overview', { token });
  const c7b = overview.body.classes.find((c) => c.label === '7-B')!;
  const detail = await call<ClassDetail>(`/v1/classes/${c7b.id}`, { token });
  const aarav = detail.body.students.find((s) => s.rollNo === '1')!;
  const diya = detail.body.students.find((s) => s.rollNo === '2')!;
  const latest = detail.body.submissions
    .filter((s) => s.studentId === aarav.id)
    .sort((x, y) => y.createdAt.localeCompare(x.createdAt))[0]!;
  await call(`/v1/submissions/${latest.id}/peer-open`, { token, json: { open: true } });

  const review = async (code: string, body: unknown) => {
    const session = await call('/v1/student/login', { json: { code } });
    if (session.status !== 200) throw new Error(`student sign-in failed: ${session.status}`);
    const r = await call('/v1/student/reviews', { cookie: session.cookie, json: body });
    if (r.status >= 400 && r.status !== 409)
      throw new Error(`review failed: ${r.status} ${JSON.stringify(r.body)}`);
  };
  await review(aarav.joinCode, {
    kind: 'self',
    submissionId: latest.id,
    scores: { composition: 3, colour_theory: 3, technical_skill: 4, conceptual_depth: 3 },
    answers: [
      { promptKey: 'worked', choice: null, text: 'My rainbow looks bright against the grey sky.' },
      { promptKey: 'change', choice: null, text: 'I will add more to the field.' },
      { promptKey: 'sure', choice: 'partly', text: '' },
    ],
  });
  await review(diya.joinCode, {
    kind: 'peer',
    submissionId: latest.id,
    scores: { composition: 4, colour_theory: 3, technical_skill: 3, conceptual_depth: 3 },
    answers: [
      { promptKey: 'works', choice: null, text: 'I like how the rainbow comes out of the cloud.' },
      { promptKey: 'suggest', choice: null, text: 'The flower could be bigger.' },
    ],
  });

  lines.push(
    `${a.version.toUpperCase()} teacher`,
    `  mobile    ${a.phone.slice(3)}`,
    `  password  ${a.password}`,
    `  student join codes (Class 7-B):  Aarav ${aarav.joinCode}   Diya ${diya.joinCode}`,
    '',
  );
  console.log(`${a.version}: ${push.body.accepted.length} pieces, ${files.size} paintings`);
}

mkdirSync(resolve(ROOT, '.versions'), { recursive: true });
writeFileSync(resolve(ROOT, '.versions/ab-logins.txt'), lines.join('\n'));
console.log('logins written to .versions/ab-logins.txt');
