import { clients, allGrants, effectivePermissions, permissions } from './model.js';
import {
  actors, peoplePlus, tools, environments, networks, defaultNetwork, scopeTypes, work, templates, roleTool, hours, day, record,
  submitRequest, decideRequest, releaseRole, advanceClock, identityChange, recertify, changeAssignment, completeBootstrap, checkReportReach,
  checkAccess, accessText, logDecision, lookup, replay,
} from './governance.js';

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
const rolesText = (state, ids) => ids.map(id => state.roles[id]?.name ?? id).join(', ');
const privacyOptions = { '': 'Standard', vip: 'VIP', risk: 'High-risk' };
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

export function actorBar(actor, g) {
  return `<section class="gov-toolbar" aria-label="Prototype controls">${form('actor', select('actor', 'Act as', Object.fromEntries(Object.entries(actors).map(([id, entry]) => [id, `${entry.name} · ${entry.duty}`])), actor), '')}
    <div><strong>Demo time</strong> <time datetime="${new Date(g.now).toISOString()}">${date(g.now)}</time></div>${form('clock', '', '<button type="submit" name="decision" value="10m" class="button">+10 min</button><button type="submit" name="decision" value="1d" class="button">+1 day</button><button type="submit" name="decision" value="30d" class="button">+30 days</button>')}</section>`;
}

export function roleMetadata(config, roles, current) {
  return details('Scope, data, and emergency access', `<div class="gov-fields">${select('roleTool', 'Tool', tools, config.tool ?? 'plans')}
    ${select('roleData', 'Default data access', { none: 'Configuration or de-identified', masked: 'Masked member data', identified: 'Identified member data' }, config.data ?? 'none')}
    ${select('roleParent', 'Specializes', { '': 'No parent', ...display(Object.fromEntries(Object.entries(roles).filter(([id]) => id !== current))) }, config.parent ?? '', false)}
    ${select('roleEmergency', 'Break-glass authority', { None: 'May not invoke', Invoke: 'May invoke', Assigned: 'By assignment', Reviews: 'Reviews only' }, config.emergency ?? 'None')}
    <fieldset class="gov-options"><legend>Assignable scopes</legend>${Object.entries(scopeTypes).map(([id, label]) => checkbox(`scope-${id}`, label, (config.scopes ?? ['client', 'tool']).includes(id))).join('')}</fieldset>
    ${checkbox('roleCross', 'Bounded cross-client role', config.crossClient)}</div>`);
}

export function roleMetadataSummary(role, id) {
  return detailsList([
    ['Role identifier', role.code || id], ['Catalog version', `v${role.version ?? 1}${role.signed ? ' · Demo signature verified' : ''}`],
    ['Tool', tools[roleTool(role)]], ['Data exposure', { none: 'Configuration or de-identified', masked: 'Masked', identified: 'Identified member data' }[role.data ?? 'none']],
    ['Assignable scopes', (role.scopes ?? ['client', 'tool']).map(id => scopeTypes[id]).join(', ')], ['Break-glass authority', role.emergency ?? 'May not invoke'],
  ]);
}

