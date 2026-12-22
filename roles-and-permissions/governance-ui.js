import { controlNames, phiLookupSystems, reviewerIds, rulesOf, teams } from './demo-controls.js';
import { clients, allGrants, effectivePermissions, permissions } from './model.js';
import {
  actors, peoplePlus, tools, environments, networks, defaultNetwork, scopeTypes, work, templates, roleTool, hours, day, record,
  submitRequest, decideRequest, releaseRole, advanceClock, identityChange, recertify, changeAssignment, completeBootstrap, checkReportReach,
  checkAccess, accessText, logDecision, lookup, replay, breakGlassUsage, proposeDemoControl, queueDemoIdentity, narrowCapability, synchronizeDemoConsumer, bootstrapNominees, queueAssignments, requestEnvironment, requestInEnvironment, grantsInEnvironment, eventsInEnvironment, closeInvestigation, restrictionPreview, submitWorkRequest, updateApprover, workDecision,
} from './governance.js';
import { accessTier, classEditors, classRequestVisible, classRoleVisible, coverageTargets, coveringTeams, maySeeClass, operatorWork, partnerContracts, reviewerAvailable, teamTrends, tiers } from './operator-access.js';

const areas = { policies: 'Policies', identities: 'Identities', work: 'Work queues', releases: 'Publishing & tools', privacy: 'Privacy', audit: 'Audit', controls: 'Enforcement' };
const statuses = { pending: 'Awaiting approval', training: 'Awaiting training', ready: 'Approved for staging', staged: 'Staged', scheduled: 'Scheduled', applied: 'Applied', denied: 'Denied' };
const actorName = id => actors[id]?.name ?? peoplePlus[id]?.name ?? 'System';
const listNames = ids => ids.map(actorName).join(', ');
export const escape = value => String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
const date = ms => ms ? new Intl.DateTimeFormat('en', { dateStyle: 'medium', timeStyle: 'short' }).format(ms) : '—';
const isoLocal = ms => new Date(ms - new Date(ms).getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
const display = catalog => Object.fromEntries(Object.entries(catalog).map(([id, entry]) => [id, entry.name ?? entry.label ?? entry]));
const names = display(peoplePlus);
const clientNames = display(clients);
const toolsText = ids => ids.map(id => tools[id]).join(', ');
const standardTools = Object.fromEntries(Object.entries(tools).filter(([id]) => id !== 'zendesk'));
const visibleTools = g => g.demo?.phiLookup ? tools : standardTools;
const rolesText = (state, ids) => ids.map(id => state.roles[id]?.name ?? id).join(', ');
const identityNames = g => Object.fromEntries(Object.keys(g.identities).map(id => [id, names[id]]));
const privacyOptions = { '': 'Standard', vip: 'VIP', risk: 'High-risk' };
const groupOptions = (g, actor) => ({ ...(g.operator ? { '': 'Standard' } : privacyOptions), ...Object.fromEntries(rulesOf(g, 'group')
  .filter(rule => !rule.parent && (!actor || maySeeClass(rule, actor))).map(rule => [rule.key, rule.label])) });
const badge = (text, className = '') => `<span class="gov-badge ${className}">${escape(text)}</span>`;
const primary = (label, value = '', type = 'submit') => `<button type="${type}" class="button primary"${value ? ` name="decision" value="${escape(value)}"` : ''}>${escape(label)}</button>`;
const form = (action, content, actions, id = '') => `<form data-govern="${action}"${id ? ` data-id="${escape(id)}"` : ''}><div class="gov-fields">${content}</div>${actions ? `<div class="gov-actions">${actions}</div>` : ''}</form>`;
const link = (href, label, prominent = false) => `<a href="${href}" class="${prominent ? 'button primary' : 'text-link'}">${escape(label)}</a>`;
const card = (title, body) => `<section class="panel gov-card"><h2>${escape(title)}</h2>${body}</section>`;
const heading = (title, detail, action = '') => `<header class="page-title"><div><h1>${escape(title)}</h1><p>${escape(detail)}</p></div>${action}</header>`;
let fieldCount = 0;
function field(name, label, markup) {
  const id = `gov-${name}-${++fieldCount}`;
  return `<div class="field"><label for="${id}">${escape(label)}</label>${markup.replace(' name=', ` id="${id}" name=`)}</div>`;
}
const options = (values, selected) => Object.entries(values).map(([value, label]) => `<option value="${escape(value)}"${value === selected ? ' selected' : ''}>${escape(label)}</option>`).join('');
const select = (name, label, values, selected = '', required = true) => field(name, label, `<select name="${name}"${required ? ' required' : ''}>${options(values, selected)}</select>`);
const input = (name, label, value = '', flags = 'required maxlength="200"') => field(name, label, `<input name="${name}" value="${escape(value)}" ${flags}>`);
const checkbox = (name, label, checked = false) => `<label class="gov-check"><input type="checkbox" name="${name}"${checked ? ' checked' : ''}> ${escape(label)}</label>`;
const hidden = (name, value) => `<input type="hidden" name="${name}" value="${escape(value)}">`;
const list = items => `<ul class="gov-list">${items.map(item => `<li>${item}</li>`).join('')}</ul>`;
const details = (title, body) => `<details class="gov-expand"><summary>${escape(title)}</summary>${body}</details>`;
const detailsList = fields => `<dl class="gov-summary">${fields.map(([key, value]) => `<div><dt>${escape(key)}</dt><dd>${escape(value)}</dd></div>`).join('')}</dl>`;
const duration = value => value ? `${value} hours` : 'Standing';
const number = (name, label, value, min, max) => input(name, label, value, `type="number" min="${min}" max="${max}" required`);
const isApprover = actor => ['edi', 'claims', 'privacy'].includes(actor);
const editable = actor => ['admin', 'security'].includes(actor);
const environmentPicker = (active, selected = 'production') => active ? '' : select('environment', 'Environment', environments, selected);
const requestLabels = { grant: 'Access request', bulk: 'Team template', eligibility: 'Standing eligibility', activate: 'Activate eligibility', breakglass: 'Break-glass', bootstrap: 'Bootstrap', capability: 'Service capability' };

function eligibleActivations(state, actor, environment) {
  const person = actors[actor].person;
  return state.governance.eligibility.map((item, index) => ({ ...item, index })).filter(item => (!person || item.person === person)
    && (!environment || (item.environment ?? 'production') === environment));
}

export function availableRequestTypes(state, actor, environment) {
  if (!environment) return requestLabels;
  const g = state.governance;
  const person = actors[actor].person;
  const workforce = person && g.identities[person]?.status === 'active';
  const grantor = ['admin', 'security', 'edi', 'claims'].includes(actor) || rulesOf(g, 'group').some(rule => rule.status !== 'retired' && rule.grantors?.includes(actor));
  const grants = grantsInEnvironment(state, environment);
  const emergency = (actor === 'admin' || workforce) && grants.some(grant =>
    (!person || grant.person === person) && state.roles[grant.role]?.emergency === 'Invoke');
  const bootstrap = !g.bootstrap[environment] && bootstrapNominees(g, environment).includes(actor)
    && !grants.some(grant => grant.role === 'fresh-admin');
  return {
    ...(workforce || grantor ? { grant: 'Request access' } : {}),
    ...(workforce && eligibleActivations(state, actor, environment).length ? { activate: 'Activate temporary access' } : {}),
    ...(editable(actor) ? { bulk: requestLabels.bulk, eligibility: requestLabels.eligibility, capability: requestLabels.capability } : {}),
    ...(emergency ? { breakglass: 'Emergency access' } : {}),
    ...(bootstrap ? { bootstrap: requestLabels.bootstrap } : {}),
  };
}

export function actorBar(actor, g, environment) {
  return `<section class="gov-toolbar" aria-label="Prototype controls">${form('actor', select('actor', 'Act as', Object.fromEntries(Object.entries(actors).filter(([, entry]) => !entry.operator || g.operator).map(([id, entry]) => [id, `${entry.name} · ${entry.duty}`])), actor), '')}
    ${environment ? form('environment', select('environment', 'Demo environment', environments, environment), '') : ''}
    <div><strong>Demo time</strong> <time datetime="${new Date(g.now).toISOString()}">${date(g.now)}</time></div>${form('clock', '', '<button type="submit" name="decision" value="10m" class="button">+10 min</button><button type="submit" name="decision" value="1d" class="button">+1 day</button><button type="submit" name="decision" value="30d" class="button">+30 days</button>')}</section>`;
}

export function roleMetadata(config, roles, current, advanced) {
  return details('Scope, data, and emergency access', `<div class="gov-fields">${select('roleTool', 'Tool', advanced ? tools : standardTools, config.tool ?? 'plans')}
    ${select('roleData', 'Default data access', { none: 'Configuration or de-identified', masked: 'Masked member data', identified: 'Identified member data' }, config.data ?? 'none')}
    ${advanced ? select('roleClass', 'Data classification', tiers, accessTier(config)) : ''}
    ${select('roleParent', 'Specializes', { '': 'No parent', ...display(Object.fromEntries(Object.entries(roles).filter(([id]) => id !== current))) }, config.parent ?? '', false)}
    ${select('roleEmergency', 'Break-glass authority', { None: 'May not invoke', Invoke: 'May invoke', Assigned: 'By assignment', Reviews: 'Reviews only' }, config.emergency ?? 'None')}
    <fieldset class="gov-options"><legend>Assignable scopes</legend>${Object.entries(scopeTypes).map(([id, label]) => checkbox(`scope-${id}`, label, (config.scopes ?? ['client', 'tool']).includes(id))).join('')}</fieldset>
    ${checkbox('roleCross', 'Bounded cross-client role', config.crossClient)}</div>`);
}

export function roleMetadataSummary(role, id, advanced) {
  return detailsList([
    ['Role identifier', role.code || id], ['Catalog version', `v${role.version ?? 1}${role.signed ? ' · Demo signature verified' : ''}`],
    ['Tool', tools[roleTool(role)]], ['Data exposure', ['status', 'plan', 'diagnostic'].includes(role.dataClass) ? tiers[role.dataClass] : { none: 'Configuration or de-identified', masked: 'Masked', identified: 'Identified member data' }[role.data ?? 'none']],
    ...(advanced ? [['Data classification', tiers[accessTier(role)]],
      ['Default scope', scopeTypes[(role.scopes ?? ['client'])[0]]]] : []),
    ['Assignable scopes', (role.scopes ?? ['client', 'tool']).map(id => scopeTypes[id]).join(', ')], ['Break-glass authority', role.emergency ?? 'May not invoke'],
  ]);
}

function requestForm(state, actor, kind, activeEnvironment) {
  const g = state.governance;
  const person = actors[actor].person;
  const known = identityNames(g);
  const groupRules = rulesOf(g, 'group');
  const roleEntries = Object.entries(state.roles).filter(([id, role]) => id !== 'fresh-admin' && !role.permissions.includes('feed-write') && !role.operatorFlow
    && !groupRules.some(rule => rule.role === id && (!maySeeClass(rule, actor) || rule.status === 'retired'))
    && (!g.operator || actor !== 'privacy' || groupRules.some(rule => rule.role === id && rule.grantors?.includes(actor))));
  const roleName = display(Object.fromEntries(roleEntries));
  const scopedFields = `
    ${select('client', 'Client', clientNames, 'redwood')}
    ${select('scope', 'Scope type', Object.fromEntries(Object.entries(scopeTypes).filter(([id]) => g.operator || id !== 'client-assignment')), 'client')}
    <div data-scope-field="network" hidden>${select('network', 'Network', { '': 'Use the client’s default network', ...display(networks) }, '', false)}</div>
    <div data-scope-field="team" hidden>${select('team', 'Team', { '': 'Use the recipient’s team', Operations: 'Operations', 'Benefits Support': 'Benefits Support' }, '', false)}</div>
    <div data-scope-field="sample" hidden>${select('resource', 'Examination sample', { '': 'Select a sample', ...display(Object.fromEntries(Object.entries(work).filter(([, item]) => item.sample))) }, '', false)}</div>
    <fieldset class="gov-options" data-scope-field="bounded" hidden><legend>Clients for bounded access</legend>${Object.entries(clientNames).map(([id, label]) => checkbox(`client-${id}`, label)).join('')}</fieldset>`;
  const why = input('reason', 'Reason and business need');
  const environment = environmentPicker(activeEnvironment, kind === 'bootstrap' ? 'staging' : 'production');
  const stepup = activeEnvironment ? '' : checkbox('stepup', 'Complete demo step-up authentication');
  if (kind === 'bulk') return form(kind, `${select('template', 'Team template', display(templates))}${environment}${why}`, primary('Submit template for approval'));
  if (kind === 'capability') return form(kind, `${select('person', 'Service or agent', { intake: names.intake, agent: names.agent })}${select('resource', 'Resource', { 'INTAKE-01': 'Intake staging record' })}${select('action', 'Action', { edit: 'Write intake record' })}${environment}${number('minutes', 'Capability lifetime (minutes)', 10, 1, 30)}${why}`, primary('Request scoped capability'));
  if (kind === 'bootstrap') return form(kind, `${environment}${number('duration', 'Recovery window (hours)', 1, 1, 2)}${stepup}${why}`, primary('Request bootstrap activation'));
  if (kind === 'activate') {
    const items = eligibleActivations(state, actor, activeEnvironment);
    return items.length ? form(kind, `${select('eligibility', 'Dormant eligibility', Object.fromEntries(items.map(item => [item.index, `${names[item.person]} · ${state.roles[item.role]?.name ?? item.role} · ${clientNames[item.client]} · up to ${duration(item.maxHours)}`])))}${environment}${number('duration', 'Hours of access', 4, 1, Math.max(24, ...items.map(item => item.maxHours)))}${stepup}${why}`, primary('Request activation')) : '<p class="empty">There is no eligible access to activate.</p>';
  }
  if (kind === 'breakglass') return form(kind, `${select('person', 'Person invoking access', person ? { [person]: names[person] } : known)}${select('resource', 'Exact work item', display(Object.fromEntries(Object.entries(work).filter(([, item]) => item.data !== 'none' && !item.source && (!item.operator || g.operator)))))}${environment}${stepup}${why}`, primary('Invoke one-hour exception'));
  return form(kind, `${select('person', 'Person', person ? { [person]: names[person] } : known)}${select('role', 'Role', roleName, 'edi-analyst')}${environment}${scopedFields}
    ${kind === 'eligibility' ? number('duration', 'Maximum hours per activation', 8, 1, g.operator ? 336 : 24) : `${input('start', 'Start (optional)', '', 'type="datetime-local"')}${number('duration', 'Hours of access (0 for standing)', 24, 0, 2160)}`}${why}`, primary(kind === 'eligibility' ? 'Request eligibility' : 'Submit access request'));
}

export function requestsScreen(state, actor, route, id, environment) {
  const g = state.governance;
  const kinds = availableRequestTypes(state, actor, environment);
  const request = g.requests.find(r => r.id === id);
  if (request && !classRequestVisible(g, request, actor)) return heading('Access request unavailable', 'You cannot view this request.');
  if (request && !requestInEnvironment(request, environment)) return `${heading('Access requests', 'This request belongs to another environment.')}${link(route('requests'), 'Back to review inbox')}`;
  if (request && (!actors[actor].person || request.requester === actor)) return requestDetail(state, actor, route, request, environment);
  const selected = Object.hasOwn(kinds, id) ? id : Object.keys(kinds)[0];
  const visible = g.requests.filter(req => classRequestVisible(g, req, actor) && requestInEnvironment(req, environment) && (!actors[actor].person || req.requester === actor));
  if (request && actors[actor].person && request.requester !== actor) return heading('Access requests', 'You can view your own requests.');
  const cards = visible.length ? list(visible.map(req => `<div><a href="${route('requests', req.id)}">${escape(req.label)}</a><small>${escape(actorName(req.requester))} · ${date(req.submitted)}</small></div>${badge(statuses[req.status] ?? req.status, req.status)}`)) : '<p class="empty">Submitted changes appear here.</p>';
  return `${heading('Access requests', 'Request access, review assignments, or approve a role change.')}
    <div class="gov-columns"><div>${card('Review inbox', cards)}</div>${selected ? `<div>${card('New request', `<nav class="gov-subnav" aria-label="Request type">${Object.entries(kinds).map(([key, label]) => `<a href="${route('requests', key)}"${selected === key ? ' aria-current="page"' : ''}>${escape(label)}</a>`).join('')}</nav>${environment ? detailsList([['Environment', environments[environment]]]) : ''}${requestForm(state, actor, selected, environment)}`)}</div>` : ''}</div>`;
}

function requestDetail(state, actor, route, req, environment) {
  const g = state.governance;
  const eligible = req.status === 'pending' && req.reviewers.includes(actor) && actor !== req.requester && !req.ballots.some(item => item.actor === actor);
  const publish = req.kind === 'definition' && ['ready', 'staged'].includes(req.status) && req.reviewers.includes(actor) && actor !== req.requester;
  const requester = g.operator?.approvers[req.requester] ?? g.identities[actors[req.requester]?.person];
  const roster = g.operator?.coverage[req.coverage];
  const preview = req.after?.kind === 'restriction' && restrictionPreview(state, req.after);
  const grants = (req.grants ?? []).map(grant => `${names[grant.person]} · ${state.roles[grant.role]?.name ?? grant.role} · ${scopeTypes[grant.scope]} ${grant.scope === 'bounded' ? (grant.clients ?? []).map(id => clientNames[id]).join(', ') : clientNames[grant.client] ?? ''} · ${environments[grant.environment]} · ${grant.until ? `Ends ${date(grant.until)}` : duration(grant.duration)}`);
  const review = req.reviewers.map(id => {
    const ballot = req.ballots.find(item => item.actor === id);
    return `<span>${escape(actorName(id))} · ${escape(actors[id].duty)}</span>${badge(ballot?.decision ?? 'Pending')}${ballot?.note ? `<small>${escape(ballot.note)}</small>` : ''}`;
  });
  return `<a class="back-link" href="${route('requests')}">← Review inbox</a>${heading(req.label, `Requested by ${actorName(req.requester)} · ${date(req.submitted)}`)}
    ${card('Request details', `${badge(statuses[req.status] ?? req.status, req.status)}${detailsList([
      ['Reason', req.reason], ['Approval path', req.automatic ?? (req.reviewers.length ? listNames(req.reviewers) : 'Training policy')],
      ...(g.operator ? [['Requester role', actors[req.requester]?.duty ?? 'System'], ['Requester team', requester?.team ?? 'Access administration']] : []),
      ...(roster ? [['Access owner', roster.owner ? actorName(roster.owner) : 'Owner needed']] : []),
      ...(environment && requestEnvironment(req) ? [['Environment', environments[requestEnvironment(req)]]] : []),
      ...(req.applied ? [['Applied', date(req.applied)]] : []), ...(req.publishAt ? [['Publish after', date(req.publishAt)]] : []),
      ...(req.attestation ? [['Attestation', req.attestation]] : []),
      ...(req.assignmentEvidence ? [['Assignment record', 'Recorded by Neo’s assignment service']] : []),
    ])}${grants.length ? list(grants.map(escape)) : ''}${g.operator ? (req.grants ?? []).map(grant => detailsList([['What it allows', state.roles[grant.role]?.detail ?? 'Catalog role'], ['Data and sensitivity', tiers[accessTier(state.roles[grant.role])]], ...(grant.task ? [['Investigation', g.operator.tasks[grant.task]?.ticket]] : [])])).join('') : ''}
    ${req.contextWork && req.requester === actor ? link(route('work', req.contextWork), 'Return to original work') : ''}
    ${preview ? detailsList([['Impact preview', `${preview.records} work items in scope · ${preview.workers} active workforce identities match the restriction criterion`], ['Rule version', req.after.version], ['State after approval', req.after.status]]) : ''}
    ${req.before || req.after || req.assignmentEvidence ? details('Before and after', `<div class="gov-diff"><div><strong>Before</strong><pre>${escape(JSON.stringify(req.before ?? null, null, 2))}</pre></div><div><strong>After</strong><pre>${escape(JSON.stringify(req.after ?? req.grants ?? null, null, 2))}</pre></div></div>`) : ''}`)}
    ${review.length ? card('Approval ballots', list(review)) : ''}
    ${eligible ? card('Cast a ballot', reviewerAvailable(g, actor)
      ? `<p>Decline access if it does not match the person’s work.</p>${form('decide', input('note', 'Decision note (required for a denial)', '', 'maxlength="200"'), `<button type="submit" name="decision" value="deny" class="button">Deny</button>${primary('Approve', 'approve')}`, req.id)}`
      : '<p>Complete approver training before reviewing this request.</p>') : ''}
    ${publish ? card('Publish a role version', form('release', req.status === 'staged' ? input('start', 'Schedule publication (optional)', '', 'type="datetime-local"') : '', primary(req.status === 'ready' ? 'Stage approved version' : 'Publish staged version', req.status === 'ready' ? 'stage' : 'publish'), req.id)) : ''}
    ${req.kind === 'breakglass' && req.status === 'applied' ? card('Independent emergency review', req.reviewed ? detailsList([['Reviewed by', actorName(req.reviewed.actor)], ['Review finding', req.reviewed.note]]) : actor === 'privacy' && req.requester !== actor ? form('emergency-review', input('reason', 'Review finding'), primary('Record review'), req.id) : '<p>Waiting for an independent Privacy review.</p>') : ''}
    ${g.events.some(event => event.request === req.id && event.type === 'Alert') ? card('Review alerts', list(g.events.filter(event => event.request === req.id && event.type === 'Alert').map(event => escape(event.message)))) : ''}`;
}

function decisionPanel(result) {
  if (!result) return '';
  return `<section class="panel gov-card gov-result" aria-live="polite"><h2>${escape(result.outcome)}</h2><p>${escape(accessText(result))}</p>
    ${result.outcome === 'Deny' ? '' : detailsList([...(result.lookup ? [['Record shown', result.outcome === 'Mask' ? 'Anonymized synthetic record' : result.input.id]] : []), ['Fields returned', result.fields.join(', ')], ['Role versions', result.versions.join(', ') || 'Scoped capability'], ['Client derived from work', clientNames[result.client]]])}</section>`;
}

function toolAccessFields(lookupMode, simulation, lookupTool, environment) {
  const subjects = Object.fromEntries(Object.entries(names).filter(([id]) => simulation?.advanced || !['provider', 'newOperator', 'bootstrapIdentityNominee'].includes(id)));
  return `${lookupMode && simulation?.advanced ? select('lookupTool', 'Lookup system', phiLookupSystems, lookupTool) : ''}
    ${select('person', 'Subject', subjects, lookupMode ? 'sam' : 'nora')}
    ${select('token', 'Token audience', { workforce: 'Workforce', partner: 'Client or broker', member: 'Member', service: 'Service or agent', ...(simulation?.advanced ? { provider: 'Treating provider' } : {}) }, 'workforce')}
    ${lookupMode ? input('lookup', 'Exact synthetic member ID', '', 'required maxlength="24" autocomplete="off"') : select('resource', 'Work item', display(Object.fromEntries(Object.entries(work).filter(([, item]) => item.type !== 'member' && (!item.demo || simulation?.advanced) && (!item.operator || environment)))), 'CLM-101')}
    ${lookupMode ? '' : select('action', 'Action', { read: 'Read', edit: 'Edit', pay: 'Release payment' }, 'read')}
    ${environmentPicker(environment)}
    ${select('purpose', 'Purpose of use', { operations: 'Assigned operations', review: 'Authorized review', support: 'Member support' })}
    ${lookupMode ? '' : select('surface', 'Request surface', { Navigation: 'Navigation', API: 'API', Data: 'Data row' }, 'API')}
    ${checkbox('mfa', 'Demo session has completed MFA', true)}${checkbox('login', 'Refresh demo SSO session', true)}${checkbox('suspicious', 'Simulate an unusual sign-in location')}${simulation?.advanced ? checkbox('compromised', 'Simulate a compromised credential alert') : ''}`;
}

export function accessScreen(route, result, id, simulation, environment) {
  const back = simulation ? `<a class="back-link" href="${environment ? route('scenarios') : route('governance', 'controls')}">← ${environment ? 'Test scenarios' : 'Enforcement'}</a>` : '';
  if (simulation && !simulation.allowed) return `${back}${heading('Access simulation', 'Switch to the Security official in the account menu to run simulated access checks.')}`;
  const requestedTool = id?.startsWith('lookup-') ? id.slice(7) : '';
  const isLookup = id === 'lookup' || (simulation?.advanced && Object.hasOwn(phiLookupSystems, requestedTool));
  const lookupTool = result?.input?.lookupTool ?? (requestedTool || 'falcor');
  const title = simulation ? 'Access simulation' : 'Check access';
  const description = simulation ? 'Test how policy responds to sample records and sign-in conditions.' : 'Run an access decision using a synthetic work item or an exact member lookup.';
  return `${back}${heading(title, description)}
    <nav class="gov-subnav" aria-label="Access check"><a href="${route('check')}"${!isLookup ? ' aria-current="page"' : ''}>Work item</a><a href="${route('check', 'lookup')}"${isLookup ? ' aria-current="page"' : ''}>Member lookup</a></nav>
    ${card(isLookup ? `${phiLookupSystems[lookupTool]} member lookup` : 'Work item decision', `${isLookup ? '<p>Try Sam Rivera with DEMO-101, DEMO-102, or DEMO-103.</p>' : '<p>The work item supplies its client. Try Nora and CLM-101 for an assigned claim.</p>'}
      ${form(isLookup ? 'lookup' : 'check', toolAccessFields(isLookup, simulation, lookupTool, environment), primary(isLookup ? 'Submit member lookup' : 'Evaluate access'))}`)}
    ${decisionPanel(result)}
    ${result && result.outcome !== 'Deny' && result.input?.surface !== 'Navigation' ? card('Record activity', form('open', `${number('minutes', 'Simulated viewing time (minutes)', 2, 1, 30)}${result.input.action === 'edit' && !isLookup ? input('change', 'Synthetic replacement status', 'Reviewed') : ''}`, primary(result.input.action === 'pay' ? 'Release synthetic payment' : result.input.action === 'edit' && !isLookup ? 'Save synthetic edit' : 'Open record and log view'))) : ''}`;
}

export function operatorWorkScreen(state, actor, route, id, environment, opened) {
  const g = state.governance;
  if (!g.operator) return heading('My work', 'No work is available.');
  const person = actors[actor].person;
  const summary = teamTrends(state, actor, environment);
  const ownRequests = g.requests.filter(request => request.contextWork && request.requester === actor && requestInEnvironment(request, environment));
  const assigned = Object.entries(g.operator.tasks).filter(([, task]) => task.person === person);
  const clientWork = person === 'sam' ? ['STATUS-101', 'COVER-101'] : [];
  const notifications = ownRequests.filter(request => ['applied', 'denied'].includes(request.status));
  if (!id) return `${heading('My work', 'Open assigned work and follow access requests.')}
    ${clientWork.length ? card('Client work', list(clientWork.map(key => link(route('work', key), operatorWork[key].label)))) : ''}
    ${assigned.length ? card('Investigations', list(assigned.map(([key, item]) => `${link(route('work', key), item.ticket)} · ${escape(operatorWork[key].label)} · ${escape(item.status)}`))) : ''}
    ${summary ? card('Team client trends', list(summary.trends.map(trend => `<div><strong>${escape(trend.label)}</strong><small>${trend.count} affected clients · ${escape(trend.clients.map(client => clientNames[client]).join(', '))}</small></div>`))) : ''}
    ${card('Access notifications', notifications.length ? list(notifications.map(request => `<div><strong>${escape(request.label)}</strong><small>${request.status === 'applied' ? 'Approved' : 'Declined'}</small></div>${link(route('requests', request.id), 'View request')}${request.status === 'applied' ? link(route('work', request.contextWork), 'Resume work') : ''}`)) : '<p>No access updates.</p>')}`;
  const row = operatorWork[id];
  const task = g.operator.tasks[id];
  const { result } = workDecision(state, actor, id, environment);
  const back = link(route('work'), 'Back to my work');
  if (!row || result.hardDenied || result.restricted || (task && task.person !== person) || (!person)) {
    return `${heading('Work unavailable', 'You are not authorized to view this record.')}${back}`;
  }
  const applied = ownRequests.find(request => request.contextWork === id && request.status === 'pending');
  const canRequest = result.missingGrant && (id === 'STATUS-101' || task?.status === 'Open');
  return `${back}${heading(row.label, task ? `${task.ticket} · ${task.status}` : clientNames[row.client])}
    ${result.outcome !== 'Deny' ? card('Record view', opened?.operatorOpened === id
      ? list(result.outcome === 'Mask' ? result.fields.map(escape) : row.fields.map(escape))
      : form('work-open', '', primary('Open record'), id)) : card('Access required', `<p>${escape(task?.status === 'Closed' ? 'This investigation is closed.' : canRequest ? `You need ${tiers[row.dataClass].toLowerCase()} access for this work.` : accessText(result))}</p>
      ${applied ? link(route('requests', applied.id), 'View pending request') : canRequest ? form('work-request', `${detailsList([['Role', state.roles[task ? 'claim-diagnostics' : 'claim-status'].name], ['Scope', clientNames[row.client]], ['Data', tiers[row.dataClass]], ...(!task ? [['Access window', '8 hours']] : [])])}
        ${task ? input('end', 'Access ends', isoLocal(g.now + 5 * day), `type="datetime-local" min="${isoLocal(g.now + 60_000)}" max="${isoLocal(g.now + 5 * day)}" required`) : ''}${input('reason', 'Reason for access')}`, primary('Request access'), id) : ''}`)}
    ${task?.status === 'Open' ? card('Investigation status', form('work-close', '', primary('Close investigation'), id)) : ''}`;
}

function policies(state, actor, route, toolId) {
  const available = visibleTools(state.governance);
  const selected = Object.hasOwn(available, toolId) ? toolId : 'edi';
  const policy = state.governance.policies[selected];
  return `${heading('Tool policies', 'Review how each tool grants access, tracks training, and handles expiry.')}
    <nav class="gov-subnav" aria-label="Tools">${Object.entries(available).map(([id, label]) => `<a href="${route('governance', `policies-${id}`)}"${selected === id ? ' aria-current="page"' : ''}>${escape(label)}</a>`).join('')}</nav>
    ${card(tools[selected], editable(actor) ? form('policy', `${select('mode', 'Access tier', { manual: 'Manual approvals', training: 'By training', closed: 'No access', ...(state.governance.demo ? { automatic: 'Automatic for low-sensitivity read access' } : {}) }, policy.mode)}
      ${select('reviewers', 'Approval roles', { 'edi,privacy': 'EDI lead and Privacy reviewer', 'claims,privacy': 'Claims lead and Privacy reviewer', 'edi,claims,privacy': 'EDI lead, Claims lead and Privacy reviewer', ...(state.governance.demo ? { custom: 'Custom reviewer pool' } : {}) }, policy.reviewerCount ? 'custom' : policy.reviewers.join(','))}
      ${state.governance.demo ? `<fieldset class="gov-options"><legend>Custom reviewer pool</legend>${reviewerIds.map(id => checkbox(`reviewer-${id}`, actors[id].duty, policy.reviewers.includes(id))).join('')}</fieldset>
      ${number('reviewerCount', 'Custom approvals required', policy.reviewerCount ?? policy.reviewers.length, 1, 4)}
      ${select('dataClass', 'Tool data classification', { none: 'Configuration or de-identified', pii: 'Personal information', phi: 'Protected health information' }, policy.dataClass ?? (['falcor', 'claims', 'insights'].includes(selected) ? 'phi' : 'none'))}
      ${select('defaultScope', 'Default tool scope', scopeTypes, policy.defaultScope ?? 'client')}
      ${selected === 'platform' ? checkbox('defaultForTools', 'Use this policy as the platform default', policy.defaultForTools) : ''}` : ''}
      ${select('training', 'Required training', { '': 'None', edi: 'EDI', falcor: 'Falcor' }, policy.training, false)}
      ${number('maxHours', 'Maximum grant duration (hours)', policy.maxHours, 1, 2160)}${checkbox('allowStanding', 'Allow standing assignments', policy.allowStanding)}${number('reviewDays', 'Review interval (days)', policy.reviewDays, 1, 365)}
      ${number('capHours', 'Cumulative activation maximum (hours)', policy.capHours, 1, 168)}${number('windowDays', 'Activation window (days)', policy.windowDays, 1, 90)}
      ${number('lookupLimit', 'Lookups per 10 minutes', policy.lookupLimit, 1, 50)}${number('staleMinutes', 'Deny after this refresh age (minutes)', policy.staleMinutes, 1, 60)}
      ${number('grantMinutes', 'Grant propagation (minutes)', policy.grantMinutes, 0, 60)}${number('revokeMinutes', 'Revocation propagation (minutes)', policy.revokeMinutes, 0, 60)}${input('reason', 'Reason for policy change')}`, primary('Submit policy change'), selected) : detailsList(Object.entries(policy).map(([key, value]) => [key, Array.isArray(value) ? listNames(value) : String(value)])))}`;
}

function identityEventForm(g) {
  return form('identity', `${select('person', 'Identity', identityNames(g))}${select('operation', 'Event', { join: 'Join or reactivate', move: 'Move teams', leave: 'Terminate and end sessions', train: 'Complete training', lapse: 'Training lapsed', rotate: 'Rotate service credential' })}${select('team', 'New team (for a move)', { Operations: 'Operations', 'Benefits Support': 'Benefits Support', Claims: 'Claims' })}${select('training', 'Training (for training events)', { edi: 'EDI', falcor: 'Falcor' })}`, primary('Apply identity event'));
}

function identities(state, actor, environment) {
  const g = state.governance;
  const rows = Object.entries(g.identities).map(([id, item]) => `<strong>${escape(names[id])}</strong><small>${escape(item.audience)} · ${escape(item.team)} · ${escape(item.status)} · ${escape(g.sessions[id] ?? 'No active session')}${item.owner ? ` · Owner ${escape(item.owner)} · Rotate by ${date(item.rotates)}` : ''}</small>`);
  const reviewable = state.grants.filter(grant => grant.reviewAt && (!grant.until || grant.until > g.now)
    && (!environment || (grant.environment ?? 'production') === environment));
  return `${heading('Identity and recertification', 'Review identity events, training status, and access that needs an owner’s attestation.')}
    <div class="gov-columns">${card('Identities', list(rows))}
    <div>${!environment && ['identity', 'security'].includes(actor) ? card('Record an identity event', identityEventForm(g)) : ''}
    ${card('Recertification', reviewable.length && isApprover(actor) ? form('recertify', `${select('grant', 'Assignment', Object.fromEntries(reviewable.map(grant => [grant.id, `${names[grant.person]} · ${state.roles[grant.role]?.name ?? grant.role} · review by ${date(grant.reviewAt)}`])))}${input('reason', 'Review reason')}`, `<button type="submit" class="button" name="decision" value="revoke">Request revocation</button>${primary('Attest access', 'keep')}`) : reviewable.length ? list(reviewable.map(g => `${escape(names[g.person])} · Review by ${date(g.reviewAt)}`)) : '<p>No newly governed assignments are due for review.</p>')}
    ${editable(actor) ? card('Propose a relationship change', form('relationship', `${select('person', 'External identity', { broker: names.broker, caregiver: names.caregiver, member: names.member, ...(g.demo ? { provider: names.provider } : {}) })}${select('target', 'Relationship to record', { ...clientNames, 'DEMO-101': 'Synthetic member DEMO-101', 'DEMO-102': 'Synthetic member DEMO-102', 'DEMO-103': 'Synthetic member DEMO-103' })}${select('operation', 'Change', { add: 'Add relationship', remove: 'Remove relationship' })}${input('reason', 'Relationship and consent justification')}`, primary('Submit for approval'))) : ''}
    ${card('Standing eligibility', list(g.eligibility.filter(item => !environment || !item.environment || item.environment === environment).map(item => `${escape(names[item.person])} · ${escape(state.roles[item.role]?.name ?? item.role)} · ${escape(clientNames[item.client])} · ${duration(item.maxHours)} maximum`)))}</div></div>`;
}

function workQueues(state, actor, route, simulation, environment) {
  return `${heading('Work queues', 'Access to assigned records follows the work item and its current owner.', simulation ? '' : link(route('check'), 'Check a work item', true))}
    ${card('Claims and EDI assignments', list(Object.entries(queueAssignments(state.governance, environment)).map(([id, person]) => `<div><strong>${escape(work[id].label)}</strong><small>${escape(clientNames[work[id].client])} · ${escape(peoplePlus[person]?.name ?? 'Unassigned')}</small></div>${work[id].sample ? badge('Examination sample') : ''}`)))}
    ${['claims', 'edi'].includes(actor) ? card('Reassign or complete work', form('work', `${select('resource', 'Work item', display(Object.fromEntries(Object.entries(work).filter(([, item]) => item.queue && item.tool === actor))))}${select('person', 'Assign to', { '': 'Unassign or complete', ...names }, '', false)}${environmentPicker(environment)}${input('reason', 'Reason')}`, primary('Save queue assignment'))) : ''}`;
}

function consumerScenario(state) {
  return form('consumer', `${select('tool', 'Tool', visibleTools(state.governance))}${select('mode', 'Scenario', { paused: 'Pause refresh', drift: 'Report a drift mismatch', current: 'Reconcile and resume' })}`, primary('Apply simulation'));
}

function releases(state, actor, route, environment) {
  const g = state.governance;
  const rows = Object.entries(g.consumers).map(([id, item]) => `<div><strong>${escape(tools[id])}</strong><small>${escape(item.pattern)} · ${escape(item.change ?? 'Initial policy')} · checked ${date(item.applied)}${item.due ? ` · due ${date(item.due)}` : ''}</small></div>${badge(item.state)}`);
  const versions = Object.entries(g.versions).filter(([, roleVersions]) => roleVersions.length > 1).flatMap(([id, roleVersions]) => roleVersions.slice(0, -1).filter(item => !item.retired).map(item => [`${id}|${item.version}`, `${item.name} · v${item.version}`]));
  return `${heading('Publishing and downstream tools', 'Track signed role versions, staged releases, downstream refresh, and drift.')}
    ${card('Consumer status', `${list(rows)}${editable(actor) ? environment ? form('consumer', `${select('tool', 'Tool to reconcile', visibleTools(g))}${hidden('mode', 'current')}`, primary('Reconcile tool')) : consumerScenario(state) : ''}`)}
    ${g.demo ? card('Reconciliation and delivery', `<p>Next scheduled comparison ${date(g.demo.reconciliationAt)}.</p>${Object.entries(g.consumers).map(([tool, consumer]) => details(tools[tool],
      detailsList([['Expected revision', consumer.expected], ['Observed revision', consumer.observed], ['Last comparison', date(consumer.lastReconciled)]])
      + list((consumer.deliveries ?? []).map(item => `${escape(item.type)} · ${escape(item.change)} · Revision ${item.revision} · ${date(item.at)}`)))).join('')}`) : ''}
    ${card('Role versions', g.releases.length ? list(g.releases.map(item => `<a href="${route('requests', item.request)}">${escape(state.roles[item.role]?.name ?? item.role)} · v${item.version}</a><small>${date(item.at)}${item.elapsed === undefined ? '' : ` · ${item.restoreFrom ? 'Rollback' : 'Release'} took ${Math.round(item.elapsed / 60_000)} minutes after staging`}</small>`)) : '<p>Approved role proposals appear after staged publication.</p>')}
    ${versions.length && editable(actor) ? card('Propose rollback', form('rollback', `${select('version', 'Restore this version as a new proposal', Object.fromEntries(versions))}${input('reason', 'Reason for rollback')}`, primary('Submit rollback for approval'))) : ''}`;
}

function privacy(state, actor, route, environment) {
  const g = state.governance;
  const grants = grantsInEnvironment(state, environment);
  return `${heading('Sensitive-member controls', 'Review member classifications, approved groups, and lookup alerts.', environment ? '' : link(route('check', 'lookup'), 'Try member lookup', true))}
    ${card('Classifications', list(Object.entries(work).filter(([id, item]) => item.type === 'member' && (!item.operator || g.operator)
      && (!g.operator || Object.hasOwn(groupOptions(g, actor), g.privacy[id] ?? item.privacy ?? ''))).map(([id, item]) => `<strong>${escape(id)}</strong><small>${escape(clientNames[item.client])}</small>${badge(groupOptions(g, actor)[g.privacy[id] ?? item.privacy ?? ''])}`)))}
    ${card('Approved access groups', list(['vip-reviewer', 'risk-reviewer'].map(role => `${escape(state.roles[role]?.name ?? role)} · ${new Set(grants.filter(grant => grant.role === role).map(grant => grant.person)).size} active holders`)))}
    ${editable(actor) || (g.operator && classEditors.includes(actor)) ? card('Propose a classification change', form('privacy', `${select('resource', 'Synthetic member', Object.fromEntries(Object.keys(work).filter(id => work[id].type === 'member' && (!work[id].operator || g.operator)
      && Object.hasOwn(groupOptions(g, actor), g.privacy[id] ?? work[id].privacy ?? '')).map(id => [id, id])))}${select('classification', 'Classification', groupOptions(g, actor), '', false)}${input('reason', 'Reason for reclassification')}`, primary('Submit for approval'))) : ''}
    ${isApprover(actor) ? card('Privacy alerts', list(eventsInEnvironment(state, environment).filter(item => item.type === 'Alert').map(item => `${date(item.at)} · ${escape(item.message)}`))) : ''}`;
}

function reachForm(g) {
  return form('reach', select('person', 'Reporting subject', identityNames(g))
    + (g.demo ? select('tool', 'Tool for the reach check', tools, 'reporting') : ''), primary('Run and log report reach'));
}

function audit(state, actor, route, result, environment) {
  if (!['privacy', 'security'].includes(actor)) return heading('Audit', 'Switch to the Privacy reviewer or Security official to inspect access evidence.');
  const g = state.governance;
  const events = eventsInEnvironment(state, environment, actor);
  const grants = grantsInEnvironment(state, environment).filter(grant => classRoleVisible(g, grant.role, actor));
  const filtered = events.filter(event => (!result?.filters?.person || [event.subject, event.actor].includes(result.filters.person))
    && (!result?.filters?.tool || event.tool === result.filters.tool)
    && (!result?.filters?.event || event.type === result.filters.event));
  const eventList = (result?.filters ? filtered : filtered.slice(0, 40)).map(event => details(`${date(event.at)} · ${event.type} · ${event.message}`, detailsList([
    ['Actor', actorName(event.actor)], ['Subject', event.subject ? names[event.subject] ?? event.subject : '—'], ['Reason', event.reason ?? '—'], ['Resource', event.resource ?? '—'],
    ['Role versions', event.versions?.join(', ') ?? '—'], ['Client reach', (event.reach ?? (clientNames[event.client] ? [event.client] : [])).map(id => clientNames[id]).join(', ')],
    ['Tool', tools[event.tool] ?? '—'], ['Lookup identifier hash', event.hash ?? '—'], ['Results', event.resultCount ?? '—'], ['Fields', event.fields?.join(', ') ?? '—'], ['View duration (minutes)', event.duration ?? '—'],
    ['Before', event.before ? JSON.stringify(event.before) : '—'], ['After', event.after ? JSON.stringify(event.after) : '—'], ['Attestation', event.attestation ?? '—'],
  ]) + (event.request ? link(route('requests', event.request), 'View request') : '')));
  const usage = Object.entries(identityNames(g)).map(([id, name]) => {
    const usage = events.filter(e => e.subject === id && e.tool && e.outcome === 'Allow');
    const assignments = grants.filter(grant => grant.person === id);
    const roles = assignments.map(grant => grant.role);
    const actions = effectivePermissions(state.roles, assignments).map(key => permissions[key]?.name ?? key);
    return `<strong>${escape(name)}</strong><small>${escape(rolesText(state, [...new Set(roles)]) || 'No active assignments')} · ${usage.length} allowed actions${usage.length ? ` across ${escape(toolsText([...new Set(usage.map(item => item.tool))]))} · last seen ${date(usage[0].at)}` : ' · no usage recorded'}</small>${actions.length ? `<small>${escape(actions.join(', '))}</small>` : ''}`;
  });
  return `${heading('Access audit', 'See who held access, who used it, and which role version supported a decision.')}
    ${card('Reconstruct access at a point in time', form('replay', `${select('resource', 'Resource', display(Object.fromEntries(Object.entries(work).filter(([, item]) => (g.demo || !item.demo) && (g.operator || !item.operator)))), 'CLM-101')}${environmentPicker(environment)}${select('action', 'Action', { read: 'Read', edit: 'Edit', pay: 'Release payment' }, 'read')}${input('time', 'As of', isoLocal(g.now), 'type="datetime-local" required')}${g.demo ? input('from', 'Usage window starts (optional)', '', 'type="datetime-local"') : ''}`, primary('Run reconstruction')) + (result?.could ? `<div class="gov-columns"><div><h3>Could access</h3>${result.could.length ? list(result.could.map(item => `${escape(names[item.person])} · ${escape(item.outcome)} · ${escape(item.versions.join(', '))}`)) : '<p>No authorized identities at this time.</p>'}</div><div><h3>${result.from === undefined ? 'Did access in the prior 24 hours' : 'Did access in the selected window'}</h3>${result.did.length ? list(result.did.map(item => `${escape(names[item.subject])} · ${date(item.at)}`)) : '<p>No record views or edits for that period.</p>'}</div></div>` : ''))}
    ${environment ? '' : card('Audit a cross-client read', reachForm(g))}
    ${card('Usage by identity', list(usage))}
    ${card('Recent evidence', `${g.demo ? form('audit-filter', select('person', 'Identity filter', { '': 'All identities', ...names }, result?.filters?.person ?? '', false)
      + select('tool', 'Tool filter', { '': 'All tools', ...tools }, result?.filters?.tool ?? '', false)
      + select('kind', 'Event filter', { '': 'All event types', ...Object.fromEntries([...new Set(events.map(event => event.type))].map(type => [type, type])) }, result?.filters?.event ?? '', false), primary('Filter evidence')) : ''}
      ${result?.filters ? `<p>${eventList.length} matching events.</p>` : ''}${eventList.join('')}`)}`;
}

function controlScenario() {
  return form('control', `${select('control', 'Control', { available: 'Identity directory', signature: 'Role and policy signature verification', database: 'Database role isolation' })}${select('status', 'Test outcome', { valid: 'Healthy', failed: 'Fail closed' })}`, primary('Set demo control state'));
}

function controls(state, actor, route, simulation, environment) {
  const g = state.governance;
  const bootstrapEnvironments = environment ? [environment] : Object.keys(environments);
  const mayBootstrap = bootstrapEnvironments.some(target => !g.bootstrap[target] && bootstrapNominees(g, target).includes(actor)
    && (!environment || grantsInEnvironment(state, target).some(grant => grant.role === 'fresh-admin' && grant.requester === actor)));
  const openSimulator = !environment && simulation?.allowed ? link(route('check'), 'Open access simulator', true) : '';
  return `${heading('Access enforcement', 'Review control health and manage security holds or initial administrator access.', openSimulator)}
    ${card('Control status', detailsList([['Identity directory', g.available ? 'Available' : 'Unavailable'], ['Signature verification', g.controls.signature ? 'Verification healthy' : 'Verification failure'], ['Database roles', g.controls.database ? 'Scopes isolated' : 'Privilege verification failed']]))}
    ${!environment && actor === 'security' ? card('Test a failure', controlScenario()) : ''}
    ${mayBootstrap ? card('Initialize a fresh environment', form('first-admin', `${environmentPicker(environment, 'staging')}${select('person', 'First access administrator', names, 'maya')}${input('reason', 'Reason')}`, primary('Record first administrator grant'))) : ''}
    ${g.demo && actor === 'security' && Object.values(g.identities).some(identity => identity.securityHold) ? card('Security holds', form('release-hold',
      select('person', 'Identity under review', Object.fromEntries(Object.keys(g.identities).filter(id => g.identities[id].securityHold).map(id => [id, names[id]])))
      + input('reason', 'Investigation finding'), primary('Lift hold'))) : ''}
    `;
}

export function governanceScreen(state, actor, route, id, auditResult, simulation, environment) {
  const [area = 'policies', toolId, period] = (id ?? 'policies').split('-');
  const sections = state.governance.demo ? { ...areas, oversight: 'Access oversight' } : areas;
  const selected = Object.hasOwn(sections, area) ? area : 'policies';
  const screens = { oversight: () => oversight(state, actor, route, toolId, period, environment), policies: () => policies(state, actor, route, toolId), identities: () => identities(state, actor, environment), work: () => workQueues(state, actor, route, simulation, environment), releases: () => releases(state, actor, route, environment), privacy: () => privacy(state, actor, route, environment), audit: () => audit(state, actor, route, auditResult, environment), controls: () => controls(state, actor, route, simulation, environment) };
  return `<nav class="gov-subnav" aria-label="Governance sections">${Object.entries(sections).map(([key, label]) => `<a href="${route('governance', key)}"${key === selected ? ' aria-current="page"' : ''}>${escape(label)}</a>`).join('')}</nav>${screens[selected]()}`;
}

function requestPayload(state, action, data, actor) {
  const g = state.governance;
  const baseGrant = { person: data.person, role: data.role, client: data.client, environment: data.environment,
    tool: roleTool(state.roles[data.role]), scope: data.scope, duration: Number(data.duration || 0),
  };
  const input = { kind: action, label: '', reason: data.reason, grants: [baseGrant], stepup: data.stepup === 'on' };
  if (action === 'bulk') {
    if (!editable(actor)) return { error: 'A granting administrator must submit a team template.' };
    const item = templates[data.template];
    input.kind = 'grant';
    input.label = item.label;
    input.grants = item.people.map(person => ({ ...baseGrant, person, role: item.role, client: item.client,
      scope: item.scope, scopeValue: defaultNetwork[item.client], tool: roleTool(state.roles[item.role]), duration: 24 }));
  } else if (action === 'activate') {
    const item = g.eligibility[Number(data.eligibility)];
    if (!item || (actors[actor].person && item.person !== actors[actor].person)) return { error: 'Choose an eligibility for the current identity.' };
    Object.assign(baseGrant, { person: item.person, role: item.role, client: item.client, scope: item.scope ?? 'client', scopeValue: item.scopeValue, resource: item.resource, clients: item.clients, tool: roleTool(state.roles[item.role]), source: 'Activation' });
  } else if (action === 'breakglass') {
    const item = work[data.resource];
    const role = allGrants(state).find(grant => grant.person === data.person && grant.client === item?.client && (grant.environment ?? 'production') === data.environment
      && state.roles[grant.role]?.emergency === 'Invoke' && roleTool(state.roles[grant.role]) === item?.tool);
    if (!role) return { error: 'Choose a person with an eligible role for this tool and client.' };
    Object.assign(baseGrant, { role: role.role, client: item.client, resource: data.resource, scope: 'client', tool: item.tool, source: 'Emergency', duration: 1 });
  } else if (action === 'bootstrap') {
    Object.assign(baseGrant, { person: actor === 'identity' && g.demo ? 'bootstrapIdentityNominee' : 'bootstrapOperator', role: 'fresh-admin', client: 'redwood', scope: 'platform', tool: 'platform', source: 'Bootstrap' });
  } else if (action === 'capability') {
    input.grants = [];
    input.after = { person: data.person, id: data.resource, action: data.action, environment: data.environment, minutes: Number(data.minutes) };
    input.label = `Scoped service capability for ${names[data.person]}`;
  } else {
    baseGrant.scopeValue = baseGrant.scope === 'team' ? data.team || g.identities[data.person]?.team : data.network || defaultNetwork[data.client];
    if (baseGrant.scope === 'sample') baseGrant.resource = data.resource;
    if (baseGrant.scope === 'bounded') baseGrant.clients = Object.keys(clients).filter(id => data[`client-${id}`] === 'on');
    if (data.start) baseGrant.from = Date.parse(data.start);
    if (action === 'eligibility') {
      input.maxHours = baseGrant.duration;
      baseGrant.duration = 0;
    }
  }
  if (action === 'grant' && baseGrant.from && baseGrant.from > g.now && baseGrant.duration) baseGrant.until = baseGrant.from + baseGrant.duration * hours;
  if (!input.label) input.label = `${state.roles[baseGrant.role]?.name ?? 'Role'} · ${names[baseGrant.person] ?? 'Unknown identity'}${action === 'eligibility' ? ' · eligibility' : ''}`;
  return { input };
}

export async function lookupHash(identifier) {
  const bytes = new TextEncoder().encode(identifier.trim().toUpperCase());
  const hash = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(hash), byte => byte.toString(16).padStart(2, '0')).join('');
}

