// Krillion: https://krillion.io/  (daily "dive" of 7 timed trivia prompts)
(() => {
  // Krillion's own tier emoji (same as its share text). A miss is ⬛.
  const TIER_EMOJI = {
    plankton: '🫧', tooclever: '🤡', schooler: '🐟', rare: '🦑', deepcut: '🏮', krillion: '🌟', miss: '⬛',
  };

  /**
   * The day's prompts and what the player answered: [{ q, a, tier }].
   * Shown to friends only once they've finished that day's Krillion themselves.
   */
  function answersOf(entry) {
    const results = Array.isArray(entry?.results) ? entry.results : null;
    if (!results?.length) return null;
    const out = results.slice(0, 7).map((r) => ({
      q: typeof r?.promptText === 'string' ? r.promptText.trim().slice(0, 200) : '',
      a: String(r?.answer ?? r?.rawAnswer ?? '').trim().slice(0, 60),
      tier: TIER_EMOJI[r?.tier] ? r.tier : 'miss',
    }));
    return out.some((x) => x.q || x.a) ? out : null;
  }

  DailyTracker.register('krillion', (t) => {
    // Krillion's day rolls over at midnight America/New_York, not local time.
    const etDate = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'America/New_York', year: 'numeric', month: '2-digit', day: '2-digit',
    }).format(new Date());

    // --- 1) localStorage (from the site's bundle, checked Dec 2026) ----------------
    //   "krillion:stats:v1"  { history: { "YYYY-MM-DD": { dayNumber, score, tiers, results } } }
    //   results: one per prompt (7 a day):
    //     { promptId, promptText, rawAnswer, answer, tier, score }
    //   tier: plankton | tooclever | schooler | rare | deepcut | krillion, or null for a miss.
    //   Signed-in players get a prefixed key: "krillion:account:<uid>:krillion:stats:v1".
    //   "krillion:game:v1" holds the in-progress dive and is cleared when the dive finishes.
    // 👉 PATCH HERE if the key or shape changes.
    for (const { key, value } of t.readKeys(/krillion:stats:v\d+$/)) {
      const entry = value?.history?.[etDate];
      if (entry) {
        const score = typeof entry === 'object' && Number.isFinite(entry.score) ? entry.score : null;
        const answers = answersOf(entry);
        const grid = answers ? answers.map((x) => TIER_EMOJI[x.tier]).join('') : '';
        const detail = score !== null || answers
          ? { summary: score !== null ? `Score ${score}` : '', grid, ...(answers && { answers }) }
          : null;
        return { completed: true, result: 'done', source: `storage:${key}`, detail };
      }
    }

    // --- 2) DOM: end-of-dive screen ("Dive #123 complete") -----------------------------
    if (location.pathname === '/' && t.findVisibleText('span, h1, h2, div', /^\s*dive #\d+ complete\s*$/i)) {
      return { completed: true, result: 'done', source: 'dom:dive-complete' };
    }

    return null;
  }, {
    // Only trust share text that names Krillion, then keep any "N/M" score and emoji lines.
    parseShare(text, t) {
      if (!/krillion/i.test(text)) return null;
      const grid = t.emojiGrid(text);
      const m = text.match(/(?:^|\s)(\d{1,2})\/(\d{1,2})(?=\s|$)/m);
      if (!grid && !m) return null;
      return { result: 'done', summary: m ? `${m[1]}/${m[2]}` : '', grid };
    },
  });
})();
