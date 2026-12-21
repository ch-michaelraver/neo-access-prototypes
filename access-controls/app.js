import { startAccessWorkspace } from '../roles-and-permissions/workspace.js';
import { actors } from '../roles-and-permissions/governance.js';
import { actorBar, escape } from '../roles-and-permissions/governance-ui.js';

const suites = [
  ['Client', '#17686e', '▦', 'Client records and partners'],
  ['Claims', '#1b5e7a', '▤', 'Adjudication and claim submission'],
  ['Flow', '#0f6b5c', '≋', 'Open claim issues in the worklist'],
  ['Partner Integrations', '#9a3b73', '⇄', 'EDI monitoring, connection config, and data quality'],
  ['Workflow', '#1d4e6b', '⟜', 'Process instances and tasks'],
  ['Cases', '#3b4e85', '▣', 'Operational issue cases and tickets'],
  ['Compliance', '#8a2d3b', '✓', 'Investigations, audit examinations, and evidence'],
  ['Policy', '#065f46', '⚑', 'Rule packs, adjudication and compliance policy'],
  ['Benefits', '#7c3a12', '✚', 'Plan authoring and benefits'],
  ['Code Sets', '#2f5d62', '⟨⟩', 'Reference code systems and editions'],
  ['AI', '#3730a3', '✦', 'Model activity, spend, and experiments'],
  ['Access Controls', '#334155', '', 'Workforce users, role definitions, and effective access'],
  ['Platform', '#5b2a86', '◈', 'Operational tooling and triage'],
];

const sections = {
  guided: { path: 'dashboard', title: 'Access Controls', area: 'dashboard' },
  people: { path: 'users', title: 'Users', area: 'users' },
  clients: { path: 'clients', title: 'Clients', area: 'users' },
  requests: { path: 'requests', title: 'Requests', area: 'users' },
  check: { path: 'check-access', title: 'Check access', area: 'users' },
  roles: { path: 'roles', title: 'Roles', area: 'roles' },
  permissions: { path: 'permissions', title: 'Permissions', area: 'roles' },
  governance: { path: 'governance', title: 'Governance', area: 'roles' },
  activity: { path: 'activity', title: 'Activity', area: 'roles' },
};
const details = { person: 'people', client: 'clients', role: 'roles', permission: 'permissions' };
const routeSections = Object.fromEntries(Object.entries(sections).map(([key, { path }]) => [path, key]));
const accountDialog = document.querySelector('#account-dialog');
const accountButton = document.querySelector('#account-button');
const suiteDialog = document.querySelector('#suite-dialog');
const suiteButton = document.querySelector('#switch-suite');
const collapse = document.querySelector('#toggle-rail');
const actorKey = 'neo-workforce-access-actor';

function resolveView(hash) {
  const [segment, id] = hash.slice(1).split('/');
  const section = Object.hasOwn(routeSections, segment) ? routeSections[segment] : 'guided';
  const page = id ? Object.keys(details).find(key => details[key] === section) ?? section : section;
  return { mode: 'guided', page: page ?? 'guided', id };
}

function makeRoute(view, page = 'guided', id) {
  const section = sections[details[page] ?? page] ?? sections.guided;
  return `#${section.path}${id ? `/${id}` : ''}`;
}

function getActor() {
  try {
    const saved = sessionStorage.getItem(actorKey);
    return Object.hasOwn(actors, saved) ? saved : 'admin';
  } catch {
    return 'admin';
  }
}

function onActorChange(actor) {
  try {
    sessionStorage.setItem(actorKey, actor);
  } catch {
    return;
  } finally {
    if (accountDialog.open) accountDialog.close();
  }
}

function canRunAction(actor, action) {
  if (action === 'give') return ['admin', 'security', 'edi', 'claims'].includes(actor);
  return ['admin', 'security'].includes(actor);
}

function workspace({ view, current, actor, data, route, contents }) {
  const active = sections[current];
  const identity = actors[actor];
  const label = `Signed in as ${identity.name}`;
  document.querySelector('#role-context').textContent = identity.duty;
  document.querySelector('#scope-chip').hidden = !(current === 'people' || current === 'roles') || Boolean(view.id);
  document.querySelector('#account-title').textContent = identity.name;
  document.querySelector('#account-duty').textContent = identity.duty;
  document.querySelector('#session-controls').innerHTML = actorBar(actor, data.governance);
  accountButton.setAttribute('aria-label', label);
  accountButton.title = label;
  accountButton.textContent = identity.name[0];
  for (const link of document.querySelectorAll('[data-nav]')) {
    if (link.dataset.nav === active.area) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  }
  if (current === 'guided') return `<div class="access-dashboard">${contents}</div>`;
  const tabs = Object.entries(sections).filter(([, section]) => section.area === active.area);
  const heading = active.area === 'users' ? 'User Management' : 'Role Management';
  return `<div class="app-section">
    <div class="workspace-label">${heading}</div>
    <nav class="workspace-tabs" aria-label="${heading}">${tabs.map(([id, tab]) => `<a href="${route(id)}"${id === current ? ' aria-current="page"' : ''}>${tab.title}</a>`).join('')}</nav>
    <div class="app-content">${contents}</div>
  </div>`;
}

