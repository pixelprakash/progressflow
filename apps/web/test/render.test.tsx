/**
 * Opens every page of the dashboard and the student portal against typed sample responses and
 * fails if any is blank, shows the error screen or logs an error. Added after a component shared
 * with the student portal started needing teacher-only data and blanked the whole page.
 * Run: npm run test:web
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';
import type {
  ClassDetail,
  Overview,
  PeerCandidate,
  StudentDetail,
  StudentPortal,
  SubmissionDetail,
  SubmissionSummary,
  TeacherConfig,
  TeacherProfile,
} from '@progressflow/shared';

const dom = new JSDOM('<!doctype html><html><body></body></html>', { url: 'http://localhost/' });
const g = globalThis as Record<string, unknown>;
for (const key of ['window', 'document', 'navigator', 'location', 'history', 'localStorage'])
  Object.defineProperty(g, key, {
    value: key === 'window' ? dom.window : (dom.window as unknown as Record<string, unknown>)[key],
    configurable: true,
    writable: true,
  });
for (const key of ['HTMLElement', 'Node', 'Element', 'MutationObserver', 'PopStateEvent', 'Event'])
  g[key] = (dom.window as unknown as Record<string, unknown>)[key];

const scores = { composition: 3, colour_theory: 2, technical_skill: 4, conceptual_depth: 3 };
const day = '2026-10-07T09:00:00.000Z';
const history = [
  { t: '2026-08-12T09:00:00.000Z', scores: { ...scores, composition: 2 }, average: 2.8 },
  { t: day, scores, average: 3 },
];
const summary: SubmissionSummary = {
  id: 'x1',
  studentId: 's1',
  studentName: 'Sample Student',
  classId: 'c1',
  classLabel: '7-B',
  kind: 't_custom1',
  createdAt: day,
  saved: false,
  scores,
  average: 3,
  pageCount: 1,
  coverPageId: 'p1',
};
const klass = {
  id: 'c1',
  grade: 7,
  section: 'B',
  label: '7-B',
  assignment: 'Still life',
  studentCount: 1,
  submissionCount: 1,
  waiting: 1,
  criterionAverages: scores,
  average: 3,
};
const overview: Overview = {
  counts: { classes: 1, students: 1, submissions: 1, waiting: 1, pendingReviews: 1 },
  average: 3,
  classes: [klass],
  recent: [summary],
  reviewQueue: [{ submissionId: 'x1', studentName: 'Sample Student', classLabel: '7-B' }],
};
const classDetail: ClassDetail = {
  summary: klass,
  students: [
    {
      id: 's1',
      name: 'Sample Student',
      rollNo: '1',
      submissionCount: 2,
      latestAverage: 3,
      firstAverage: 2.8,
      history,
      joinCode: 'ABC234',
    },
  ],
  trend: history,
  submissions: [summary],
};
const studentDetail: StudentDetail = {
  student: { id: 's1', name: 'Sample Student', rollNo: '1', classId: 'c1', classLabel: '7-B' },
  history,
  submissions: [summary],
};
const review = {
  id: 'r1',
  scores,
  answers: [{ promptKey: 'works', choice: null, text: 'Nice shading' }],
  createdAt: day,
  approved: false,
  byName: 'Classmate',
};
const submission: SubmissionDetail = {
  summary,
  note: 'Carry the shading across.',
  peerOpen: true,
  reviews: { self: null, peers: [review] },
  pages: [{ id: 'p1', width: 900, height: 1200, quality: null, strokes: [] }],
  voice: null,
  attachments: [],
};
const config: TeacherConfig = { types: [{ id: 't_custom1', label: 'Field trip' }], rubric: null };
const teacher = {
  id: 't1',
  name: 'Sample Teacher',
  school: 'Sample School',
  phone: '+910000000000',
  language: 'en',
} as TeacherProfile;
const portal: StudentPortal = {
  student: { id: 's1', name: 'Sample Student', rollNo: '1', classLabel: '7-B' },
  pieces: [
    {
      id: 'x1',
      kind: 'assignment',
      createdAt: day,
      pages: [{ id: 'p1', width: 900, height: 1200, strokes: [] }],
      scores,
      average: 3,
      note: 'Well done.',
      voice: null,
      attachments: [],
      self: null,
      peers: [],
    },
  ],
  history,
  peerAvailable: 1,
};
const peers: PeerCandidate[] = [{ id: 'p9', pages: [{ id: 'p1', width: 900, height: 1200 }] }];

let signedIn: 'teacher' | 'student' | 'nobody' = 'nobody';
const routes: Record<string, () => unknown> = {
  '/v1/me': () => (signedIn === 'teacher' ? teacher : null),
  '/v1/overview': () => overview,
  '/v1/config': () => config,
  '/v1/classes/c1': () => classDetail,
  '/v1/students/s1': () => studentDetail,
  '/v1/submissions/x1': () => submission,
  '/v1/student/portal': () => (signedIn === 'student' ? portal : null),
  '/v1/student/peer': () => peers,
};
g.fetch = async (path: string) => {
  const body = routes[path]?.();
  return body
    ? new Response(JSON.stringify(body), { status: 200 })
    : new Response(JSON.stringify({ error: { message: 'sign in required' } }), { status: 401 });
};

const errors: string[] = [];
console.error = (...a: unknown[]) => void errors.push(a.map(String).join(' '));
console.warn = () => {};

async function main() {
  const { createRoot } = await import('react-dom/client');
  const { MemoryRouter } = await import('react-router-dom');
  const { createElement: h } = await import('react');
  const { App } = await import('../src/App');
  const { AuthProvider } = await import('../src/auth');
  const { LangProvider } = await import('../src/i18n');

  const pages: [string, typeof signedIn, string][] = [
    ['/', 'nobody', 'Sign in'],
    ['/', 'teacher', 'Needs you'],
    ['/classes', 'teacher', 'Class 7-B'],
    ['/profile', 'teacher', 'Sample School'],
    ['/classes/c1', 'teacher', 'Class 7-B'],
    ['/students/s1', 'teacher', 'Field trip'],
    ['/submissions/x1', 'teacher', 'Carry the shading across.'],
    ['/student', 'nobody', 'ProgressFlow'],
    ['/student', 'student', 'Your next step'],
    ['/student/work/x1', 'student', 'Well done.'],
    ['/student/review/x1', 'student', 'Composition'],
    ['/student/peer', 'student', 'ProgressFlow'],
    ['/student/peer/p9', 'student', 'Composition'],
  ];

  let failed = 0;
  // Pupils' work must keep its proportions. jsdom has no layout, so check the rule that broke it:
  // a height limit on a frame that takes its shape from the picture stretches tall work.
  const css = readFileSync(new URL('../src/styles.css', import.meta.url), 'utf8');
  const frame = /\.annotated \.frame \{[^}]*\}/.exec(css)?.[0] ?? '';
  if (!frame || /(max-)?height\s*:/.test(frame)) {
    failed++;
    console.log('FAIL  styles  .annotated .frame must exist and must not set a height');
  }
  for (const [path, who, expected] of pages) {
    signedIn = who;
    errors.length = 0;
    const el = document.createElement('div');
    document.body.appendChild(el);
    const root = createRoot(el);
    root.render(
      h(
        MemoryRouter,
        { initialEntries: [path] },
        h(LangProvider, null, h(AuthProvider, null, h(App))),
      ),
    );
    const start = Date.now();
    while (!el.textContent?.includes(expected) && Date.now() - start < 8000)
      await new Promise((r) => setTimeout(r, 25));
    await new Promise((r) => setTimeout(r, 60));
    try {
      assert.ok(el.textContent?.includes(expected), `does not show "${expected}"`);
      assert.ok(!el.textContent.includes('This page hit a problem'), 'shows the error screen');
      assert.equal(el.querySelectorAll('h1').length, 1, 'needs exactly one h1');
      assert.deepEqual(errors, [], 'logged errors');
      console.log(`PASS  ${who.padEnd(7)} ${path}`);
    } catch (e) {
      failed++;
      console.log(`FAIL  ${who.padEnd(7)} ${path}: ${(e as Error).message}`);
      if (errors[0]) console.log(`      ${errors[0].slice(0, 300)}`);
    }
    root.unmount();
    el.remove();
  }
  console.log(failed ? `${failed} check(s) FAILED` : `all ${pages.length} pages render`);
  process.exit(failed ? 1 : 0);
}
void main();