function requestForm(state, actor, kind) {
  const g = state.governance;
  const person = actors[actor].person;
  const roleEntries = Object.entries(state.roles).filter(([id, role]) => id !== 'fresh-admin' && !role.permissions.includes('feed-write'));
  const roleName = display(Object.fromEntries(roleEntries));
  const scopedFields = `
    ${select('client', 'Client', clientNames, 'redwood')}
    ${select('scope', 'Scope type', scopeTypes, 'client')}
    <div data-scope-field="network" hidden>${select('network', 'Network', { '': 'Use the client’s default network', ...display(networks) }, '', false)}</div>
    <div data-scope-field="team" hidden>${select('team', 'Team', { '': 'Use the recipient’s team', Operations: 'Operations', 'Benefits Support': 'Benefits Support' }, '', false)}</div>
    <div data-scope-field="sample" hidden>${select('resource', 'Examination sample', { '': 'Select a sample', ...display(Object.fromEntries(Object.entries(work).filter(([, item]) => item.sample))) }, '', false)}</div>
    <fieldset class="gov-options" data-scope-field="bounded" hidden><legend>Clients for bounded access</legend>${Object.entries(clientNames).map(([id, label]) => checkbox(`client-${id}`, label)).join('')}</fieldset>`;
  const why = input('reason', 'Reason and business need');
  const environment = select('environment', 'Environment', environments, kind === 'bootstrap' ? 'staging' : 'production');
  if (kind === 'bulk') return form(kind, `${select('template', 'Team template', display(templates))}${environment}${why}`, primary('Submit template for approval'));
  if (kind === 'capability') return form(kind, `${select('person', 'Service or agent', { intake: names.intake, agent: names.agent })}${select('resource', 'Resource', { 'INTAKE-01': 'Intake staging record' })}${select('action', 'Action', { edit: 'Write intake record' })}${environment}${number('minutes', 'Capability lifetime (minutes)', 10, 1, 30)}${why}`, primary('Request scoped capability'));
  if (kind === 'bootstrap') return form(kind, `${environment}${number('duration', 'Recovery window (hours)', 1, 1, 2)}${checkbox('stepup', 'Complete demo step-up authentication')}${why}`, primary('Request bootstrap activation'));
  if (kind === 'activate') {
    const items = g.eligibility.map((item, index) => ({ ...item, index })).filter(item => !person || item.person === person);
    return items.length ? form(kind, `${select('eligibility', 'Dormant eligibility', Object.fromEntries(items.map(item => [item.index, `${names[item.person]} · ${state.roles[item.role]?.name ?? item.role} · ${clientNames[item.client]} · up to ${duration(item.maxHours)}`])))}${environment}${number('duration', 'Hours of access', 4, 1, 24)}${checkbox('stepup', 'Complete demo step-up authentication')}${why}`, primary('Request activation')) : '<p class="empty">This identity has no eligibility. Request one before activating access.</p>';
  }
  if (kind === 'breakglass') return form(kind, `${select('person', 'Person invoking access', person ? { [person]: names[person] } : display(peoplePlus))}${select('resource', 'Exact work item', display(Object.fromEntries(Object.entries(work).filter(([, item]) => item.data !== 'none' && item.type !== 'derived'))))}${environment}${checkbox('stepup', 'Complete demo step-up authentication')}${why}`, primary('Invoke one-hour exception'));
  return form(kind, `${select('person', 'Person', person ? { [person]: names[person] } : names)}${select('role', 'Role', roleName, 'edi-analyst')}${environment}${scopedFields}
    ${kind === 'eligibility' ? number('duration', 'Maximum hours per activation', 8, 1, 24) : `${input('start', 'Start (optional)', '', 'type="datetime-local"')}${number('duration', 'Hours of access (0 for standing)', 24, 0, 2160)}`}${why}`, primary(kind === 'eligibility' ? 'Request eligibility' : 'Submit access request'));
}

export function requestsScreen(state, actor, route, id) {
  const g = state.governance;
  const kinds = { grant: 'Access request', bulk: 'Team template', eligibility: 'Standing eligibility', activate: 'Activate eligibility', breakglass: 'Break-glass', bootstrap: 'Bootstrap', capability: 'Service capability' };
  const request = g.requests.find(r => r.id === id);
  if (request && (!actors[actor].person || request.requester === actor)) return requestDetail(state, actor, route, request);
  const selected = Object.hasOwn(kinds, id) ? id : 'grant';
  const visible = actors[actor].person ? g.requests.filter(req => req.requester === actor) : g.requests;
  if (request && actors[actor].person && request.requester !== actor) return heading('Access requests', 'This demo identity can view its own requests.');
  const cards = visible.length ? list(visible.map(req => `<div><a href="${route('requests', req.id)}">${escape(req.label)}</a><small>${escape(actorName(req.requester))} · ${date(req.submitted)}</small></div>${badge(statuses[req.status] ?? req.status, req.status)}`)) : '<p class="empty">Submitted changes appear here.</p>';
  return `${heading('Access requests', 'Request access, review assignments, or approve a role change.')}
    <div class="gov-columns"><div>${card('Review inbox', cards)}</div><div>${card('New request', `<nav class="gov-subnav" aria-label="Request type">${Object.entries(kinds).map(([key, label]) => `<a href="${route('requests', key)}"${selected === key ? ' aria-current="page"' : ''}>${escape(label)}</a>`).join('')}</nav>${requestForm(state, actor, selected)}`)}</div></div>`;
}