export function handleGovernance(state, actor, action, id, data, lastResult) {
  const g = state.governance;
  const requestTypes = ['grant', 'bulk', 'eligibility', 'activate', 'breakglass', 'bootstrap', 'capability'];
  const submit = input => {
    const result = submitRequest(state, input, actor);
    return result.error ? { error: result.error } : { destination: ['requests', result.request.id], message: result.request.status === 'applied' ? 'Applied under the policy shown in the request.' : 'Request submitted.' };
  };
  const response = (error, message) => ({ error, message });
  if (data.environment && ['decide', 'release', 'emergency-review'].includes(action)) {
    const request = g.requests.find(item => item.id === id);
    if (request && !requestInEnvironment(request, data.environment)) return { error: 'This request belongs to another environment.' };
  }
  if (requestTypes.includes(action)) {
    if (g.demo && !Object.hasOwn(availableRequestTypes(state, actor, data.environment), action)) return { error: 'This request type is unavailable for your role or environment.' };
    const result = requestPayload(state, action, data, actor);
    return result.error ? result : submit(result.input);
  }
  switch (action) {
    case 'demo-control': {
      const result = proposeDemoControl(state, actor, id, data);
      return result.error ? result : { destination: ['requests', result.request.id], message: 'Submitted for independent approval.' };
    }
    case 'identity-inbox': return response(queueDemoIdentity(state, actor, data), 'Queued for the next mock identity synchronization.');
    case 'reviewer-event': return response(updateApprover(state, actor, data), 'Approver status updated.');
    case 'work-request': {
      const result = submitWorkRequest(state, actor, id, data);
      return result.error ? result : { destination: ['requests', result.request.id], message: 'Request submitted.' };
    }
    case 'work-open': {
      const { input, result } = workDecision(state, actor, id, data.environment);
      if (!operatorWork[id] || result.outcome === 'Deny') return { error: 'This record is unavailable.' };
      logDecision(state, input, result, { opened: true });
      return { result: { operatorOpened: id }, message: 'Record opened.' };
    }
    case 'work-close': return response(closeInvestigation(state, actor, id, data.environment), 'Investigation closed.');
    case 'narrow-capability': return response(narrowCapability(state, actor, id, Number(data.minutes), data.reason), 'Capability duration shortened.');
    case 'actor': return { actor: Object.hasOwn(actors, data.actor) ? data.actor : 'admin' };
    case 'clock':
      advanceClock(state, { '10m': 600_000, '1d': day, '30d': 30 * day }[data.decision]);
      return { message: 'Demo clock advanced.' };
    case 'decide': return response(decideRequest(state, id, actor, data.decision === 'approve', data.note), 'Ballot recorded.');
    case 'release': return response(releaseRole(state, id, actor, data.decision, data.start ? Date.parse(data.start) : 0), 'Release updated.');
    case 'rollback': {
      const [role, version] = data.version.split('|');
      const prior = g.versions[role]?.find(item => item.version === Number(version) && !item.retired);
      if (!prior) return { error: 'Choose an earlier published version.' };
      const { version: oldVersion, at, actor: author, signed, retired, ...after } = prior;
      return submit({ kind: 'definition', target: role, before: state.roles[role] ?? null, after, label: `Restore ${prior.name} v${oldVersion}`, restoreFrom: oldVersion, reason: data.reason });
    }
    case 'policy': {
      const custom = g.demo && data.reviewers === 'custom';
      const reviewers = custom ? reviewerIds.filter(id => data[`reviewer-${id}`] === 'on') : data.reviewers.split(',');
      const count = Number(data.reviewerCount);
      if (custom && (!Number.isInteger(count) || count < 1 || count > reviewers.length)) return { error: 'Choose enough independent reviewers for this quorum.' };
      const after = { mode: data.mode, reviewers, training: data.training, allowStanding: data.allowStanding === 'on',
        ...(g.demo ? { dataClass: data.dataClass, defaultScope: data.defaultScope, defaultForTools: id === 'platform' && data.defaultForTools === 'on', explicit: id !== 'platform' } : {}), ...(custom ? { reviewerCount: count } : {}) };
      for (const key of ['maxHours', 'reviewDays', 'capHours', 'windowDays', 'lookupLimit', 'staleMinutes', 'grantMinutes', 'revokeMinutes']) after[key] = Number(data[key]);
      if (after.revokeMinutes > after.grantMinutes) return { error: 'Revocations must propagate at least as fast as grants.' };
      if (after.mode === 'training' && !after.training) return { error: 'Select the training required for automatic access.' };
      return submit({ kind: 'policy', target: id, before: g.policies[id], after, reason: data.reason, label: `${tools[id]} policy change` });
    }
    case 'relationship': {
      const broker = data.person === 'broker';
      if (broker ? !clients[data.target] : work[data.target]?.type !== 'member') return { error: broker ? 'Choose a client represented by this broker.' : 'Choose a synthetic member record.' };
      const before = g.relationships[data.person] ?? [];
      const after = data.operation === 'add' ? [...new Set([...before, data.target])] : before.filter(item => item !== data.target);
      if (after.length === before.length) return { error: 'This relationship already has the requested state.' };
      return submit({ kind: 'relationship', target: data.person, before, after, reason: data.reason, label: `Relationship change · ${names[data.person]}` });
    }
    case 'privacy': {
      const target = rulesOf(g, 'group').find(rule => rule.key === data.classification && !rule.parent);
      const prior = rulesOf(g, 'group').find(rule => rule.key === (g.privacy[data.resource] ?? work[data.resource]?.privacy) && !rule.parent);
      if (g.operator && (![target, prior].filter(Boolean).every(rule => !rule.editors || rule.editors.includes(actor)) || (data.classification && target?.status !== 'active'))) return { error: 'An authorized class editor must submit this change.' };
      return submit({ kind: 'privacy', target: data.resource, before: g.privacy[data.resource] ?? '', after: data.classification, reason: data.reason, label: `Classification change for ${data.resource}` });
    }
    case 'audit-filter':
      return g.demo && ['security', 'privacy'].includes(actor) ? { auditResult: { filters: { person: data.person, tool: data.tool, event: data.kind } } } : { error: 'Use an authorized audit identity.' };
    case 'reach': return checkReportReach(state, data.person, actor, data.tool, data.environment);
    case 'first-admin': return response(completeBootstrap(state, actor, data.environment, data.person, data.reason), 'Bootstrap completed.');
    case 'identity': return response(identityChange(state, actor, data.person, data.operation, data.training, data.team, data.environment), 'Identity event recorded.');
    case 'work': return response(changeAssignment(state, actor, data.resource, data.person, data.reason, data.environment), 'Work assignment updated.');
    case 'recertify': return response(recertify(state, actor, data.grant, data.decision === 'keep', data.reason), data.decision === 'keep' ? 'Recertification recorded.' : 'Revocation sent for review.');
    case 'consumer': {
      if (!editable(actor) || !g.consumers[data.tool]) return { error: 'Switch to an access administrator.' };
      const item = g.consumers[data.tool];
      item.state = data.mode;
      if (data.mode === 'current') { item.applied = g.now; item.alerted = false; item.mismatchRecorded = false; if (g.demo) synchronizeDemoConsumer(state, data.tool); delete item.due; }
      if (data.mode === 'drift' && g.demo) item.observed = item.expected - 1;
      record(state, data.mode === 'drift' ? 'Drift alert' : 'Consumer status', actor, `${tools[data.tool]} · ${data.mode}`, { tool: data.tool, environment: data.environment });
      return { message: 'Consumer status updated.' };
    }
    case 'release-hold': {
      if (actor !== 'security' || !g.demo || !g.identities[data.person]?.securityHold || !data.reason?.trim()) return { error: 'Use Security to review an active hold and enter a reason.' };
      g.identities[data.person].securityHold = false;
      g.sessions[data.person] = 'Refresh required';
      record(state, 'Security hold lifted', actor, `Reviewed ${names[data.person]}`, { subject: data.person, environment: data.environment, reason: data.reason });
      return { message: 'Hold lifted. A fresh sign-in is required.' };
    }
    case 'control': {
      if (actor !== 'security') return { error: 'Switch to the Security official.' };
      const healthy = data.status === 'valid';
      if (data.control === 'available') g.available = healthy;
      else if (Object.hasOwn(g.controls, data.control)) g.controls[data.control] = healthy;
      record(state, 'Control test', actor, `${data.control} · ${data.status}`, { environment: data.environment });
      return { message: 'Enforcement simulation updated.' };
    }
    case 'emergency-review': {
      const req = g.requests.find(item => item.id === id);
      if (actor !== 'privacy' || !req || req.requester === actor || req.kind !== 'breakglass' || req.reviewed || req.status !== 'applied' || !data.reason?.trim()) return { error: 'An independent Privacy reviewer must record a finding.' };
      req.reviewed = { actor, note: data.reason, at: g.now };
      record(state, 'Emergency review', actor, req.label, { request: id, reason: data.reason }, false);
      return { message: 'Emergency review recorded.' };
    }
    case 'lookup':
    case 'check': {
      const lookupTool = action === 'lookup' && g.demo?.phiLookup ? data.lookupTool ?? 'falcor' : undefined;
      if (lookupTool !== undefined && !Object.hasOwn(phiLookupSystems, lookupTool)) return { error: 'Choose a supported lookup system.' };
      const input = { person: data.person, id: action === 'lookup' ? data.lookup.trim().toUpperCase() : data.resource, action: data.action ?? 'read', environment: data.environment, token: data.token, mfa: data.mfa === 'on', purpose: data.purpose, suspicious: data.suspicious === 'on' || data.compromised === 'on', compromised: data.compromised === 'on', surface: data.surface ?? 'API' };
      if (lookupTool) input.lookupTool = lookupTool;
      if (data.login === 'on' && input.mfa && !g.identities[input.person]?.securityHold && g.identities[input.person]?.status === 'active' && input.token === g.identities[input.person].audience) {
        g.sessions[input.person] = 'Active';
        (g.sessionEnds ??= {})[input.person] = g.now + 8 * hours;
      }
      if (action === 'check' && work[input.id]?.type === 'member') return { error: 'Use the exact member lookup for this resource.' };
      const result = action === 'lookup' ? lookup(state, input, data.hash) : checkAccess(state, input);
      if (action === 'check') logDecision(state, input, result);
      if (g.demo && input.compromised) {
        g.identities[input.person].securityHold = true;
        g.sessions[input.person] = 'Ended';
        delete g.sessionEnds?.[input.person];
        record(state, 'Alert', 'system', 'Credential alert ended the session and applied a security hold.', { subject: input.person, environment: input.environment, tool: result.tool });
      }
      return { result: { ...result, input, lookup: action === 'lookup' } };
    }
    case 'open': {
      if (!lastResult?.input || lastResult.outcome === 'Deny') return { error: 'Run a successful access check first.' };
      const input = lastResult.input;
      const result = checkAccess(state, input);
      if (result.outcome === 'Deny') logDecision(state, input, result);
      else if (input.action !== 'read') {
        const records = g.recordValues ??= {};
        const id = `${input.environment}:${input.id}`;
        const before = records[id] ?? 'Open';
        const after = input.action === 'pay' ? 'Payment released' : data.change;
        if (input.action === 'pay' && before === after) return { error: 'This synthetic payment has already been released.' };
        records[id] = after;
        if (work[input.id].type === 'claim') (g.claimActions ??= {})[`${id}:${input.person}`] = input.action;
        logDecision(state, input, result, { before, after });
        record(state, 'Work state saved', input.person, 'Updated work and duty history.', { resource: input.id, environment: input.environment });
      } else logDecision(state, input, result, { opened: true, duration: Number(data.minutes) });
      return { result: { ...result, input, lookup: lastResult.lookup }, message: result.outcome === 'Deny' ? 'Access was rechecked.' : 'Record activity logged.' };
    }
    case 'replay': {
      if (!['privacy', 'security'].includes(actor)) return { error: 'Use an authorized audit identity.' };
      const at = Date.parse(data.time) + 59_999;
      const from = data.from ? Date.parse(data.from) : undefined;
      if (!Number.isFinite(at) || (from !== undefined && (!Number.isFinite(from) || from > at))) return { error: 'Choose a valid review time window.' };
      const result = replay(state, Math.min(at, g.now), { id: data.resource, environment: data.environment, action: data.action, from });
      if (!result) return { error: 'Choose a time after the first policy snapshot.' };
      record(state, 'Audit replay', actor, 'Reconstructed access using the policy snapshot for the selected time.', { resource: data.resource, environment: data.environment, reach: result.could.map(item => item.client).filter((id, index, list) => list.indexOf(id) === index) }, false);
      return { auditResult: { ...result, from } };
    }
    default: return { error: 'Choose a valid prototype action.' };
  }
}

