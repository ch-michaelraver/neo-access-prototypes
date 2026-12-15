'use strict';

const experiences = {
  people: { title: 'People', question: 'What can this person do?', description: 'Open a person’s profile to see what they can do for each client and where their access comes from.', icon: 'people', tab: 'People directory' },
  clients: { title: 'Clients', question: 'Who can work on this client?', description: 'Open a client to see who can do what there. Give someone access right from the client’s roster.', icon: 'clients', tab: 'Client directory' },
  guided: { title: 'Guided actions', question: 'How do I make this change?', description: 'Choose what you need to do and answer one question at a time. Review the result before saving.', icon: 'guided', tab: 'Actions' },
  requests: { title: 'Requests', question: 'What needs my attention?', description: 'Start with requests waiting for a decision. See who needs access, why they need it, and for how long.', icon: 'requests', tab: 'Request inbox' },
};

const people = {
  maya: { name: 'Maya Chen', job: 'Benefits operations', tone: 'moss' },
  jordan: { name: 'Jordan Ellis', job: 'Plan operations', tone: 'sky' },
  leon: { name: 'Leon Brooks', job: 'Plan operations', tone: 'sand' },
  priya: { name: 'Priya Shah', job: 'Benefits operations', tone: 'rose' },
  sam: { name: 'Sam Rivera', job: 'Client support', tone: 'lavender' },
  nora: { name: 'Nora Kim', job: 'Plan operations', tone: 'sage' },
};

const clients = {
  redwood: { name: 'Redwood Works', initials: 'RW', tone: 'moss' },
  cedar: { name: 'Cedar & Co.', initials: 'CC', tone: 'sand' },
  northstar: { name: 'Northstar Foods', initials: 'NF', tone: 'sky' },
};

const roles = {
  view: { name: 'View plans', detail: 'Open plans and read their details.' },
  edit: { name: 'Edit plans', detail: 'View plans and save changes to drafts.' },
  manage: { name: 'Manage client access', detail: 'Give, change, or remove people’s access for this client.' },
};

const teamGrants = [
  { id: 'team-1', person: 'maya', client: 'redwood', role: 'view', team: 'Benefits Support' },
  { id: 'team-2', person: 'maya', client: 'northstar', role: 'view', team: 'Benefits Support' },
  { id: 'team-3', person: 'priya', client: 'redwood', role: 'view', team: 'Benefits Support' },
  { id: 'team-4', person: 'priya', client: 'northstar', role: 'view', team: 'Benefits Support' },
];

const requests = [
  { id: 'sam-request', person: 'sam', client: 'northstar', role: 'view', days: 7, reason: 'I’m covering for a teammate next week and need to answer questions about the plan.' },
  { id: 'nora-request', person: 'nora', client: 'cedar', role: 'edit', days: 14, reason: 'I’m helping prepare and update the draft for the next plan review.' },
];

const tasks = [
  { label: 'Find Maya’s access', text: 'Open Maya Chen’s profile and find which client she can edit plans for.', done: state => state.inspected },
  { label: 'Give Jordan access', text: 'Let Jordan Ellis view plans for Redwood Works.', done: state => state.grants.some(g => g.person === 'jordan' && g.client === 'redwood' && g.role === 'view') },
  { label: 'Change Leon’s access', text: 'Let Leon Brooks only view plans for Cedar & Co.', done: state => state.grants.find(g => g.id === 'leon-cedar')?.role === 'view' && !state.grants.some(g => g.person === 'leon' && g.client === 'cedar' && g.role !== 'view') },
  { label: 'Remove Maya’s direct access', text: 'Remove Maya Chen’s direct Edit plans access for Redwood Works. She should still be able to view plans through her team.', done: state => !state.grants.some(g => g.person === 'maya' && g.client === 'redwood' && g.role === 'edit' && !g.days) },
  { label: 'Approve Sam’s request', text: 'Approve Sam Rivera’s request to view plans for Northstar Foods for seven days.', done: state => state.decisions['sam-request'] === 'approved' },
];

const symbols = { people: '●', clients: '▦', guided: '↗', requests: '▤', activity: '◷', access: '⊕', change: '↔', search: '⌕' };
const storageKey = 'neo-access-studio-v1';
const main = document.querySelector('main');
const dialog = document.querySelector('dialog');
const status = document.querySelector('#status');
let states = readStates();
let view;
let flow;
let notificationTimer;
let dialogTrigger;