function requestDetail(state, actor, route, req) {
  const g = state.governance;
  const eligible = req.status === 'pending' && req.reviewers.includes(actor) && actor !== req.requester && !req.ballots.some(item => item.actor === actor);
  const publish = req.kind === 'definition' && ['ready', 'staged'].includes(req.status) && req.reviewers.includes(actor) && actor !== req.requester;
  const grants = (req.grants ?? []).map(grant => `${names[grant.person]} · ${state.roles[grant.role]?.name ?? grant.role} · ${scopeTypes[grant.scope]} ${grant.scope === 'bounded' ? (grant.clients ?? []).map(id => clientNames[id]).join(', ') : clientNames[grant.client] ?? ''} · ${environments[grant.environment]} · ${duration(grant.duration)}`);
  const review = req.reviewers.map(id => {
    const ballot = req.ballots.find(item => item.actor === id);
    return `<span>${escape(actorName(id))} · ${escape(actors[id].duty)}</span>${badge(ballot?.decision ?? 'Pending')}${ballot?.note ? `<small>${escape(ballot.note)}</small>` : ''}`;
  });
  return `<a class="back-link" href="${route('requests')}">← Review inbox</a>${heading(req.label, `Requested by ${actorName(req.requester)} · ${date(req.submitted)}`)}
    ${card('Request details', `${badge(statuses[req.status] ?? req.status, req.status)}${detailsList([
      ['Reason', req.reason], ['Approval path', req.automatic ?? (req.reviewers.length ? listNames(req.reviewers) : 'Training policy')],
      ...(req.applied ? [['Applied', date(req.applied)]] : []), ...(req.publishAt ? [['Publish after', date(req.publishAt)]] : []),
      ...(req.attestation ? [['Attestation', req.attestation]] : []),
    ])}${grants.length ? list(grants.map(escape)) : ''}${req.before || req.after ? details('Before and after', `<div class="gov-diff"><div><strong>Before</strong><pre>${escape(JSON.stringify(req.before ?? null, null, 2))}</pre></div><div><strong>After</strong><pre>${escape(JSON.stringify(req.after ?? req.grants ?? null, null, 2))}</pre></div></div>`) : ''}`)}
    ${review.length ? card('Approval ballots', list(review)) : ''}
    ${eligible ? card('Cast a ballot', form('decide', input('note', 'Decision note (required for a denial)', '', 'maxlength="200"'), `<button type="submit" name="decision" value="deny" class="button">Deny</button>${primary('Approve', 'approve')}`, req.id)) : ''}
    ${publish ? card('Publish a role version', form('release', req.status === 'staged' ? input('start', 'Schedule publication (optional)', '', 'type="datetime-local"') : '', primary(req.status === 'ready' ? 'Stage approved version' : 'Publish staged version', req.status === 'ready' ? 'stage' : 'publish'), req.id)) : ''}
    ${req.kind === 'breakglass' && req.status === 'applied' ? card('Independent emergency review', req.reviewed ? detailsList([['Reviewed by', actorName(req.reviewed.actor)], ['Review finding', req.reviewed.note]]) : actor === 'privacy' && req.requester !== actor ? form('emergency-review', input('reason', 'Review finding'), primary('Record review'), req.id) : '<p>Waiting for an independent Privacy review.</p>') : ''}
    ${g.events.some(event => event.request === req.id && event.type === 'Alert') ? card('Review alerts', list(g.events.filter(event => event.request === req.id && event.type === 'Alert').map(event => escape(event.message)))) : ''}`;
}

function decisionPanel(result) {
  if (!result) return '';
  return `<section class="panel gov-card gov-result" aria-live="polite"><h2>${escape(result.outcome)}</h2><p>${escape(accessText(result))}</p>
    ${result.outcome === 'Deny' ? '' : detailsList([...(result.lookup ? [['Record shown', result.outcome === 'Mask' ? 'Anonymized synthetic record' : result.input.id]] : []), ['Fields returned', result.fields.join(', ')], ['Role versions', result.versions.join(', ') || 'Scoped capability'], ['Client derived from work', clientNames[result.client]]])}</section>`;
}

function toolAccessFields(lookupMode) {
  return `${select('person', 'Subject', names, 'nora')}
    ${select('token', 'Token audience', { workforce: 'Workforce', partner: 'Client or broker', member: 'Member', service: 'Service or agent' }, 'workforce')}
    ${lookupMode ? input('lookup', 'Exact synthetic member ID', '', 'required maxlength="24" autocomplete="off"') : select('resource', 'Work item', display(Object.fromEntries(Object.entries(work).filter(([, item]) => item.type !== 'member'))), 'CLM-101')}
    ${lookupMode ? '' : select('action', 'Action', { read: 'Read', edit: 'Edit', pay: 'Release payment' }, 'read')}
    ${select('environment', 'Environment', environments, 'production')}
    ${select('purpose', 'Purpose of use', { operations: 'Assigned operations', review: 'Authorized review', support: 'Member support' })}
    ${lookupMode ? '' : select('surface', 'Request surface', { Navigation: 'Navigation', API: 'API', Data: 'Data row' }, 'API')}
    ${checkbox('mfa', 'Demo session has completed MFA', true)}${checkbox('login', 'Refresh demo SSO session', true)}${checkbox('suspicious', 'Simulate an unusual sign-in location')}`;
}