function emergencyUsage(state, route, period, environment) {
  const days = ['7', '30', '90'].includes(period) ? Number(period) : 30;
  const rate = new Intl.NumberFormat('en', { maximumFractionDigits: 2 });
  const rows = breakGlassUsage(state, days, environment);
  const windows = [7, 30, 90].map(value => `<a href="${route('governance', `oversight-emergency-${value}`)}"${value === days ? ' aria-current="page"' : ''}>Last ${value} days</a>`).join('');
  const report = rows.length ? list(rows.map(row => {
    const title = state.roles[row.role] ? link(route('role', row.role), row.name) : escape(row.name);
    const awaiting = row.count - row.completed - row.overdue;
    return `<div><strong>${title}</strong><small>${row.count} ${row.count === 1 ? 'invocation' : 'invocations'} · ${rate.format(row.count * 7 / days)} per week</small>
      <small>${row.completed} reviewed · ${awaiting} awaiting review · ${row.overdue} overdue</small>
      ${link(route('requests', row.latest.id), 'Latest request')}</div>${row.pastWeek >= 2 ? badge('Review default scope', 'denied') : ''}`;
  })) : '<p>No applied break-glass invocations in this period.</p>';
  return card('Break-glass usage by role', `<p>Each applied one-hour exception counts once. Two or more invocations for the same role in the last seven days flag its default scope for review.</p>
    <nav class="gov-subnav" aria-label="Break-glass reporting period">${windows}</nav>${report}`);
}