function starterState() {
  return {
    grants: [
      { id: 'maya-redwood', person: 'maya', client: 'redwood', role: 'edit' },
      { id: 'leon-cedar', person: 'leon', client: 'cedar', role: 'edit' },
      { id: 'priya-cedar', person: 'priya', client: 'cedar', role: 'view' },
      { id: 'nora-redwood', person: 'nora', client: 'redwood', role: 'edit' },
      { id: 'nora-northstar', person: 'nora', client: 'northstar', role: 'view' },
    ],
    decisions: {}, history: [], inspected: false,
  };
}

function readStates() {
  try {
    return JSON.parse(localStorage.getItem(storageKey)) ?? {};
  } catch {
    return {};
  }
}

function state() {
  states[view.mode] ??= starterState();
  return states[view.mode];
}

function persist() {
  try {
    states = { ...readStates(), [view.mode]: state() };
    localStorage.setItem(storageKey, JSON.stringify(states));
  } catch {
    return;
  }
}

function refreshIfChanged() {
  const saved = readStates()[view.mode];
  if (!saved || JSON.stringify(saved) === JSON.stringify(state())) return false;
  states[view.mode] = saved;
  if (dialog.open) dialog.close();
  render();
  announce('Access changed in another tab. Review the latest assignments before saving.');
  return true;
}

function icon(name) {
  return `<span class="icon icon-${name}" aria-hidden="true">${symbols[name]}</span>`;
}

function person(id) {
  return people[id].name;
}

function client(id) {
  return clients[id].name;
}

function role(id) {
  return roles[id].name;
}

function listGrants() {
  return [...state().grants, ...teamGrants];
}

function displayedGrants() {
  return listGrants().filter(g => !g.days || Date.parse(g.ends) > Date.now());
}

function unique(items) {
  return [...new Set(items)];
}

function plural(total, word) {
  return `${total} ${word}${total === 1 ? '' : 's'}`;
}

function button(label, action, options = {}) {
  const { css = '', id = '', personId = '', clientId = '', type = 'button' } = options;
  return `<button type="${type}" class="button ${css}" data-action="${action}"${id ? ` data-id="${id}"` : ''}${personId ? ` data-person="${personId}"` : ''}${clientId ? ` data-client="${clientId}"` : ''}>${label}</button>`;
}

function avatar(id) {
  const { name, tone } = people[id];
  return `<span class="avatar ${tone}" aria-hidden="true">${name.split(' ').map(part => part[0]).join('')}</span>`;
}

function clientMark(id) {
  const { initials, tone } = clients[id];
  return `<span class="client-mark ${tone}" aria-hidden="true">${initials}</span>`;
}

function route(page = '', id = '') {
  return `#${view.mode}${page ? `/${page}` : ''}${id ? `/${id}` : ''}`;
}

function pageTitle(title, detail, action = '') {
  return `<header class="page-title"><div><h1>${title}</h1><p>${detail}</p></div>${action}</header>`;
}

function render(focus = true) {
  const [mode, page, id] = (location.hash.slice(1) || 'home').split('/');
  view = Object.hasOwn(experiences, mode) ? { mode, page, id } : { mode: mode === 'guide' ? 'guide' : 'home' };
  document.querySelectorAll('[data-top]').forEach(link => {
    const current = link.dataset.top === (view.mode === 'guide' ? 'guide' : 'home');
    if (current) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  });
  main.className = ['home', 'guide'].includes(view.mode) ? 'container' : 'container workspace';
  if (view.mode === 'home') main.innerHTML = home();
  else if (view.mode === 'guide') main.innerHTML = guide();
  else main.innerHTML = experiencePage();
  document.title = `${experiences[view.mode]?.title ?? (view.mode === 'guide' ? 'Evaluation guide' : 'Compare access experiences')} · Neo Access Studio`;
  if (focus) {
    window.scrollTo(0, 0);
    main.focus({ preventScroll: true });
  }
}

function home() {
  const cards = Object.entries(experiences).map(([id, item]) => `
    <a class="experience-card" href="#${id}">
      <span class="card-icon">${icon(item.icon)}</span>
      <h3>${item.title}</h3>
      <strong>${item.question}</strong>
      <p>${item.description}</p>
      <span class="card-link">Try ${item.title.toLowerCase()} <span aria-hidden="true">↗</span></span>
    </a>`).join('');
  return `
    <header class="page-title home-title">
      <div>
        <h1>A simpler way to manage access.</h1>
        <p>Try four ways to give people access to the clients they work with, see what they can do, and change access when their work changes.</p>
      </div>
    </header>
    <section class="chooser" aria-labelledby="choose-title">
      <div class="section-heading"><div><h2 id="choose-title" tabindex="-1">Choose an experience</h2><p>Try the same tasks in each one to see which feels easiest.</p></div><a class="text-link" href="#guide">How to evaluate <span aria-hidden="true">↗</span></a></div>
      <div class="experience-grid">${cards}</div>
    </section>`;
}