export function accessScreen(route, result, id, simulation) {
  const back = simulation ? `<a class="back-link" href="${route('governance', 'controls')}">← Enforcement</a>` : '';
  if (simulation && !simulation.allowed) return `${back}${heading('Access simulation', 'Switch to the Security official in the account menu to run simulated access checks.')}`;
  const isLookup = id === 'lookup';
  const title = simulation ? 'Access simulation' : 'Check access';
  const description = simulation ? 'Test how policy responds to sample records and sign-in conditions.' : 'Run an access decision using a synthetic work item or an exact member lookup.';
  return `${back}${heading(title, description)}
    <nav class="gov-subnav" aria-label="Access check"><a href="${route('check')}"${!isLookup ? ' aria-current="page"' : ''}>Work item</a><a href="${route('check', 'lookup')}"${isLookup ? ' aria-current="page"' : ''}>Member lookup</a></nav>
    ${card(isLookup ? 'Falcor member lookup' : 'Work item decision', `${isLookup ? '<p>Try Sam Rivera with DEMO-101, DEMO-102, or DEMO-103.</p>' : '<p>The work item supplies its client. Try Nora and CLM-101 for an assigned claim.</p>'}
      ${form(isLookup ? 'lookup' : 'check', toolAccessFields(isLookup), primary(isLookup ? 'Submit member lookup' : 'Evaluate access'))}`)}
    ${decisionPanel(result)}
    ${result && result.outcome !== 'Deny' && result.input?.surface !== 'Navigation' ? card('Record activity', form('open', `${number('minutes', 'Simulated viewing time (minutes)', 2, 1, 30)}${result.input.action === 'edit' && !isLookup ? input('change', 'Synthetic replacement status', 'Reviewed') : ''}`, primary(result.input.action === 'pay' ? 'Release synthetic payment' : result.input.action === 'edit' && !isLookup ? 'Save synthetic edit' : 'Open record and log view'))) : ''}`;
}

function policies(state, actor, route, toolId) {
  const selected = Object.hasOwn(tools, toolId) ? toolId : 'edi';
  const policy = state.governance.policies[selected];
  return `${heading('Tool policies', 'Review how each tool grants access, tracks training, and handles expiry.')}
    <nav class="gov-subnav" aria-label="Tools">${Object.entries(tools).map(([id, label]) => `<a href="${route('governance', `policies-${id}`)}"${selected === id ? ' aria-current="page"' : ''}>${escape(label)}</a>`).join('')}</nav>
    ${card(tools[selected], editable(actor) ? form('policy', `${select('mode', 'Access tier', { manual: 'Manual approvals', training: 'By training', closed: 'No access' }, policy.mode)}
      ${select('reviewers', 'Approval roles', { 'edi,privacy': 'EDI lead and Privacy reviewer', 'claims,privacy': 'Claims lead and Privacy reviewer', 'edi,claims,privacy': 'EDI lead, Claims lead and Privacy reviewer' }, policy.reviewers.join(','))}
      ${select('training', 'Required training', { '': 'None', edi: 'EDI', falcor: 'Falcor' }, policy.training, false)}
      ${number('maxHours', 'Maximum grant duration (hours)', policy.maxHours, 1, 2160)}${checkbox('allowStanding', 'Allow standing assignments', policy.allowStanding)}${number('reviewDays', 'Review interval (days)', policy.reviewDays, 1, 365)}
      ${number('capHours', 'Cumulative activation maximum (hours)', policy.capHours, 1, 168)}${number('windowDays', 'Activation window (days)', policy.windowDays, 1, 90)}
      ${number('lookupLimit', 'Lookups per 10 minutes', policy.lookupLimit, 1, 50)}${number('staleMinutes', 'Deny after this refresh age (minutes)', policy.staleMinutes, 1, 60)}
      ${number('grantMinutes', 'Grant propagation (minutes)', policy.grantMinutes, 0, 60)}${number('revokeMinutes', 'Revocation propagation (minutes)', policy.revokeMinutes, 0, 60)}${input('reason', 'Reason for policy change')}`, primary('Submit policy change'), selected) : detailsList(Object.entries(policy).map(([key, value]) => [key, Array.isArray(value) ? listNames(value) : String(value)])))}`;
}