function guided({ actor, data, route, title }) {
  const group = (heading, contents) => `<section class="panel action-group"><h2>${heading}</h2><ul>${contents}</ul></section>`;
  const item = (symbol, label, detail, action, destination) => {
    const body = `<span class="action-symbol" aria-hidden="true">${symbol}</span><span><strong>${label}</strong><small>${detail}</small></span><span class="action-arrow" aria-hidden="true">›</span>`;
    return `<li>${destination ? `<a href="${route(destination)}">${body}</a>` : `<button type="button" data-action="${action}">${body}</button>`}</li>`;
  };
  const tasks = [
    canRunAction(actor, 'give') && item('+', 'Assign a role', 'Choose a person, a client, and a role.', 'give'),
    canRunAction(actor, 'change') && item('↔', 'Change a person’s role', 'Replace one role assignment for a client.', 'change'),
    canRunAction(actor, 'remove') && item('−', 'Remove a person’s role', 'Review the remaining permissions before removing access.', 'remove'),
    item('✓', 'Check someone’s access', 'See whether they can perform an action on a work item.', '', 'check'),
  ].filter(Boolean).join('');
  const roles = [
    canRunAction(actor, 'create') && item('+', 'Create a role', 'Draft a shared role with its permissions and scope.', 'create'),
    canRunAction(actor, 'edit') && item('↔', 'Edit role permissions', 'Review the effect of a change before requesting approval.', 'edit'),
    item('▤', 'Browse roles', 'See permissions, assignments, and published versions.', '', 'roles'),
    item('⚑', 'Manage governance', 'Review policies, publishing, and audit evidence.', '', 'governance'),
  ].filter(Boolean).join('');
  const visible = actors[actor].person ? data.governance.requests.filter(request => request.requester === actor) : data.governance.requests;
  const pending = visible.filter(request => request.status === 'pending');
  const queue = pending.filter(request => request.reviewers.includes(actor) && request.requester !== actor && !request.ballots.some(ballot => ballot.actor === actor));
  return `${title('Access Controls', 'Manage client access and shared role definitions.', `<a class="button" href="${route('requests')}">Access requests${queue.length ? ` (${queue.length})` : ''}</a>`)}
    <div class="dashboard-actions">${group('People and access', tasks)}${group('Roles and permissions', roles)}</div>
    <section class="panel request-preview"><div class="request-preview-head"><h2>${queue.length ? 'Awaiting your approval' : 'Requests awaiting approval'}</h2><a class="text-link" href="${route('requests')}">View requests</a></div>
      ${pending.length ? `<ul>${(queue.length ? queue : pending).slice(0, 4).map(request => `<li><a href="${route('requests', request.id)}">${escape(request.label)}</a><span>${request.ballots.length} of ${request.reviewers.length} approvals</span></li>`).join('')}</ul>` : '<p>There are no requests awaiting approval.</p>'}
    </section>`;
}

function showDialog(dialog, trigger) {
  trigger.addEventListener('click', () => dialog.showModal());
  dialog.querySelector('.close-button').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const box = dialog.getBoundingClientRect();
    if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) dialog.close();
  });
  dialog.addEventListener('close', () => trigger.focus());
}

const suiteGrid = document.querySelector('#suite-grid');
suiteGrid.innerHTML = suites.map(([name, color, glyph, detail]) => {
  const active = name === 'Access Controls';
  return `<button class="suite-card" type="button"${active ? ' aria-current="true"' : ' disabled'}>
    <span class="suite-icon" style="--suite-color:${color}" aria-hidden="true">${active ? '<span class="rail-icon shield-icon"></span>' : glyph}</span>
    <span><strong>${name}</strong><small>${detail}</small></span>
  </button>`;
}).join('');
suiteGrid.querySelector('[aria-current]').addEventListener('click', () => suiteDialog.close());
showDialog(suiteDialog, suiteButton);
showDialog(accountDialog, accountButton);

collapse.addEventListener('click', () => {
  const collapsed = document.body.classList.toggle('rail-collapsed');
  const label = `${collapsed ? 'Expand' : 'Collapse'} navigation`;
  collapse.textContent = collapsed ? '»' : '«';
  collapse.title = label;
  collapse.setAttribute('aria-label', label);
  collapse.setAttribute('aria-expanded', String(!collapsed));
});

startAccessWorkspace({
  storageKey: 'neo-workforce-access-v1',
  resolveView,
  makeRoute,
  pageTitle({ page }) {
    const { title } = sections[details[page] ?? page] ?? sections.guided;
    return `${title} · Neo Workforce`;
  },
  getActor,
  onActorChange,
  canRunAction,
  renderWorkspace: workspace,
  renderGuided: guided,
});