function experiencePage() {
  const { mode, page, id } = view;
  const item = experiences[mode];
  const tabs = [['', item.tab], ['people', 'People'], ['clients', 'Clients'], ['requests', 'Requests'], ['activity', 'Activity']]
    .filter(([key]) => key !== mode);
  const current = page === 'person' ? (mode === 'people' ? '' : 'people') : page === 'client' ? (mode === 'clients' ? '' : 'clients') : page === 'request' ? (mode === 'requests' ? '' : 'requests') : (page ?? '');
  const nav = tabs.map(([key, label]) => `<a href="${route(key)}"${current === key ? ' aria-current="page"' : ''}>${label}</a>`).join('');
  const pages = { people: directory, clients: clientDirectory, requests: inbox, guided, activity };
  let content;
  recordProfileVisit();
  if (page === 'person' && Object.hasOwn(people, id)) content = profile(id);
  else if (page === 'client' && Object.hasOwn(clients, id)) content = clientPage(id);
  else if (page === 'request' && requests.some(request => request.id === id)) content = requestPage(id);
  else content = (Object.hasOwn(pages, current) ? pages[current] : pages[mode])();
  return `<div class="experience-top">
    <div class="experience-label"><span class="card-icon">${icon(item.icon)}</span><strong>${item.title} experience</strong></div>
    <nav aria-label="Experience sections">${nav}</nav>
    <a class="text-link switch-link" href="#home">Switch experience <span aria-hidden="true">↗</span></a>
  </div>
  <a class="text-link mobile-tasks" href="#task-title" data-jump>Jump to evaluation tasks ↓</a>
  <div class="work-grid"><div class="work-body">${content}</div>${taskPanel()}</div>`;
}

function searchBox(label, placeholder, target) {
  return `<div class="search-field" role="search"><label class="sr-only" for="search-input">${label}</label>${icon('search')}<input id="search-input" type="search" placeholder="${placeholder}" data-filter="${target}"></div>`;
}

function directory() {
  const grants = displayedGrants();
  const entries = Object.entries(people).sort(([, a], [, b]) => a.name.localeCompare(b.name)).map(([id, info]) => {
    const count = unique(grants.filter(g => g.person === id).map(g => g.client)).length;
    return `<li class="list-row" data-search="${info.name} ${info.job}"><a class="row-link" href="${route('person', id)}">${avatar(id)}<span class="row-text"><strong>${info.name}</strong><small>${info.job}</small></span><span class="row-meta">${count ? plural(count, 'client') : 'No client access'}</span><span class="row-arrow" aria-hidden="true">›</span></a></li>`;
  }).join('');
  return `${pageTitle('People directory', 'Find someone and see their access across clients.', button('+ Give access', 'give', { css: 'primary' }))}
    <section class="panel" aria-label="People"><div class="panel-tools">${searchBox('Search people', 'Search by name', 'people-list')}<span class="muted" id="search-count" aria-live="polite">${Object.keys(people).length} people</span></div>
    <ul class="list" id="people-list">${entries}</ul><p class="empty" id="search-empty" hidden>No people match that search.</p></section>`;
}

function clientDirectory() {
  const entries = Object.keys(clients).map(id => {
    const count = unique(displayedGrants().filter(g => g.client === id).map(g => g.person)).length;
    return `<li data-search="${client(id).replaceAll('&', '&amp;')}"><a class="client-card" href="${route('client', id)}">${clientMark(id)}
      <strong>${client(id)}</strong><small>${count} ${count === 1 ? 'person' : 'people'} with access</small><span>View roster <span aria-hidden="true">›</span></span></a></li>`;
  }).join('');
  return `${pageTitle('Client directory', 'Choose a client to see who has access and what they can do.')}
    <section class="panel" aria-label="Clients"><div class="panel-tools">${searchBox('Search clients', 'Search by client name', 'client-list')}<span class="muted" id="search-count" aria-live="polite">${plural(Object.keys(clients).length, 'client')}</span></div>
    <ul class="client-grid" id="client-list">${entries}</ul><p class="empty" id="search-empty" hidden>No clients match that search.</p></section>`;
}

function grantRows(grants) {
  const rank = { view: 1, edit: 2, manage: 3 };
  return [...grants].sort((a, b) => rank[b.role] - rank[a.role]).map(g => {
    const source = g.team ? `Via ${g.team} team` : g.days ? `${g.days}-day approval · Ends ${formatDate(g.ends)}` : 'Given directly';
    return `<div class="grant-row"><span class="grant-description"><strong>${role(g.role)}</strong><small>${source}</small></span>
      ${!g.team && !g.days ? `<div class="row-actions">${button('Change', 'edit', { id: g.id, css: 'quiet' })}${button('Remove', 'remove', { id: g.id, css: 'quiet' })}</div>` : ''}</div>`;
  }).join('');
}