function identities(state, actor) {
  const g = state.governance;
  const rows = Object.entries(g.identities).map(([id, item]) => `<strong>${escape(names[id])}</strong><small>${escape(item.audience)} · ${escape(item.team)} · ${escape(item.status)} · ${escape(g.sessions[id] ?? 'No active session')}${item.owner ? ` · Owner ${escape(item.owner)} · Rotate by ${date(item.rotates)}` : ''}</small>`);
  const reviewable = state.grants.filter(grant => grant.reviewAt && (!grant.until || grant.until > g.now));
  return `${heading('Identity and recertification', 'Review identity events, training status, and access that needs an owner’s attestation.')}
    <div class="gov-columns">${card('Identities', list(rows))}
    <div>${['identity', 'security'].includes(actor) ? card('Record an identity event', form('identity', `${select('person', 'Identity', names)}${select('operation', 'Event', { join: 'Join or reactivate', move: 'Move teams', leave: 'Terminate and end sessions', train: 'Complete training', lapse: 'Training lapsed', rotate: 'Rotate service credential' })}${select('team', 'New team (for a move)', { Operations: 'Operations', 'Benefits Support': 'Benefits Support', Claims: 'Claims' })}${select('training', 'Training (for training events)', { edi: 'EDI', falcor: 'Falcor' })}`, primary('Apply identity event'))) : ''}
    ${card('Recertification', reviewable.length && isApprover(actor) ? form('recertify', `${select('grant', 'Assignment', Object.fromEntries(reviewable.map(grant => [grant.id, `${names[grant.person]} · ${state.roles[grant.role]?.name ?? grant.role} · review by ${date(grant.reviewAt)}`])))}${input('reason', 'Review reason')}`, `<button type="submit" class="button" name="decision" value="revoke">Request revocation</button>${primary('Attest access', 'keep')}`) : reviewable.length ? list(reviewable.map(g => `${escape(names[g.person])} · Review by ${date(g.reviewAt)}`)) : '<p>No newly governed assignments are due for review.</p>')}
    ${editable(actor) ? card('Propose a relationship change', form('relationship', `${select('person', 'External identity', { broker: names.broker, caregiver: names.caregiver, member: names.member })}${select('target', 'Relationship to record', { ...clientNames, 'DEMO-101': 'Synthetic member DEMO-101', 'DEMO-102': 'Synthetic member DEMO-102', 'DEMO-103': 'Synthetic member DEMO-103' })}${select('operation', 'Change', { add: 'Add relationship', remove: 'Remove relationship' })}${input('reason', 'Relationship and consent justification')}`, primary('Submit for approval'))) : ''}
    ${card('Standing eligibility', list(g.eligibility.map(item => `${escape(names[item.person])} · ${escape(state.roles[item.role]?.name ?? item.role)} · ${escape(clientNames[item.client])} · ${duration(item.maxHours)} maximum`)))}</div></div>`;
}

function workQueues(state, actor, route, simulation) {
  const g = state.governance;
  return `${heading('Work queues', 'Access to assigned records follows the work item and its current owner.', simulation ? '' : link(route('check'), 'Check a work item', true))}
    ${card('Claims and EDI assignments', list(Object.entries(g.assignments).map(([id, person]) => `<div><strong>${escape(work[id].label)}</strong><small>${escape(clientNames[work[id].client])} · ${escape(peoplePlus[person]?.name ?? 'Unassigned')}</small></div>${work[id].sample ? badge('Examination sample') : ''}`)))}
    ${['claims', 'edi'].includes(actor) ? card('Reassign or complete work', form('work', `${select('resource', 'Work item', display(Object.fromEntries(Object.entries(work).filter(([, item]) => item.queue && item.tool === actor))))}${select('person', 'Assign to', { '': 'Unassign or complete', ...names }, '', false)}${select('environment', 'Environment', environments, 'production')}${input('reason', 'Reason')}`, primary('Save queue assignment'))) : ''}`;
}

