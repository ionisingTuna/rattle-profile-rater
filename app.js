'use strict';
const el = (id) => document.getElementById(id);
const form = el('lookup');
const status = el('status');
const result = el('result');
const submit = form.querySelector('button');
const demo = el('demo');
const isText = (value) => typeof value === 'string' && value.trim().length > 0;
const handlePattern = /^[a-z0-9](?:[a-z0-9]|-(?=[a-z0-9])){0,38}$/i;

async function fetchJson(url, options) {
  const res = await fetch(url, { ...options, signal: AbortSignal.timeout(8000) });
  if (!res.ok) {
    if (res.status === 404) throw new Error('No public GitHub profile was found for that username.');
    if (res.status === 403 || res.status === 429) throw new Error('GitHub refused or limited the request. Try again later, or use the sample.');
    throw new Error('Could not get the data. Try again.');
  }
  return res.json();
}

function signals(profile, repos, now) {
  const candidates = repos.filter((repo) => !repo.fork && !repo.archived && !repo.disabled);
  const threshold = now - 90 * 86400000;
  return [
    Number(isText(profile.bio)), Number(isText(profile.name)), Number(isText(profile.blog)),
    candidates.length, candidates.filter((repo) => isText(repo.description)).length,
    candidates.filter((repo) => isText(repo.license?.spdx_id) && repo.license.spdx_id !== 'NOASSERTION').length,
    candidates.filter((repo) => {
      const time = Date.parse(repo.pushed_at);
      return time >= threshold && time <= now;
    }).length,
  ];
}

function showReport(title, url, counts, score) {
  el('report-title').textContent = title;
  const link = el('profile-link');
  link.hidden = !url;
  if (url) link.href = url;
  else link.removeAttribute('href');
  el('total').textContent = String(score.total);
  const categories = [
    ['Profile basics', score.profile, 25, `${counts[0] + counts[1] + counts[2]} of 3 profile fields filled`],
    ['Original projects', score.projects, 25, `${counts[3]} eligible repositories in the sample`],
    ['Repository labels', score.documentation, 30, `${counts[4]} described · ${counts[5]} known licences`],
    ['Recent pushes', score.recent, 20, `${counts[6]} pushed in the past 90 days`],
  ];
  el('categories').replaceChildren(...categories.map(([heading, points, max, note]) => {
    const card = document.createElement('div');
    card.className = 'category';
    const name = document.createElement('h3');
    name.textContent = heading;
    const pts = document.createElement('span');
    pts.className = 'points';
    pts.textContent = `${points} / ${max}`;
    const detail = document.createElement('p');
    detail.textContent = note;
    card.append(name, pts, detail);
    return card;
  }));
  const tips = [];
  if (!counts[0]) tips.push('Add a short bio that says what you build or maintain.');
  if (!counts[1]) tips.push('Add a display name so visitors know how to address you.');
  if (!counts[2]) tips.push('Add a website link if you have a portfolio or project page to share.');
  if (counts[4] < Math.min(5, counts[3])) tips.push('Give your key public projects a short description that says what they do.');
  if (counts[5] < Math.min(5, counts[3])) tips.push('If you intend others to reuse a project, add an appropriate licence so they know the terms.');
  if (!counts[3]) tips.push('If you have work you want to share, add one original public project. Keep private or sensitive work private.');
  if (!tips.length) tips.push('No obvious metadata gaps in the sampled projects. Review pinned projects and READMEs for clarity.');
  el('suggestions').replaceChildren(...tips.map((tip) => {
    const li = document.createElement('li');
    li.textContent = tip;
    return li;
  }));
  result.hidden = false;
}

async function run(handle) {
  submit.disabled = demo.disabled = true;
  result.hidden = true;
  status.dataset.error = 'false';
  status.textContent = handle ? 'Reading public GitHub data…' : 'Loading the sample…';
  try {
    let title = 'Sample profile';
    let url = null;
    let counts = [1, 1, 0, 5, 3, 2, 2];
    if (handle) {
      const api = `https://api.github.com/users/${encodeURIComponent(handle)}`;
      const options = { credentials: 'omit', referrerPolicy: 'no-referrer', headers: { Accept: 'application/vnd.github+json' } };
      const profile = await fetchJson(api, options);
      if (profile.type !== 'User') throw new Error('Enter a personal GitHub username, not an organisation.');
      const repos = await fetchJson(`${api}/repos?per_page=20&sort=pushed&direction=desc&type=owner`, options);
      if (!Array.isArray(repos)) throw new Error('GitHub returned an unexpected response. Try again.');
      counts = signals(profile, repos.slice(0, 20), Date.now());
      title = `@${handle}`;
      url = `https://github.com/${encodeURIComponent(handle)}`;
    }
    const score = await fetchJson(`/score?metrics=${counts.join(',')}`);
    showReport(title, url, counts, score);
    status.textContent = `${title}: ${score.total} out of 100. ${handle ? 'Report ready.' : 'Example data only.'}`;
  } catch (error) {
    status.dataset.error = 'true';
    status.textContent = error.name === 'TimeoutError' || error instanceof TypeError ? 'The request could not reach a server. Try again or use the sample.' : error.message;
  } finally {
    submit.disabled = demo.disabled = false;
  }
}

form.addEventListener('submit', (event) => {
  event.preventDefault();
  if (submit.disabled) return;
  const input = el('handle');
  const handle = input.value.trim().replace(/^@/, '');
  if (!handlePattern.test(handle)) {
    input.setAttribute('aria-invalid', 'true');
    status.dataset.error = 'true';
    status.textContent = 'Enter a GitHub username (letters, digits or single hyphens).';
    input.focus();
    return;
  }
  input.removeAttribute('aria-invalid');
  run(handle);
});
el('handle').addEventListener('input', (event) => event.target.removeAttribute('aria-invalid'));
demo.addEventListener('click', () => run(null));
