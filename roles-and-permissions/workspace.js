import { enableDemoControls, enablePhiLookup } from './demo-controls.js';
import { clients, permissions, permissionContext, starterState, allGrants, effectivePermissions, resolvedPermissions, unique, difference, roleImpact, permissionError } from './model.js';
import { actors, peoplePlus as people, ensureGovernance, environments, grantCoversClient, grantsInEnvironment, roleTool, scopeTypes, tools, work, validateDefinition, submitRequest, checkGrant, record } from './governance.js';
import { accessTier, classRoleVisible, delegationDecision, enableOperatorAccess, tiers } from './operator-access.js';
import { requestsScreen, accessScreen, governanceScreen, operatorWorkScreen, testScenarios, roleMetadata, roleMetadataSummary, handleGovernance, lookupHash } from './governance-ui.js';

export function startAccessWorkspace(options) {
  const symbols = { people: '●', clients: '▦', roles: '▤', guided: '↗', permissions: '✓', give: '⊕', change: '↔', search: '⌕' };
  const { storageKey } = options;
  const main = document.querySelector('main');
  const dialog = document.querySelector('#dialog');
  const status = document.querySelector('#status');
  let view;
  let flow;
  let trigger;
  let notificationTimer;
  let states = readStates();
  let actor = options.getActor?.() ?? 'admin';
  let environment = options.getEnvironment?.();
  let lastResult;
  let auditResult;

  function readStates() {
    try {
      return JSON.parse(localStorage.getItem(storageKey)) ?? {};
    } catch {
      return {};
    }
  }

  function state() {
    const data = states[view.mode] ??= starterState();
    const initialize = !data.governance;
    if (initialize) ensureGovernance(data);
    const upgrade = options.advancedGovernance && !data.governance.demo;
    if (upgrade) enableDemoControls(data);
    const lookupUpgrade = options.advancedGovernance && enablePhiLookup(data);
    const operatorUpgrade = options.operatorAccess && enableOperatorAccess(data, tools);
    if (operatorUpgrade) record(data, 'Initialized', 'system', 'Loaded the operator access catalog and coverage policies.');
    if (initialize || upgrade || lookupUpgrade || operatorUpgrade) persist();
    return data;
  }

  function persist() {
    try {
      states = { ...readStates(), [view.mode]: state() };
      localStorage.setItem(storageKey, JSON.stringify(states));
    } catch {
      return;
    }
  }

  function workspaceGrants() {
    return grantsInEnvironment(state(), environment);
  }

  function refreshIfChanged() {
    const saved = readStates()[view.mode];
    if (!saved?.governance || JSON.stringify(saved) === JSON.stringify(state())) return false;
    states[view.mode] = saved;
    if (dialog.open) dialog.close();
    render();
    announce('Access changed in another tab. Review the latest assignments before saving.');
    return true;
  }

  function html(value) {
    return String(value).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
  }

  function plural(count, word) {
    return `${count} ${word}${count === 1 ? '' : 's'}`;
  }

  function peopleCount(count) {
    return `${count} ${count === 1 ? 'person' : 'people'}`;
  }

  function icon(name) {
    return `<span class="icon icon-${name}" aria-hidden="true">${symbols[name]}</span>`;
  }

  function picture(id, kind) {
    const item = kind === 'client' ? clients[id] : people[id];
    const initials = item.initials ?? item.name.split(' ').map(part => part[0]).join('');
    return `<span class="${kind === 'client' ? 'client-mark' : 'avatar'} ${item.tone}" aria-hidden="true">${initials}</span>`;
  }

  function name(id, kind) {
    const catalog = { person: people, client: clients, role: state().roles, permission: permissions }[kind];
    return html(catalog[id].name);
  }

  function route(page = '', id = '', client = '') {
    return options.makeRoute(view, page, id, client);
  }

  function browse(page) {
    return route(view.mode === page ? '' : page);
  }

  function reference(id, kind) {
    return `<a href="${route(kind, id)}">${name(id, kind)}</a>`;
  }

  function button(label, action, info = {}, css = '') {
    if (options.canRunAction && !options.canRunAction(actor, action)) return '';
    const data = Object.entries(info).map(([key, value]) => ` data-${key}="${html(value)}"`).join('');
    return `<button type="button" class="button ${css}" data-action="${action}"${data}>${label}</button>`;
  }

  function title(heading, detail, actions = '') {
    return `<header class="page-title"><div><h1>${heading}</h1><p>${detail}</p></div>${actions ? `<div class="title-actions">${actions}</div>` : ''}</header>`;
  }

  function render(focus = true) {
    view = options.resolveView(location.hash);
    const context = { view, icon, title, button };
    main.innerHTML = options.renderStatic?.(context) ?? workspace();
    document.title = options.pageTitle(view);
    if (focus) {
      window.scrollTo(0, 0);
      main.focus({ preventScroll: true });
    }
  }

  function workspace() {
    const { mode, page, id } = view;
    const simulation = options.canSimulateAccess ? { allowed: options.canSimulateAccess(actor), advanced: options.advancedGovernance } : null;
    const screens = {
      people: directory, clients: clientDirectory, roles: roleDirectory, permissions: permissionDirectory, guided,
      activity: () => options.renderActivity?.({ actor, environment, data: state(), route, title }) ?? activity(),
      requests: () => requestsScreen(state(), actor, route, id, environment),
      check: () => accessScreen(route, lastResult, id, simulation, environment),
      governance: () => governanceScreen(state(), actor, route, id, auditResult, simulation, environment),
      scenarios: () => testScenarios(state(), actor, route, id, environment, options.getVerificationResult?.()),
      work: () => operatorWorkScreen(state(), actor, route, id, environment, lastResult),
    };
    const details = { person: [people, profile, 'people'], client: [clients, clientPage, 'clients'], role: [state().roles, rolePage, 'roles'], permission: [permissions, permissionPage, 'permissions'] };
    const detail = Object.hasOwn(details, page) && Object.hasOwn(details[page][0], id) ? details[page] : null;
    const current = detail ? detail[2] : Object.hasOwn(screens, page) ? page : mode;
    if (options.recordProfileVisits && detail && page === 'person' && id === 'maya' && !state().inspected) {
      states[view.mode] = readStates()[view.mode] ?? state();
      state().inspected = true;
      persist();
    }
    const data = state();
    const context = { view, current, actor, environment, data, browse, route, icon, title, button };
    const contents = !detail && current === 'guided' && options.renderGuided
      ? options.renderGuided({ ...context, actionGrid })
      : detail ? detail[1](id) : screens[current]();
    return options.renderWorkspace({ ...context, contents });
  }

  function directoryList(label, entries, layout = 'list') {
    return `<section class="panel" aria-label="${label}"><div class="panel-tools"><div class="search-field" role="search"><label class="sr-only" for="search-input">Search ${label.toLowerCase()}</label>${icon('search')}<input id="search-input" type="search" placeholder="Search ${label.toLowerCase()}"></div>
      <span class="muted" id="search-count" aria-live="polite">${plural(entries.length, 'result')}</span></div>
      <ul id="directory-items" class="${layout}">${entries.join('')}</ul><p class="empty" id="search-empty" hidden>No matches found.</p></section>`;
  }

  function directoryRow(kind, id, detail, meta, mark = '') {
    return `<li class="list-row" data-search="${name(id, kind)} ${detail}"><a class="row-link" href="${route(kind, id)}">${mark}<span class="row-text"><strong>${name(id, kind)}</strong><small>${detail}</small></span><span class="row-meta">${meta}</span><span class="row-arrow" aria-hidden="true">›</span></a></li>`;
  }

  function directory() {
    const grants = workspaceGrants();
    const entries = Object.keys(state().governance.identities).sort((a, b) => people[a].name.localeCompare(people[b].name)).map(id => {
      const assignments = grants.filter(grant => grant.person === id);
      const count = options.scopeProfilesByClient
        ? Object.keys(clients).filter(client => assignments.some(grant => grantCoversClient(grant, client))).length
        : unique(assignments.map(grant => grant.client)).length;
      return directoryRow('person', id, people[id].job, count ? plural(count, 'client') : 'No client access', picture(id, 'person'));
    });
    return `${title('People directory', 'Find a person and see their roles and permissions across clients.', button('+ Assign role', 'give', {}, 'primary'))}${directoryList('People', entries)}`;
  }

  function clientDirectory() {
    const grants = allGrants(state());
    const entries = Object.keys(clients).map(id => {
      const count = unique(grants.filter(grant => grant.client === id).map(grant => grant.person)).length;
      return `<li data-search="${name(id, 'client')}"><a class="client-card" href="${route('client', id)}">${picture(id, 'client')}<strong>${name(id, 'client')}</strong><small>${peopleCount(count)} with access</small><span>View roster <span aria-hidden="true">›</span></span></a></li>`;
    });
    return `${title('Client directory', 'Choose a client to see the people and roles that have access there.')}${directoryList('Clients', entries, 'client-grid')}`;
  }

  function roleDirectory() {
    const roles = state().roles;
    const entries = Object.keys(roles).filter(visibleRole).sort((a, b) => roles[a].name.localeCompare(roles[b].name)).map(id => directoryRow('role', id, html(roles[id].detail) || 'No description', plural(roles[id].permissions.length, 'permission')));
    return `${title('Role catalog', 'Review shared role definitions and the scopes where each role can be assigned.', button('+ Create role', 'create', {}, 'primary'))}${directoryList('Roles', entries)}`;
  }

  function permissionDirectory() {
    const roles = Object.entries(state().roles).filter(([id]) => visibleRole(id)).map(([, role]) => role);
    const entries = Object.entries(permissions).filter(([id, item]) => (options.operatorAccess || !item.screens)
      && (!options.operatorAccess || !id.startsWith('restricted-') || roles.some(role => role.permissions.includes(id))))
      .map(([id, item]) => directoryRow('permission', id, item.detail, plural(roles.filter(role => role.permissions.includes(id)).length, 'role')));
    return `${title('Permissions', 'Find an action people can take in Neo and see which roles give it.')}${directoryList('Permissions', entries)}`;
  }

  function permissionLinks(ids) {
    return `<ul class="permission-links" aria-label="Permissions">${Object.keys(permissions).filter(id => ids.includes(id)).map(id => `<li>${reference(id, 'permission')}</li>`).join('')}</ul>`;
  }

  function visibleRole(role) {
    return classRoleVisible(state().governance, role, actor);
  }

  function sourceLabel(grant) {
    if (grant.team) return `Via ${grant.team} team`;
    const end = grant.until ? ` · Ends ${new Date(grant.until).toLocaleString()}` : '';
    const scope = grant.scope ? ` · ${grant.scope === 'bounded' ? 'Named clients' : grant.scope} · ${grant.environment}` : '';
    return `${grant.source ?? 'Assigned directly'}${scope}${end}`;
  }

  function assignmentRows(grants, { showRole = true, describe = sourceLabel, showEvidence = false, canChange = grant => !grant.team, canCopy = false } = {}) {
    return grants.map(grant => `<div class="grant-row"><div class="grant-description">
      ${showRole ? `<strong>${reference(grant.role, 'role')}</strong>` : ''}<small>${describe(grant)}</small>${showEvidence ? assignmentEvidence(grant) : ''}</div>
      ${canChange(grant) || canCopy ? `<div class="row-actions">
        ${canCopy && ['client', undefined].includes(grant.scope) && !state().roles[grant.role].operatorFlow ? button('Assign same role', 'give', { role: grant.role, client: grant.client }, 'quiet') : ''}
        ${canChange(grant) ? `${button('Change role', 'change', { id: grant.id }, 'quiet')}${button('Remove', 'remove', { id: grant.id }, 'quiet')}` : ''}</div>` : ''}</div>`).join('');
  }

  function accessPanel(kind, id, grants) {
    return `<section class="panel grant-group"><div class="grant-head">${picture(id, kind)}<h3>${reference(id, kind)}</h3></div>${assignmentRows(grants)}
      <div class="effective"><h4>Permissions from active roles</h4>${permissionLinks(effectivePermissions(state().roles, grants))}</div></section>`;
  }

  function assignmentEvidence(grant) {
    const req = state().governance.requests.find(item => item.id === grant.request);
    const displayActor = id => actors[id]?.name ?? people[id]?.name ?? 'Neo';
    const ballots = req?.ballots ?? grant.evidence?.ballots ?? [];
    const approvals = ballots.filter(item => item.decision === 'approved').map(item => displayActor(item.actor));
    const policy = req?.automatic ?? grant.evidence?.policy ?? (grant.team ? 'Team membership' : 'Starting example');
    const consumer = state().governance.consumers[grant.tool ?? roleTool(state().roles[grant.role])];
    const waitingForTool = consumer?.pattern !== 'Live decision' && consumer?.state !== 'current'
      && !consumer?.visible?.some(item => item.id === grant.id);
    const reason = req?.reason ?? grant.evidence?.reason ?? 'Available through an existing assignment.';
    const date = ms => ms ? new Date(ms).toLocaleString() : '—';
    return `<details class="assignment-evidence"><summary>Assignment details</summary>${summary([
      ['Source', html(policy)],
      ['Requested by', html(grant.requester ? displayActor(grant.requester) : 'Starting example')],
      ...(approvals.length ? [['Approved by', html(approvals.join(', '))]] : []),
      ['Reason', html(reason)], ...(waitingForTool ? [['Delivery', 'Waiting for the tool to refresh']] : []), ['Granted', date(grant.from)], ['Expires', date(grant.until)], ['Review due', date(grant.reviewAt)],
    ])}${req && (!actors[actor].person || req.requester === actor) ? `<a class="text-link" href="${route('requests', req.id)}">View request</a>` : ''}</details>`;
  }

  function profileRoleSource(grant) {
    const direct = ['Governed request', 'Published example'].includes(grant.source) ? 'Assigned directly' : grant.source;
    const source = grant.team ? `Via ${grant.team} team` : direct ?? 'Assigned directly';
    let scope = grant.resource ? 'Specific work only' : grant.scope === 'client' ? '' : scopeTypes[grant.scope];
    if (grant.scope === 'bounded') scope = (grant.clients ?? []).map(id => clients[id]?.name).filter(Boolean).join(', ');
    if (grant.scope === 'platform') scope = 'All clients';
    const ends = grant.until ? `Ends ${new Date(grant.until).toLocaleString()}` : '';
    return [source, scope, ends].filter(Boolean).map(html).join(' · ');
  }

  function profileAccessPanel(environment, grants, showEnvironment) {
    const roles = state().roles;
    const permissionsByRole = unique(grants.map(grant => grant.role)).map(id => [id, resolvedPermissions(roles, id)]);
    const permissionRows = Object.keys(permissions).map(id => {
      const sources = permissionsByRole.filter(([, ids]) => ids.includes(id)).map(([role]) => name(role, 'role'));
      return sources.length ? `<div><dt>${reference(id, 'permission')}</dt><dd>${sources.join(', ')}</dd></div>` : '';
    }).join('');
    const heading = showEnvironment ? `${environments[environment]} access` : 'Permissions from active roles';
    const canChange = grant => !grant.team && !['bounded', 'platform'].includes(grant.scope);
    return `<section class="panel profile-access-panel">
      <div class="profile-permissions"><h3>${heading}</h3>
        ${permissionRows ? `<dl>${permissionRows}</dl>` : '<p>These roles have no listed permissions.</p>'}</div>
      <div class="profile-assignments"><h3>Active roles</h3>${assignmentRows(grants, { describe: profileRoleSource, showEvidence: options.advancedGovernance, canChange, canCopy: options.operatorAccess })}</div>
    </section>`;
  }

  function profile(id) {
    const grants = workspaceGrants().filter(g => g.person === id && visibleRole(g.role));
    if (options.scopeProfilesByClient) {
      const clientIds = Object.keys(clients);
      const selected = Object.hasOwn(clients, view.client)
        ? view.client : clientIds.find(client => grants.some(grant => grantCoversClient(grant, client)));
      const active = grants.filter(grant => grantCoversClient(grant, selected));
      const groups = Object.keys(environments).map(environment => {
        const matching = active.filter(grant => (grant.environment ?? 'production') === environment);
        return matching.length ? profileAccessPanel(environment, matching, environment !== 'production' || active.length !== matching.length) : '';
      }).join('');
      const empty = selected ? `No active roles for ${name(selected, 'client')}.` : 'Choose a client to see this person’s access.';
      return `<a class="back-link" href="${browse('people')}">← People directory</a>
        ${title(name(id, 'person'), people[id].job, button('+ Assign role', 'give', { person: id, client: selected ?? '' }, 'primary'))}
        <h2 class="list-heading">Access by client</h2>
        <nav class="profile-clients" aria-label="Client access">${clientIds.map(client => `<a class="button" href="${route('person', id, client)}"${client === selected ? ' aria-current="true"' : ''}>${name(client, 'client')}</a>`).join('')}</nav>
        ${groups ? `<p class="profile-access-note">Access to specific records can depend on work assignments or privacy rules.</p>${groups}` : `<p class="panel empty">${empty}</p>`}`;
    }
    return `<a class="back-link" href="${browse('people')}">← People directory</a>
      ${title(name(id, 'person'), people[id].job, button('+ Assign role', 'give', { person: id }, 'primary'))}
      <h2 class="list-heading">Access by client</h2>
      ${unique(grants.map(g => g.client)).map(client => accessPanel('client', client, grants.filter(g => g.client === client))).join('') || '<p class="panel empty">This person has no client access yet.</p>'}`;
  }

  function clientPage(id) {
    const grants = workspaceGrants().filter(g => g.client === id && visibleRole(g.role));
    const roles = unique(grants.map(g => g.role));
    return `<a class="back-link" href="${browse('clients')}">← Client directory</a>
      ${title(name(id, 'client'), 'Manage roles for people who work with this client.', button('+ Assign role', 'give', { client: id }, 'primary'))}
      ${roles.length ? `<section class="panel scope-note"><h2 class="list-heading">Roles used here</h2><p>Open a role to see its permissions and where else it’s used.</p><ul class="permission-links">${roles.map(role => `<li>${reference(role, 'role')}</li>`).join('')}</ul></section>` : ''}
      <h2 class="list-heading">People with access</h2>
      ${unique(grants.map(g => g.person)).map(person => accessPanel('person', person, grants.filter(g => g.person === person))).join('') || '<p class="panel empty">No one has access to this client yet.</p>'}`;
  }

  function rolePage(id) {
    const role = state().roles[id];
    if (!visibleRole(id)) return title('Role unavailable', 'This role is unavailable to your account.');
    const holders = allGrants(state()).filter(g => g.role === id);
    const clientsUsing = unique(holders.map(g => g.client));
    return `<a class="back-link" href="${browse('roles')}">← Role catalog</a>
      ${title(name(id, 'role'), html(role.detail) || 'Shared role', button('Edit role', 'edit', { role: id }) + (role.operatorFlow ? '' : button('+ Assign role', 'give', { role: id }, 'primary')))}
      <section class="panel scope-note"><h2 class="list-heading">Permissions in this role</h2><p>A change to this role can affect access for ${peopleCount(unique(holders.map(g => g.person)).length)} across ${plural(clientsUsing.length, 'client')}.</p>${permissionLinks(options.operatorAccess ? resolvedPermissions(state().roles, id) : role.permissions)}${roleMetadataSummary(role, id, options.advancedGovernance)}${role.parent && state().roles[role.parent] && visibleRole(role.parent) ? `<p>Specializes ${reference(role.parent, 'role')}</p>` : ''}</section>
      <h2 class="list-heading">Who has this role</h2>
      ${clientsUsing.map(client => `<section class="panel grant-group"><div class="grant-head">${picture(client, 'client')}<h3>${reference(client, 'client')}</h3></div>
        ${holders.filter(g => g.client === client).map(g => `<div class="holder-row">${reference(g.person, 'person')}${assignmentRows([g], { showRole: false })}</div>`).join('')}</section>`).join('') || '<p class="panel empty">Nobody has this role yet.</p>'}
      <div class="retire-role">${holders.length ? '<p>Remove the role from its assignments before retiring it.</p>' : button('Retire role', 'retire', { role: id }, 'quiet')}</div>`;
  }

  function permissionPage(id) {
    const roles = Object.keys(state().roles).filter(key => visibleRole(key) && (options.operatorAccess ? resolvedPermissions(state().roles, key) : state().roles[key].permissions).includes(id));
    if (options.operatorAccess && id.startsWith('restricted-') && !roles.length) return title('Permission unavailable', 'This permission is unavailable to your account.');
    const [screen, data] = permissionContext[id] ?? [permissions[id].screens, permissions[id].data];
    const canAdd = Object.keys(state().roles).length > roles.length;
    return `<a class="back-link" href="${browse('permissions')}">← Permissions</a>
      ${title(name(id, 'permission'), permissions[id].detail, canAdd ? button('Add to a role', 'permission', { permission: id }, 'primary') : '')}
      ${options.operatorAccess ? `<section class="panel scope-note">${summary([['Where it applies', html(screen ?? tools[permissions[id].tool ?? 'plans'])], ['Data available', html(data ?? 'Within the assigned role and scope')]])}</section>` : ''}
      <section class="panel"><h2 class="panel-heading">Roles that give this permission</h2>
      ${roles.length ? `<ul class="list">${roles.map(key => `<li class="list-row permission-role"><div><strong>${reference(key, 'role')}</strong><small>${peopleCount(unique(allGrants(state()).filter(g => g.role === key).map(g => g.person)).length)} with this role</small></div>${button('Edit role', 'edit', { role: key }, 'quiet')}</li>`).join('')}</ul>` : '<p class="empty">No roles give this permission yet.</p>'}</section>`;
  }

  function actionGrid({
    show = () => true,
    link = { href: browse('people'), symbol: 'people', heading: 'Check someone’s access', detail: 'See what they can do and where their access comes from.' },
  } = {}) {
    const actions = [
      ['give', 'give', 'Assign a role', 'Give a person a role for one client.'],
      ['change', 'change', 'Change a person’s role', 'Update what someone can do for a client.'],
      ['remove', 'clients', 'Remove a person’s role', 'See what access they keep before removing a direct role.'],
      ['edit', 'permissions', 'Edit role permissions', 'Change a shared role and check who is affected.'],
      ['create', 'roles', 'Create a role', 'Choose permissions for a new role.'],
    ];
    const tile = (symbol, heading, detail) => `<span class="card-icon">${icon(symbol)}</span><span><strong>${heading}</strong><small>${detail}</small></span><span class="row-arrow" aria-hidden="true">›</span>`;
    return `<div class="action-grid">${actions.filter(([action]) => show(action)).map(([action, symbol, heading, detail]) => `<button type="button" class="action-tile" data-action="${action}">${tile(symbol, heading, detail)}</button>`).join('')}
      <a class="action-tile" href="${link.href}">${tile(link.symbol, link.heading, link.detail)}</a></div>`;
  }

  function guided() {
    return `${title('What would you like to do?', 'Choose a task and follow the steps.')}${actionGrid()}`;
  }

  function activity() {
    const list = [...state().governance.events, ...state().history].map(item => `<li class="activity-row"><div><strong>${html(item.message)}</strong><small>${new Intl.DateTimeFormat('en', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(item.at ?? item.time))}</small></div></li>`).join('');
    return `${title('Access activity', 'Review role and permission changes made in this experience.')}
      <section class="panel">${list ? `<ul class="list">${list}</ul>` : '<p class="empty">Saved changes will appear here.</p>'}</section>`;
  }

  const actionNames = { give: 'Assign role', change: 'Change role', remove: 'Remove role', create: 'Create role', edit: 'Edit role', permission: 'Add permission', retire: 'Retire role', reset: 'Reset example data' };
  const stepNames = { person: 'Who needs the change?', client: 'Which client?', role: 'Which role?', identity: 'Name the role', permissions: 'What can this role do?', review: 'Review the change' };

  function openFlow(button) {
    if (refreshIfChanged()) return;
    const { action, id, person = '', client = '', role = '', permission = '' } = button.dataset;
    const grant = workspaceGrants().find(item => item.id === id && !item.team);
    flow = {
      action, permission, grant, person: grant?.person ?? person, client: grant?.client ?? client,
      role: action === 'change' ? '' : role, personFixed: Boolean(person || grant), clientFixed: Boolean(client || grant),
      roleFixed: Boolean(role), roleName: '', detail: '', selected: [], meta: {}, index: 0,
    };
    if (action === 'retire' || action === 'reset' || (action === 'remove' && grant)) flow.steps = ['review'];
    else if (action === 'create') flow.steps = view.mode === 'guided' ? ['identity', 'permissions', 'review'] : ['definition', 'review'];
    else if (action === 'edit') flow.steps = [...(role ? [] : ['role']), 'definition', 'review'];
    else if (action === 'permission') flow.steps = ['role', 'permissions', 'review'];
    else if (view.mode === 'guided' && !grant) {
      flow.steps = [!person && 'person', !client && 'client', !role && action !== 'remove' && 'role', 'review'].filter(Boolean);
    } else flow.steps = ['assignment', 'review'];
    if (action === 'edit' && role) loadRoleDraft();
    trigger = button;
    renderDialog();
    dialog.showModal();
    dialog.querySelector('h2').focus();
  }

  function loadRoleDraft() {
    const role = state().roles[flow.role];
    flow.roleName = role.name;
    flow.detail = role.detail;
    flow.meta = { tool: roleTool(role), data: role.data, dataClass: role.dataClass, parent: role.parent, scopes: role.scopes, emergency: role.emergency, crossClient: role.crossClient };
    flow.selected = unique([...role.permissions, ...(flow.permission ? [flow.permission] : [])]);
  }

  function targetGrants() {
    return workspaceGrants().filter(g => !g.team && g.person === flow.person && g.client === flow.client);
  }

  function grantPicker() {
    const grants = targetGrants();
    if (grants.length < 2) return '';
    const label = flow.action === 'change' ? 'Role to change' : 'Role to remove';
    const options = grants.map(g => `<option value="${g.id}"${flow.grant?.id === g.id ? ' selected' : ''}>${name(g.role, 'role')}</option>`).join('');
    return `<div class="field"><label for="pick-grant">${label}</label><select id="pick-grant" name="grantId" required><option value="">Choose a role</option>${options}</select></div>`;
  }

  function optionsFor(field) {
    if (field === 'person') {
      return Object.keys(state().governance.identities).filter(id => flow.action === 'give' || workspaceGrants().some(grant => !grant.team && grant.person === id));
    }
    if (field === 'client') {
      return Object.keys(clients).filter(id => flow.action === 'give' || workspaceGrants().some(grant => !grant.team && grant.person === flow.person && grant.client === id));
    }
    return Object.keys(state().roles).filter(id => id !== flow.grant?.role && visibleRole(id) && !state().roles[id].permissions.includes(flow.permission)
      && (!options.operatorAccess || !['give', 'change'].includes(flow.action) || !state().roles[id].operatorFlow));
  }

  function select(field) {
    const label = field[0].toUpperCase() + field.slice(1);
    const options = optionsFor(field).map(id => `<option value="${id}"${flow[field] === id ? ' selected' : ''}>${name(id, field)}</option>`).join('');
    return `<div class="field"><label for="pick-${field}">${label}</label><select id="pick-${field}" name="${field}" required><option value="">Choose a ${field}</option>${options}</select></div>`;
  }

  function context(label, value) {
    return `<div class="selection-context"><strong>${label}</strong><span>${value}</span></div>`;
  }

  function roleChoices() {
    const options = optionsFor('role').map(id => `<label class="role-choice"><input type="radio" name="role" value="${id}"${flow.role === id ? ' checked' : ''} required>
      <span><strong>${name(id, 'role')}</strong><small>${permissionNames(state().roles[id].permissions)}</small></span></label>`).join('');
    return `<fieldset class="role-choices"><legend>Role</legend>${options}</fieldset>`;
  }

  function definitionFields() {
    return `<div class="field"><label for="role-name">Role name</label><input id="role-name" name="roleName" value="${html(flow.roleName)}" maxlength="60" required></div>
      <div class="field"><label for="role-detail">Description <span class="muted">(optional)</span></label><input id="role-detail" name="detail" value="${html(flow.detail)}" maxlength="140"></div>`;
  }

  function permissionChoices() {
    return `<fieldset class="role-choices"><legend>Permissions</legend>${Object.entries(permissions).filter(([, item]) => options.operatorAccess || !item.screens).map(([id, item]) => `<label class="role-choice">
      <input type="checkbox" name="permission" value="${id}"${flow.selected.includes(id) ? ' checked' : ''}>
      <span><strong>${item.name}</strong><small>${item.detail}${item.requires ? ` Requires ${permissions[item.requires].name.toLowerCase()}.` : ''}</small></span></label>`).join('')}</fieldset>${roleMetadata(flow.meta, state().roles, flow.role, options.advancedGovernance)}`;
  }

  function permissionNames(ids) {
    return ids.length ? Object.keys(permissions).filter(id => ids.includes(id)).map(id => permissions[id].name).join(', ') : 'None';
  }

  function summary(items) {
    return `<dl class="summary">${items.map(([label, value]) => `<div><dt>${label}</dt><dd>${value}</dd></div>`).join('')}</dl>`;
  }

  function assignmentReview() {
    const { action, person, client, grant, role } = flow;
    const before = workspaceGrants().filter(g => g.person === person && g.client === client);
    const after = before.filter(g => g.id !== grant?.id);
    if (action !== 'remove') after.push({ role });
    const roles = state().roles;
    const current = effectivePermissions(roles, before);
    const next = effectivePermissions(roles, after);
    const changes = difference(current, next);
    const team = after.filter(g => g.team);
    const otherDirect = before.filter(g => !g.team && g.id !== grant?.id);
    const candidate = role && { role, person, client, environment, scope: grant?.scope ?? 'client', tool: roleTool(roles[role]), duration: 24 };
    const delegation = options.operatorAccess && candidate && delegationDecision(state(), actor, candidate);
    const blocker = delegation && checkGrant(state(), candidate, actor);
    return `${summary([
      ['Person', name(person, 'person')], ['Client', name(client, 'client')],
      ...(environment ? [['Environment', environments[environment]]] : []),
      ...(delegation ? [['Assignment decision', html(blocker || delegation.reason)], ['Time limit', '24 hours'], ['Data', tiers[accessTier(roles[role])]]] : []),
      ['Direct role', action === 'remove' ? `${name(grant.role, 'role')} will be removed` : grant ? `${name(grant.role, 'role')} → ${name(role, 'role')}` : name(role, 'role')],
      ...(otherDirect.length ? [['Other direct roles', otherDirect.map(g => name(g.role, 'role')).join(', ')]] : []),
      ...(changes.added.length ? [['Gains', permissionNames(changes.added)]] : []),
      ...(changes.removed.length ? [['Loses', permissionNames(changes.removed)]] : []),
      ['Can do after saving', permissionNames(next)],
    ])}${team.length ? `<p class="result-note">Team access continues through ${unique(team.map(g => g.team)).join(', ')}.</p>` : ''}`;
  }

  function definitionReview() {
    const { action, role, roleName, selected } = flow;
    if (action === 'create') {
      return `${summary([['New role', html(roleName)], ['Permissions', permissionNames(selected)]])}<p class="result-note">Submit the role for independent review and staged publication.</p>`;
    }
    const previous = state().roles[role];
    const changes = difference(previous.permissions, selected);
    const { holders, affected } = roleImpact(state(), role, selected, flow.meta.parent);
    const holderCount = unique(holders.map(g => g.person)).length;
    const clientCount = unique(holders.map(g => g.client)).length;
    const affectedPeople = unique(affected.map(g => g.person)).length;
    const affectedClients = unique(affected.map(g => g.client)).length;
    const usage = `This role is used by ${peopleCount(holderCount)} across ${plural(clientCount, 'client')}.`;
    let text = 'This role has no assignments yet.';
    if (affected.length) {
      text = `Effective permissions change for ${peopleCount(affectedPeople)} across ${plural(affectedClients, 'client')}.`;
      if (holderCount !== affectedPeople || clientCount !== affectedClients) text = `${usage} ${text}`;
    } else if (holders.length) text = `${usage} Their effective permissions stay the same after this edit.`;
    const impactRows = affected.map(item => `<li><strong>${name(item.person, 'person')}</strong> · ${name(item.client, 'client')}<small>${[item.added.length && `Gains ${permissionNames(item.added)}`, item.removed.length && `Loses ${permissionNames(item.removed)}`].filter(Boolean).join(' · ')}</small></li>`).join('');
    const changedTools = unique([roleTool(previous), flow.meta.tool].filter(Boolean));
    const affectedWork = Object.values(work).filter(item => changedTools.includes(item.tool));
    return `${summary([
      ['Impact on tools', changedTools.map(id => tools[id]).join(', ')],
      ['Example work queues', String(affectedWork.filter(item => item.queue).length)],
      ...(state().governance.demo ? [
        ['Affected work', affectedWork.filter(item => !item.demo).map(item => html(item.label)).join(', ') || 'No sample work'],
        ['Affected clients', unique(holders.map(item => item.client)).filter(id => clients[id]).map(id => name(id, 'client')).join(', ') || 'No assigned clients'],
      ] : []),
      ['Data exposure', `${previous.data ?? 'none'} → ${flow.meta.data ?? 'none'}`],
      ['Role', previous.name === roleName ? html(roleName) : `${html(previous.name)} → ${html(roleName)}`],
      ...(changes.added.length ? [['Permissions added', permissionNames(changes.added)]] : []),
      ...(changes.removed.length ? [['Permissions removed', permissionNames(changes.removed)]] : []),
      ['Permissions after saving', permissionNames(selected)],
    ])}<div class="impact"><p>${text}</p>${impactRows ? `<ul>${impactRows}</ul>` : ''}</div>`;
  }

  function review() {
    if (flow.action === 'reset') return '<p class="review-intro">Restore the starting data and clear progress for this experience.</p>';
    if (flow.action === 'retire') return `<p class="review-intro">Retire <strong>${name(flow.role, 'role')}</strong> from the shared catalog. It has no assignments.</p>`;
    return ['give', 'change', 'remove'].includes(flow.action) ? assignmentReview() : definitionReview();
  }

  function stepContent(step) {
    if (step === 'review') return review();
    if (step === 'definition') return `${definitionFields()}${permissionChoices()}`;
    if (step === 'identity') return definitionFields();
    if (step === 'permissions') return `${context('Role', html(flow.roleName))}${permissionChoices()}`;
    if (step === 'person') return select(step);
    if (step === 'client') return `${select(step)}${flow.action === 'give' ? '' : `<div id="grant-picker">${grantPicker()}</div>`}`;
    if (step === 'role') {
      if (flow.action === 'change') return `${context('Role to change', name(flow.grant.role, 'role'))}${roleChoices()}`;
      return flow.action === 'give' ? roleChoices() : select('role');
    }
    return [
      flow.personFixed ? context('Person', name(flow.person, 'person')) : select('person'),
      flow.clientFixed ? context('Client', name(flow.client, 'client')) : select('client'),
      flow.roleFixed ? context('Role', `${name(flow.role, 'role')} · ${permissionNames(state().roles[flow.role].permissions)}`) : roleChoices(),
    ].join('');
  }

  function renderDialog() {
    const step = flow.steps[flow.index];
    const reviewing = step === 'review';
    const action = actionNames[flow.action];
    const finalLabel = flow.action === 'reset' ? action : 'Submit for approval';
    const heading = reviewing && flow.index === 0 ? action : stepNames[step] ?? action;
    const dangerous = reviewing && ['remove', 'retire', 'reset'].includes(flow.action);
    dialog.innerHTML = `<form><div class="dialog-top"><div>${flow.steps.length > 1 ? `<p class="eyebrow">${action} · Step ${flow.index + 1} of ${flow.steps.length}</p>` : ''}<h2 id="dialog-title" tabindex="-1">${heading}</h2></div>
      <button type="button" class="close-button" data-dialog="cancel" aria-label="Close">×</button></div>
      <div class="dialog-content">${stepContent(step)}${reviewing && flow.action !== 'reset' ? '<label class="field"><span>Reason for the change</span><input name="reason" maxlength="200" required></label>' : ''}<p class="form-error" id="form-error" role="alert" hidden></p></div>
      <div class="dialog-actions"><button type="button" class="button" data-dialog="${flow.index > 0 ? 'back' : 'cancel'}">${flow.index > 0 ? 'Back' : 'Cancel'}</button>
      <button type="submit" class="button ${dangerous ? 'danger' : 'primary'}">${reviewing ? finalLabel : 'Continue'}</button></div></form>`;
  }

  function readForm(form) {
    const fields = new FormData(form);
    const previousPerson = flow.person;
    for (const key of ['person', 'client', 'role', 'roleName', 'detail']) {
      if (fields.has(key)) flow[key] = fields.get(key).trim();
    }
    if (['change', 'remove'].includes(flow.action) && previousPerson !== flow.person) {
      flow.client = '';
      flow.grant = undefined;
      flow.role = '';
    }
    if (fields.has('grantId')) {
      const selectedGrant = targetGrants().find(g => g.id === fields.get('grantId'));
      if (flow.grant?.id !== selectedGrant?.id) flow.role = '';
      flow.grant = selectedGrant;
    }
    if (form.querySelector('[name="permission"]')) {
      flow.selected = fields.getAll('permission');
      flow.meta = { tool: fields.get('roleTool'), data: fields.get('roleData'), ...(options.advancedGovernance ? { dataClass: fields.get('roleClass') } : {}), parent: fields.get('roleParent'),
        emergency: fields.get('roleEmergency'), crossClient: fields.has('roleCross'),
        scopes: [...fields.keys()].filter(key => key.startsWith('scope-')).map(key => key.slice(6)) };
    }
  }

  function validateStep(step, previousRole) {
    if (step === 'client' && ['change', 'remove'].includes(flow.action)) {
      const grants = targetGrants();
      flow.grant = grants.length === 1 ? grants[0] : grants.find(g => g.id === flow.grant?.id);
      if (!flow.grant) return 'Choose which role to change or remove.';
    }
    const isAssignmentStep = step === 'assignment' || step === 'role' || (step === 'client' && flow.roleFixed);
    if (isAssignmentStep && ['give', 'change'].includes(flow.action)) {
      const duplicate = targetGrants().some(g => g.role === flow.role && g.id !== flow.grant?.id);
      if (duplicate) {
        const next = flow.roleFixed ? 'Choose another person or client.' : 'Choose another role.';
        return `This person already has this role for this client. ${next}`;
      }
    }
    if (step === 'role' && ['edit', 'permission'].includes(flow.action) && (previousRole !== flow.role || !flow.roleName)) loadRoleDraft();
    if (step === 'identity' || step === 'definition') {
      if (!flow.roleName) return 'Enter a role name.';
      const duplicate = Object.entries(state().roles).some(([id, role]) => id !== flow.role && role.name.toLowerCase() === flow.roleName.toLowerCase());
      if (duplicate) return 'A role with that name already exists. Choose a different name.';
    }
    if (step === 'definition' || step === 'permissions') {
      if (!flow.meta.scopes.length) return 'Choose at least one scope.';
      if (flow.meta.crossClient !== flow.meta.scopes.includes('bounded')) return 'Select bounded scope together with the cross-client setting.';
      return permissionError(flow.selected) || validateDefinition(state(), flow.role, { name: flow.roleName, ...flow.meta });
    }
    return '';
  }

  function advance(event) {
    event.preventDefault();
    const step = flow.steps[flow.index];
    if (step === 'review') {
      save(new FormData(event.target).get('reason'));
      return;
    }
    const previousRole = flow.role;
    readForm(event.target);
    const error = validateStep(step, previousRole);
    if (error) {
      const notice = dialog.querySelector('#form-error');
      notice.textContent = error;
      notice.hidden = false;
      return;
    }
    flow.index += 1;
    renderDialog();
    dialog.querySelector('h2').focus();
  }

  function save(reason) {
    if (refreshIfChanged()) return;
    const { action, role, roleName, detail, selected, person, client, grant, meta } = flow;
    const data = state();
    if (action === 'reset') {
      states[view.mode] = starterState();
      ensureGovernance(states[view.mode]);
      lastResult = auditResult = undefined;
      persist();
      history.pushState(null, '', route());
      dialog.close();
      render();
      announce('Example data reset.');
      return;
    }
    let input;
    if (['give', 'change', 'remove'].includes(action)) {
      const error = !['admin', 'edi', 'claims', 'security'].includes(actor) ? 'Switch to a granting role or submit your own access request in Requests.' : '';
      if (error) { showFlowError(error); return; }
      const target = action === 'remove' ? grant.role : role;
      const next = { person, client, role: target, tool: roleTool(data.roles[target]), environment: environment ?? grant?.environment ?? 'production',
        scope: grant?.scope ?? 'client', scopeValue: grant?.scopeValue, clients: grant?.clients, resource: grant?.resource, until: grant?.until };
      if (action === 'give' && options.operatorAccess && delegationDecision(data, actor, next)) next.duration = 24;
      const requestLabel = `${{ give: 'Assign', change: 'Change to', remove: 'Remove' }[action]} ${data.roles[target].name}`;
      input = { kind: action === 'give' ? 'grant' : action, grants: action === 'remove' ? [] : [next], replaces: grant?.id, before: grant, policyTool: roleTool(data.roles[target]),
        label: `${requestLabel} · ${people[person].name} · ${clients[client].name}`, reason };
    } else {
      const target = role || crypto.randomUUID();
      const after = action === 'retire' ? null : { ...(data.roles[role] ?? {}), ...meta, name: roleName, detail, permissions: selected };
      input = { kind: 'definition', target, before: data.roles[role] ?? null, after, label: `${actionNames[action]} · ${roleName || data.roles[role].name}`, reason };
    }
    const result = submitRequest(data, input, actor);
    if (result.error) {
      showFlowError(result.error);
      return;
    }
    persist();
    dialog.close();
    history.pushState(null, '', route('requests', result.request.id));
    render();
    announce(result.request.status === 'applied' ? 'Access assigned.' : 'Change submitted for approval.');
  }

  function showFlowError(message) {
    const notice = dialog.querySelector('#form-error');
    notice.textContent = message;
    notice.hidden = false;
  }

  function announce(message) {
    status.textContent = message;
    status.classList.add('visible');
    clearTimeout(notificationTimer);
    notificationTimer = setTimeout(() => status.classList.remove('visible'), 4500);
  }

  main.addEventListener('click', event => {
    const jump = event.target.closest('[data-jump]');
    if (jump) {
      event.preventDefault();
      const target = document.querySelector(jump.hash);
      target.scrollIntoView({ block: 'start' });
      target.focus({ preventScroll: true });
      return;
    }
    const button = event.target.closest('[data-action]');
    if (button) openFlow(button);
  });

  main.addEventListener('input', event => {
    if (event.target.id !== 'search-input') return;
    const query = event.target.value.trim().toLowerCase();
    const rows = [...document.querySelector('#directory-items').children];
    for (const row of rows) row.hidden = !row.dataset.search.toLowerCase().includes(query);
    const count = rows.filter(row => !row.hidden).length;
    document.querySelector('#search-count').textContent = plural(count, 'result');
    document.querySelector('#search-empty').hidden = count > 0;
  });

  document.querySelector('.skip').addEventListener('click', event => {
    event.preventDefault();
    main.focus();
  });

  dialog.addEventListener('submit', advance);
  dialog.addEventListener('change', event => {
    const { name, value } = event.target;
    const picker = dialog.querySelector('#grant-picker');
    if (name === 'client' && picker && flow.client !== value) {
      flow.client = value;
      flow.grant = undefined;
      flow.role = '';
      picker.innerHTML = grantPicker();
    }
  });
  dialog.addEventListener('click', event => {
    const action = event.target.closest('[data-dialog]')?.dataset.dialog;
    if (action === 'cancel') dialog.close();
    if (action === 'back') {
      readForm(dialog.querySelector('form'));
      flow.index -= 1;
      renderDialog();
      dialog.querySelector('h2').focus();
    }
  });
  dialog.addEventListener('close', () => {
    if (trigger?.isConnected) trigger.focus({ preventScroll: true });
  });

  window.addEventListener('hashchange', () => {
    lastResult = auditResult = undefined;
    if (dialog.open) dialog.close();
    clearTimeout(notificationTimer);
    status.classList.remove('visible');
    status.textContent = '';
    render();
  });

  document.addEventListener('submit', async event => {
    const { govern: action, id } = event.target.dataset;
    if (!action) return;
    event.preventDefault();
    const simulation = options.canSimulateAccess && ['check', 'lookup', 'open'].includes(action);
    const data = Object.fromEntries(new FormData(event.target, event.submitter));
    if (action === 'environment' && options.getEnvironment && Object.hasOwn(environments, data.environment)) {
      environment = data.environment;
      options.onEnvironmentChange?.(environment);
      lastResult = auditResult = undefined;
      if (dialog.open) dialog.close();
      render(false);
      announce(`Environment switched to ${environments[environment]}.`);
      return;
    }
    if (action === 'verification-outcome' && options.setVerificationResult) {
      options.setVerificationResult(data.outcome);
      render(false);
      announce('Verification scenario updated.');
      return;
    }
    if (environment) data.environment = environment;
    if (action === 'lookup') data.hash = await lookupHash(data.lookup);
    if (simulation && (!options.canSimulateAccess(actor) || !event.target.isConnected)) return;
    if (refreshIfChanged()) return;
    if (options.verifyIdentity && ['activate', 'breakglass', 'bootstrap'].includes(action)) {
      if (!await options.verifyIdentity() || !event.target.isConnected || refreshIfChanged()) return;
      data.stepup = 'on';
    }
    const result = handleGovernance(state(), actor, action, id, data, lastResult);
    if (result.error) {
      const previous = event.target.querySelector('.form-error');
      const notice = previous ?? document.createElement('p');
      notice.className = 'form-error';
      notice.setAttribute('role', 'alert');
      notice.textContent = result.error;
      if (!previous) event.target.prepend(notice);
      return;
    }
    if (result.actor) {
      actor = result.actor;
      options.onActorChange?.(actor);
      lastResult = auditResult = undefined;
    }
    if (result.result) lastResult = result.result;
    else if (action !== 'open') lastResult = undefined;
    if (result.auditResult) auditResult = result.auditResult;
    if (action !== 'actor') persist();
    if (result.destination) history.pushState(null, '', route(...result.destination));
    render(false);
    if (result.message) announce(result.message);
  });

  document.addEventListener('change', event => {
    const form = event.target.form;
    if (['actor', 'environment'].includes(form?.dataset.govern)) form.requestSubmit();
    if (event.target.name === 'scope' && form?.dataset.govern) {
      for (const node of form.querySelectorAll('[data-scope-field]')) node.hidden = node.dataset.scopeField !== event.target.value;
    }
  });

  render(false);
}
