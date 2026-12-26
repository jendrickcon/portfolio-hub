// Repo-fidelity interactive controllers for UDM-RADAR & StudyQuest previews.
// Zero build step, zero external CDNs, zero emojis; all state scoped per demo instance
// so inline <-> expanded modal DOM teleportation and Explore CRT embeds share state cleanly.

export const UDM_CUTOFFS = Object.freeze([
  { grade: 4.0, minPct: 99 },
  { grade: 3.75, minPct: 97 },
  { grade: 3.5, minPct: 95 },
  { grade: 3.25, minPct: 92 },
  { grade: 3.0, minPct: 90 },
  { grade: 2.75, minPct: 88 },
  { grade: 2.5, minPct: 86 },
  { grade: 2.25, minPct: 84 },
  { grade: 2.0, minPct: 82 },
  { grade: 1.75, minPct: 80 },
  { grade: 1.5, minPct: 78 },
  { grade: 1.25, minPct: 76 },
  { grade: 1.0, minPct: 75 },
]);

const RADAR_SUBJECTS_CURRENT = Object.freeze([
  {
    key: 'it101', code: 'IT 101', title: 'Fundamentals of Programming', units: 3,
    prelim: 2.75, midterm: 3.0, est: 3.15, prelimPct: 88, midtermPct: 90,
    risk: 'low', riskLabel: 'Low', standing: 'On track',
    note: 'IT 101: Strong upward progression (+0.25 from Prelim to Midterm); advisory estimate 3.15.',
  },
  {
    key: 'it102', code: 'IT 102', title: 'Web Systems & Technologies', units: 3,
    prelim: 2.9, midterm: 3.05, est: 3.1, prelimPct: 89, midtermPct: 91,
    risk: 'low', riskLabel: 'Low', standing: 'On track',
    note: 'IT 102: Steady coursework scores; review recommended after final lab project.',
  },
  {
    key: 'it201', code: 'IT 201', title: 'Data Structures & Algorithms', units: 3,
    prelim: 2.25, midterm: 2.5, est: 2.65, prelimPct: 84, midtermPct: 86,
    risk: 'mod', riskLabel: 'Monitor', standing: 'Advisory review',
    note: 'IT 201: Moderate variance in graph-algorithm exams; human advising optional.',
  },
  {
    key: 'it202', code: 'IT 202', title: 'Database Management Systems', units: 3,
    prelim: 3.0, midterm: 3.25, est: 3.3, prelimPct: 90, midtermPct: 92,
    risk: 'low', riskLabel: 'Low', standing: 'On track',
    note: 'IT 202: Consistent SQL normalization labs; on pace for Dean’s Lister threshold.',
  },
  {
    key: 'it203', code: 'IT 203', title: 'Networking Fundamentals', units: 3,
    prelim: 2.5, midterm: 2.75, est: 2.85, prelimPct: 86, midtermPct: 88,
    risk: 'mod', riskLabel: 'Monitor', standing: 'Advisory review',
    note: 'IT 203: Subnetting quiz pending; advisory projection refreshes once recorded.',
  },
]);

const RADAR_SUBJECTS_PREV = Object.freeze([
  { code: 'IT 001', title: 'Introduction to Computing', units: 3, prelim: 3.25, midterm: 3.5, est: 3.5, risk: 'low', standing: 'Completed' },
  { code: 'IT 002', title: 'Computer Programming 1', units: 3, prelim: 3.0, midterm: 3.25, est: 3.25, risk: 'low', standing: 'Completed' },
  { code: 'IT 003', title: 'Discrete Structures', units: 3, prelim: 2.75, midterm: 3.0, est: 3.0, risk: 'low', standing: 'Completed' },
  { code: 'IT 004', title: 'Digital Logic Design', units: 3, prelim: 3.0, midterm: 3.0, est: 3.25, risk: 'low', standing: 'Completed' },
  { code: 'IT 005', title: 'Technical Communication', units: 3, prelim: 3.5, midterm: 3.5, est: 3.5, risk: 'low', standing: 'Completed' },
]);

export function computeWeightedGwa(rows) {
  let num = 0;
  let den = 0;
  rows.forEach((r) => {
    num += Number(r.est) * Number(r.units);
    den += Number(r.units);
  });
  return den > 0 ? num / den : 0;
}

export function computeGoalResult({ prelimPct, midtermPct, targetGrade }) {
  const p = Math.max(0, Math.min(100, Number(prelimPct) || 0));
  const m = Math.max(0, Math.min(100, Number(midtermPct) || 0));
  const cutoff = UDM_CUTOFFS.find((c) => Math.abs(c.grade - Number(targetGrade)) < 0.001) || UDM_CUTOFFS[3];
  const completed = p * 0.3 + m * 0.3;
  const bestReachablePct = completed + 100 * 0.4;
  const requiredFinal = (cutoff.minPct - completed) / 0.4;
  const maxBand = UDM_CUTOFFS.find((c) => bestReachablePct >= c.minPct);
  const maxReachable = maxBand ? maxBand.grade : 0;

  let status = 'reachable';
  let verdict = `Reachable — need ${requiredFinal.toFixed(1)}% on Finals`;
  let barPct = Math.max(0, Math.min(100, requiredFinal));

  if (requiredFinal <= 0) {
    status = 'achieved';
    verdict = 'Already achieved';
    barPct = 100;
  } else if (requiredFinal > 100) {
    status = 'unreachable';
    verdict = `Not reachable — max reachable is ${maxReachable > 0 ? maxReachable.toFixed(2) : 'below 1.00'}`;
    barPct = 100;
  }

  return {
    completed: Number(completed.toFixed(1)),
    bestReachablePct: Number(bestReachablePct.toFixed(1)),
    requiredFinal: Number(requiredFinal.toFixed(1)),
    targetMinPct: cutoff.minPct,
    maxReachable,
    status,
    verdict,
    barPct,
  };
}

