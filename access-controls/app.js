import { startAccessWorkspace } from '../roles-and-permissions/workspace.js';
import { actors, environments, requestInEnvironment } from '../roles-and-permissions/governance.js';
import { actorBar, escape } from '../roles-and-permissions/governance-ui.js';
import { renderAccessActivity } from './activity.js';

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
  dashboard: { path: 'dashboard', area: 'dashboard' },
  userActions: { path: 'user-actions', title: 'Actions', area: 'users' },
  people: { path: 'users', title: 'Users', area: 'users' },
  clients: { path: 'clients', title: 'Clients', area: 'users' },
  requests: { path: 'requests', title: 'Requests', area: 'users' },
  work: { path: 'my-work', title: 'My work', area: 'users' },
  roleActions: { path: 'role-actions', title: 'Actions', area: 'roles' },
  roles: { path: 'roles', title: 'Roles', area: 'roles' },
  permissions: { path: 'permissions', title: 'Permissions', area: 'roles' },
  governance: { path: 'governance', title: 'Governance', area: 'roles' },
  check: { path: 'access-simulation', title: 'Access simulation', area: 'roles', parent: 'governance' },
  scenarios: { path: 'test-scenarios', title: 'Test scenarios', area: 'roles', parent: 'governance' },
  activity: { path: 'activity', title: 'Activity', area: 'roles' },
};
const details = { person: 'people', client: 'clients', role: 'roles', permission: 'permissions' };
const areas = {
  dashboard: { title: 'Dashboard', landing: 'dashboard' },
  users: { title: 'User Management', landing: 'userActions' },
  roles: { title: 'Role Management', landing: 'roleActions' },
};
const routeSections = Object.fromEntries(Object.entries(sections).map(([key, { path }]) => [path, key]));
const accountDialog = document.querySelector('#account-dialog');
const accountButton = document.querySelector('#account-button');
const verificationDialog = document.querySelector('#verification-dialog');
const suiteDialog = document.querySelector('#suite-dialog');
const suiteButton = document.querySelector('#switch-suite');
const collapse = document.querySelector('#toggle-rail');
const actorKey = 'neo-workforce-access-actor';
const environmentKey = 'neo-workforce-access-environment';
const verificationResults = { success: '', failure: 'We couldn’t verify your identity. Try again to continue.', expired: 'Your verification expired. Start a new verification to continue.' };
let verificationResult = 'success';

function resolveView(hash) {
  const [segment, id, client] = hash.slice(1).split('/');
  if (segment === 'check-access') return { mode: 'guided', page: 'people', area: 'users' };
  if (segment === 'governance' && id === 'oversight-coverage') return { mode: 'guided', page: 'scenarios', area: 'roles', id: 'lookup-coverage' };
  const section = Object.hasOwn(routeSections, segment) ? routeSections[segment] : areas.users.landing;
  const { area } = sections[section];
  const detail = id && Object.keys(details).find(key => details[key] === section);
  const page = section === areas[area].landing ? 'guided' : detail || section;
  return { mode: 'guided', page, area, id, client };
}