function releases(state, actor, route) {
  const g = state.governance;
  const rows = Object.entries(g.consumers).map(([id, item]) => `<div><strong>${escape(tools[id])}</strong><small>${escape(item.pattern)} · ${escape(item.change ?? 'Initial policy')} · checked ${date(item.applied)}${item.due ? ` · due ${date(item.due)}` : ''}</small></div>${badge(item.state)}`);
  const versions = Object.entries(g.versions).filter(([, roleVersions]) => roleVersions.length > 1).flatMap(([id, roleVersions]) => roleVersions.slice(0, -1).filter(item => !item.retired).map(item => [`${id}|${item.version}`, `${item.name} · v${item.version}`]));
  return `${heading('Publishing and downstream tools', 'Track signed role versions, staged releases, downstream refresh, and drift.')}
    ${card('Consumer status', `${list(rows)}${editable(actor) ? form('consumer', `${select('tool', 'Tool', tools)}${select('mode', 'Simulate state', { paused: 'Pause refresh', drift: 'Report a drift mismatch', current: 'Reconcile and resume' })}`, primary('Apply simulation')) : ''}`)}
    ${card('Role versions', g.releases.length ? list(g.releases.map(item => `<a href="${route('requests', item.request)}">${escape(state.roles[item.role]?.name ?? item.role)} · v${item.version}</a><small>${date(item.at)}</small>`)) : '<p>Approved role proposals appear after staged publication.</p>')}
    ${versions.length && editable(actor) ? card('Propose rollback', form('rollback', `${select('version', 'Restore this version as a new proposal', Object.fromEntries(versions))}${input('reason', 'Reason for rollback')}`, primary('Submit rollback for approval'))) : ''}`;
}

function privacy(state, actor, route) {
  const g = state.governance;
  return `${heading('Sensitive-member controls', 'Review synthetic classifications, approved groups, and lookup monitoring.', link(route('check', 'lookup'), 'Try member lookup', true))}
    ${card('Classifications', list(Object.entries(work).filter(([, item]) => item.type === 'member').map(([id, item]) => `<strong>${escape(id)}</strong><small>${escape(clientNames[item.client])}</small>${badge(privacyOptions[g.privacy[id] ?? ''])}`)))}
    ${card('Approved access groups', list(['vip-reviewer', 'risk-reviewer'].map(role => `${escape(state.roles[role]?.name ?? role)} · ${new Set(state.grants.filter(grant => grant.role === role && (!grant.until || grant.until > g.now) && (!grant.from || grant.from <= g.now)).map(grant => grant.person)).size} active holders`)))}
    ${editable(actor) ? card('Propose a classification change', form('privacy', `${select('resource', 'Synthetic member', Object.fromEntries(Object.keys(work).filter(id => work[id].type === 'member').map(id => [id, id])))}${select('classification', 'Classification', privacyOptions, '', false)}${input('reason', 'Reason for reclassification')}`, primary('Submit for approval'))) : ''}
    ${isApprover(actor) ? card('Privacy alerts', list(g.events.filter(item => item.type === 'Alert').map(item => `${date(item.at)} · ${escape(item.message)}`))) : ''}`;
}

function audit(state, actor, route, result) {
  if (!['privacy', 'security'].includes(actor)) return heading('Audit', 'Switch to the Privacy reviewer or Security official to inspect access evidence.');
  const g = state.governance;
  const eventList = g.events.slice(0, 40).map(event => details(`${date(event.at)} · ${event.type} · ${event.message}`, detailsList([
    ['Actor', actorName(event.actor)], ['Subject', event.subject ? names[event.subject] ?? event.subject : '—'], ['Reason', event.reason ?? '—'], ['Resource', event.resource ?? '—'],
    ['Role versions', event.versions?.join(', ') ?? '—'], ['Client reach', (event.reach ?? (clientNames[event.client] ? [event.client] : [])).map(id => clientNames[id]).join(', ')],
    ['Lookup identifier hash', event.hash ?? '—'], ['Results', event.resultCount ?? '—'], ['Fields', event.fields?.join(', ') ?? '—'], ['View duration (minutes)', event.duration ?? '—'],
    ['Before', event.before ? JSON.stringify(event.before) : '—'], ['After', event.after ? JSON.stringify(event.after) : '—'], ['Attestation', event.attestation ?? '—'],
  ]) + (event.request ? link(route('requests', event.request), 'View request') : '')));
  const usage = Object.entries(names).map(([id, name]) => {
    const events = g.events.filter(e => e.subject === id && e.tool && e.outcome === 'Allow');
    const grants = allGrants(state).filter(grant => grant.person === id);
    const roles = grants.map(grant => grant.role);
    const actions = effectivePermissions(state.roles, grants).map(key => permissions[key]?.name ?? key);
    return `<strong>${escape(name)}</strong><small>${escape(rolesText(state, [...new Set(roles)]) || 'No active assignments')} · ${events.length} allowed actions${events.length ? ` across ${escape(toolsText([...new Set(events.map(item => item.tool))]))} · last seen ${date(events[0].at)}` : ' · no usage recorded'}</small>${actions.length ? `<small>${escape(actions.join(', '))}</small>` : ''}`;
  });
  return `${heading('Access audit', 'See who held access, who used it, and which role version supported a decision.')}
    ${card('Reconstruct access at a point in time', form('replay', `${select('resource', 'Resource', display(work), 'CLM-101')}${select('environment', 'Environment', environments, 'production')}${select('action', 'Action', { read: 'Read', edit: 'Edit', pay: 'Release payment' }, 'read')}${input('time', 'As of', isoLocal(g.now), 'type="datetime-local" required')}`, primary('Run reconstruction')) + (result ? `<div class="gov-columns"><div><h3>Could access</h3>${result.could.length ? list(result.could.map(item => `${escape(names[item.person])} · ${escape(item.outcome)} · ${escape(item.versions.join(', '))}`)) : '<p>No authorized identities at this time.</p>'}</div><div><h3>Did access in the prior 24 hours</h3>${result.did.length ? list(result.did.map(item => `${escape(names[item.subject])} · ${date(item.at)}`)) : '<p>No record views or edits for that period.</p>'}</div></div>` : ''))}
    ${card('Audit a cross-client read', form('reach', select('person', 'Reporting subject', names), primary('Run and log report reach')))}
    ${card('Usage by identity', list(usage))}
    ${card('Recent evidence', eventList.join(''))}`;
}