const gwaToY = (val) => (86 - ((val - 1.0) / 3.0) * 66).toFixed(1);

function esc(str) {
  return String(str).replace(/[&<>"']/g, (ch) => (
    ch === '&' ? '&amp;' : ch === '<' ? '&lt;' : ch === '>' ? '&gt;' : ch === '"' ? '&quot;' : '&#39;'
  ));
}

export function initRadarDemos(rootEl, { notifyHeight = null } = {}) {
  const demos = [...rootEl.querySelectorAll('.demo-radar[data-demo-project="radar"]')];
  demos.forEach((demo) => {
    if (demo.dataset.projectDemoBound === '1') return;
    demo.dataset.projectDemoBound = '1';

    // Dashboard: Risk filter pills + clickable triage rows
    const noteEl = demo.querySelector('[data-radar-triage-note]');
    const filterBtns = [...demo.querySelectorAll('[data-radar-filter]')];
    const dashRows = [...demo.querySelectorAll('[data-radar-row-note]')];
    dashRows.forEach((row) => {
      const pick = () => {
        dashRows.forEach((r) => r.classList.toggle('is-selected', r === row));
        if (noteEl) noteEl.textContent = row.dataset.radarRowNote;
      };
      row.addEventListener('click', pick);
      row.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(); }
      });
    });
    filterBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const mode = btn.dataset.radarFilter;
        filterBtns.forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
        let visibleCount = 0;
        dashRows.forEach((row) => {
          const show = mode === 'all' || row.dataset.radarRisk === mode;
          row.hidden = !show;
          if (show) visibleCount += 1;
        });
        if (noteEl) {
          noteEl.textContent = mode === 'all'
            ? 'Showing all 5 subjects · Select any row for advisory context.'
            : `Filtered: ${visibleCount} ${mode === 'low' ? 'on-track' : 'monitor'} subject${visibleCount === 1 ? '' : 's'}.`;
        }
        if (notifyHeight) notifyHeight();
      });
    });

    // Performance Trend: Full-width chart + threshold guides + subject selector
    const RADAR_SERIES = {
      term: { sub: 'Term GWA · All 5 synthetic subjects', prelim: 2.69, midterm: 2.91, est: 3.01 },
    };
    RADAR_SUBJECTS_CURRENT.forEach((s) => {
      RADAR_SERIES[s.key] = { sub: `${s.code} · ${s.title}`, prelim: s.prelim, midterm: s.midterm, est: s.est };
    });

    const selectEl = demo.querySelector('[data-radar-subject]');
    const subEl = demo.querySelector('[data-radar-trend-sub]');
    const pVal = demo.querySelector('[data-radar-prelim]');
    const mVal = demo.querySelector('[data-radar-midterm]');
    const eVal = demo.querySelector('[data-radar-estimate]');
    const area = demo.querySelector('[data-radar-area]');
    const l1 = demo.querySelector('[data-radar-l1]');
    const l2 = demo.querySelector('[data-radar-l2]');
    const pt1 = demo.querySelector('[data-radar-p1]');
    const pt2 = demo.querySelector('[data-radar-p2]');
    const pt3 = demo.querySelector('[data-radar-p3]');
    const v1 = demo.querySelector('[data-radar-v1]');
    const v2 = demo.querySelector('[data-radar-v2]');
    const v3 = demo.querySelector('[data-radar-v3]');
    const readout = demo.querySelector('[data-radar-readout]');

    let currentSeries = RADAR_SERIES.it101;
    const updateReadout = (period) => {
      if (!readout) return;
      const val = period === 'Prelim' ? currentSeries.prelim : period === 'Midterm' ? currentSeries.midterm : currentSeries.est;
      const tag = period === 'Estimate' ? 'Advisory projection (human review)' : 'Recorded synthetic period';
      readout.textContent = `${period}: ${val.toFixed(2)} / 4.00 · ${tag}`;
    };

    const applySeries = (key) => {
      const s = RADAR_SERIES[key] || RADAR_SERIES.it101;
      currentSeries = s;
      const y1 = gwaToY(s.prelim);
      const y2 = gwaToY(s.midterm);
      const y3 = gwaToY(s.est);
      if (subEl) subEl.textContent = s.sub;
      if (pVal) pVal.textContent = s.prelim.toFixed(2);
      if (mVal) mVal.textContent = s.midterm.toFixed(2);
      if (eVal) eVal.textContent = s.est.toFixed(2);
      if (area) area.setAttribute('points', `62,86 62,${y1} 178,${y2} 292,${y3} 292,86`);
      if (l1) { l1.setAttribute('y1', y1); l1.setAttribute('y2', y2); }
      if (l2) { l2.setAttribute('y1', y2); l2.setAttribute('y2', y3); }
      if (pt1) pt1.setAttribute('cy', y1);
      if (pt2) pt2.setAttribute('cy', y2);
      if (pt3) pt3.setAttribute('y', (parseFloat(y3) - 4.5).toFixed(1));
      if (v1) { v1.setAttribute('y', (parseFloat(y1) - 10).toFixed(1)); v1.textContent = s.prelim.toFixed(2); }
      if (v2) { v2.setAttribute('y', (parseFloat(y2) - 10).toFixed(1)); v2.textContent = s.midterm.toFixed(2); }
      if (v3) { v3.setAttribute('y', (parseFloat(y3) - 10).toFixed(1)); v3.textContent = s.est.toFixed(2); }
      if (readout) readout.textContent = `Showing ${s.sub} · Hover or focus a point for period details.`;
    };

    if (selectEl) {
      selectEl.value = 'it101';
      selectEl.addEventListener('change', () => applySeries(selectEl.value));
    }
    [[pt1, 'Prelim'], [pt2, 'Midterm'], [pt3, 'Estimate']].forEach(([el, label]) => {
      if (!el) return;
      el.addEventListener('pointerenter', () => updateReadout(label));
      el.addEventListener('focus', () => updateReadout(label));
    });

    // Grades & History: Term Switcher + live Weighted GWA
    const termBtns = [...demo.querySelectorAll('[data-radar-term]')];
    const gradesBody = demo.querySelector('[data-radar-grades-body]');
    const gradesSub = demo.querySelector('[data-radar-grades-sub]');
    const gwaOut = demo.querySelector('[data-radar-weighted-gwa]');

    const renderTerm = (termKey) => {
      const isPrev = termKey === 'prev';
      const rows = isPrev ? RADAR_SUBJECTS_PREV : RADAR_SUBJECTS_CURRENT;
      termBtns.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.radarTerm === termKey)));
      if (gradesSub) {
        gradesSub.textContent = isPrev
          ? 'AY 2025–2026 · Semester 2 · Completed (synthetic demo dataset)'
          : 'Current semester · 18 / 24 units completed · Synthetic demo dataset';
      }
      if (gwaOut) {
        gwaOut.textContent = `${computeWeightedGwa(rows).toFixed(2)} (${isPrev ? 'Final' : 'Advisory Est.'})`;
      }
      if (gradesBody) {
        gradesBody.innerHTML = rows.map((r) => {
          const badgeCls = r.risk === 'mod' ? 'radar-badge--mod' : 'radar-badge--low';
          return `<tr><td>${esc(r.code)}</td><td>${esc(r.title)}</td><td>${r.units}</td><td>${r.prelim.toFixed(2)}</td><td>${r.midterm.toFixed(2)}</td><td><strong>${r.est.toFixed(2)}</strong></td><td><span class="radar-badge ${badgeCls}">${esc(r.standing)}</span></td></tr>`;
        }).join('');
      }
      if (notifyHeight) notifyHeight();
    };
    termBtns.forEach((btn) => btn.addEventListener('click', () => renderTerm(btn.dataset.radarTerm)));
    renderTerm('current');

    // Goal Calculator: Official UdM 30/30/40 formula (inline pills + expanded workbench)
    const inlineTargetBtns = [...demo.querySelectorAll('[data-radar-inline-target]')];
    const inlineResultEl = demo.querySelector('[data-radar-inline-calc-result]');
    const inlineBadgeEl = demo.querySelector('[data-radar-inline-calc-badge]');

    const updateInlineCalc = (target) => {
      const res = computeGoalResult({ prelimPct: 88, midtermPct: 90, targetGrade: target });
      inlineTargetBtns.forEach((b) => b.setAttribute('aria-pressed', String(Number(b.dataset.radarInlineTarget) === Number(target))));
      if (inlineResultEl) {
        inlineResultEl.textContent = res.status === 'reachable'
          ? `Need ${res.requiredFinal.toFixed(1)}% on Finals for ${Number(target).toFixed(2)}`
          : res.verdict;
      }
      if (inlineBadgeEl) {
        inlineBadgeEl.textContent = res.status === 'achieved' ? 'Achieved' : res.status === 'reachable' ? 'Reachable' : 'Not reachable';
        inlineBadgeEl.className = `radar-badge ${res.status === 'unreachable' ? 'radar-badge--high' : 'radar-badge--low'}`;
      }
    };
    inlineTargetBtns.forEach((btn) => {
      btn.addEventListener('click', () => updateInlineCalc(Number(btn.dataset.radarInlineTarget)));
    });
    updateInlineCalc(3.25);

    const calcSelect = demo.querySelector('[data-radar-calc-subject]');
    const calcPrelim = demo.querySelector('[data-radar-calc-prelim]');
    const calcMidterm = demo.querySelector('[data-radar-calc-midterm]');
    const calcPrelimOut = demo.querySelector('[data-radar-calc-prelim-out]');
    const calcMidtermOut = demo.querySelector('[data-radar-calc-midterm-out]');
    const calcTargetBtns = [...demo.querySelectorAll('[data-radar-calc-target]')];
    const calcBanner = demo.querySelector('[data-radar-calc-banner]');
    const calcVerdict = demo.querySelector('[data-radar-calc-verdict]');
    const calcMeta = demo.querySelector('[data-radar-calc-meta]');
    const calcBar = demo.querySelector('[data-radar-calc-bar]');
    let calcTarget = 3.25;

    const updateExpandedCalc = () => {
      if (!calcPrelim || !calcMidterm) return;
      const p = Number(calcPrelim.value);
      const m = Number(calcMidterm.value);
      if (calcPrelimOut) calcPrelimOut.textContent = `${p}%`;
      if (calcMidtermOut) calcMidtermOut.textContent = `${m}%`;
      const res = computeGoalResult({ prelimPct: p, midtermPct: m, targetGrade: calcTarget });
      calcTargetBtns.forEach((b) => b.setAttribute('aria-pressed', String(Number(b.dataset.radarCalcTarget) === calcTarget)));
      if (calcBanner) calcBanner.dataset.status = res.status;
      if (calcVerdict) calcVerdict.textContent = res.verdict;
      if (calcMeta) {
        calcMeta.textContent = `Completed: ${res.completed.toFixed(1)} / 60 pts · Target cutoff: ${res.targetMinPct}% · Best possible: ${res.bestReachablePct.toFixed(1)}%`;
      }
      if (calcBar) {
        calcBar.style.width = `${res.barPct.toFixed(1)}%`;
        calcBar.dataset.status = res.status;
      }
    };

    if (calcSelect) {
      calcSelect.addEventListener('change', () => {
        const sub = RADAR_SUBJECTS_CURRENT.find((s) => s.key === calcSelect.value);
        if (sub && calcPrelim && calcMidterm) {
          calcPrelim.value = String(sub.prelimPct);
          calcMidterm.value = String(sub.midtermPct);
          updateExpandedCalc();
        }
      });
    }
    if (calcPrelim) calcPrelim.addEventListener('input', updateExpandedCalc);
    if (calcMidterm) calcMidterm.addEventListener('input', updateExpandedCalc);
    calcTargetBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        calcTarget = Number(btn.dataset.radarCalcTarget);
        updateExpandedCalc();
      });
    });
    updateExpandedCalc();
  });
}