function lookupCoverage(state, route, environment) {
  const events = eventsInEnvironment(state, environment);
  const rows = Object.entries(phiLookupSystems).map(([id, name]) => {
    const lookups = events.filter(event => event.tool === id && event.type === 'Lookup');
    const limited = lookups.filter(event => event.outcome !== 'Deny').length;
    const opened = events.filter(event => event.tool === id && event.type === 'Record opened' && work[event.resource]?.type === 'member').length;
    return `<div><strong>${escape(name)}</strong><small>${lookups.length} lookup ${lookups.length === 1 ? 'attempt' : 'attempts'} · ${limited} ${limited === 1 ? 'result' : 'results'} returned · ${opened} record ${opened === 1 ? 'view' : 'views'} logged</small></div>
      ${link(route('check', `lookup-${id}`), `Test ${name} lookup`)}`;
  });
  return card('PHI lookup coverage', `<p>Exercise the same lookup controls in five system simulations. All use synthetic member records.</p>
    ${list(rows)}<p>As Security, use Sam Rivera to check DEMO-101 for a limited result, DEMO-102 for the generic denial, and DEMO-103 for masking. Check rate limits in a fresh time window and use the tool filter in Audit to verify evidence.</p>
    ${link(route('governance', 'audit'), 'Open access audit')}`);
}