function profile(id) {
  const back = view.mode === 'people' ? route() : route('people');
  const grants = displayedGrants().filter(g => g.person === id);
  const entries = unique(grants.map(g => g.client)).map(clientId => `
    <section class="panel grant-group"><div class="grant-head">${clientMark(clientId)}<h3>${client(clientId)}</h3></div>
    ${grantRows(grants.filter(g => g.client === clientId))}</section>`).join('');
  return `<a class="back-link" href="${back}">← People directory</a>
    ${pageTitle(person(id), people[id].job, button('+ Give access', 'give', { personId: id, css: 'primary' }))}
    <h2 class="list-heading">Client access</h2>
    ${entries || '<p class="panel empty">This person has no client access yet.</p>'}`;
}

function clientPage(id) {
  const back = view.mode === 'clients' ? route() : route('clients');
  const grants = displayedGrants().filter(g => g.client === id);
  const entries = unique(grants.map(g => g.person)).map(personId => `
    <section class="panel grant-group"><div class="grant-head">${avatar(personId)}<h3><a href="${route('person', personId)}">${person(personId)}</a></h3></div>
    ${grantRows(grants.filter(g => g.person === personId))}</section>`).join('');
  return `<a class="back-link" href="${back}">← Client directory</a>
    ${pageTitle(client(id), 'See who can work with this client.', button('+ Give access', 'give', { clientId: id, css: 'primary' }))}
    <h2 class="list-heading">People with access</h2>
    ${entries || '<p class="panel empty">No one has access to this client yet.</p>'}`;
}

function guided() {
  const actions = [
    ['give', 'access', 'Give access', 'Choose a person, a client, and what they can do.'],
    ['edit', 'change', 'Change access', 'Update what someone can do for a client.'],
    ['remove', 'clients', 'Remove access', 'Take away access someone was given directly.'],
  ].map(([action, symbol, label, detail]) => `<button class="action-tile" data-action="${action}"><span class="card-icon">${icon(symbol)}</span><span><strong>${label}</strong><small>${detail}</small></span><span class="row-arrow" aria-hidden="true">›</span></button>`).join('');
  return `${pageTitle('What would you like to do?', 'Pick an action and follow the steps.')}
    <div class="action-grid">${actions}
      <a class="action-tile" href="${route('people')}"><span class="card-icon">${icon('people')}</span><span><strong>Check someone’s access</strong><small>See what they can do for each client.</small></span><span class="row-arrow" aria-hidden="true">›</span></a>
      <a class="action-tile" href="${route('requests')}"><span class="card-icon">${icon('requests')}</span><span><strong>Review requests</strong><small>See who is waiting for an access decision.</small></span><span class="row-arrow" aria-hidden="true">›</span></a>
    </div>`;
}

function inbox() {
  const pending = requests.filter(request => !state().decisions[request.id]);
  const reviewed = requests.filter(request => state().decisions[request.id]);
  function requestList(items) {
    return `<ul class="list">${items.map(request => {
      const decision = state().decisions[request.id];
      return `<li class="list-row"><a class="row-link" href="${route('request', request.id)}">
        ${avatar(request.person)}<span class="row-text"><strong>${person(request.person)}</strong><small>${client(request.client)} · ${role(request.role)}</small></span>
        ${decision ? decisionBadge(decision) : `<span class="row-meta">${request.days} days</span>`}<span class="row-arrow" aria-hidden="true">›</span></a></li>`;
    }).join('')}</ul>`;
  }
  return `${pageTitle('Access requests', 'Review temporary access requests and see what you’ve already decided.', button('+ Give access', 'give', { css: 'primary' }))}
    <section class="panel"><h2 class="panel-heading">Waiting for a decision <span>${pending.length}</span></h2>
    ${pending.length ? requestList(pending) : '<p class="empty">You’re all caught up.</p>'}</section>
    ${reviewed.length ? `<section class="panel"><h2 class="panel-heading">Reviewed</h2>${requestList(reviewed)}</section>` : ''}`;
}

function decisionBadge(decision) {
  return `<span class="label-chip ${decision ?? 'pending'}">${decision ?? 'Waiting for review'}</span>`;
}