const SQ_COURSES = Object.freeze({
  prog: {
    title: 'Fundamentals of Programming',
    chapterLine: 'Chapter 3 of 5 · Loops and Iteration',
    pct: 60,
    foot: '60% complete · 3 / 5 chapters',
  },
  dsa: {
    title: 'Data Structures Basics',
    chapterLine: 'Chapter 2 of 4 · Stacks and Queues',
    pct: 50,
    foot: '50% complete · 2 / 4 chapters',
  },
  sql: {
    title: 'SQL & Normalization',
    chapterLine: 'Chapter 1 of 5 · First Normal Form',
    pct: 20,
    foot: '20% complete · 1 / 5 chapters',
  },
});

const SQ_MATERIAL_PRESETS = Object.freeze({
  loops: { title: 'Fundamentals of Programming', file: 'Loops & Control Flow.pdf', chapters: ['Variables & Types', 'Branching Logic', 'Loops & Iteration', 'Functions'] },
  sql: { title: 'SQL & Normalization', file: 'SQL Normalization Notes.docx', chapters: ['Tables & Keys', '1NF & Repeating Groups', '2NF & Partial Deps', '3NF & Joins'] },
  graphs: { title: 'Graph Algorithms Lab', file: 'Graph Traversal Reviewer.md', chapters: ['Vertices & Edges', 'Adjacency Lists', 'Breadth-First Search', 'Shortest Paths'] },
});

