import { startAccessWorkspace } from '../roles-and-permissions/workspace.js';
import { actors } from '../roles-and-permissions/governance.js';
import { actorBar } from '../roles-and-permissions/governance-ui.js';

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
  userActions: { path: 'user-actions', title: 'Actions', area: 'users' },
  people: { path: 'users', title: 'Users', area: 'users' },
  clients: { path: 'clients', title: 'Clients', area: 'users' },
  requests: { path: 'requests', title: 'Requests', area: 'users' },
  check: { path: 'check-access', title: 'Check access', area: 'users' },
  roleActions: { path: 'role-actions', title: 'Actions', area: 'roles' },
  roles: { path: 'roles', title: 'Roles', area: 'roles' },
  permissions: { path: 'permissions', title: 'Permissions', area: 'roles' },
  governance: { path: 'governance', title: 'Governance', area: 'roles' },
  activity: { path: 'activity', title: 'Activity', area: 'roles' },
};
const details = { person: 'people', client: 'clients', role: 'roles', permission: 'permissions' };
const areas = {
  users: { title: 'User Management', actionsTab: 'userActions' },
  roles: { title: 'Role Management', actionsTab: 'roleActions' },
};
const routeSections = Object.fromEntries(Object.entries(sections).map(([key, { path }]) => [path, key]));
const accountDialog = document.querySelector('#account-dialog');
const accountButton = document.querySelector('#account-button');
const suiteDialog = document.querySelector('#suite-dialog');
const suiteButton = document.querySelector('#switch-suite');
const collapse = document.querySelector('#toggle-rail');
const actorKey = 'neo-workforce-access-actor';

function resolveView(hash) {
  const [segment, id] = hash.slice(1).split('/');
  const section = Object.hasOwn(routeSections, segment) ? routeSections[segment] : areas.users.actionsTab;
  const { area } = sections[section];
  const detail = id && Object.keys(details).find(key => details[key] === section);
  const page = section === areas[area].actionsTab ? 'guided' : detail || section;
  return { mode: 'guided', page, area, id };
}

function makeRoute({ area }, page, id) {
  const section = sections[details[page] ?? page] ?? sections[areas[area].actionsTab];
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
  const area = areas[view.area];
  const active = current === 'guided' ? area.actionsTab : current;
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
    if (link.dataset.nav === view.area) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  }
  const tabs = Object.entries(sections).filter(([, section]) => section.area === view.area);
  return `<div class="app-section">
    <div class="workspace-label">${area.title}</div>
    <nav class="workspace-tabs" aria-label="${area.title}">${tabs.map(([id, tab]) => `<a href="${route(id)}"${id === active ? ' aria-current="page"' : ''}>${tab.title}</a>`).join('')}</nav>
    <div class="app-content">${contents}</div>
  </div>`;
}

function guided({ view, actor, route, title, actionGrid }) {
  const managingUsers = view.area === 'users';
  const link = managingUsers
    ? { href: route('check'), symbol: 'people', heading: 'Check someone’s access', detail: 'See whether they can perform an action on a work item.' }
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
  pageTitle({ page, area }) {
    const title = page === 'guided' ? areas[area].title : sections[details[page] ?? page].title;
    return `${title} · Neo Workforce`;
  },
  getActor,
  onActorChange,
  canRunAction,
  renderWorkspace: workspace,
  renderGuided: guided,
});