function requestPage(id) {
  const request = requests.find(item => item.id === id);
  const decision = state().decisions[id];
  const alreadyAssigned = !decision && existingAssignment(request.person, request.client, request.role);
  const back = view.mode === 'requests' ? route() : route('requests');
  return `<a class="back-link" href="${back}">← Access requests</a>
    ${pageTitle(`${person(request.person)}’s request`, 'Review what they need before deciding.')}
    <section class="panel request-detail">${decisionBadge(decision)}
      <dl class="summary"><div><dt>Client</dt><dd>${client(request.client)}</dd></div>
      <div><dt>What they can do</dt><dd><strong>${role(request.role)}</strong><small>${roles[request.role].detail}</small></dd></div>
      <div><dt>How long</dt><dd>${request.days} days from approval</dd></div>
      <div><dt>Why they need it</dt><dd>${request.reason}</dd></div></dl>
      ${alreadyAssigned ? '<p class="result-note">This person already has the requested access for this client.</p>' : ''}
      ${decision ? '' : `<div class="request-actions">${button('Deny request', 'deny', { id })}${alreadyAssigned ? '' : button('Approve request', 'approve', { id, css: 'primary' })}</div>`}</section>`;
}

function formatDate(value) {
  return new Intl.DateTimeFormat('en', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value));
}

function activity() {
  const entries = state().history.map(entry => `<li class="activity-row">${icon('activity')}<div><strong>${entry.message}</strong><small>${formatDate(entry.time)}</small></div></li>`).join('');
  return `${pageTitle('Access activity', 'See the changes made in this experience.')}
    <section class="panel">${entries ? `<ul class="list">${entries}</ul>` : '<p class="empty">Access changes and request decisions will appear here.</p>'}</section>`;
}

function taskPanel() {
  const count = tasks.filter(task => task.done(state())).length;
  const rows = tasks.map(task => {
    const done = task.done(state());
    return `<li${done ? ' class="done"' : ''}><span class="task-check" aria-hidden="true">${done ? '✓' : ''}</span><div><strong>${task.label}${done ? '<span class="sr-only"> (completed)</span>' : ''}</strong><p>${task.text}</p></div></li>`;
  }).join('');
  return `<aside class="tasks" aria-labelledby="task-title"><div class="task-heading"><h2 id="task-title" tabindex="-1">Try these tasks</h2><span>${count} of ${tasks.length} done</span></div>
    <progress value="${count}" max="${tasks.length}" aria-label="Task progress"></progress>
    <ol>${rows}</ol><div class="task-footer">${button('Reset example data', 'reset', { css: 'quiet' })}</div></aside>`;
}

function guide() {
  return `<article class="guide">
    <a class="back-link" href="#home">← Experiences</a>
    ${pageTitle('Evaluation guide', 'See which approach helps people make the right access change with the least effort.')}
    <section class="panel guide-section"><h2>Run a comparison</h2>
      <ol><li>Ask staff who rarely manage permissions to try the same five tasks in each experience. Use a different starting experience for each participant.</li>
      <li>For each task, note whether they finished unaided, how long it took, and whether they checked the right person, client, and access level.</li>
      <li>After each change, ask what access the person has now and why. Before any reset, use Activity to check the changes they made.</li></ol>
      <p>Each experience starts with the same fictional data and keeps its own changes in this browser. The checklist marks Maya’s profile as opened. Ask the participant to explain her access to verify they understood it.</p></section>
    <section class="panel guide-section"><h2>What each approach tests</h2>
      <dl class="guide-list"><div><dt>People</dt><dd>Can someone answer “what can this person do?” and tell the difference between direct and team access? <a href="https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/managing-repository-settings/managing-teams-and-people-with-access-to-your-repository" target="_blank" rel="noopener">GitHub’s access overview</a></dd></div>
      <div><dt>Clients</dt><dd>Does starting with a named client make it easier to see who can do what and avoid giving access to the wrong client? <a href="https://learn.microsoft.com/en-us/entra/identity/role-based-access-control/best-practices" target="_blank" rel="noopener">Microsoft Entra least-privilege guidance</a></dd></div>
      <div><dt>Guided actions</dt><dd>Does answering one question at a time help first-time users choose the right access and catch mistakes before saving? <a href="https://design-system.service.gov.uk/patterns/check-answers/" target="_blank" rel="noopener">GOV.UK’s check answers pattern</a></dd></div>
      <div><dt>Requests</dt><dd>Can an approver use the client, reason, and access window to make a decision without investigating elsewhere? <a href="https://learn.microsoft.com/en-us/entra/id-governance/my-access-portal-overview" target="_blank" rel="noopener">Microsoft Entra My Access</a></dd></div></dl></section>
    <section class="panel guide-section"><h2>Shared design choices</h2><p>A person can have several distinct roles for the same client. Changes name the affected client and role, and the access list shows how each role was given. Removing one role can leave access through other roles. Temporary requests expire automatically in the simulation.</p>
    <p>Plain language, visible options, and confirmation before saving follow <a href="https://www.nngroup.com/articles/ten-usability-heuristics/" target="_blank" rel="noopener">Nielsen Norman Group’s usability heuristics</a>. All roles and approvals are examples for evaluating the interface.</p></section>
  </article>`;
}