const SQ_CHAPTER_DETAILS = Object.freeze({
  '01': { title: 'Variables and Data Types', status: 'Completed · Quiz 90%', body: 'Covers primitives, naming rules, type conversion, and memory-safe assignment.' },
  '02': { title: 'Conditional Statements', status: 'Completed · Quiz 88%', body: 'Branches cleanly with if/else guards, boolean short-circuiting, and switch cases.' },
  '03': { title: 'Loops and Iteration', status: 'Active · Chapter review ready', body: 'Differentiate count-controlled for loops from dynamic while loops and avoid infinite loops.' },
});

const SQ_QUIZ_QUESTIONS = Object.freeze([
  {
    prompt: 'Which loop best suits a known number of iterations?',
    options: [
      { value: 'for', label: 'for loop' },
      { value: 'while', label: 'while loop' },
      { value: 'do', label: 'do-while loop' },
      { value: 'rec', label: 'recursive call' },
    ],
    answer: 'for',
    hint: 'Think about which loop declares an explicit start, stop, and step count.',
    explain: 'Correct. A for loop fits a known iteration count cleanly (+25 XP).',
  },
  {
    prompt: 'What prevents a while loop from running forever?',
    options: [
      { value: 'update', label: 'Advancing the condition variable' },
      { value: 'comment', label: 'Adding a loop comment' },
      { value: 'print', label: 'Printing inside the body' },
      { value: 'semi', label: 'Adding an extra semicolon' },
    ],
    answer: 'update',
    hint: 'Something inside the body must move the loop toward its exit condition.',
    explain: 'Correct. Updating the state tested by the condition guarantees termination (+25 XP).',
  },
  {
    prompt: 'Which keyword exits a loop immediately before its next check?',
    options: [
      { value: 'break', label: 'break' },
      { value: 'pass', label: 'continue' },
      { value: 'var', label: 'let' },
      { value: 'case', label: 'case' },
    ],
    answer: 'break',
    hint: 'Contrast skipping one iteration with leaving the entire loop block.',
    explain: 'Correct. break terminates the enclosing loop immediately (+25 XP).',
  },
]);