function controls(state, actor, route, simulation) {
  const g = state.governance;
  const openSimulator = simulation?.allowed ? link(route('check'), 'Open access simulator', true) : '';
  return `${heading('Enforcement simulation', 'Exercise the same fail-closed cases a production service must enforce.', openSimulator)}
    ${card('Control status', detailsList([['Identity directory', g.available ? 'Available' : 'Unavailable'], ['Signature verification', g.controls.signature ? 'Trusted demo key' : 'Verification failure'], ['Database roles', g.controls.database ? 'Scopes isolated' : 'Privilege verification failed']]))}
    ${actor === 'security' ? card('Test a failure', form('control', `${select('control', 'Control', { available: 'Identity directory', signature: 'Role and policy signature verification', database: 'Database role isolation' })}${select('status', 'Test outcome', { valid: 'Healthy', failed: 'Fail closed' })}`, primary('Set demo control state'))) : ''}
    ${actor === 'security' ? card('Initialize a fresh environment', form('first-admin', `${select('environment', 'Environment', environments, 'staging')}${select('person', 'First access administrator', names, 'maya')}${input('reason', 'Reason')}`, primary('Record first administrator grant'))) : ''}
    ${card('Production verification', '<p>This prototype simulates policy outcomes. Production controls require authorization at the request and data layers, an independently held signing key, verified snapshots, audience-bound sessions, isolated database privileges, and tamper-evident audit delivery to monitoring.</p>')}`;
}