const actionTitles = { give: 'Give access', edit: 'Change access', remove: 'Remove direct access', approve: 'Approve request', deny: 'Deny request', reset: 'Reset example data' };
const stepTitles = { person: 'Who needs the change?', client: 'Which client?', role: 'What can they do?', review: 'Review the change' };

function openFlow(trigger) {
  if (refreshIfChanged()) return;
  const { action, id, person: personId, client: clientId } = trigger.dataset;
  const grant = ['edit', 'remove'].includes(action) ? state().grants.find(g => g.id === id) : undefined;
  const request = ['approve', 'deny'].includes(action) ? requests.find(item => item.id === id) : undefined;
  const personFixed = Boolean(grant || personId);
  const clientFixed = Boolean(grant || clientId);
  const personSelected = grant?.person ?? personId ?? '';
  const clientSelected = grant?.client ?? clientId ?? '';
  let steps = ['details', 'review'];
  if (request || action === 'reset' || (grant && action === 'remove')) steps = ['review'];
  else if (view.mode === 'guided' && !grant) {
    steps = [!personFixed && 'person', !clientFixed && 'client', action !== 'remove' && 'role', 'review'].filter(Boolean);
  }
  flow = { action, request, grant, person: personSelected, client: clientSelected, personFixed, clientFixed, role: '', index: 0, steps };
  dialogTrigger = trigger;
  renderDialog();
  dialog.showModal();
  dialog.querySelector('#dialog-title').focus();
}

function editableGrants() {
  return state().grants.filter(g => !g.days);
}

function existingAssignment(personId, clientId, roleId, exceptId) {
  return displayedGrants().find(g => !g.team && g.id !== exceptId && g.person === personId && g.client === clientId && g.role === roleId);
}

function targetGrants() {
  return editableGrants().filter(g => g.person === flow.person && g.client === flow.client);
}

function grantPicker() {
  const grants = targetGrants();
  if (grants.length < 2) return '';
  const label = flow.action === 'edit' ? 'Access to change' : 'Access to remove';
  const options = grants.map(g => `<option value="${g.id}"${flow.grant?.id === g.id ? ' selected' : ''}>${role(g.role)}</option>`).join('');
  return `<div class="field"><label for="pick-grant">${label}</label><select id="pick-grant" name="grantId" required><option value="">Choose the access</option>${options}</select></div>`;
}

function optionsFor(field) {
  if (field === 'person') {
    return Object.keys(people).filter(id => flow.action === 'give' || editableGrants().some(g => g.person === id));
  }
  return Object.keys(clients).filter(id => flow.action === 'give' || editableGrants().some(g => g.person === flow.person && g.client === id));
}

function selectField(field) {
  const isPerson = field === 'person';
  const label = isPerson ? 'Person' : 'Client';
  const options = optionsFor(field).map(id => `<option value="${id}"${flow[field] === id ? ' selected' : ''}>${isPerson ? person(id) : client(id)}</option>`).join('');
  return `<div class="field"><label for="pick-${field}">${label}</label><select id="pick-${field}" name="${field}" required${!isPerson && !flow.person && flow.action !== 'give' ? ' disabled' : ''}><option value="">Choose a ${label.toLowerCase()}</option>${options}</select></div>`;
}

function roleChoices() {
  const selected = flow.grant?.role;
  return `<fieldset class="role-choices"><legend>What can they do?</legend>${Object.entries(roles).map(([id, item]) => `<label class="role-choice${selected === id ? ' current-role' : ''}">
    <input type="radio" name="role" value="${id}"${flow.role === id ? ' checked' : ''}${selected === id ? ' disabled' : ''} required><span><strong>${item.name}${selected === id ? ' <small>(current access)</small>' : ''}</strong><small>${item.detail}</small></span></label>`).join('')}</fieldset>`;
}

function detailsForm(step) {
  if (step === 'person') return selectField(step);
  if (step === 'client') return `${selectField(step)}${flow.action === 'give' ? '' : `<div id="grant-picker">${grantPicker()}</div>`}`;
  if (step === 'role') return `${selectedTarget()}${roleChoices()}`;
  const prefilled = flow.grant ? selectedTarget() : [
    flow.personFixed ? `<div class="selection-context"><strong>Person</strong><span>${person(flow.person)}</span></div>` : selectField('person'),
    flow.clientFixed ? `<div class="selection-context"><strong>Client</strong><span>${client(flow.client)}</span></div>` : selectField('client'),
  ].join('');
  return `${prefilled}${flow.action !== 'remove' ? roleChoices() : ''}`;
}