function identityFeedForm(g) {
  return form('identity-inbox', select('person', 'Identity', identityNames(g))
    + select('operation', 'Feed event', { join: 'Join or reactivate', move: 'Move teams', leave: 'Terminate' })
    + select('team', 'New team for a move', Object.fromEntries(teams.map(team => [team, team])))
    + input('groups', 'Mock IdP group claim', '', 'maxlength="140"'), primary('Queue identity event'));
}

export function testScenarios(state, actor, route, page, environment, verificationResult = 'success') {
  const g = state.governance;
  const auditor = ['security', 'privacy'].includes(actor);
  const identityOperator = ['identity', 'security'].includes(actor);
  const title = heading('Test scenarios', 'Use these controls to exercise the prototype in the current environment.');
  if (page === 'lookup-coverage' && auditor) {
    return `${title}${link(route('scenarios'), 'Back to test scenarios')}${lookupCoverage(state, route, environment)}`;
  }
  return `${title}
    ${card('Identity verification', form('verification-outcome', select('outcome', 'Verification result', { success: 'Successful', failure: 'Unsuccessful', expired: 'Expired' }, verificationResult), primary('Save verification scenario')))}
    ${actor === 'security' ? card('Test a failure', controlScenario()) : ''}
    ${editable(actor) ? card('Downstream tool refresh', consumerScenario(state)) : ''}
    ${identityOperator ? card('Record an identity event', identityEventForm(g)) + card('Mock HR and Okta feed', `${identityFeedForm(g)}<p>Advance demo time to process queued events.</p>`)
      + (g.operator ? card('Approver lifecycle and training', form('reviewer-event', select('reviewer', 'Approver', Object.fromEntries(reviewerIds.map(id => [id, actorName(id)])))
        + select('operation', 'Event', { move: 'Move to another team', leave: 'Leave the company', train: 'Complete approver training', lapse: 'Training lapsed' })
        + select('team', 'New team for a move', { Operations: 'Operations', Claims: 'Claims', Engineering: 'Engineering' }), primary('Apply approver event'))) : '') : ''}
    ${auditor ? card('Access decision testing', `${actor === 'security' ? `<p>${link(route('check'), 'Open access simulator')}</p>` : ''}<p>${link(route('scenarios', 'lookup-coverage'), 'Lookup coverage')}</p>`)
      + card('Audit a cross-client read', reachForm(g)) : ''}`;
}