export function governanceScreen(state, actor, route, id, auditResult, simulation) {
  const [area = 'policies', toolId] = (id ?? 'policies').split('-');
  const selected = Object.hasOwn(areas, area) ? area : 'policies';
  const screens = { policies: () => policies(state, actor, route, toolId), identities: () => identities(state, actor), work: () => workQueues(state, actor, route, simulation), releases: () => releases(state, actor, route), privacy: () => privacy(state, actor, route), audit: () => audit(state, actor, route, auditResult), controls: () => controls(state, actor, route, simulation) };
  return `<nav class="gov-subnav" aria-label="Governance sections">${Object.entries(areas).map(([key, label]) => `<a href="${route('governance', key)}"${key === selected ? ' aria-current="page"' : ''}>${escape(label)}</a>`).join('')}</nav>${screens[selected]()}`;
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
    Object.assign(baseGrant, { person: item.person, role: item.role, client: item.client, scope: 'client', tool: roleTool(state.roles[item.role]), source: 'Activation' });
  } else if (action === 'breakglass') {
    const item = work[data.resource];
    const role = state.grants.find(grant => grant.person === data.person && grant.client === item?.client && state.roles[grant.role]?.emergency === 'Invoke' && roleTool(state.roles[grant.role]) === item?.tool);
    if (!role) return { error: 'Choose a person with an eligible role for this tool and client.' };
    Object.assign(baseGrant, { role: role.role, client: item.client, resource: data.resource, scope: 'client', tool: item.tool, source: 'Emergency', duration: 1 });
  } else if (action === 'bootstrap') {
    Object.assign(baseGrant, { person: 'bootstrapOperator', role: 'fresh-admin', client: 'redwood', scope: 'platform', tool: 'platform', source: 'Bootstrap' });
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
  if (requestTypes.includes(action)) {
    const result = requestPayload(state, action, data, actor);
    return result.error ? result : submit(result.input);
  }
  switch (action) {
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
      return submit({ kind: 'definition', target: role, before: state.roles[role] ?? null, after, label: `Restore ${prior.name} v${oldVersion}`, reason: data.reason });
    }
    case 'policy': {
      const after = { mode: data.mode, reviewers: data.reviewers.split(','), training: data.training, allowStanding: data.allowStanding === 'on' };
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
    case 'privacy': return submit({ kind: 'privacy', target: data.resource, before: g.privacy[data.resource] ?? '', after: data.classification, reason: data.reason, label: `Classification change for ${data.resource}` });
    case 'reach': return checkReportReach(state, data.person, actor);
    case 'first-admin': return response(completeBootstrap(state, actor, data.environment, data.person, data.reason), 'Bootstrap completed.');
    case 'identity': return response(identityChange(state, actor, data.person, data.operation, data.training, data.team), 'Identity event recorded.');
    case 'work': return response(changeAssignment(state, actor, data.resource, data.person, data.reason, data.environment), 'Work assignment updated.');
    case 'recertify': return response(recertify(state, actor, data.grant, data.decision === 'keep', data.reason), data.decision === 'keep' ? 'Recertification recorded.' : 'Revocation sent for review.');
    case 'consumer': {
      if (!editable(actor) || !g.consumers[data.tool]) return { error: 'Switch to an access administrator.' };
      const item = g.consumers[data.tool];
      item.state = data.mode;
      if (data.mode === 'current') { item.applied = g.now; item.alerted = false; delete item.due; }
      record(state, data.mode === 'drift' ? 'Drift alert' : 'Consumer status', actor, `${tools[data.tool]} · ${data.mode}`, { tool: data.tool });
      return { message: 'Consumer status updated.' };
    }
    case 'control': {
      if (actor !== 'security') return { error: 'Switch to the Security official.' };
      const healthy = data.status === 'valid';
      if (data.control === 'available') g.available = healthy;
      else if (Object.hasOwn(g.controls, data.control)) g.controls[data.control] = healthy;
      record(state, 'Control test', actor, `${data.control} · ${data.status}`);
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
      const input = { person: data.person, id: action === 'lookup' ? data.lookup.trim().toUpperCase() : data.resource, action: data.action ?? 'read', environment: data.environment, token: data.token, mfa: data.mfa === 'on', purpose: data.purpose, suspicious: data.suspicious === 'on', surface: data.surface ?? 'API' };
      if (data.login === 'on' && input.mfa && g.identities[input.person]?.status === 'active' && input.token === g.identities[input.person].audience) {
        g.sessions[input.person] = 'Active';
        (g.sessionEnds ??= {})[input.person] = g.now + 8 * hours;
      }
      if (action === 'check' && work[input.id]?.type === 'member') return { error: 'Use the exact member lookup for this resource.' };
      const result = action === 'lookup' ? lookup(state, input, data.hash) : checkAccess(state, input);
      if (action === 'check') logDecision(state, input, result);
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
        record(state, 'Work state saved', input.person, 'Updated synthetic work and duty history.', { resource: input.id });
      } else logDecision(state, input, result, { opened: true, duration: Number(data.minutes) });
      return { result: { ...result, input }, message: result.outcome === 'Deny' ? 'Access was rechecked.' : 'Record activity logged.' };
    }
    case 'replay': {
      if (!['privacy', 'security'].includes(actor)) return { error: 'Use an authorized audit identity.' };
      const at = Date.parse(data.time) + 59_999;
      const result = replay(state, Math.min(at, g.now), { id: data.resource, environment: data.environment, action: data.action });
      if (!result) return { error: 'Choose a time after the first policy snapshot.' };
      record(state, 'Audit replay', actor, 'Reconstructed access using the policy snapshot for the selected time.', { resource: data.resource, reach: result.could.map(item => item.client).filter((id, index, list) => list.indexOf(id) === index) }, false);
      return { auditResult: result };
    }
    default: return { error: 'Choose a valid prototype action.' };
  }
}