function selectedTarget() {
  const current = flow.grant ? `<div class="selection-context"><strong>Access to change</strong><span>${role(flow.grant.role)}</span></div>` : '';
  return `<div class="selection-context"><strong>${person(flow.person)}</strong><span>${client(flow.client)}</span></div>${current}`;
}

function reviewForm() {
  const { action, request, grant } = flow;
  if (action === 'reset') return '<p class="review-intro">Restore the starting data and clear progress for this experience.</p>';
  if (request) return `<dl class="summary"><div><dt>Person</dt><dd>${person(request.person)}</dd></div><div><dt>Client</dt><dd>${client(request.client)}</dd></div><div><dt>Requested access</dt><dd>${role(request.role)} for ${request.days} days</dd></div></dl>
    <p class="result-note">${action === 'approve' ? `Access starts now and ends automatically after ${request.days} days.` : 'This request will close without giving access.'}</p>`;
  const { person: personId, client: clientId } = flow;
  const remaining = displayedGrants().filter(g => g.id !== grant?.id && g.person === personId && g.client === clientId);
  const change = action === 'give' ? role(flow.role) : action === 'edit' ? `${role(grant.role)} → ${role(flow.role)}` : `${role(grant.role)} will be removed`;
  const note = action === 'remove'
    ? remaining.length ? `${person(personId)} keeps ${remaining.map(g => `<strong>${role(g.role)}</strong> ${g.team ? `through the ${g.team} team` : g.days ? 'from a temporary approval' : 'through a direct assignment'}`).join(' and ')} for ${client(clientId)}.` : `${person(personId)} will have no remaining access to ${client(clientId)}.`
    : `${roles[flow.role].detail}${remaining.length ? ` Other access for ${client(clientId)} stays in place.` : ''}`;
  return `<dl class="summary"><div><dt>Person</dt><dd>${person(personId)}</dd></div><div><dt>Client</dt><dd>${client(clientId)}</dd></div><div><dt>Access</dt><dd>${change}</dd></div></dl><p class="result-note">${note}</p>`;
}

function renderDialog() {
  const step = flow.steps[flow.index];
  const review = step === 'review';
  const red = review && ['remove', 'deny', 'reset'].includes(flow.action);
  const title = step === 'review' && flow.index === 0 ? actionTitles[flow.action] : (stepTitles[step] ?? actionTitles[flow.action]);
  dialog.innerHTML = `<form id="change-form"><div class="dialog-top"><div>${flow.steps.length > 1 ? `<p class="eyebrow">${actionTitles[flow.action]} · Step ${flow.index + 1} of ${flow.steps.length}</p>` : ''}<h2 id="dialog-title" tabindex="-1">${title}</h2></div>
      <button type="button" class="close-button" data-action="cancel" aria-label="Close">×</button></div>
      <div class="dialog-content">${review ? reviewForm() : detailsForm(step)}<p class="form-error" id="form-error" role="alert" hidden></p></div>
      <div class="dialog-actions">${button(flow.index > 0 ? 'Back' : 'Cancel', flow.index > 0 ? 'previous' : 'cancel')}
      ${button(review ? actionTitles[flow.action] : 'Continue', 'next', { css: red ? 'danger' : 'primary', type: 'submit' })}</div></form>`;
}

function continueFlow(event) {
  event.preventDefault();
  const step = flow.steps[flow.index];
  if (step === 'review') {
    saveFlow();
    return;
  }
  if (step === 'client' && flow.action !== 'give') {
    const grants = targetGrants();
    flow.grant = grants.length === 1 ? grants[0] : grants.find(g => g.id === flow.grant?.id);
    if (!flow.grant) {
      showError('Choose which access to change or remove.');
      return;
    }
  }
  if ((step === 'details' || step === 'role') && existingAssignment(flow.person, flow.client, flow.role, flow.grant?.id)) {
    showError('This person already has this access for this client. Choose a different role.');
    return;
  }
  flow.index += 1;
  renderDialog();
  dialog.querySelector('#dialog-title').focus();
}

function showError(message) {
  const error = dialog.querySelector('#form-error');
  error.hidden = false;
  error.textContent = message;
}