function oversight(state, actor, route, page, period, environment) {
  const g = state.governance;
  const tabs = { review: 'Review queue', policy: 'Policy controls', exception: 'Exceptions', identity: 'Identity feed', service: 'Service access', reports: 'Access reports', emergency: 'Break-glass usage',
    ...(g.operator ? { restrictions: 'Restriction rules', owners: 'Owners and approvers', classes: 'Sensitive classes' } : {}) };
  const selected = Object.hasOwn(tabs, page) ? page : 'review';
  const people = identityNames(g);
  const roleNames = display(Object.fromEntries(Object.entries(state.roles).filter(([id]) => classRoleVisible(g, id, actor))));
  const reviewerNames = Object.fromEntries(reviewerIds.map(id => [id, actorName(id)]));
  const classNames = groupOptions(g, actor);
  const coverageName = id => coverageTargets[id] ?? tools[id.split(':')[1]] ?? classNames[id.split(':')[1]] ?? 'Restricted resource';
  const manage = editable(actor);
  const auditRole = ['security', 'privacy'].includes(actor);
  const requests = g.requests.filter(request => requestInEnvironment(request, environment));
  const controlForm = (kind, fields) => form('demo-control', fields + input('reason', 'Reason for change'), primary('Submit for approval'), kind);
  const readOnly = '<p class="empty">Switch to an access administrator or the Security official to propose changes.</p>';
  const requestLink = (id, label) => id ? link(route('requests', id), label) : escape(label);
  const rules = (kind, content) => {
    const entries = rulesOf(g, kind).filter(rule => {
      const target = rule.environment ?? (kind === 'lookup-exception' ? 'production' : undefined);
      return !environment || !target || target === environment;
    }).map(rule => `${content(rule)} <small>${requestLink(rule.request, 'View approval')}</small>`);
    return entries.length ? list(entries) : '<p>No approved changes yet.</p>';
  };
  const screens = {
    restrictions: () => card('Access restriction rules', rules('restriction', rule => `${escape(rule.label)} · v${rule.version} · ${escape(rule.status)}`))
      + (manage ? card('Propose a restriction change', controlForm('restriction', select('key', 'Rule to change', { '': 'Create a rule', ...Object.fromEntries(rulesOf(g, 'restriction').map(item => [item.key, item.label])) }, '', false)
        + input('label', 'Rule name', '', 'maxlength="60"') + select('client', 'Client', { '': 'Any', ...clientNames }, '', false)
        + select('network', 'Network', { '': 'Any', ...display(networks) }, '', false)
        + select('contract', 'Partner agreement', { '': 'Any', ...partnerContracts }, '', false)
        + select('tool', 'Tool', { '': 'Any', ...tools }, '', false)
        + select('classification', 'Sensitive class', { ...classNames, '': 'Any' }, '', false)
        + select('attribute', 'Restriction', { country: 'Require a worker country', entity: 'Require an employing entity', all: 'Deny everyone in scope' })
        + input('required', 'Required worker country or entity', 'US', 'maxlength="80"') + checkbox('retire', 'Retire this rule'))) : ''),
    owners: () => {
      const entries = Object.entries(g.operator.coverage).filter(([key]) => !key.startsWith('class:') || Object.hasOwn(classNames, key.slice(6)));
      return card('Owner and approver assignments', Object.entries(g.operator.approvers).map(([id, profile]) => `<span class="gov-badge">${escape(actorName(id))} · ${profile.status !== 'active' ? 'Inactive' : profile.trained ? 'Trained' : 'Training required'}</span>`).join(' ')
        + list(entries.map(([id, roster]) => `<div><strong>${escape(coverageName(id))}</strong><small>Owner ${escape(roster.owner ? actorName(roster.owner) : 'needed')} · ${escape(listNames(roster.reviewers))} · Review by ${date(roster.reviewAt)}</small></div>${roster.needsReview || roster.reviewers.filter(id => reviewerAvailable(g, id)).length < 2 ? badge('Review coverage') : ''}`)))
        + (manage ? card('Propose or recertify coverage', controlForm('coverage', select('target', 'Tool, resource or class', Object.fromEntries(entries.map(([id]) => [id, coverageName(id)])))
          + select('owner', 'Accountable owner', reviewerNames) + `<fieldset class="gov-options"><legend>Approvers</legend>${reviewerIds.map(id => checkbox(`reviewer-${id}`, actorName(id))).join('')}</fieldset>`)) : '');
    },
    classes: () => {
      const classes = rulesOf(g, 'group').filter(rule => !rule.parent && maySeeClass(rule, actor));
      const editors = ['security', 'privacy'].includes(actor);
      return card('Sensitive member classes', list(classes.map(rule => `<div><strong>${escape(rule.label)}</strong><small>${escape(rule.status ?? 'active')} · Editors ${escape(listNames(rule.editors ?? classEditors))} · Grantors ${escape(listNames(rule.grantors ?? []))} · Visible to ${escape(listNames(rule.viewers ?? []))}${rule.team ? ` · Team ${escape(rule.team)}` : ''}${rule.people?.length ? ` · Named holders ${escape(rule.people.map(id => names[id]).join(', '))}` : ''}</small></div>`)))
        + (editors ? card('Propose a class change', controlForm('group', select('key', 'Class to change', { '': 'Create a class', ...Object.fromEntries(classes.map(rule => [rule.key, rule.label])) }, '', false)
          + input('label', 'Class name', '', 'maxlength="60"')
          + select('role', 'Dedicated published role', { '': 'Keep existing role', ...display(Object.fromEntries(Object.entries(state.roles).filter(([, role]) => role.permissions.includes('member-lookup')))) }, '', false)
          + select('missing', 'Without approved access', { deny: 'Deny with a generic message', mask: 'Show a masked read' })
          + select('editors', 'Who can edit', { 'privacy,security': 'Privacy and Security', privacy: 'Privacy', security: 'Security' })
          + select('grantors', 'Who can grant', { 'admin,security': 'Access administration and Security', 'admin,security,privacy': 'Access administration, Security and Privacy', 'security,privacy': 'Security and Privacy', privacy: 'Privacy' })
          + select('viewers', 'Who can see this class and its holders', { 'admin,security,privacy': 'Access administration, Security and Privacy', 'security,privacy': 'Security and Privacy', privacy: 'Privacy' })
          + select('team', 'Eligible team', { '': 'Any approved team', ...Object.fromEntries(teams.map(team => [team, team])) }, '', false)
          + select('person', 'Named eligible person', { '': 'None', ...people }, '', false) + checkbox('retire', 'Retire this class'))) : '');
    },
    review: () => {
      if (!auditRole) return '<p class="empty">Switch to Privacy or Security to see review items.</p>';
      const items = requests.filter(request => request.kind === 'breakglass' && request.status === 'applied');
      return card('Emergency access reviews', items.length ? list(items.map(request => {
        const grant = request.grants[0];
        const status = request.reviewed ? 'Completed' : request.overdue ? 'Overdue' : 'Pending review';
        return `<div>${requestLink(request.id, request.label)}<small>${escape(names[grant.person])} · ${escape(clientNames[grant.client])} · Review due ${date(request.reviewDue ?? request.applied + day)}</small>
          ${request.reviewed ? `<small>Reviewed by ${escape(actorName(request.reviewed.actor))} · ${escape(request.reviewed.note)}</small>` : ''}</div>${badge(status, request.overdue && !request.reviewed ? 'denied' : '')}`;
      })) : '<p>No emergency requests have been applied.</p>') + card('Recent activation history', list(requests.filter(request => request.kind === 'activate').slice(0, 20).map(request => {
        const grant = request.grants[0];
        return `${requestLink(request.id, request.label)} · ${duration(grant.duration)} · ${escape(statuses[request.status])} · ${date(request.submitted)}`;
      })));
    },
    emergency: () => auditRole ? emergencyUsage(state, route, period, environment) : '<p class="empty">Switch to Privacy or Security to see break-glass usage.</p>',
    policy: () => card('Delegate granting authority', manage ? controlForm('authority', select('actor', 'Granting lead', { edi: actorName('edi'), claims: actorName('claims') })
      + select('role', 'Role', roleNames) + select('client', 'Client', clientNames) + select('setting', 'Authority', { enabled: 'May grant', disabled: 'May not grant' })) : readOnly)
      + card('Approved delegation rules', rules('authority', rule => `${escape(actorName(rule.actor))} · ${escape(roleNames[rule.role] ?? rule.role)} · ${escape(clientNames[rule.client])} · ${rule.enabled ? 'May grant' : 'May not grant'}`))
      + card('Team approval policy', manage ? controlForm('team-policy',
        select('tool', 'Tool or platform', tools) + select('team', 'Team', Object.fromEntries(teams.map(team => [team, team])))
        + select('mode', 'Access tier', { manual: 'Manual', automatic: 'Automatic low-sensitivity reads', training: 'By training', closed: 'No access' })
        + select('reviewers', 'Reviewer pool', { 'edi,claims,privacy,security': Object.values(reviewerNames).join(', '), 'edi,privacy': 'EDI and Privacy', 'claims,privacy': 'Claims and Privacy' })
        + number('count', 'Approvals required', 2, 1, 4) + select('training', 'Required training', { '': 'None', edi: 'EDI', falcor: 'Falcor' }, '', false)
        + number('maxHours', 'Maximum duration (hours)', 24, 1, 2160) + number('reviewDays', 'Review interval (days)', 30, 1, 365)
        + checkbox('allowStanding', 'Allow standing assignments')) : readOnly)
      + card('Approved team policies', rules('team-policy', rule => `${escape(rule.team)} · ${escape(tools[rule.tool])} · ${escape(rule.mode)} · ${rule.reviewerCount} approvals · ${rule.maxHours} hours maximum`))
      + (g.operator ? card('Delegation ceilings', rules('ceiling', rule => `${escape(actorName(rule.manager))} · ${escape(roleNames[rule.role])} · ${escape(scopeTypes[rule.scope])} · ${escape(tiers[rule.tier])}`)
        + (manage ? controlForm('ceiling', select('manager', 'Team lead', Object.fromEntries(Object.keys(coveringTeams).map(id => [id, actorName(id)])))
          + select('role', 'Catalog role', roleNames, 'claims-examiner') + select('scope', 'Assignable scope', scopeTypes, 'client') + select('tier', 'Assignable data tier', tiers, 'phi')) : '')) : ''),
    exception: () => card('Non-production data exception', manage ? environment === 'production' ? '<p>This form is available in non-production environments.</p>' : controlForm('data-exception',
      select('person', 'Named user', people) + select('resource', 'Synthetic record', display(Object.fromEntries(Object.entries(work).filter(([, item]) => item.data === 'identified' && (!item.operator || g.operator)))))
      + (environment ? '' : select('environment', 'Non-production environment', { test: 'Test', staging: 'Staging', development: 'Development' }))
      + number('minutes', 'Read-only exception duration (minutes)', 15, 1, 60)) : readOnly)
      + card('Exact lookup exception', manage ? controlForm('lookup-exception',
        select('person', 'Named user', people) + select('tool', 'Lookup system', phiLookupSystems, 'falcor')
        + number('limit', 'Maximum lookups per ten minutes', 6, 4, 12) + number('minutes', 'Exception duration (minutes)', 15, 1, 60)) : readOnly)
      + card('Approved exceptions', rules('data-exception', rule => `${escape(names[rule.person])} · ${escape(work[rule.resource].label)} · ${escape(environments[rule.environment])} · ${rule.until > g.now ? 'Ends' : 'Expired'} ${date(rule.until)}`)
        + rules('lookup-exception', rule => `${escape(names[rule.person])} · ${escape(phiLookupSystems[rule.tool])} · ${rule.limit} exact lookups per ten minutes · ${rule.until > g.now ? 'Ends' : 'Expired'} ${date(rule.until)}`))
      + card('Sensitive access groups', manage || (g.operator && classEditors.includes(actor)) ? controlForm('group', input('label', 'Classification name', '', 'maxlength="60" required')
        + select('role', 'Published member lookup role', display(Object.fromEntries(Object.entries(state.roles).filter(([, role]) => role.permissions.includes('member-lookup')))))
        + select('missing', 'Without this role', { deny: 'Deny with a generic message', mask: 'Show a masked read' })
        + select('parent', 'Parent classification for a subgroup', { ...classNames, '': 'None' }, '', false)
        + select('client', 'Client for a subgroup', clientNames)) + rules('group', rule => `${escape(rule.label)} · ${escape(roleNames[rule.role] ?? rule.role)}${rule.parent ? ` · ${escape(clientNames[rule.client])} subgroup` : ''}`) : readOnly),
    identity: () => {
      if (!['identity', 'security', 'admin'].includes(actor)) return '<p class="empty">Switch to an identity administrator to see the identity feed.</p>';
      const events = g.demo.identityInbox.filter(event => !environment || (event.environment ?? 'production') === environment);
      return card('HR and Okta events', events.length ? list(events.map(event => `${escape(names[event.person])} · ${escape(event.operation)} · ${escape(event.result ?? 'Queued')}`)) : '<p>No identity events recorded.</p>')
        + card('Bootstrap eligibility', manage ? controlForm('nominee', environmentPicker(environment, 'staging')
          + select('nominee', 'Eligible operators', { security: actorName('security'), identity: actorName('identity'), both: 'Security and Identity' })) : readOnly)
        + card('Bootstrap status', list(Object.entries(g.bootstrap).filter(([target]) => !environment || target === environment).map(([target, closed]) =>
          `${escape(environments[target])} · ${closed ? 'Closed' : 'Fresh'} · ${listNames(bootstrapNominees(g, target))}`)));
    },
    service: () => card('Service ownership', manage ? controlForm('ownership', select('person', 'Service identity', { intake: names.intake, agent: names.agent })
      + select('owner', 'Accountable owner', { admin: actorName('admin'), edi: actorName('edi'), claims: actorName('claims'), security: actorName('security') })) : readOnly)
      + card('Credential status', list(Object.entries(g.identities).filter(([, identity]) => identity.audience === 'service').map(([id, identity]) =>
        `${escape(names[id])} · Owner ${escape(identity.owner)} · Rotate by ${date(identity.rotates)}`)))
      + card('Issued capabilities', list((g.capabilities ?? []).filter(grant => !environment || grant.environment === environment).map(grant => `${escape(names[grant.person])} · ${escape(work[grant.id]?.label)} · ${escape(environments[grant.environment])}
        · ${grant.until > g.now ? 'Ends' : 'Expired'} ${date(grant.until)} ${requestLink(grant.request, 'View approval')}
        ${manage && grant.idKey && grant.until > g.now ? form('narrow-capability', number('minutes', 'Shorter remaining duration (minutes)', 1, 1, 30) + input('reason', 'Reason for narrowing'), primary('Shorten capability'), grant.idKey) : ''}`))),
    reports: () => {
      if (!auditRole) return '<p class="empty">Switch to Privacy or Security to see access reports.</p>';
      const active = grantsInEnvironment(state, environment).filter(grant => classRoleVisible(g, grant.role, actor));
      const observed = eventsInEnvironment(state, environment, actor);
      const groups = [...(g.operator ? [] : [{ label: 'VIP', role: 'vip-reviewer' }, { label: 'High-risk', role: 'risk-reviewer' }]), ...rulesOf(g, 'group')]
        .filter(group => group.status !== 'retired' && maySeeClass(group, actor));
      const use = (person, tool, client) => observed.filter(event => event.subject === person && event.tool === tool && (!client || event.client === client)
        && ['Record opened', 'Record edited', 'Payment released', 'Lookup'].includes(event.type) && ['Allow', 'Mask'].includes(event.outcome));
      return card('Access and usage by tool', Object.entries(tools).map(([tool, label]) => details(label, list(active.filter(grant => roleTool(state.roles[grant.role]) === tool).map(grant => {
        const usage = use(grant.person, tool, grant.scope === 'bounded' || grant.scope === 'platform' ? '' : grant.client);
        const usageSummary = usage.length ? `${usage.length} ${usage.length === 1 ? 'use' : 'uses'} · Last use ${date(usage[0].at)}` : 'No usage recorded';
        return `<strong>${escape(names[grant.person])}</strong><small>${escape(roleNames[grant.role])} · ${escape(clientNames[grant.client])} · ${usageSummary} · Review due ${date(grant.reviewAt)}</small>`;
      })))).join(''))
      + card('Sensitive group membership and usage', groups.map(group => {
        const holders = active.filter(grant => grant.role === group.role && (!group.client || grant.client === group.client || grant.clients?.includes(group.client)));
        return details(`${group.label} · ${new Set(holders.map(grant => grant.person)).size} active holders`, list(holders.map(grant => {
          const events = observed.filter(event => event.subject === grant.person && event.classification === (group.parent || group.key || (group.role === 'vip-reviewer' ? 'vip' : 'risk')) && event.privacyRoles?.includes(group.role) && event.outcome === 'Allow');
          return `${escape(names[grant.person])} · ${escape(clientNames[grant.client])} · ${events.length ? `Last use ${date(events[0].at)}` : 'No group usage recorded'} · Review due ${date(grant.reviewAt)}`;
        })));
      }).join(''));
    },
  };
  return `${heading('Access oversight', 'Review emergency access, managed exceptions, and access reports.')}
    <nav class="gov-subnav" aria-label="Access oversight sections">${Object.entries(tabs).map(([id, title]) => `<a href="${route('governance', `oversight-${id}`)}"${selected === id ? ' aria-current="page"' : ''}>${title}</a>`).join('')}</nav>
    ${screens[selected]()}`;
}