function makeRoute({ area }, page, id, client) {
  const section = sections[details[page] ?? page] ?? sections[areas[area].landing];
  return `#${section.path}${id ? `/${id}` : ''}${client ? `/${client}` : ''}`;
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

function getEnvironment() {
  try {
    const saved = sessionStorage.getItem(environmentKey);
    return Object.hasOwn(environments, saved) ? saved : 'production';
  } catch {
    return 'production';
  }
}

function onEnvironmentChange(environment) {
  try {
    sessionStorage.setItem(environmentKey, environment);
  } catch {
    return;
  } finally {
    if (accountDialog.open) accountDialog.close();
  }
}

function verifyIdentity() {
  const error = document.querySelector('#verification-error');
  error.hidden = true;
  error.textContent = '';
  verificationDialog.returnValue = '';
  verificationDialog.showModal();
  return new Promise(resolve => {
    const form = verificationDialog.querySelector('form');
    const verify = event => {
      if (event.submitter?.value !== 'verify' || verificationResult === 'success') return;
      event.preventDefault();
      error.textContent = verificationResults[verificationResult];
      error.hidden = false;
    };
    form.addEventListener('submit', verify);
    verificationDialog.addEventListener('close', () => {
      form.removeEventListener('submit', verify);
      resolve(verificationDialog.returnValue === 'verify');
    }, { once: true });
  });
}

function canRunAction(actor, action) {
  if (action === 'give') return ['admin', 'security', 'edi', 'claims'].includes(actor);
  return ['admin', 'security'].includes(actor);
}

function workspace({ view, current, actor, environment, data, route, contents }) {
  const area = areas[view.area];
  const active = current === 'guided' ? area.landing : sections[current].parent ?? current;
  const identity = actors[actor];
  const label = `Signed in as ${identity.name}`;
  document.querySelector('#environment-context').textContent = environments[environment];
  document.querySelector('#role-context').textContent = identity.duty;
  document.querySelector('#scope-chip').hidden = !(current === 'people' || current === 'roles') || Boolean(view.id);
  document.querySelector('#account-title').textContent = identity.name;
  document.querySelector('#account-duty').textContent = identity.duty;
  document.querySelector('#session-controls').innerHTML = `${actorBar(actor, data.governance, environment)}<a class="button" id="open-test-scenarios" href="${route('scenarios')}">Test scenarios</a>`;
  accountButton.setAttribute('aria-label', label);
  accountButton.title = label;
  accountButton.textContent = identity.name[0];
  for (const link of document.querySelectorAll('[data-nav]')) {
    if (link.dataset.nav === view.area) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  }
  if (view.area === 'dashboard') return contents;
  const tabs = Object.entries(sections).filter(([, section]) => section.area === view.area && !section.parent);
  return `<div class="app-section">
    <div class="workspace-label">${area.title}</div>
    <nav class="workspace-tabs" aria-label="${area.title}">${tabs.map(([id, tab]) => `<a href="${route(id)}"${id === active ? ' aria-current="page"' : ''}>${tab.title}</a>`).join('')}</nav>
    <div class="app-content">${contents}</div>
  </div>`;
}

function suiteIdentity([name, color, glyph, detail]) {
  return `<span class="suite-icon" style="--suite-color:${color}" aria-hidden="true">${glyph || '<span class="rail-icon shield-icon"></span>'}</span>
    <span class="suite-description"><strong>${name}</strong><small>${detail}</small></span>`;
}

function dashboard({ actor, environment, data, route }) {
  const identity = actors[actor];
  const approvals = data.governance.requests
    .filter(request => requestInEnvironment(request, environment) && request.status === 'pending' && request.requester !== actor && request.reviewers.includes(actor) && !request.ballots.some(ballot => ballot.actor === actor))
    .sort((first, second) => first.submitted - second.submitted);
  const queue = approvals.length
    ? `<ul class="panel dashboard-queue">${approvals.slice(0, 8).map(request => `<li>
      <a href="${route('requests', request.id)}"><span><strong>${escape(request.label)}</strong><small>Access Controls</small></span><span class="context-chip context-global">Awaiting approval</span></a>
    </li>`).join('')}</ul>`
    : `<div class="panel dashboard-empty"><strong>You're all caught up</strong><p>No open tasks are waiting on you.</p></div>`;
  const shortcuts = suites.map(suite => {
    const card = suiteIdentity(suite);
    return suite[0] === 'Access Controls'
      ? `<li><a class="suite-card" href="${route('userActions')}">${card}</a></li>`
      : `<li><button class="suite-card" type="button" disabled>${card}</button></li>`;
  }).join('');
  return `<div class="dashboard">
    <section class="dashboard-greeting" aria-labelledby="dashboard-greeting">
      <h1 id="dashboard-greeting">Welcome back, ${escape(identity.name)}</h1>
    </section>
    <section class="dashboard-section" aria-labelledby="dashboard-queue">
      <div class="dashboard-section-heading"><h2 id="dashboard-queue">Your work queue</h2>${approvals.length ? `<a class="text-link" href="${route('requests')}">View requests <span aria-hidden="true">→</span></a>` : ''}</div>
      <p>Open tasks assigned to you or your groups.</p>
      ${queue}
    </section>
    <section class="dashboard-section" aria-labelledby="dashboard-quick-access">
      <h2 id="dashboard-quick-access">Quick access</h2>
      <p>Jump into a workforce suite.</p>
      <ul class="dashboard-suites">${shortcuts}</ul>
    </section>
  </div>`;
}

function landingPage(context) {
  const { view, actor, route, title, actionGrid } = context;
  if (view.area === 'dashboard') return dashboard(context);
  const managingUsers = view.area === 'users';
  const link = managingUsers
    ? { href: route('people'), symbol: 'people', heading: 'View someone’s access', detail: 'Find a person and see what their roles allow for a client.' }
    : { href: route('roles'), symbol: 'roles', heading: 'Browse roles', detail: 'See permissions, assignments, and published versions.' };
  const show = action => ['give', 'change', 'remove'].includes(action) === managingUsers && canRunAction(actor, action);
  return `${title('What would you like to do?', 'Choose a task and follow the steps.')}${actionGrid({ show, link })}`;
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
suiteGrid.innerHTML = suites.map(suite => {
  const active = suite[0] === 'Access Controls';
  return `<button class="suite-card" type="button"${active ? ' aria-current="true"' : ' disabled'}>${suiteIdentity(suite)}</button>`;
}).join('');
suiteGrid.querySelector('[aria-current]').addEventListener('click', () => suiteDialog.close());
showDialog(suiteDialog, suiteButton);
showDialog(accountDialog, accountButton);
accountDialog.addEventListener('click', event => {
  if (event.target.closest('#open-test-scenarios')) accountDialog.close();
});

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
  pageTitle({ page, area }) {
    const title = page === 'guided' ? areas[area].title : sections[details[page] ?? page].title;
    return `${title} · Neo Workforce`;
  },
  getActor,
  onActorChange,
  getEnvironment,
  onEnvironmentChange,
  verifyIdentity,
  getVerificationResult: () => verificationResult,
  setVerificationResult(result) {
    if (Object.hasOwn(verificationResults, result)) verificationResult = result;
  },
  canRunAction,
  scopeProfilesByClient: true,
  advancedGovernance: true,
  operatorAccess: true,
  canSimulateAccess: actor => actor === 'security',
  renderWorkspace: workspace,
  renderGuided: landingPage,
  renderActivity: renderAccessActivity,
});