function saveFlow() {
  if (refreshIfChanged()) return;
  const now = new Date();
  const { action, person: personId, client: clientId, role: roleId, request, grant } = flow;
  let message;
  if (action === 'approve' && existingAssignment(request.person, request.client, request.role)) {
    showError('This person already has the requested access for this client. Close this dialog to return to the request.');
    return;
  }
  if (action === 'reset') {
    states[view.mode] = starterState();
    window.history.replaceState(null, '', route());
    message = 'Example data reset.';
  } else if (request) {
    state().decisions[request.id] = action === 'approve' ? 'approved' : 'denied';
    if (action === 'approve') {
      const expiration = new Date(now.getTime() + request.days * 86_400_000);
      state().grants.push({ ...request, id: `temporary-${request.id}`, ends: expiration.toISOString() });
    }
    message = `${person(request.person)}’s request to ${role(request.role).toLowerCase()} for ${client(request.client)} was ${state().decisions[request.id]}.`;
  } else if (action === 'give') {
    state().grants.push({ id: crypto.randomUUID(), person: personId, client: clientId, role: roleId });
    message = `${person(personId)} received direct ${role(roleId).toLowerCase()} access for ${client(clientId)}.`;
  } else if (action === 'edit') {
    grant.role = roleId;
    message = `${person(personId)}’s direct access for ${client(clientId)} changed to ${role(roleId).toLowerCase()}.`;
  } else {
    state().grants = state().grants.filter(g => g.id !== grant.id);
    message = `${person(personId)}’s direct ${role(grant.role).toLowerCase()} access for ${client(clientId)} was removed.`;
  }
  if (action !== 'reset') state().history.unshift({ message, time: now.toISOString() });
  persist();
  dialog.close();
  render(false);
  main.focus({ preventScroll: true });
  announce(message);
}

function announce(message) {
  clearTimeout(notificationTimer);
  status.textContent = message;
  status.classList.add('visible');
  notificationTimer = setTimeout(() => status.classList.remove('visible'), 5000);
}

function filterDirectory(input) {
  const rows = [...document.getElementById(input.dataset.filter).children];
  const query = input.value.trim().toLocaleLowerCase();
  const count = rows.reduce((total, row) => {
    row.hidden = !row.dataset.search.toLocaleLowerCase().includes(query);
    return total + Number(!row.hidden);
  }, 0);
  const countText = input.dataset.filter === 'people-list' ? `${count} ${count === 1 ? 'person' : 'people'}` : plural(count, 'client');
  document.getElementById('search-count').textContent = countText;
  document.getElementById('search-empty').hidden = count > 0;
}

document.querySelector('.skip').addEventListener('click', event => {
  event.preventDefault();
  main.focus();
});

main.addEventListener('click', event => {
  const jump = event.target.closest('[data-jump]');
  if (jump) {
    event.preventDefault();
    const target = document.querySelector(jump.hash);
    target.scrollIntoView({ block: 'start' });
    target.focus({ preventScroll: true });
    return;
  }
  const trigger = event.target.closest('[data-action]');
  if (trigger) openFlow(trigger);
});

main.addEventListener('input', event => {
  if (event.target.matches('[data-filter]')) filterDirectory(event.target);
});

dialog.addEventListener('submit', continueFlow);
dialog.addEventListener('click', event => {
  const action = event.target.closest('[data-action]')?.dataset.action;
  if (action === 'cancel') dialog.close();
  if (action === 'previous') {
    flow.index -= 1;
    renderDialog();
    dialog.querySelector('#dialog-title').focus();
  }
});

dialog.addEventListener('change', event => {
  const { name, value } = event.target;
  if (name === 'grantId') {
    flow.grant = targetGrants().find(g => g.id === value);
    flow.role = '';
    dialog.querySelector('#form-error').hidden = true;
    return;
  }
  if (flow[name] === value) return;
  flow[name] = value;
  dialog.querySelector('#form-error').hidden = true;
  if (name === 'person' && flow.action !== 'give') {
    flow.client = '';
    flow.grant = undefined;
    flow.role = '';
  }
  if (name === 'client' && flow.action !== 'give') {
    flow.grant = undefined;
    flow.role = '';
    dialog.querySelector('#grant-picker').innerHTML = grantPicker();
  }
});

dialog.addEventListener('close', () => {
  if (dialogTrigger?.isConnected) dialogTrigger.focus({ preventScroll: true });
});

window.addEventListener('hashchange', () => {
  if (dialog.open) dialog.close();
  clearTimeout(notificationTimer);
  status.classList.remove('visible');
  status.textContent = '';
  render();
});

function recordProfileVisit() {
  if (view.page === 'person' && view.id === 'maya' && !state().inspected) {
    states[view.mode] = readStates()[view.mode] ?? state();
    state().inspected = true;
    persist();
  }
}

render(false);