const SQ_DUNGEON_ENCOUNTERS = Object.freeze([
  {
    name: 'Infinite Loop Slime',
    maxHp: 2,
    prompts: [
      {
        q: 'Which bug traps a while (i < 5) loop forever?',
        choices: ['Forgetting i++', 'Initializing i = 0', 'Checking i < 5'],
        answer: 0,
        hint: 'Without changing i, i < 5 stays true every pass.',
      },
      {
        q: 'Which statement skips straight to the next iteration?',
        choices: ['break', 'continue', 'return'],
        answer: 1,
        hint: 'It skips only the remainder of the current pass.',
      },
    ],
  },
  {
    name: 'Off-By-One Guardian',
    maxHp: 2,
    prompts: [
      {
        q: 'How many times does for (i = 0; i < 4; i++) execute?',
        choices: ['3 times', '4 times', '5 times'],
        answer: 1,
        hint: 'Count the values 0, 1, 2, 3.',
      },
      {
        q: 'What is the last valid index of a 5-item array?',
        choices: ['4', '5', '6'],
        answer: 0,
        hint: 'Zero-based arrays start at index 0.',
      },
    ],
  },
]);

export function initStudyDemos(rootEl, { notifyHeight = null } = {}) {
  const demos = [...rootEl.querySelectorAll('.demo-study[data-demo-project="study"]')];
  demos.forEach((demo, idx) => {
    if (demo.dataset.projectDemoBound === '1') return;
    demo.dataset.projectDemoBound = '1';

    let xp = 480;
    let reviewed = false;
    let quizIdx = 0;
    const quizAwarded = new Set();
    let quizScore = 0;
    let quizFinished = false;
    let activePreset = 'loops';
    const formats = new Set(['Guided Review', 'Multiple Choice']);

    const dungeon = {
      hp: 3,
      maxHp: 3,
      encounterIdx: 0,
      enemyHp: SQ_DUNGEON_ENCOUNTERS[0].maxHp,
      promptIdx: 0,
      cleared: false,
      failed: false,
      xpAwarded: false,
    };

    const syncXp = () => {
      demo.querySelectorAll('[data-sq-xp]').forEach((el) => { el.textContent = `${xp} XP`; });
      demo.querySelectorAll('[data-sq-xp-num]').forEach((el) => { el.textContent = String(xp); });
      demo.querySelectorAll('[data-sq-inline-xp]').forEach((el) => { el.textContent = `${xp} XP`; });
    };

    const switchTab = (target) => {
      const btn = demo.querySelector(`.demo-tabs [data-demo-target="${target}"]`);
      if (btn) btn.click();
    };

    // Jump links (e.g., Continue learning, Enter Dungeon, Open Review, Start Quiz)
    const quizModeBtns = [...demo.querySelectorAll('[data-sq-quiz-mode]')];
    const quizPane = demo.querySelector('[data-sq-pane="quiz"]');
    const dungeonPane = demo.querySelector('[data-sq-pane="dungeon"]');
    const setQuizMode = (mode) => {
      const next = mode === 'dungeon' ? 'dungeon' : 'quiz';
      quizModeBtns.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.sqQuizMode === next)));
      if (quizPane) quizPane.hidden = next !== 'quiz';
      if (dungeonPane) dungeonPane.hidden = next !== 'dungeon';
      if (notifyHeight) notifyHeight();
    };
    quizModeBtns.forEach((btn) => btn.addEventListener('click', () => setQuizMode(btn.dataset.sqQuizMode)));

    demo.querySelectorAll('[data-demo-jump]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const dest = btn.dataset.demoJump;
        if (dest === 'dungeon') {
          setQuizMode('dungeon');
          switchTab('quiz');
        } else if (dest === 'quiz') {
          setQuizMode('quiz');
          switchTab('quiz');
        } else {
          switchTab(dest);
        }
      });
    });

    // Dashboard: Course Shelf swaps Resume Course hero
    const shelfBtns = [...demo.querySelectorAll('[data-sq-course]')];
    const resumeTitle = demo.querySelector('[data-sq-resume-title]');
    const resumeChapter = demo.querySelector('[data-sq-resume-chapter]');
    const resumeBar = demo.querySelector('[data-sq-resume-bar]');
    const resumeFoot = demo.querySelector('[data-sq-resume-foot]');
    shelfBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const c = SQ_COURSES[btn.dataset.sqCourse];
        if (!c) return;
        shelfBtns.forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
        if (resumeTitle) resumeTitle.textContent = c.title;
        if (resumeChapter) resumeChapter.textContent = c.chapterLine;
        if (resumeBar) resumeBar.style.width = `${c.pct}%`;
        if (resumeFoot) resumeFoot.textContent = c.foot;
      });
    });

    // Course Forge: Title input, material preset chips, format toggles, preview generator
    const forgeInput = demo.querySelector('[data-sq-forge-title]');
    const forgeFileLabel = demo.querySelector('[data-sq-forge-file]');
    const forgePresetBtns = [...demo.querySelectorAll('[data-sq-preset]')];
    const forgeFormatBtns = [...demo.querySelectorAll('[data-sq-format]')];
    const forgeSubmitBtn = demo.querySelector('[data-sq-forge-submit]');
    const forgeOut = demo.querySelector('[data-sq-forge-output]');
    const inlineForgeTitle = demo.querySelector('[data-sq-inline-forge-title]');
    const inlineForgeMeta = demo.querySelector('[data-sq-inline-forge-meta]');

    const syncInlineForge = () => {
      const title = (forgeInput?.value || SQ_MATERIAL_PRESETS[activePreset].title).trim();
      if (inlineForgeTitle) inlineForgeTitle.textContent = title || 'Fundamentals of Programming';
      if (inlineForgeMeta) inlineForgeMeta.textContent = [...formats].slice(0, 2).join(' · ') || 'Guided Review';
    };

    forgePresetBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const p = SQ_MATERIAL_PRESETS[btn.dataset.sqPreset];
        if (!p) return;
        activePreset = btn.dataset.sqPreset;
        forgePresetBtns.forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
        if (forgeInput) forgeInput.value = p.title;
        if (forgeFileLabel) forgeFileLabel.textContent = `${p.file} loaded · Fictional demo`;
        syncInlineForge();
      });
    });
    if (forgeInput) forgeInput.addEventListener('input', syncInlineForge);

    forgeFormatBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const fmt = btn.dataset.sqFormat;
        if (formats.has(fmt) && formats.size > 1) formats.delete(fmt);
        else formats.add(fmt);
        btn.setAttribute('aria-pressed', String(formats.has(fmt)));
        syncInlineForge();
      });
    });

    if (forgeSubmitBtn && forgeOut) {
      forgeSubmitBtn.addEventListener('click', () => {
        const preset = SQ_MATERIAL_PRESETS[activePreset] || SQ_MATERIAL_PRESETS.loops;
        const customTitle = (forgeInput?.value || preset.title).trim().slice(0, 60) || preset.title;
        const fmtList = [...formats].join(', ');
        forgeOut.hidden = false;
        forgeOut.innerHTML = `
          <div class="sq-forge-preview-head">
            <strong>${esc(customTitle)}</strong>
            <span>Local demo preview · No AI API calls</span>
          </div>
          <ol class="sq-forge-preview-list">${preset.chapters.map((ch, i) => `<li><b>0${i + 1}</b><span>${esc(ch)}</span></li>`).join('')}</ol>
          <small>Formats: ${esc(fmtList)}</small>
        `;
        if (notifyHeight) notifyHeight();
      });
    }

    // Learning Path: Interactive chapter inspection + Chapter 04 unlock indicator
    const pathBtns = [...demo.querySelectorAll('[data-sq-chapter]')];
    const pathDetailTitle = demo.querySelector('[data-sq-path-detail-title]');
    const pathDetailStatus = demo.querySelector('[data-sq-path-detail-status]');
    const pathDetailBody = demo.querySelector('[data-sq-path-detail-body]');
    const ch4Item = demo.querySelector('[data-sq-ch4]');
    const ch4Note = demo.querySelector('[data-sq-ch4-note]');

    pathBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const info = SQ_CHAPTER_DETAILS[btn.dataset.sqChapter];
        if (!info) return;
        pathBtns.forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
        if (pathDetailTitle) pathDetailTitle.textContent = info.title;
        if (pathDetailStatus) pathDetailStatus.textContent = info.status;
        if (pathDetailBody) pathDetailBody.textContent = info.body;
      });
    });

    const unlockCh4 = () => {
      if (ch4Item) {
        ch4Item.classList.remove('is-next');
        ch4Item.classList.add('is-unlocked');
      }
      if (ch4Note) ch4Note.textContent = 'Unlocked · Review complete';
    };

    // Review: Mark Chapter Reviewed (+15 XP once)
    const reviewBtn = demo.querySelector('[data-sq-mark-reviewed]');
    const reviewStatus = demo.querySelector('[data-sq-review-status]');
    const reviewNextBtn = demo.querySelector('[data-sq-review-next]');
    if (reviewBtn) {
      reviewBtn.addEventListener('click', () => {
        if (!reviewed) {
          reviewed = true;
          xp += 15;
          syncXp();
          unlockCh4();
        }
        reviewBtn.setAttribute('aria-pressed', 'true');
        reviewBtn.textContent = 'Reviewed';
        reviewBtn.classList.add('is-done');
        if (reviewStatus) reviewStatus.textContent = 'Chapter 3 marked reviewed (+15 XP).';
        if (reviewNextBtn) reviewNextBtn.classList.add('is-highlighted');
      });
    }

    // Inline Quiz quick check (compact, zero height jump)
    const inlineQuizOpts = [...demo.querySelectorAll('[data-sq-inline-opt]')];
    const inlineQuizFb = demo.querySelector('[data-sq-inline-fb]');
    inlineQuizOpts.forEach((btn) => {
      btn.addEventListener('click', () => {
        inlineQuizOpts.forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
        if (!inlineQuizFb) return;
        if (btn.dataset.sqInlineOpt === 'for') {
          inlineQuizFb.textContent = 'Correct — for loops suit known counts.';
          inlineQuizFb.className = 'sq-inline-fb is-ok';
        } else {
          inlineQuizFb.textContent = 'Try again — look for fixed count control.';
          inlineQuizFb.className = 'sq-inline-fb is-err';
        }
      });
    });

    // Expanded 3-Question Chapter Quiz
    const qWrap = demo.querySelector('[data-sq-quiz]');
    const renderQuiz = () => {
      if (!qWrap) return;
      const radioName = `sq-q-${idx}`;
      if (quizFinished) {
        qWrap.innerHTML = `
          <div class="sq-quiz-summary">
            <span class="sq-kicker">QUIZ COMPLETE</span>
            <strong>${quizScore} / ${SQ_QUIZ_QUESTIONS.length} correct</strong>
            <p>Current demo balance: <strong>${xp} XP</strong>. Retry anytime to review loop fundamentals.</p>
            <button type="button" class="sq-btn-primary sq-btn-sm" data-sq-retry>Retry Quiz</button>
          </div>
        `;
        qWrap.querySelector('[data-sq-retry]')?.addEventListener('click', () => {
          quizIdx = 0;
          quizScore = 0;
          quizFinished = false;
          renderQuiz();
        });
        if (notifyHeight) notifyHeight();
        return;
      }

      const q = SQ_QUIZ_QUESTIONS[quizIdx];
      const pct = Math.round(((quizIdx + 1) / SQ_QUIZ_QUESTIONS.length) * 100);
      qWrap.innerHTML = `
        <div class="sq-quiz-top">
          <span class="sq-kicker">QUESTION ${quizIdx + 1} OF ${SQ_QUIZ_QUESTIONS.length}</span>
          <div class="sq-progress-track sq-progress-track--sm" aria-hidden="true"><span style="width:${pct}%"></span></div>
        </div>
        <b class="sq-quiz-prompt">${esc(q.prompt)}</b>
        <div class="sq-quiz-options" role="radiogroup" aria-label="Question ${quizIdx + 1} options">
          ${q.options.map((opt) => `<label><input type="radio" name="${radioName}" value="${opt.value}"><span>${esc(opt.label)}</span></label>`).join('')}
        </div>
        <div class="sq-quiz-foot">
          <button type="button" class="sq-btn-primary sq-btn-sm" data-sq-check>Check Answer</button>
          <button type="button" class="sq-btn-secondary sq-btn-sm" data-sq-next hidden>${quizIdx === SQ_QUIZ_QUESTIONS.length - 1 ? 'See Summary' : 'Next Question →'}</button>
          <p class="sq-quiz-feedback" data-sq-feedback aria-live="polite"></p>
        </div>
      `;

      const checkBtn = qWrap.querySelector('[data-sq-check]');
      const nextBtn = qWrap.querySelector('[data-sq-next]');
      const fb = qWrap.querySelector('[data-sq-feedback]');
      const radios = [...qWrap.querySelectorAll('input[type="radio"]')];

      checkBtn?.addEventListener('click', () => {
        const picked = radios.find((r) => r.checked);
        if (!picked) {
          if (fb) { fb.textContent = 'Select an option first.'; fb.className = 'sq-quiz-feedback is-warn'; }
          return;
        }
        if (picked.value === q.answer) {
          if (!quizAwarded.has(quizIdx)) {
            quizAwarded.add(quizIdx);
            quizScore += 1;
            xp += 25;
            syncXp();
            if (quizIdx === SQ_QUIZ_QUESTIONS.length - 1) unlockCh4();
          }
          if (fb) { fb.textContent = q.explain; fb.className = 'sq-quiz-feedback is-ok'; }
          if (checkBtn) checkBtn.disabled = true;
          if (nextBtn) nextBtn.hidden = false;
        } else if (fb) {
          fb.textContent = `Not quite — ${q.hint}`;
          fb.className = 'sq-quiz-feedback is-err';
        }
      });
      nextBtn?.addEventListener('click', () => {
        if (quizIdx >= SQ_QUIZ_QUESTIONS.length - 1) quizFinished = true;
        else quizIdx += 1;
        renderQuiz();
      });
    };
    renderQuiz();

    // Expanded Dungeon Quest (2-encounter SVG battle, zero external sprites)
    const dungeonRoot = demo.querySelector('[data-sq-dungeon]');
    const renderDungeon = (feedback = '', tone = '', hitEnemy = false) => {
      if (!dungeonRoot) return;
      const heartsHtml = Array.from({ length: dungeon.maxHp }, (_, i) => {
        const filled = i < dungeon.hp;
        return `<svg class="sq-heart${filled ? ' is-full' : ''}" aria-hidden="true" viewBox="0 0 24 24" fill="${filled ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2"><path d="M12 20.5 4.5 13a4.8 4.8 0 0 1 6.8-6.8L12 6.9l.7-.7a4.8 4.8 0 0 1 6.8 6.8L12 20.5Z"/></svg>`;
      }).join('');

      if (dungeon.cleared || dungeon.failed) {
        dungeonRoot.innerHTML = `
          <div class="sq-dng-hud">
            <span class="sq-dng-hearts" aria-label="${dungeon.hp} of ${dungeon.maxHp} hearts">${heartsHtml}<strong>${dungeon.hp}/${dungeon.maxHp}</strong></span>
            <span>Level 4</span>
            <span>3-day streak</span>
          </div>
          <div class="sq-dng-end">
            <strong>${dungeon.cleared ? 'Expedition Cleared' : 'Expedition Paused'}</strong>
            <p>${dungeon.cleared ? 'Both monsters defeated (+40 XP awarded). Ready for another run.' : 'Out of hearts — reset the expedition to retry the encounters.'}</p>
            <button type="button" class="sq-btn-primary sq-btn-sm" data-sq-dng-reset>Reset Expedition</button>
          </div>
        `;
        dungeonRoot.querySelector('[data-sq-dng-reset]')?.addEventListener('click', resetDungeon);
        return;
      }

      const enc = SQ_DUNGEON_ENCOUNTERS[dungeon.encounterIdx];
      const prompt = enc.prompts[dungeon.promptIdx % enc.prompts.length];
      const hpPct = Math.round((dungeon.enemyHp / enc.maxHp) * 100);
      dungeonRoot.innerHTML = `
        <div class="sq-dng-hud">
          <span class="sq-dng-hearts" aria-label="${dungeon.hp} of ${dungeon.maxHp} hearts">${heartsHtml}<strong>${dungeon.hp}/${dungeon.maxHp}</strong></span>
          <span>Level 4</span>
          <span>3-day streak</span>
          <button type="button" class="sq-dng-reset-link" data-sq-dng-reset>Reset Expedition</button>
        </div>
        <div class="sq-dng-arena">
          <div class="sq-dng-enemy${hitEnemy ? ' is-hit' : ''}">
            <svg class="sq-monster-svg" aria-hidden="true" viewBox="0 0 64 56">
              ${dungeon.encounterIdx === 0
                ? '<path d="M12 44C12 24 20 12 32 12s20 12 20 32c0 5-6 7-20 7s-20-2-20-7Z" fill="currentColor" opacity=".88"/><circle cx="25" cy="30" r="3.5" fill="#0B0F19"/><circle cx="39" cy="30" r="3.5" fill="#0B0F19"/><path d="M26 40q6 4 12 0" fill="none" stroke="#0B0F19" stroke-width="2.5" stroke-linecap="round"/>'
                : '<rect x="14" y="10" width="36" height="36" rx="8" fill="currentColor" opacity=".9"/><path d="M22 10 18 4M42 10l4-6" stroke="currentColor" stroke-width="4" stroke-linecap="round"/><rect x="21" y="24" width="8" height="6" rx="1.5" fill="#0B0F19"/><rect x="35" y="24" width="8" height="6" rx="1.5" fill="#0B0F19"/><path d="M24 38h16" stroke="#0B0F19" stroke-width="3" stroke-linecap="round"/>'}
            </svg>
            <div class="sq-dng-enemy-meta">
              <strong>${esc(enc.name)}</strong>
              <span class="sq-dng-hp-label">HP ${dungeon.enemyHp}/${enc.maxHp}</span>
              <div class="sq-dng-hp-track" aria-hidden="true"><span style="width:${hpPct}%"></span></div>
            </div>
          </div>
          <div class="sq-dng-prompt">
            <small>ENCOUNTER ${dungeon.encounterIdx + 1} OF ${SQ_DUNGEON_ENCOUNTERS.length}</small>
            <b>${esc(prompt.q)}</b>
            <div class="sq-dng-choices">
              ${prompt.choices.map((c, ci) => `<button type="button" data-sq-dng-choice="${ci}">${esc(c)}</button>`).join('')}
            </div>
            <p class="sq-quiz-feedback${tone ? ' ' + tone : ''}" aria-live="polite">${esc(feedback || 'Pick the correct answer to strike the monster.')}</p>
          </div>
        </div>
      `;
      dungeonRoot.querySelector('[data-sq-dng-reset]')?.addEventListener('click', resetDungeon);
      dungeonRoot.querySelectorAll('[data-sq-dng-choice]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const picked = Number(btn.dataset.sqDngChoice);
          if (picked === prompt.answer) {
            dungeon.enemyHp -= 1;
            if (dungeon.enemyHp <= 0) {
              if (dungeon.encounterIdx >= SQ_DUNGEON_ENCOUNTERS.length - 1) {
                dungeon.cleared = true;
                if (!dungeon.xpAwarded) {
                  dungeon.xpAwarded = true;
                  xp += 40;
                  syncXp();
                }
                renderDungeon('Expedition cleared — both monsters defeated (+40 XP).', 'is-ok', true);
              } else {
                dungeon.encounterIdx += 1;
                dungeon.enemyHp = SQ_DUNGEON_ENCOUNTERS[dungeon.encounterIdx].maxHp;
                dungeon.promptIdx = 0;
                renderDungeon(`Defeated ${enc.name} — next monster approaches.`, 'is-ok', true);
              }
            } else {
              dungeon.promptIdx += 1;
              renderDungeon(`Direct hit — ${enc.name} drops to ${dungeon.enemyHp}/${enc.maxHp} HP.`, 'is-ok', true);
            }
          } else {
            dungeon.hp = Math.max(0, dungeon.hp - 1);
            if (dungeon.hp <= 0) {
              dungeon.failed = true;
              renderDungeon('Hearts depleted — reset to try again.', 'is-err', false);
            } else {
              renderDungeon(`Missed (-1 heart). Hint: ${prompt.hint}`, 'is-err', false);
            }
          }
        });
      });
    };

    const resetDungeon = () => {
      dungeon.hp = 3;
      dungeon.encounterIdx = 0;
      dungeon.enemyHp = SQ_DUNGEON_ENCOUNTERS[0].maxHp;
      dungeon.promptIdx = 0;
      dungeon.cleared = false;
      dungeon.failed = false;
      renderDungeon();
    };
    renderDungeon();
    syncXp();
  });
}

export function initProjectDemos(rootEl, opts = {}) {
  initRadarDemos(rootEl, opts);
  initStudyDemos(rootEl, opts);
}
