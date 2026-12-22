import { allGrants, clients, people, permissions, sampleRoles, unique, resolvedPermissions } from './model.js';
import { activeException, approvalPolicy, controlNames, demoEntitlements, demoSubjects, grantAuthority, phiLookupSystems, reviewerIds, rulesOf, teams } from './demo-controls.js';
import { accessTier, classEditors, classRequestVisible, coveringTeams, delegationDecision, matchingRestriction, maySeeClass, mayUseClass, operatorWork, partnerContract, partnerContracts, requestCoverage, reviewerAvailable, sensitiveClass, tiers } from './operator-access.js';

export const hours = 3_600_000;
export const day = 24 * hours;
export const peoplePlus = {
  ...people,
  broker: { name: 'Avery Ellis', job: 'External broker' },
  member: { name: 'Fictional member', job: 'Member portal user' },
  caregiver: { name: 'Fictional caregiver', job: 'Authorized representative' },
  provider: { name: 'Fictional provider', job: 'Treating provider' },
  newOperator: { name: 'Alicia Reed', job: 'Operations specialist' },
  intake: { name: 'EDI intake', job: 'Service identity' },
  agent: { name: 'Intake assistant', job: 'Agent identity' },
  bootstrapOperator: { name: 'Taylor Moss', job: 'Nominated bootstrap operator' },
  bootstrapIdentityNominee: { name: 'Quinn Lee', job: 'Nominated bootstrap operator' },
  engineer: { name: 'Harper Lin', job: 'Platform engineer' },
  trainee: { name: 'Riley Park', job: 'Claims associate' },
  claimsLead: { name: 'Drew Patel', job: 'Claims lead' },
};
export const actors = {
  admin: { name: 'Alex Morgan', duty: 'Access administrator and role author' },
  edi: { name: 'Casey Lee', duty: 'EDI lead and role approver' },
  claims: { name: 'Drew Patel', duty: 'Claims lead and role approver' },
  privacy: { name: 'Robin Diaz', duty: 'Privacy reviewer and auditor' },
  security: { name: 'Taylor Moss', duty: 'Security official and bootstrap nominee' },
  identity: { name: 'Quinn Lee', duty: 'Identity administrator' },
  jordan: { name: people.jordan.name, duty: 'Workforce requester', person: 'jordan' },
  sam: { name: people.sam.name, duty: 'Workforce requester', person: 'sam' },
  engineer: { name: peoplePlus.engineer.name, duty: 'Platform engineer', person: 'engineer', operator: true },
};
export const tools = {
  platform: 'Neo platform', plans: 'Plan Intentions', edi: 'EDI', claims: 'Claims', falcor: 'Falcor',
  insights: 'Conversational Insights', reporting: 'Governed reports', zendesk: 'Zendesk',
};
export const networks = {
  summit: { name: 'Summit Network', client: 'redwood' },
  river: { name: 'River Network', client: 'redwood' },
  cedar: { name: 'Cedar Network', client: 'cedar' },
  orchard: { name: 'Orchard Network', client: 'northstar' },
};
export const defaultNetwork = { redwood: 'summit', cedar: 'cedar', northstar: 'orchard' };
export const environments = { production: 'Production', staging: 'Staging', test: 'Test', development: 'Development' };
const initialAssignments = { 'EDI-101': 'priya', 'CLM-101': 'nora', 'CLM-102': 'leon' };

export function requestEnvironment(request) {
  if (request.grants?.length) return request.grants[0].environment ?? 'production';
  if (request.kind === 'remove') return request.before?.environment ?? 'production';
  return request.after?.environment;
}

export function requestInEnvironment(request, environment) {
  const target = requestEnvironment(request);
  return !environment || !target || target === environment;
}

export function grantsInEnvironment(state, environment) {
  return allGrants(state).filter(grant => !environment || (grant.environment ?? 'production') === environment);
}

export function eventsInEnvironment(state, environment, actor) {
  const { events, requests } = state.governance;
  if (!environment) return events;
  const requestsById = new Map(requests.map(request => [request.id, request]));
  return events.filter(event => {
    const request = requestsById.get(event.request);
    const classification = event.classification && sensitiveClass(state.governance, event.classification);
    if (actor && ((request && !classRequestVisible(state.governance, request, actor)) || (classification && !maySeeClass(classification, actor)))) return false;
    if (event.environment) return event.environment === environment;
    return request ? requestInEnvironment(request, environment)
      : (event.after?.environment ?? event.before?.environment ?? 'production') === environment;
  });
}

export function queueAssignments(governance, environment = 'production') {
  if (environment === 'production' || !governance.demo) return governance.assignments;
  return governance.environmentAssignments?.[environment] ?? initialAssignments;
}

export const scopeTypes = {
  client: 'Client', network: 'Network', team: 'Team', tool: 'Tool within a client', platform: 'Platform',
  bounded: 'Named clients', sample: 'Examination sample', 'client-assignment': 'Client assignment',
};
export const defaultPolicies = Object.fromEntries(Object.keys(tools).filter(key => key !== 'zendesk').map(key => [key, {
  mode: key === 'falcor' ? 'training' : 'manual', reviewers: [key === 'claims' ? 'claims' : 'edi', 'privacy'],
  training: ['falcor', 'edi'].includes(key) ? key : '', maxHours: 720, reviewDays: 90,
  capHours: 16, windowDays: 7, lookupLimit: 3, staleMinutes: 5, grantMinutes: 4, revokeMinutes: 1, allowStanding: key === 'plans',
}]));
export const work = {
  'PLAN-101': { label: 'Plan draft PLAN-101', tool: 'plans', client: 'redwood', type: 'plan', read: 'view', edit: 'edit', data: 'none' },
  'EDI-101': { label: 'Feed exception EDI-101', tool: 'edi', client: 'redwood', type: 'feed', read: 'edi-read', edit: 'edi-edit', data: 'masked', queue: true },
  'EDI-102': { label: 'Partner configuration EDI-102', tool: 'edi', client: 'redwood', type: 'configuration', network: 'river', read: 'edi-read', edit: 'edi-edit', data: 'none' },
  'INTAKE-01': { label: 'Intake staging record', tool: 'edi', client: 'redwood', type: 'intake', read: 'feed-write', edit: 'feed-write', data: 'none' },
  'CLM-101': { label: 'Assigned claim CLM-101', tool: 'claims', client: 'redwood', type: 'claim', read: 'claim-read', edit: 'claim-edit', pay: 'claim-pay', data: 'identified', queue: true, member: 'DEMO-101' },
  'CLM-102': { label: 'Examination sample CLM-102', tool: 'claims', client: 'cedar', type: 'claim', read: 'claim-read', edit: 'claim-edit', pay: 'claim-pay', data: 'identified', queue: true, sample: true, member: 'DEMO-102' },
  'DEMO-101': { label: 'Synthetic standard member', tool: 'falcor', client: 'redwood', type: 'member', read: 'member-lookup', data: 'identified' },
  'DEMO-102': { label: 'Synthetic VIP member', tool: 'falcor', client: 'cedar', type: 'member', read: 'member-lookup', data: 'identified', privacy: 'vip' },
  'DEMO-103': { label: 'Synthetic high-risk member', tool: 'falcor', client: 'redwood', type: 'member', read: 'member-lookup', data: 'identified', privacy: 'risk' },
  'CI-101': { label: 'Conversation transcript CI-101', tool: 'insights', client: 'redwood', type: 'transcript', read: 'insight-read', data: 'masked' },
  'CI-102': { label: 'Saved search, export or shared summary', tool: 'insights', client: 'redwood', type: 'derived', source: 'CI-101', read: 'insight-read', data: 'masked' },
  'CI-SUMMARY': { label: 'Conversation summary', source: 'CI-101', demo: true },
  'CI-INDEX': { label: 'Search index result', source: 'CI-101', demo: true },
  'CI-EMBEDDING': { label: 'Embedding search result', source: 'CI-101', demo: true },
  'CI-EXPORT': { label: 'Exported summary', source: 'CI-101', demo: true },
  'CI-LINK': { label: 'Shared link or cached view', source: 'CI-101', demo: true },
  'CI-REPORT': { label: 'Scheduled Insights report', source: 'CI-101', demo: true },
  'RPT-101': { label: 'De-identified report · Redwood Works', tool: 'reporting', client: 'redwood', type: 'report', read: 'report-read', data: 'none' },
  'RPT-102': { label: 'De-identified report · Cedar & Co.', tool: 'reporting', client: 'cedar', type: 'report', read: 'report-read', data: 'none' },
  'RPT-103': { label: 'De-identified report · Northstar Foods', tool: 'reporting', client: 'northstar', type: 'report', read: 'report-read', data: 'none' },
  ...operatorWork,
  'DEMO-104': { label: 'Synthetic member', tool: 'falcor', client: 'redwood', type: 'member', read: 'member-lookup', data: 'identified', privacy: 'ch-on-ch', operator: true },
  'DEMO-105': { label: 'Synthetic member', tool: 'falcor', client: 'redwood', type: 'member', read: 'member-lookup', data: 'identified', privacy: 'elite', operator: true },
};
const consumers = { edi: 'Signed snapshot', claims: 'Live decision', falcor: 'Signed snapshot', insights: 'Change events', reporting: 'Live decision', plans: 'Live decision', platform: 'Live decision' };
const seedGrants = [
  ['priya', 'redwood', 'edi-analyst'], ['nora', 'redwood', 'claims-examiner'], ['maya', 'redwood', 'claims-lead'],
  ['sam', 'redwood', 'falcor-associate'], ['sam', 'cedar', 'falcor-associate'], ['sam', 'redwood', 'insights-reader'], ['priya', 'redwood', 'insights-reader'],
  ['broker', 'redwood', 'broker-reporting'], ['member', 'redwood', 'member-self'], ['caregiver', 'redwood', 'member-self'],
];
export const templates = {
  edi: { label: 'EDI analyst onboarding', people: ['jordan', 'sam'], role: 'edi-analyst', client: 'redwood', scope: 'network' },
  claims: { label: 'Claims coverage', people: ['leon', 'priya'], role: 'claims-examiner', client: 'redwood', scope: 'client' },
};

export function rolePermissions(state, roleId) {
  return resolvedPermissions(state.roles, roleId);
}

export function roleTool(role) {
  return role?.tool || permissions[role?.permissions[0]]?.tool || 'plans';
}

export function ensureGovernance(state) {
  if (state.governance) return state.governance;
  const now = Date.now();
  for (const [id, role] of Object.entries(sampleRoles)) state.roles[id] ??= structuredClone(role);
  const prototypePeople = ['provider', 'newOperator', 'bootstrapIdentityNominee', 'engineer', 'trainee', 'claimsLead'];
  const identities = Object.fromEntries(Object.keys(peoplePlus).filter(id => !prototypePeople.includes(id)).map(id => [id, {
    status: 'active', audience: id === 'broker' ? 'partner' : ['member', 'caregiver'].includes(id) ? 'member' : ['intake', 'agent'].includes(id) ? 'service' : 'workforce',
    team: ['maya', 'priya'].includes(id) ? 'Benefits Support' : 'Operations', training: id === 'jordan' ? {} : { edi: now + 30 * day, falcor: now + 30 * day },
    ...(id === 'intake' || id === 'agent' ? { owner: 'Alex Morgan', rotates: now + 30 * day } : {}),
  }]));
  state.grants.push(...seedGrants.map(([person, client, role], i) => ({ id: `governed-seed-${i}`, person, client, role, source: 'Published example', environment: 'production', from: now - day })));
  state.governance = {
    now, identities, available: true, policies: structuredClone(defaultPolicies), requests: [], events: [], timeline: [],
    assignments: { ...initialAssignments },
    privacy: { 'DEMO-102': 'vip', 'DEMO-103': 'risk' }, sessions: {},
    relationships: { broker: ['redwood'], member: ['DEMO-101'] },
    eligibility: [{ person: 'sam', role: 'edi-analyst', client: 'redwood', maxHours: 8 }],
    releases: [], consumers: Object.fromEntries(Object.entries(consumers).map(([key, pattern]) => [key, { pattern, state: 'current', applied: now }])),
    versions: {}, phase: 'initialized', bootstrap: { production: true, staging: false, test: false, development: false },
    controls: { signature: true, database: true },
  };
  for (const [id, role] of Object.entries(state.roles)) {
    role.version ??= 1;
    role.signed ??= true;
    state.governance.versions[id] = [{ ...structuredClone(role), at: now, actor: 'system' }];
  }
  record(state, 'Initialized', 'system', 'Loaded the synthetic policy and existing assignments.');
  return state.governance;
}

export function record(state, type, actor, message, detail = {}, snapshot = true) {
  const g = state.governance;
  g.events.unshift({ id: crypto.randomUUID(), at: g.now, type, actor, message, ...structuredClone(detail) });
  if (snapshot) {
    const { now, identities, available, policies, assignments, environmentAssignments, privacy, relationships, consumers, controls, capabilities, claimActions, demo, operator } = g;
    g.timeline.push(structuredClone({ at: now, roles: state.roles, grants: state.grants,
      governance: { now, identities, available, policies, assignments, environmentAssignments, privacy, relationships, consumers, controls, capabilities, claimActions, operator, demo: demo ? { rules: demo.rules, phiLookup: demo.phiLookup } : undefined } }));
  }
}

const audience = (person, state) => state.governance.identities[person]?.audience;
const version = (state, role) => state.roles[role]?.version ?? 0;
const isSensitiveRole = (state, id) => rolePermissions(state, id).some(permission => permission.startsWith('restricted'))
  || rulesOf(state.governance, 'group').some(rule => rule.role === id);
const dataClassOf = accessTier;
const isWrite = permission => /edit|write|pay|manage|bootstrap|reassign/.test(permission);
const grantIdentity = grant => [grant.person, grant.role, grant.environment ?? 'production', grant.scope ?? 'client', grant.client, ['network', 'team'].includes(grant.scope) ? grant.scopeValue : '', grant.resource ?? '', (grant.clients ?? []).join(',')].join('|');

function authorizedGrantor(state, actor, role, scope, roleId, client) {
  const delegated = grantAuthority(state, actor, roleId, client);
  if (delegated !== undefined && !['platform', 'bounded'].includes(scope)) return delegated;
  const restricted = ['bootstrap', 'restricted-vip', 'restricted-risk', 'manage'].some(p => role.permissions.includes(p));
  if (restricted || ['platform', 'bounded'].includes(scope)) return ['admin', 'security'].includes(actor);
  return actor === 'admin' || (actor === 'edi' && roleTool(role) === 'edi') || (actor === 'claims' && roleTool(role) === 'claims');
}

function overlaps(a, b) {
  return (a.from ?? 0) < (b.until ?? Infinity) && (b.from ?? 0) < (a.until ?? Infinity);
}

export function checkGrant(state, grant, requester, except) {
  const { role: id, person, client, environment, scope, resource, tool } = grant;
  const g = state.governance;
  const role = state.roles[id];
  if (!role || (!clients[client] && scope !== 'platform') || !environments[environment] || !scopeTypes[scope] || !g.policies[tool]) return 'Choose a role, a valid scope, a tool, and an environment.';
  if ((role.scopes ?? ['client', 'tool']).includes(scope) === false) return 'This role cannot be assigned at that scope.';
  if (id === 'fresh-admin' && grant.source !== 'Bootstrap') return 'Use a bootstrap activation in a fresh environment.';
  if (!g.identities[person] || g.identities[person].status !== 'active') return 'The recipient must have an active identity.';
  if (g.operator?.approvers[requester]?.person === person) return 'A lead cannot assign access to themselves.';
  if (role.operatorFlow && grant.source !== role.operatorFlow) return 'Request this role from the work it applies to.';
  const memberClass = rulesOf(g, 'group').find(item => item.role === id);
  const parentClass = memberClass?.parent && sensitiveClass(g, memberClass.parent);
  if ([memberClass, parentClass].filter(Boolean).some(rule => !mayUseClass(rule, person, g.identities[person])
    || (requester && !grant.requestedForSelf && rule.grantors && !rule.grantors.includes(requester)))) return 'The sensitive access policy does not permit this assignment.';
  const exact = work[resource];
  const restriction = matchingRestriction(g, person, { client, tool, network: exact?.network ?? (scope === 'network' ? grant.scopeValue : defaultNetwork[client]), classification: memberClass?.parent ?? memberClass?.key ?? g.privacy[exact?.member ?? resource] ?? exact?.privacy });
  if (restriction) {
    const requirement = { country: 'worker country', entity: 'employing entity' }[restriction.attribute];
    return `Assignment blocked by ${restriction.label}.${requirement ? ` This scope requires ${requirement} ${restriction.required}.` : ''}`;
  }
  if (scope === 'bounded' && grant.clients?.some(target => matchingRestriction(g, person, { client: target, tool, network: defaultNetwork[target], classification: memberClass?.key }))) return 'A restriction blocks access for one of these clients.';
  if (requester && ['admin', 'edi', 'claims', 'security'].includes(requester) && !authorizedGrantor(state, requester, role, scope, id, client)
    && !delegationDecision(state, requester, grant) && !memberClass?.grantors?.includes(requester)) return 'Your granting role cannot submit this assignment.';
  if (scope === 'client-assignment' && !g.operator?.clientAssignments.some(item => item.person === person && item.client === client)
    && !['Activation', 'Client cover'].includes(grant.source)) return 'This role requires a recorded client assignment or approved cover.';
  if (grant.task && (g.operator?.tasks[grant.task]?.status !== 'Open' || g.operator.tasks[grant.task].person !== person)) return 'This investigation is closed or assigned to someone else.';
  if (roleTool(role) !== tool) return 'Choose the tool associated with this role.';
  if (approvalPolicy(state, tool, person).mode === 'closed' && !['Emergency', 'Bootstrap'].includes(grant.source)) return 'The applicable policy is set to no access.';
  if (scope === 'bounded' && (!role.crossClient || !grant.clients?.length || grant.clients.some(id => !clients[id]))) return 'Choose the named clients for this cross-client role.';
  if (scope === 'sample' && (!work[resource]?.sample || work[resource]?.client !== client)) return 'Choose a sample belonging to the selected client.';
  if (scope === 'network' && networks[grant.scopeValue]?.client !== client) return 'Choose the named network for this client.';
  if (scope === 'team' && grant.scopeValue !== g.identities[person].team) return 'Choose the recipient’s current team.';
  if (grant.until && grant.until <= (grant.from ?? g.now)) return 'The end must be after the start.';
  if (g.identities[person].audience === 'service' || role.permissions.includes('feed-write')) return 'Use a short-lived service capability for this access.';
  const current = state.grants.filter(item => item.id !== except && item.person === person && overlaps(item, grant));
  if (current.some(item => grantIdentity({ ...item, tool }) === grantIdentity(grant))) return 'This person already has this role for this scope and time.';
  if (current.some(item => (id === 'fresh-admin' || item.role === 'fresh-admin') && (item.environment ?? 'production') === environment)) return 'Bootstrap access cannot be combined with standing roles in this environment.';
  return '';
}

export function reviewersFor(state, request) {
  if (state.governance.operator && (request.kind === 'privacy' || (request.kind === 'demo-control' && request.after?.kind === 'group'))) {
    return ['privacy', 'security', 'edi'].filter(id => id !== request.requester).slice(0, 2);
  }
  if (['definition', 'policy', 'privacy', 'relationship', 'capability', 'bootstrap', 'demo-control'].includes(request.kind)) return request.kind === 'bootstrap' ? ['claims', 'privacy'] : ['edi', 'privacy'];
  if (request.kind === 'breakglass') return [];
  const grant = request.grants?.[0];
  const policy = approvalPolicy(state, grant?.tool ?? request.policyTool ?? 'plans', grant?.person ?? request.before?.person);
  const count = policy.reviewerCount ?? policy.reviewers.length;
  const reviewers = policy.reviewers.filter(id => id !== request.requester).slice(0, count);
  if (!policy.reviewerCount && reviewers.length < count) reviewers.push(['edi', 'claims', 'privacy', 'security'].find(id => id !== request.requester && !reviewers.includes(id)));
  if (grant && (grant.scope === 'bounded' || grant.environment === 'production' && rolePermissions(state, grant.role).some(isWrite)
      || isSensitiveRole(state, grant.role) || ['activate', 'eligibility'].includes(request.kind))) {
    const independent = unique([reviewers[0], 'privacy', ...reviewers]).filter(id => id && id !== request.requester);
    if (state.governance.demo) for (const id of policy.reviewers) {
      if (independent.length >= 2) break;
      if (id !== request.requester && !independent.includes(id)) independent.push(id);
    }
    return independent;
  }
  return unique(reviewers);
}

export function validateDefinition(state, id, candidate) {
  if (!candidate) {
    if (allGrants(state).some(g => g.role === id) || state.grants.some(g => g.role === id && (!g.until || g.until > state.governance.now))) return 'Remove this role from its active or scheduled assignments first.';
    if (Object.values(state.roles).some(role => role.parent === id) || state.governance.eligibility.some(item => item.role === id)) return 'Remove relationships and eligibility that depend on this role first.';
    return '';
  }
  if (Object.entries(state.roles).some(([key, role]) => key !== id && role.name.toLowerCase() === candidate.name.toLowerCase())) return 'Choose a unique role name.';
  if (candidate.parent && !state.roles[candidate.parent]) return 'Choose a published parent role.';
  let parent = candidate.parent;
  const seen = new Set([id]);
  while (parent) {
    if (seen.has(parent)) return 'Choose a parent outside this role’s own hierarchy.';
    seen.add(parent);
    parent = state.roles[parent]?.parent;
  }
  return '';
}

function requestProblem(state, request) {
  const { kind, grants, requester, target, before, after } = request;
  if (kind === 'definition') {
    if (JSON.stringify(state.roles[target] ?? null) !== JSON.stringify(before)) return 'The published role changed. Submit a fresh proposal.';
    return validateDefinition(state, target, after);
  }
  if (kind === 'demo-control') {
    if (JSON.stringify(state.governance.demo.rules[target] ?? null) !== JSON.stringify(before)) return 'This control has changed. Submit it again.';
    if (after.kind === 'group' && after.role !== before?.role && (state.grants.some(grant => grant.role === after.role && (!grant.until || grant.until > state.governance.now))
      || state.governance.requests.some(item => ['pending', 'training'].includes(item.status) && item.grants?.some(grant => grant.role === after.role)))) return 'Publish and select a dedicated role with no existing or pending assignments.';
    if (after.kind === 'coverage' && (![after.owner, ...after.reviewers].every(id => reviewerAvailable(state.governance, id)))) return 'Choose a trained owner and trained covering reviewers.';
    return '';
  }
  if (kind === 'capability' && state.governance.demo) {
    const identity = state.governance.identities[after.person];
    if (identity?.audience !== 'service' || identity.status !== 'active' || !identity.owner || identity.rotates <= state.governance.now) return 'Choose an active service with an owner and current credentials.';
    if (work[after.id]?.type !== 'intake' || after.action !== 'edit' || !environments[after.environment] || !Number.isInteger(after.minutes) || after.minutes < 1 || after.minutes > (after.environment === 'production' ? 10 : 30)) return 'Choose a permitted intake action. Production capabilities are limited to ten minutes.';
  }
  if (kind === 'policy') return JSON.stringify(state.governance.policies[target]) === JSON.stringify(before) ? '' : 'The policy changed. Submit it again.';
  if (kind === 'privacy') return (state.governance.privacy[target] ?? '') === before ? '' : 'The classification changed. Submit it again.';
  if (kind === 'relationship') return JSON.stringify(state.governance.relationships[target] ?? []) === JSON.stringify(before) ? '' : 'The relationship changed. Submit it again.';
  if (kind === 'bootstrap' && state.governance.demo) {
    const environment = grants[0]?.environment;
    if (state.governance.bootstrap[environment] || !bootstrapNominees(state.governance, environment).includes(requester)
      || allGrants(state).some(grant => grant.role === 'fresh-admin' && grant.environment === environment)) return 'That environment already has bootstrap access or is closed.';
  }
  if (request.replaces) {
    if (JSON.stringify(state.grants.find(item => item.id === request.replaces)) !== JSON.stringify(before) || (before.until && before.until <= state.governance.now)) return 'The assignment changed. Submit a fresh request.';
    if (!request.recertification && !authorizedGrantor(state, requester, state.roles[before.role], before.scope, before.role, before.client)) return 'Your granting role cannot replace or revoke this assignment.';
  }
  for (const grant of grants ?? []) {
    const from = Math.max(grant.from ?? state.governance.now, state.governance.now);
    const until = grant.duration ? from + grant.duration * hours : grant.until;
    const error = checkGrant(state, { ...grant, from, until }, requester, request.replaces);
    if (error) return error;
  }
  return '';
}

function propagate(state, type, target, selected = Object.keys(tools)) {
  const g = state.governance;
  const revision = g.demo ? ++g.demo.sequence : 0;
  for (const [tool, consumer] of Object.entries(g.consumers)) {
    if (g.demo && selected.includes(tool)) {
      consumer.expected = revision;
      consumer.deliveries ??= [];
      consumer.deliveries.unshift({ revision, type, change: target, at: g.now });
      consumer.deliveries = consumer.deliveries.slice(0, 20);
    }
    if (!selected.includes(tool) || (consumer.state !== 'current' && consumer.state !== 'pending')) continue;
    const latency = type === 'revocation' ? g.policies[tool].revokeMinutes : g.policies[tool].grantMinutes;
    if (consumer.pattern === 'Live decision') {
      consumer.state = 'current';
      consumer.applied = g.now;
      consumer.change = target;
      if (g.demo) synchronizeDemoConsumer(state, tool);
    } else {
      consumer.state = 'pending';
      consumer.due = Math.min(consumer.due ?? Infinity, g.now + latency * 60_000);
      consumer.change = target;
      if (g.demo && type === 'revocation') consumer.revocationQueued = g.now;
    }
  }
}

function applyRequest(state, request) {
  const g = state.governance;
  const { kind, target, after, grants, replaces, requester } = request;
  if (kind === 'eligibility') {
    const grant = grants[0];
    g.eligibility.push({ person: grant.person, client: grant.client, role: grant.role, maxHours: request.maxHours,
      ...(g.demo ? { environment: grant.environment, scope: grant.scope, scopeValue: grant.scopeValue, resource: grant.resource, clients: grant.clients } : {}) });
  } else if (kind === 'policy') {
    g.policies[target] = after;
  } else if (kind === 'demo-control') {
    const rule = { ...after, request: request.id, ...(after.minutes ? { until: g.now + after.minutes * 60_000 } : {}) };
    g.demo.rules[target] = rule;
    if (rule.kind === 'ownership') g.identities[rule.person].owner = actors[rule.owner].name;
    if (g.operator && rule.kind === 'group' && !rule.parent) {
      g.operator.coverage[`class:${rule.key}`] ??= { owner: 'privacy', reviewers: ['privacy', 'security'], reviewAt: g.now + 90 * day };
    }
    if (rule.kind === 'coverage') {
      g.operator.coverage[rule.key] = { owner: rule.owner, reviewers: rule.reviewers, reviewAt: g.now + 90 * day, configured: true };
      rerouteCoverage(state, rule.key);
    }
    if (['restriction', 'group'].includes(rule.kind) && g.operator) {
      propagate(state, 'revocation', request.label);
    }
  } else if (kind === 'privacy') {
    g.privacy[target] = after;
  } else if (kind === 'relationship') {
    g.relationships[target] = after;
    propagate(state, 'revocation', request.label, ['claims', 'reporting']);
  } else if (kind === 'capability') {
    (g.capabilities ??= []).push({ ...after, ...(g.demo ? { idKey: request.id, request: request.id, owner: g.identities[after.person].owner } : {}), until: g.now + after.minutes * 60_000, approvals: request.ballots.map(b => b.actor) });
  } else {
    if (replaces) {
      const old = state.grants.find(grant => grant.id === replaces);
      old.until = g.now;
    }
    for (const grant of grants ?? []) {
      const from = Math.max(grant.from ?? g.now, g.now);
      const limit = grant.duration ? from + grant.duration * hours : grant.until;
      const policy = approvalPolicy(state, grant.tool, grant.person);
      const training = policy.training || grant.training;
      const reviewAt = Math.min(from + policy.reviewDays * day, grant.duration >= 168 ? from + grant.duration * hours / 2 : Infinity);
      state.grants.push({ ...grant, id: crypto.randomUUID(), from, until: limit, source: grant.source ?? 'Governed request', training,
        reviewAt, request: request.id, requester, approvers: request.ballots.map(b => b.actor),
        ...(g.demo ? { evidence: { policy: request.automatic ?? 'Independent approval', reason: request.reason, ballots: request.ballots } } : {}) });
    }
  }
  request.status = 'applied';
  request.applied = g.now;
  request.attestation = request.automatic || (g.demo ? `${request.ballots.length} independent demo approval${request.ballots.length === 1 ? '' : 's'}` : 'Two-person demo attestation');
  if (g.operator && (grants?.length || replaces)) {
    request.assignmentEvidence = { signer: 'Neo assignment service', verified: Boolean(g.controls.signature) };
  }
  if (g.demo && kind === 'breakglass') {
    request.reviewDue = g.now + day;
    request.emergencyRoleName = state.roles[grants[0].role].name;
  }
  if (['grant', 'change', 'remove', 'activate', 'breakglass', 'privacy'].includes(kind)) {
    const changedTools = kind === 'privacy' ? Object.keys(phiLookupSystems) : unique([request.policyTool, ...(grants ?? []).map(grant => grant.tool),
      ...(g.demo ? [request.before, ...(grants ?? [])].filter(Boolean).flatMap(grant => rolePermissions(state, grant.role).map(key => permissions[key]?.tool ?? 'plans')) : [])].filter(Boolean));
    propagate(state, replaces || kind === 'privacy' ? 'revocation' : 'grant', request.label, changedTools);
    if (g.demo && replaces) refreshInFlight(state, [request.before.person], request.label);
  }
  record(state, 'Applied', 'system', request.label, { request: request.id, requester, before: request.before, after: request.after ?? grants ?? [], reason: request.reason,
    attestation: request.attestation, assignmentEvidence: request.assignmentEvidence });
}

export function submitRequest(state, input, actor) {
  const g = state.governance;
  const request = { ...structuredClone(input), id: crypto.randomUUID(), requester: actor, submitted: g.now, status: 'pending', ballots: [] };
  if (!request.reason?.trim()) return { error: 'Enter a reason for the request.' };
  const classGrantor = g.operator && request.kind === 'grant' && request.grants?.length && request.grants.every(grant =>
    rulesOf(g, 'group').some(rule => rule.role === grant.role && rule.grantors?.includes(actor)));
  if (g.demo && ['grant', 'eligibility', 'activate', 'breakglass', 'bootstrap'].includes(request.kind)
    && !actors[actor]?.person && !['admin', 'edi', 'claims', 'security'].includes(actor)
    && !classGrantor
    && !(request.kind === 'bootstrap' && bootstrapNominees(g, request.grants[0].environment).includes(actor))) return { error: 'Use a granting role or submit a request for your own identity.' };
  if (request.grants?.some(grant => grant.person !== actors[actor]?.person) && actors[actor]?.person) return { error: 'Submit only for your own demo identity.' };
  const classChange = g.operator && (request.kind === 'privacy' || (request.kind === 'demo-control' && request.after?.kind === 'group')) && classEditors.includes(actor);
  if (['policy', 'privacy', 'relationship', 'capability', 'definition', 'demo-control', 'change', 'remove'].includes(request.kind) && !['admin', 'security'].includes(actor)
    && !classChange && !(request.kind === 'remove' && request.recertification && ['edi', 'claims', 'privacy'].includes(actor))) return { error: 'Switch to an administrator or role author to submit this change.' };
  if (request.kind === 'bootstrap' && (!bootstrapNominees(g, request.grants[0].environment).includes(actor) || g.bootstrap[request.grants[0].environment] || !request.stepup)) return { error: 'Bootstrap requires a nominated operator, step-up, and a fresh environment.' };
  const problem = requestProblem(state, request);
  if (problem) return { error: problem };
  const grant = request.grants?.[0];
  const policy = approvalPolicy(state, grant?.tool, grant?.person);
  if (grant && ['grant', 'change'].includes(request.kind) && !policy.allowStanding && !(grant.duration || grant.until)) return { error: 'This tool requires an end date. Submit a time-boxed access request.' };
  if (grant && grant.duration > policy.maxHours) return { error: `This policy allows up to ${policy.maxHours} hours.` };
  if (request.grants?.some(item => item.until && item.until <= g.now)) return { error: 'Choose an end time in the future.' };
  if (g.operator && request.kind === 'grant' && request.grants?.length === 1 && grant.duration > 0
    && delegationDecision(state, actor, grant)?.immediate && (!policy.training || g.identities[grant.person].training[policy.training] > g.now)) {
    request.automatic = 'Delegated team assignment';
  }
  if (request.kind === 'activate' || request.kind === 'breakglass') {
    const ent = g.eligibility.find(item => item.person === grant.person && item.role === grant.role && item.client === grant.client
      && (!item.environment || (item.environment === grant.environment && item.scope === grant.scope && item.scopeValue === grant.scopeValue && item.resource === grant.resource
        && (item.clients ?? []).join() === (grant.clients ?? []).join())));
    const baseline = allGrants(state).filter(item => item.person === grant.person && item.client === grant.client && (item.environment ?? 'production') === grant.environment);
    if (request.kind === 'activate' && (!ent || grant.duration > ent.maxHours)) return { error: 'Activation needs a matching eligibility and a duration within its limit.' };
    if (request.kind === 'breakglass' && (!baseline.some(item => state.roles[item.role]?.emergency === 'Invoke') || !request.stepup || !work[grant.resource] || work[grant.resource].client !== grant.client || !grant.duration || grant.duration > 1)) return { error: 'Emergency access needs an eligible role, a named resource, step-up, and at most one hour.' };
    if (request.kind === 'activate' && (['identified', 'masked'].includes(state.roles[grant.role].data) || (g.demo && dataClassOf(state.roles[grant.role]) !== 'none')) && !request.stepup) return { error: 'Verify your identity to activate this access.' };
    const used = g.requests.filter(item => item.kind === 'activate' && item.status === 'applied' && item.grants[0].person === grant.person && item.grants[0].role === grant.role && item.applied >= g.now - policy.windowDays * day && requestInEnvironment(item, grant.environment)).reduce((total, item) => total + item.grants[0].duration, 0);
    const sameClassAndScope = baseline.some(item => state.roles[item.role].data === state.roles[grant.role].data
      && (!g.demo || (dataClassOf(state.roles[item.role]) === dataClassOf(state.roles[grant.role]) && (item.scope ?? 'client') === grant.scope
        && (grant.scope !== 'network' && grant.scope !== 'team' || item.scopeValue === grant.scopeValue)
        && item.resource === grant.resource)));
    if (request.kind === 'activate' && sameClassAndScope && !['bounded', 'platform', 'client-assignment'].includes(grant.scope) && !isSensitiveRole(state, grant.role) && !rolePermissions(state, grant.role).some(isWrite) && used + grant.duration <= policy.capHours) request.automatic = 'Approved self-service policy';
    if (request.kind === 'activate' && used + grant.duration > policy.capHours) record(state, 'Alert', 'system', 'Cumulative activation limit reached. Independent approval required.', { subject: grant.person, environment: grant.environment, reason: request.reason }, false);
    if (g.demo && request.kind === 'activate') {
      const recent = g.requests.filter(item => item.kind === 'activate' && item.grants[0].person === grant.person
        && item.grants[0].role === grant.role && item.submitted >= g.now - policy.windowDays * day && requestInEnvironment(item, grant.environment));
      if (recent.length === 2) record(state, 'Alert', 'system', 'Repeated activations require Privacy review.', { subject: grant.person, environment: grant.environment, role: grant.role }, false);
    }
    if (request.kind === 'breakglass') request.automatic = 'Emergency policy with independent review';
  }
  const trainingTier = request.kind === 'grant' && policy?.mode === 'training' && grant.scope === 'client'
    && request.grants.every(item => !isSensitiveRole(state, item.role) && !rolePermissions(state, item.role).some(isWrite));
  if (trainingTier) {
    if (request.grants.every(item => g.identities[item.person].training[policy.training] > g.now)) request.automatic = 'Training policy';
    else request.status = 'training';
  }
  if (g.demo && request.kind === 'grant' && policy?.mode === 'automatic' && grant.scope === 'client'
    && request.grants.every(item => !isSensitiveRole(state, item.role) && !rolePermissions(state, item.role).some(isWrite))) request.automatic = 'Automatic approval policy';
  if (policy?.mode === 'closed' && ['grant', 'change', 'activate'].includes(request.kind)) return { error: 'This tool’s policy is set to no access.' };
  request.reviewers = request.automatic || request.status === 'training' ? [] : reviewersFor(state, request);
  if (g.operator && request.status === 'pending' && !request.automatic) {
    request.coverage = requestCoverage(g, request);
    request.quorum = request.contextWork === 'STATUS-101' ? 1 : Math.max(1, request.reviewers.length);
    if (request.coverage) {
      const roster = g.operator.coverage[request.coverage];
      const priority = request.coverage.startsWith('tool:') && !roster?.configured ? request.reviewers : [roster?.owner];
      request.reviewers = unique([...priority, ...(roster?.reviewers ?? []), ...request.reviewers])
        .filter(id => id && id !== actor && reviewerAvailable(g, id)).slice(0, request.quorum);
    }
  }
  if (g.demo && (!reqApproverCountIsValid(request, policy) || request.reviewers.length < (request.quorum ?? 0))) return { error: 'The configured approval policy needs more trained independent reviewers.' };
  if (request.automatic && !g.controls.signature) return { error: 'The demo signing service must be available to apply this request.' };
  g.requests.unshift(request);
  record(state, 'Requested', actor, request.label, { request: request.id, reason: request.reason, before: request.before, after: request.after ?? request.grants }, false);
  if (request.automatic) applyRequest(state, request);
  if (['breakglass', 'activate'].includes(request.kind) && (request.stepup || request.kind === 'breakglass')) record(state, 'Alert', 'system', 'Privacy review requested for elevated access.', { request: request.id, subject: grant.person }, false);
  return { request };
}

export function decideRequest(state, id, actor, approve, note = '') {
  const req = state.governance.requests.find(item => item.id === id);
  if (!req || req.status !== 'pending') return 'This request is no longer awaiting approval.';
  if (actor === req.requester || req.grants?.some(g => g.person === actors[actor]?.person)) return 'The requester and recipient cannot approve their own access.';
  if (!req.reviewers.includes(actor) || req.ballots.some(ballot => ballot.actor === actor)) return 'This identity cannot cast a ballot for this request.';
  if (!reviewerAvailable(state.governance, actor)) return 'Complete approver training or contact the access owner.';
  if (approve && req.reviewers.length < (req.quorum ?? 0)) return 'This request needs a covering approver before it can proceed.';
  if (!approve && !note.trim()) return 'Enter a reason for denying this request.';
  const finalBallot = req.reviewers.every(id => id === actor || req.ballots.some(ballot => ballot.actor === id && ballot.decision === 'approved'));
  if (approve && finalBallot && req.kind !== 'definition' && !state.governance.controls.signature) return 'The demo signing service must be available to apply this request.';
  const problem = approve && requestProblem(state, req);
  if (problem) return problem;
  req.ballots.push({ actor, duty: actors[actor].duty, decision: approve ? 'approved' : 'denied', at: state.governance.now, note });
  if (!approve) req.status = 'denied';
  record(state, approve ? 'Approved' : 'Denied', actor, req.label, { request: id, reason: note || req.reason, duty: actors[actor].duty }, false);
  if (approve && req.reviewers.every(id => req.ballots.some(ballot => ballot.actor === id && ballot.decision === 'approved'))) {
    if (req.kind === 'definition') req.status = 'ready';
    else applyRequest(state, req);
  }
  return '';
}

export function releaseRole(state, id, actor, stage, scheduled) {
  const g = state.governance;
  const req = g.requests.find(item => item.id === id);
  if (!req || req.kind !== 'definition' || req.requester === actor || !req.reviewers.includes(actor)) return 'A separate role approver must publish this version.';
  if (stage === 'stage' && req.status === 'ready') {
    req.stagedAt = g.now;
    req.status = 'staged';
    record(state, 'Staged', actor, req.label, { request: id, before: req.before, after: req.after }, false);
    return '';
  }
  if (req.status !== 'staged') return 'Stage the approved version before publishing.';
  const problem = requestProblem(state, req);
  if (problem) return problem;
  if (!g.controls.signature) return 'The dedicated signing service is unavailable. Publishing is blocked.';
  if (scheduled && scheduled > g.now) {
    req.status = 'scheduled';
    req.publishAt = scheduled;
    req.publisher = actor;
    record(state, 'Scheduled', actor, req.label, { request: id, after: req.after }, false);
  } else publish(state, req, actor);
  return '';
}

function publish(state, req, actor) {
  const g = state.governance;
  const versions = g.versions[req.target] ??= [];
  const number = (versions.at(-1)?.version ?? 0) + 1;
  const next = req.after ? { ...req.after, version: number, signed: true } : null;
  if (next) state.roles[req.target] = next;
  else delete state.roles[req.target];
  versions.push({ ...structuredClone(next), retired: !next, version: number, signed: true, at: g.now, actor });
  req.status = 'applied';
  req.applied = g.now;
  g.releases.unshift({ role: req.target, version: number, at: g.now, request: req.id,
    ...(g.demo ? { restoreFrom: req.restoreFrom, elapsed: g.now - (req.stagedAt ?? g.now) } : {}) });
  const changedTools = unique([req.before, next].filter(Boolean).flatMap(role => [roleTool(role), ...role.permissions.map(id => permissions[id]?.tool)].filter(Boolean)));
  propagate(state, 'revocation', `${req.target} v${number}`, changedTools);
  if (g.demo) {
    const affected = allGrants(state).filter(grant => {
      let role = grant.role;
      while (role && role !== req.target) role = state.roles[role]?.parent;
      return role === req.target;
    });
    refreshInFlight(state, affected.map(grant => grant.person), req.label);
  }
  record(state, 'Published', actor, `${req.label} · v${number}`, { request: req.id, before: req.before, after: next, attestation: 'Demo signing service' });
}

export function advanceClock(state, milliseconds) {
  const g = state.governance;
  const before = g.now;
  g.now += milliseconds;
  for (const request of g.requests) {
    if (request.status !== 'scheduled' || request.publishAt > g.now) continue;
    const error = requestProblem(state, request);
    if (error || !g.controls.signature) {
      request.status = 'staged';
      record(state, 'Alert', 'system', error || 'Scheduled publication blocked by the signing service.', { request: request.id }, false);
    } else publish(state, request, request.publisher);
  }
  for (const [tool, consumer] of Object.entries(g.consumers)) {
    if (consumer.state !== 'pending' || consumer.due > g.now) continue;
    consumer.state = 'current';
    consumer.applied = consumer.due;
    if (g.demo) synchronizeDemoConsumer(state, tool);
    delete consumer.due;
  }
  for (const grant of state.grants) {
    if (grant.until > before && grant.until <= g.now) record(state, 'Expired', 'system', `${state.roles[grant.role]?.name ?? grant.role} expired.`, { subject: grant.person, role: grant.role, resource: grant.resource ?? grant.client, tool: grant.tool, before: grant }, false);
    if (grant.reviewAt > before && grant.reviewAt <= g.now && (!grant.until || grant.until > g.now)) {
      grant.until = grant.reviewAt;
      record(state, 'Recertification expired', 'system', 'Access ended because the review date passed.', { subject: grant.person, environment: grant.environment, role: grant.role, resource: grant.client }, false);
    }
  }
  for (const [subject, until] of Object.entries(g.sessionEnds ?? {})) {
    if (until <= g.now && g.sessions[subject] === 'Active') g.sessions[subject] = 'Timed out';
  }
  for (const [subject, identity] of Object.entries(g.identities)) {
    for (const [training, until] of Object.entries(identity.training)) {
      if (until > before && until <= g.now) record(state, 'Training lapsed', 'system', `${training.toUpperCase()} training-gated access suspended.`, { subject }, false);
    }
  }
  for (const [tool, consumer] of Object.entries(g.consumers)) {
    if (['paused', 'drift'].includes(consumer.state) && g.now - consumer.applied > g.policies[tool].staleMinutes * 60_000 && !consumer.alerted) {
      consumer.alerted = true;
      record(state, 'Drift alert', 'system', `${tools[tool]} is outside the refresh bound.`, { tool }, false);
    }
  }
  if (g.demo) {
    const affected = state.grants.filter(grant => (grant.until > before && grant.until <= g.now)
      || (g.identities[grant.person]?.training?.[grant.training] > before && g.identities[grant.person].training[grant.training] <= g.now));
    if (affected.length) {
      propagate(state, 'revocation', 'Assignment or training expired', unique(affected.map(grant => grant.tool ?? (state.roles[grant.role] ? roleTool(state.roles[grant.role]) : 'plans'))));
      refreshInFlight(state, affected.map(grant => grant.person), 'Assignments or training expired');
    }
    processDemoClock(state);
  }
  record(state, 'Clock advanced', 'system', 'Rechecked scheduled changes, expiry, reviews, and downstream updates.');
}

export function identityChange(state, actor, subject, operation, tool, nextTeam = '', environment) {
  if (!['identity', 'security'].includes(actor)) return 'Switch to the identity administrator or security official.';
  const g = state.governance;
  const identity = g.identities[subject];
  if (!identity) return 'Choose a known identity.';
  const before = structuredClone(identity);
  if (operation === 'join') {
    if (identity.status === 'active') return 'This identity is already active.';
    identity.status = 'active';
  } else if (operation === 'leave') {
    identity.status = 'inactive';
    for (const grant of state.grants.filter(item => item.person === subject && (!item.until || item.until > g.now))) grant.until = g.now;
    g.sessions[subject] = 'Ended';
    if (g.sessionEnds) delete g.sessionEnds[subject];
    if (g.demo) {
      for (const capability of g.capabilities ?? []) if (capability.person === subject && capability.until > g.now) capability.until = g.now;
      for (const rule of [...rulesOf(g, 'data-exception'), ...rulesOf(g, 'lookup-exception')]) if (rule.person === subject) rule.until = g.now;
      for (const request of g.requests.filter(item => ['pending', 'training'].includes(item.status)
        && (item.grants?.some(grant => grant.person === subject) || item.kind === 'capability' && item.after.person === subject))) {
        request.status = 'denied';
        record(state, 'Denied', 'system', request.label, { request: request.id, subject, reason: 'Identity ended before approval.' }, false);
      }
    }
    for (const assignments of [g.assignments, ...Object.values(g.environmentAssignments ?? {})]) {
      for (const key of Object.keys(assignments)) if (assignments[key] === subject) assignments[key] = '';
    }
    propagate(state, 'revocation', `${peoplePlus[subject].name} deactivated`);
  } else if (operation === 'move') {
    if (!nextTeam || nextTeam === identity.team || identity.status !== 'active') return 'Choose a different team for an active identity.';
    for (const grant of state.grants.filter(item => item.person === subject && (item.scope === 'team' || item.team) && (!item.until || item.until > g.now))) grant.until = g.now;
    identity.team = nextTeam;
    identity.moved = true;
    g.sessions[subject] = 'Refresh required';
    propagate(state, 'revocation', `${peoplePlus[subject].name} moved teams`);
  } else if (operation === 'rotate') {
    if (identity.audience !== 'service') return 'Only service and agent identities have simulated credential rotation.';
    identity.rotates = g.now + 30 * day;
  } else {
    if (!['edi', 'falcor'].includes(tool)) return 'Choose EDI or Falcor training.';
    identity.training[tool] = operation === 'train' ? g.now + 30 * day : g.now;
    if (operation === 'train') {
      for (const req of g.requests.filter(r => r.kind === 'grant' && r.status === 'training' && r.grants.every(item => approvalPolicy(state, item.tool, item.person).training === tool && g.identities[item.person].training[tool] > g.now))) {
        if (!g.controls.signature || approvalPolicy(state, req.grants[0].tool, subject).mode !== 'training' || requestProblem(state, req)) continue;
        req.automatic = 'Training policy';
        applyRequest(state, req);
      }
    }
  }
  if (g.demo && ['leave', 'move', 'lapse'].includes(operation)) refreshInFlight(state, [subject], 'Identity or training changed');
  record(state, 'Identity event', actor, `${peoplePlus[subject].name} · ${operation}`, { subject, environment, before, after: identity });
  return '';
}

export function recertify(state, actor, id, keep, reason) {
  if (!['privacy', 'claims', 'edi'].includes(actor)) return 'An independent tool owner or reviewer must attest access.';
  const g = state.governance;
  const grant = state.grants.find(item => item.id === id && item.reviewAt && (!item.until || item.until > g.now));
  if (!grant || grant.requester === actor) return 'Choose a current assignment you did not request.';
  if (!reason.trim()) return 'Enter a reason for the review.';
  if (!keep) {
    const result = submitRequest(state, { kind: 'remove', label: `Revoke ${state.roles[grant.role].name} after recertification`, reason, replaces: id, before: grant, policyTool: grant.tool, recertification: true }, actor);
    return result.error ?? '';
  }
  const before = structuredClone(grant);
  grant.reviewAt = g.now + approvalPolicy(state, grant.tool, grant.person).reviewDays * day;
  record(state, 'Recertified', actor, state.roles[grant.role].name, { subject: grant.person, reason, before, after: grant });
  return '';
}

export function changeAssignment(state, actor, id, subject, reason, environment) {
  const g = state.governance;
  const item = work[id];
  if (!item?.queue || !['claims', 'edi'].includes(actor) || (item.tool === 'claims' ? actor !== 'claims' : actor !== 'edi')) return 'A lead for this work queue can reassign the item.';
  if (!reason.trim()) return 'Enter a reassignment reason.';
  if (subject && !allGrants(state).some(grant => grant.person === subject && rolePermissions(state, grant.role).includes(item.read) && scopeMatches(grant, item, id, environment, g.identities[subject]))) return 'Choose an active person with matching access to this queue.';
  if (g.demo && environment !== 'production') {
    g.environmentAssignments ??= {};
    g.environmentAssignments[environment] ??= { ...initialAssignments };
  }
  const assignments = queueAssignments(g, environment);
  const before = assignments[id];
  assignments[id] = subject;
  record(state, 'Work reassigned', actor, item.label, { resource: id, subject, environment, reason, before, after: subject });
  return '';
}

export function grantCoversClient(grant, client) {
  return grant.scope === 'bounded' ? grant.clients?.includes(client) : grant.scope === 'platform' || grant.client === client;
}

function scopeMatches(grant, resource, id, environment, identity) {
  if ((grant.environment ?? 'production') !== environment || (grant.resource && grant.resource !== id)) return false;
  if (!grantCoversClient(grant, resource.client)) return false;
  if (grant.scope === 'tool') return grant.tool === resource.tool;
  if (grant.scope === 'team') return identity?.team === grant.scopeValue;
  if (grant.scope === 'network') return grant.scopeValue === (resource.network ?? defaultNetwork[resource.client]);
  return true;
}

function denied(reason, extra = {}) {
  return { outcome: 'Deny', reason, ...extra };
}

export function checkAccess(state, { person, id, action, environment, token, mfa, purpose, suspicious, surface = 'API', official = false, lookupTool }) {
  const g = state.governance;
  const record = work[id];
  if (!record || (record.operator && !g.operator)) return denied('Choose a resource.');
  if (lookupTool && (!g.demo?.phiLookup || !Object.hasOwn(phiLookupSystems, lookupTool) || record.type !== 'member' || action !== 'read')) {
    return denied('Choose a supported lookup system and an exact synthetic member ID.');
  }
  const resource = lookupTool ? { ...record, tool: lookupTool } : record.source ? work[record.source] : record;
  const resourceId = record.source ?? id;
  const privacy = g.privacy[resourceId] ?? (resource.member ? g.privacy[resource.member] ?? work[resource.member]?.privacy : resource.privacy);
  const suppress = Boolean(privacy) || record.type === 'member';
  const refuse = reason => denied(reason, { restricted: suppress && !official, client: resource.client, tool: resource.tool, surface });
  const identity = g.identities[person];
  const acceptable = token === 'workforce' || (['member', 'provider'].includes(token) && resource.type === 'claim') || (token === 'partner' && resource.type === 'report') || (token === 'service' && resource.type === 'intake');
  if (!acceptable || token !== identity?.audience) return refuse('The token is for a different audience.');
  if (!g.available || identity.status !== 'active' || identity.securityHold) return refuse('The identity service cannot confirm an active account.');
  if (!official && ['Timed out', 'Refresh required'].includes(g.sessions?.[person])) return refuse('Refresh this demo SSO session before continuing.');
  if (!mfa || !purpose) return refuse('Complete authentication and select a purpose of use.');
  if (suspicious) return refuse('A security hold was placed on this simulated session.');
  if (!environments[environment]) return refuse('The environment is unknown.');
  const restriction = matchingRestriction(g, person, { ...resource, network: resource.network ?? defaultNetwork[resource.client], classification: privacy });
  if (restriction) return denied(official ? `Access is blocked by ${restriction.label}.` : 'Access is restricted.',
    { restricted: !official, client: resource.client, tool: resource.tool, surface, hardDenied: true });
  if (g.operator?.tasks[resourceId]?.status === 'Closed') return refuse('This investigation is closed.');
  const consumer = g.consumers[resource.tool];
  const policy = approvalPolicy(state, resource.tool, person);
  if (policy.mode === 'closed') return refuse('Policy disables access to this tool.');
  if (consumer && (consumer.state === 'paused' || consumer.state === 'drift' || consumer.state === 'pending') && g.now - consumer.applied > policy.staleMinutes * 60_000) return refuse('The tool cannot confirm current entitlements.');
  if (!g.controls.database) return refuse('The database privilege check failed.');
  if (resource.type === 'intake') {
    const capability = g.capabilities?.find(item => item.person === person && item.id === resourceId && item.environment === environment && item.action === action && item.until > g.now);
    if (token !== 'service' || !capability || identity.rotates <= g.now || (capability.owner && capability.owner !== identity.owner)) return refuse('A valid, scoped service capability is required.');
    return { outcome: 'Allow', reason: 'The approved capability matches this action and resource.', roles: ['feed-service'], versions: [], client: resource.client, tool: resource.tool, fields: ['intake status'], surface };
  }
  if (token === 'service') return refuse('Service identities require a scoped capability.');
  if (token === 'partner' && !g.relationships[person]?.includes(resource.client)) return refuse('A current client representation is required.');
  if (['member', 'provider'].includes(token) && (action !== 'read' || !g.relationships[person]?.includes(resource.member))) return refuse('A recorded relationship to this member is required.');
  if (token === 'workforce' && g.relationships[person]?.includes(resource.member ?? '')) return refuse('Workforce access to your own or a related record is restricted.');
  let permission = resource[action];
  if (token === 'partner' && action === 'read') permission = 'broker-read';
  if (['member', 'provider'].includes(token) && action === 'read') permission = 'own-claim';
  if (!permission) return refuse('This action is outside the resource’s permitted operations.');
  const priorDuty = g.claimActions?.[`${environment}:${resourceId}:${person}`];
  if ((priorDuty === 'edit' && action === 'pay') || (priorDuty === 'pay' && action === 'edit')) return refuse('Claim adjudication and payment release require separate people for this claim.');
  const matching = allGrants(state).filter(grant => grant.person === person && scopeMatches(grant, resource, resourceId, environment, identity)
    && (grant.scope !== 'client-assignment' || grant.source === 'Activation' || g.operator?.clientAssignments.some(item => item.person === person && item.client === resource.client)));
  const qualified = matching.filter(grant => (!lookupTool || roleTool(state.roles[grant.role]) === lookupTool)
    && (state.roles[grant.role].scopes ?? ['client', 'tool']).includes(grant.scope ?? 'client')
    && rolePermissions(state, grant.role).includes(permission));
  if (!qualified.length) return { ...refuse('No active role grants this action in the work item’s scope.'), missingGrant: !privacy && action === 'read' };
  if (!g.controls.signature || qualified.some(grant => state.roles[grant.role].signed !== true)) return refuse('A current role definition could not be verified.');
  if (policy.training && !(identity.training[policy.training] > g.now) && token === 'workforce') return refuse('Required training is due.');
  const emergency = qualified.some(grant => grant.source === 'Emergency' && grant.resource === resourceId);
  const sample = qualified.some(grant => grant.scope === 'sample' && grant.resource === resourceId);
  if (resource.queue && token === 'workforce' && queueAssignments(g, environment)[resourceId] !== person && !emergency && !sample) return refuse('The work item is assigned to someone else.');
  const groups = rulesOf(g, 'group');
  const group = groups.find(item => item.key === privacy);
  const subgroup = groups.filter(item => item.parent === privacy && item.client === resource.client && mayUseClass(item, person, identity));
  const privacyRoles = privacy && (!group || mayUseClass(group, person, identity)) ? matching.filter(grant => state.roles[grant.role].signed
    && (grant.role === group?.role || subgroup.some(item => item.role === grant.role)
      || (!group && rolePermissions(state, grant.role).includes(`restricted-${privacy}`)))).map(grant => grant.role) : [];
  const privacyGrant = privacyRoles.length > 0;
  const omit = (group?.status !== 'retired' && group?.missing === 'mask') || (!group && privacy === 'risk');
  if (privacy && !privacyGrant && (!omit || action !== 'read')) return refuse('The approved sensitive-access group is required.');
  const exception = action === 'read' && activeException(g, 'data-exception', person, resourceId + '/' + environment);
  const contextualMask = environment !== 'production' && resource.data !== 'none' && !exception;
  const masked = contextualMask || (privacy && !privacyGrant && omit) || (!emergency && resource.data !== 'none' && qualified.every(grant => state.roles[grant.role].data !== 'identified'));
  if (g.demo && consumer?.pattern !== 'Live decision' && !official && ['pending', 'paused', 'drift'].includes(consumer?.state) && !consumer.visible?.some(item => qualified.some(grant => grant.id === item.id && item.actions?.includes(permission)))) return refuse('The grant is waiting for the tool to refresh.');
  if (masked && action === 'edit') return refuse('This context permits only masked reads.');
  return {
    outcome: masked ? 'Mask' : 'Allow', reason: masked ? 'The policy permits a minimum-necessary view with identity fields hidden.' : 'Identity, role, scope, and work context match.',
    roles: unique(qualified.map(grant => grant.role)), versions: unique(qualified.map(grant => `${grant.role} v${version(state, grant.role)}`)),
    client: resource.client, tool: resource.tool, surface, privacyRoles, fields: masked ? ['status', 'category', 'anonymized label'] : resource.fields
      ? ({ status: ['Processing status', 'Received date', 'Updated date'], plan: ['Coverage', 'Plan year', 'Enrollment'], diagnostic: ['Diagnostic result'] }[resource.dataClass])
      : resource.type === 'member' ? ['synthetic record ID', 'status'] : ['status', 'work item ID'],
  };
}

export function workDecision(state, actor, id, environment) {
  const person = actors[actor]?.person;
  const input = { person, id, environment, action: 'read', token: 'workforce', mfa: true, purpose: 'Assigned operations' };
  return { input, result: checkAccess(state, input) };
}

export function submitWorkRequest(state, actor, id, data) {
  const g = state.governance;
  const row = operatorWork[id];
  const task = g.operator?.tasks[id];
  const { input, result } = workDecision(state, actor, id, data.environment);
  if (!row || !result.missingGrant || (id !== 'STATUS-101' && (!task || task.person !== input.person || task.status !== 'Open'))) return { error: 'This work cannot be requested.' };
  if (g.requests.some(request => request.contextWork === id && request.requester === actor && request.status === 'pending' && requestInEnvironment(request, data.environment))) return { error: 'A request for this work is already awaiting review.' };
  const until = task ? Date.parse(data.end) : undefined;
  if (task && (!Number.isFinite(until) || until <= g.now || until > g.now + 5 * day)) return { error: 'Choose an end date within the next five days.' };
  const grant = { person: input.person, role: task ? 'claim-diagnostics' : 'claim-status', tool: row.tool, client: row.client,
    scope: 'client', environment: data.environment, resource: id, duration: task ? 0 : 8, requestedForSelf: true,
    source: task ? 'Task access' : 'Contextual request', ...(task ? { task: id, until } : {}) };
  return submitRequest(state, { kind: 'grant', reason: data.reason, label: `${row.label} access`, contextWork: id, grants: [grant] }, actor);
}

export function closeInvestigation(state, actor, id, environment) {
  const g = state.governance;
  const task = g.operator?.tasks[id];
  if (task?.person !== actors[actor]?.person || task?.status !== 'Open') return 'Choose an open investigation assigned to you.';
  task.status = 'Closed';
  for (const grant of allGrants(state).filter(grant => grant.task === id)) {
    grant.until = g.now;
    record(state, 'Task access removed', actor, `${task.ticket} closed`, { subject: grant.person, tool: grant.tool, resource: id, environment: grant.environment, request: grant.request });
  }
  for (const request of g.requests.filter(req => req.contextWork === id && req.status === 'pending')) {
    request.status = 'denied';
    record(state, 'Denied', actor, `${task.ticket} closed before approval`, { request: request.id, reason: 'The investigation is closed.' });
  }
  propagate(state, 'revocation', `${task.ticket} closed`, ['claims']);
  record(state, 'Investigation closed', actor, task.ticket, { environment, subject: task.person, resource: id, tool: 'claims' });
  return '';
}

export function accessText(result) {
  return result.restricted ? 'You are not authorized to view this record.' : result.reason;
}

export function logDecision(state, input, result, { hash, lookedUp = false, opened = false, before, after, duration } = {}) {
  const g = state.governance;
  const subject = input.person;
  const type = lookedUp ? 'Lookup' : opened ? 'Record opened' : after !== undefined && result.outcome !== 'Deny' ? (input.action === 'pay' ? 'Payment released' : 'Record edited') : 'Access decision';
  if (result.outcome !== 'Deny') {
    g.sessions[subject] = 'Active';
    (g.sessionEnds ??= {})[subject] ??= g.now + 8 * hours;
  }
  const row = work[input.id];
  const source = input.lookupTool && row?.type === 'member' ? { ...row, tool: input.lookupTool } : row?.source ? work[row.source] : row;
  const classification = g.privacy[row?.source ?? input.id] ?? (source?.member ? g.privacy[source.member] ?? work[source.member]?.privacy : source?.privacy);
  const data = { subject, environment: input.environment, classification, privacyRoles: result.privacyRoles ?? [], resource: work[input.id] ? input.id : '', tool: result.tool, client: result.client, outcome: result.outcome, reason: result.reason,
    versions: result.versions ?? (g.demo && source ? allGrants(state)
      .filter(grant => grant.person === subject && (!input.lookupTool || roleTool(state.roles[grant.role]) === input.lookupTool)
        && scopeMatches(grant, source, row.source ?? input.id, input.environment, g.identities[subject]))
      .map(grant => `${grant.role} v${version(state, grant.role)}`) : []), fields: result.fields ?? [], hash, resultCount: result.outcome === 'Deny' ? 0 : 1, duration, before, after, reach: input.reach };
  record(state, type, subject, `${result.outcome} · ${input.surface ?? 'API'}`, data, false);
  if (input.suspicious && !input.compromised) record(state, 'Alert', 'system', 'An unusual sign-in location triggered a security hold.', { subject, environment: input.environment, tool: result.tool }, false);
  const recent = g.events.filter(event => event.subject === subject && event.outcome === 'Deny' && event.tool === result.tool && event.at >= g.now - hours
    && (event.environment ?? 'production') === input.environment);
  if (result.outcome === 'Deny' && recent.length && recent.length % 3 === 0) record(state, 'Alert', 'system', 'Repeated denied requests require Privacy review.', { subject, environment: input.environment, tool: result.tool }, false);
}

export function lookup(state, input, hash) {
  const g = state.governance;
  const tool = input.lookupTool ?? 'falcor';
  if (!Object.hasOwn(phiLookupSystems, tool) || (input.lookupTool && !g.demo?.phiLookup)) return denied('Choose a supported lookup system.');
  const recent = g.events.filter(event => event.type === 'Lookup' && event.subject === input.person && event.tool === tool && event.at >= g.now - 10 * 60_000
    && (event.environment ?? 'production') === input.environment);
  const exact = /^DEMO-\d{3}$/.test(input.id);
  let result;
  if (!exact) result = denied('Submit a complete synthetic member identifier.', { tool });
  else if (recent.length >= (activeException(g, 'lookup-exception', input.person, tool, input.environment)?.limit ?? approvalPolicy(state, tool, input.person).lookupLimit)) {
    result = denied('Lookup limit reached. Wait for the window to reset or use governed reporting.', { tool });
    record(state, 'Alert', 'system', `${phiLookupSystems[tool]} lookup volume threshold reached.`, { subject: input.person, environment: input.environment, tool }, false);
  } else if (work[input.id]?.type !== 'member') result = denied('No matching authorized record.', { restricted: true, tool });
  else result = checkAccess(state, input);
  logDecision(state, input, result, { hash, lookedUp: true });
  return result;
}

export function breakGlassUsage(state, days, environment) {
  const { requests, now, versions } = state.governance;
  const groups = new Map();
  for (const request of requests) {
    const role = request.grants?.[0]?.role;
    if (request.kind !== 'breakglass' || request.status !== 'applied' || !role || !Number.isFinite(request.applied) || !requestInEnvironment(request, environment)
      || request.applied <= now - days * day || request.applied > now) continue;
    const group = groups.get(role) ?? { role, count: 0, pastWeek: 0, completed: 0, overdue: 0 };
    group.count += 1;
    if (request.applied > now - 7 * day) group.pastWeek += 1;
    if (request.reviewed) group.completed += 1;
    else if ((request.reviewDue ?? request.applied + day) <= now) group.overdue += 1;
    if (!group.latest || request.applied > group.latest.applied) {
      group.latest = request;
      group.name = request.emergencyRoleName ?? versions[role]?.findLast(item => item.at <= request.applied && item.name)?.name ?? state.roles[role]?.name ?? role;
    }
    groups.set(role, group);
  }
  return [...groups.values()].sort((first, second) => second.count - first.count || first.name.localeCompare(second.name));
}

export function replay(state, at, input) {
  const g = state.governance;
  const snapshot = g.timeline.findLast(item => item.at <= at);
  if (!snapshot) return null;
  const past = { ...snapshot, governance: { ...snapshot.governance, now: at } };
  const could = Object.keys(past.governance.identities).flatMap(person => {
    const result = checkAccess(past, { ...input, person, token: audience(person, past), mfa: true, purpose: 'Retrospective review', official: true });
    return result.outcome === 'Deny' ? [] : [{ person, ...result }];
  });
  const did = g.events.filter(event => ['Record opened', 'Record edited', 'Payment released'].includes(event.type) && event.resource === input.id
    && (!g.demo || (event.environment ?? 'production') === input.environment) && event.at <= at && event.at >= (input.from ?? at - day) && event.outcome !== 'Deny');
  return { could, did };
}

export function completeBootstrap(state, actor, environment, person, reason) {
  const g = state.governance;
  const grant = allGrants(state).find(item => item.role === 'fresh-admin' && item.requester === actor && item.environment === environment);
  if (!grant || g.bootstrap[environment] || !bootstrapNominees(g, environment).includes(actor) || !g.controls.signature) return 'An approved bootstrap activation must be open in this environment.';
  if (!reason.trim() || !g.identities[person] || g.identities[person].status !== 'active') return 'Choose an active first administrator and enter a reason.';
  const first = { id: crypto.randomUUID(), person, role: 'access-manager', client: grant.client, scope: 'platform', tool: 'plans', environment, from: g.now, source: 'Bootstrap assignment', requester: actor, approvers: grant.approvers, request: grant.request, reviewAt: g.now + 90 * day };
  state.grants.push(first);
  grant.until = g.now;
  g.bootstrap[environment] = true;
  record(state, 'Bootstrap complete', actor, 'First administrator assignment recorded. The bootstrap window is closed.', { subject: person, after: first, reason, request: grant.request });
  return '';
}

export function checkReportReach(state, person, actor, tool = 'reporting', environment = 'production') {
  if (!['privacy', 'security'].includes(actor)) return { error: 'An auditor must run the reach check.' };
  const g = state.governance;
  if (!Object.hasOwn(tools, tool) || !g.identities[person]) return { error: 'Choose a known tool and identity.' };
  const grants = allGrants(state).filter(item => item.person === person && (g.demo ? ['bounded', 'platform'].includes(item.scope) && item.tool === tool
    && (item.environment ?? 'production') === environment : item.scope === 'bounded'));
  const reach = unique(grants.flatMap(item => item.scope === 'platform' ? Object.keys(clients) : item.clients ?? []));
  if (!reach.length) return { error: 'Choose a person with governed cross-client access for this tool.' };
  const results = reach.map(client => {
    const candidates = Object.entries(work).filter(([, item]) => item.client === client && item.tool === tool && !item.source);
    const count = candidates.filter(([id]) => checkAccess(state, { person, id, action: 'read', environment, token: 'workforce', mfa: true, purpose: 'Reporting review' }).outcome !== 'Deny').length;
    return { client, candidates: candidates.length, count };
  });
  const count = results.reduce((total, item) => total + item.count, 0);
  record(state, 'Cross-client read', actor, `${count} allowed ${tool === 'reporting' ? 'report ' : ''}results`, { subject: person, environment, reach, resultCount: count, tool, after: results }, false);
  return { message: `Audited ${reach.length} clients and ${count} allowed results.` };
}

function reqApproverCountIsValid(request, policy) {
  return request.status === 'training' || Boolean(request.automatic)
    || request.reviewers.length >= Math.max(1, policy?.reviewerCount ?? 1);
}

function rerouteCoverage(state, target) {
  const g = state.governance;
  const roster = g.operator.coverage[target];
  for (const request of g.requests.filter(req => req.coverage === target && req.status === 'pending')) {
    request.reviewers = unique([...request.reviewers, roster.owner, ...roster.reviewers])
      .filter(id => id && id !== request.requester && reviewerAvailable(g, id) && roster.reviewers.includes(id)).slice(0, request.quorum ?? 2);
  }
}

export function updateApprover(state, actor, data) {
  const g = state.governance;
  const profile = g.operator?.approvers[data.reviewer];
  if (!['identity', 'security'].includes(actor) || !profile || !['move', 'leave', 'train', 'lapse'].includes(data.operation)) return 'Choose an approver and an identity event.';
  if (data.operation === 'train' || data.operation === 'lapse') {
    profile.trained = data.operation === 'train';
    record(state, 'Approver training', actor, `${actors[data.reviewer].name} · ${profile.trained ? 'Completed' : 'Lapsed'}`, { environment: data.environment });
    return '';
  }
  if (data.operation === 'move') {
    if (!data.team?.trim() || data.team === profile.team) return 'Choose a different team.';
    profile.team = data.team;
  }
  profile.status = data.operation === 'move' ? 'moved' : 'inactive';
  for (const [key, roster] of Object.entries(g.operator.coverage)) {
    if (roster.owner !== data.reviewer && !roster.reviewers.includes(data.reviewer)) continue;
    if (roster.owner === data.reviewer) roster.owner = '';
    roster.reviewers = roster.reviewers.filter(id => id !== data.reviewer);
    roster.needsReview = true;
    rerouteCoverage(state, key);
    record(state, 'Coverage alert', actor, `${actors[data.reviewer].name} moved or left. Review coverage for ${key.split(':').at(-1)}.`, { environment: data.environment });
  }
  return '';
}

export function restrictionPreview(state, rule) {
  const g = state.governance;
  const records = Object.values(work).filter(item => (!rule.client || item.client === rule.client) && (!rule.tool || item.tool === rule.tool)
    && (!rule.network || (item.network ?? defaultNetwork[item.client]) === rule.network)
    && (!rule.contract || rule.contract === partnerContract(item.client, item.tool))
    && (!rule.classification || (g.privacy[item.member] ?? item.privacy) === rule.classification));
  const workers = Object.values(g.identities).filter(profile => profile.audience === 'workforce' && profile.status === 'active'
    && (rule.attribute === 'all' || profile[rule.attribute] !== rule.required));
  return { records: records.length, workers: workers.length };
}

export function bootstrapNominees(g, environment) {
  return rulesOf(g, 'nominee').filter(rule => rule.environment === environment).at(-1)?.actors ?? ['security'];
}

function refreshInFlight(state, subjects, reason) {
  const g = state.governance;
  const queues = { production: g.assignments, ...g.environmentAssignments };
  for (const person of unique(subjects)) {
    if (g.sessions[person] === 'Active') g.sessions[person] = 'Refresh required';
    for (const [environment, assignments] of Object.entries(queues)) {
      for (const [id, assignee] of Object.entries(assignments)) {
        if (assignee !== person) continue;
        const item = work[id];
        if (demoSubjects(state, item.tool, { ...item, id, network: item.network ?? defaultNetwork[item.client] }, environment).includes(person)) continue;
        assignments[id] = '';
        record(state, 'Queue access withdrawn', 'system', item.label, { subject: person, environment, resource: id, before: assignee, after: '', reason }, false);
      }
    }
  }
}

export function synchronizeDemoConsumer(state, tool) {
  const consumer = state.governance.consumers[tool];
  consumer.observed = consumer.expected;
  consumer.visible = demoEntitlements(state, tool);
  consumer.lastReconciled = state.governance.now;
  delete consumer.revocationQueued;
}

function processDemoClock(state) {
  const g = state.governance;
  for (const [target, coverage] of Object.entries(g.operator?.coverage ?? {})) {
    if (coverage.reviewAt > g.now || coverage.needsReview) continue;
    coverage.needsReview = true;
    record(state, 'Coverage alert', 'system', `Owner and approver review due for ${target.split(':').at(-1)}.`, {}, false);
  }
  for (const request of g.requests.filter(item => item.reviewDue <= g.now && !item.reviewed && !item.overdue)) {
    request.overdue = true;
    record(state, 'Alert', 'system', 'Independent emergency review is overdue.', { request: request.id, subject: request.grants[0].person }, false);
  }
  if (g.now >= g.demo.reconciliationAt) {
    g.demo.reconciliationAt = g.now + 10 * 60_000;
    for (const [tool, consumer] of Object.entries(g.consumers)) {
      consumer.lastReconciled = g.now;
      const mismatch = consumer.observed !== consumer.expected || consumer.state === 'drift'
        || JSON.stringify(consumer.visible) !== JSON.stringify(demoEntitlements(state, tool));
      if (mismatch && consumer.state !== 'pending' && !consumer.mismatchRecorded) {
        consumer.mismatchRecorded = true;
        record(state, 'Reconciliation mismatch', 'system', `${tools[tool]} has not applied the expected access revision.`, { tool, before: consumer.observed, after: consumer.expected }, false);
      }
    }
  }
  for (const entry of g.demo.identityInbox.filter(item => !item.processed && item.due <= g.now)) {
    const error = identityChange(state, 'identity', entry.person, entry.operation, '', entry.team, entry.environment);
    entry.processed = g.now;
    entry.result = error || 'Applied';
    record(state, 'Identity feed processed', 'system', `${entry.source} · ${peoplePlus[entry.person].name} · ${entry.result}`, { subject: entry.person, after: entry }, false);
  }
}

export function queueDemoIdentity(state, actor, { person, operation, team, groups, environment }) {
  const g = state.governance;
  if (!g.demo || !['identity', 'security'].includes(actor)) return 'Use an identity administrator.';
  if (!g.identities[person] || !['join', 'move', 'leave'].includes(operation) || (operation === 'move' && !teams.includes(team))) return 'Choose a valid lifecycle event.';
  if (g.demo.identityInbox.some(item => item.person === person && !item.processed)) return 'An identity event for this person is already queued.';
  const event = { person, operation, team, environment, groups: groups?.slice(0, 140), source: 'Mock HR and Okta', due: g.now + 60_000 };
  g.demo.identityInbox.push(event);
  record(state, 'Identity event queued', actor, peoplePlus[person].name, { subject: person, after: event }, false);
  return '';
}

export function proposeDemoControl(state, actor, kind, data) {
  const g = state.governance;
  const canManage = ['admin', 'security'].includes(actor) || (kind === 'group' && g.operator && classEditors.includes(actor));
  if (!g.demo || !Object.hasOwn(controlNames, kind) || !canManage) return { error: 'Use an authorized policy owner.' };
  const after = { kind };
  let key;
  if (kind === 'authority') {
    if (!['edi', 'claims'].includes(data.actor) || !state.roles[data.role] || !clients[data.client]) return { error: 'Choose a lead, a role, and a client.' };
    Object.assign(after, { actor: data.actor, role: data.role, client: data.client, enabled: data.setting === 'enabled' });
    key = [data.actor, data.role, data.client].join('/');
  } else if (kind === 'team-policy') {
    const reviewers = String(data.reviewers ?? '').split(',').filter(id => reviewerIds.includes(id));
    const reviewerCount = Number(data.count);
    if (!tools[data.tool] || !teams.includes(data.team) || !['manual', 'automatic', 'training', 'closed'].includes(data.mode)
      || !Number.isInteger(reviewerCount) || reviewerCount < 1 || reviewerCount > reviewers.length || (data.mode === 'training' && !['edi', 'falcor'].includes(data.training))) return { error: 'Choose a valid team, tool, mode, reviewer pool, and approval count.' };
    Object.assign(after, { tool: data.tool, team: data.team, mode: data.mode, training: data.training, reviewers, reviewerCount,
      maxHours: Number(data.maxHours), reviewDays: Number(data.reviewDays), allowStanding: data.allowStanding === 'on' });
    if (![after.maxHours, after.reviewDays].every(n => Number.isInteger(n) && n >= 1)) return { error: 'Duration and review days must be positive.' };
    key = data.tool + '/' + data.team;
  } else if (kind === 'data-exception' || kind === 'lookup-exception') {
    const minutes = Number(data.minutes);
    if (!g.identities[data.person] || !Number.isInteger(minutes) || minutes < 1 || minutes > 60) return { error: 'Choose a named identity and a window of at most 60 minutes.' };
    Object.assign(after, { person: data.person, minutes });
    if (kind === 'data-exception') {
      if (!work[data.resource] || !environments[data.environment] || data.environment === 'production') return { error: 'Choose a synthetic record in a non-production environment.' };
      Object.assign(after, { resource: work[data.resource].source ?? data.resource, environment: data.environment });
      key = [data.person, after.resource, data.environment].join('/');
    } else {
      const limit = Number(data.limit);
      if (!Number.isInteger(limit) || limit < 4 || limit > 12) return { error: 'Choose a limit from 4 to 12 exact lookups.' };
      const tool = data.tool || 'falcor';
      if (!Object.hasOwn(phiLookupSystems, tool)) return { error: 'Choose a supported lookup system.' };
      Object.assign(after, { tool, limit, environment: data.environment ?? 'production' });
      key = after.environment === 'production' ? data.person + '/' + tool : [data.person, tool, after.environment].join('/');
    }
  } else if (kind === 'ceiling' && g.operator) {
    const role = state.roles[data.role];
    if (!coveringTeams[data.manager] || !role || !(role.scopes ?? ['client', 'tool']).includes(data.scope) || !tiers[data.tier]
      || role.operatorFlow || role.permissions.includes('delegate-team') || isSensitiveRole(state, data.role)) return { error: 'Choose an existing non-sensitive catalog role, scope and data tier.' };
    Object.assign(after, { manager: data.manager, role: data.role, scope: data.scope, tier: data.tier });
    key = `${data.manager}:${data.role}`;
  } else if (kind === 'restriction' && g.operator) {
    const label = data.label?.trim();
    key = data.key || label?.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    const before = g.demo.rules[`restriction/${key}`];
    if (!key || (!before && !label) || (!before && data.retire === 'on')) return { error: 'Name the restriction or choose an existing rule.' };
    if (data.retire === 'on') Object.assign(after, before, { status: 'retired' });
    else {
      if ((!data.client && !data.network && !data.tool && !data.classification && !data.contract) || (data.contract && !partnerContracts[data.contract]) || !['all', 'country', 'entity'].includes(data.attribute)
        || (data.attribute !== 'all' && !data.required?.trim())) return { error: 'Choose a bounded data scope and the worker attribute it requires.' };
      Object.assign(after, { label: label || before.label, client: data.client, network: data.network, tool: data.tool, classification: data.classification, contract: data.contract,
        attribute: data.attribute, required: data.required?.trim() ?? '', status: 'active' });
    }
    Object.assign(after, { key, version: (before?.version ?? 0) + 1 });
  } else if (kind === 'coverage' && g.operator) {
    if (!g.operator.coverage[data.target] || !g.operator.approvers[data.owner]) return { error: 'Choose a resource and a named owner.' };
    const reviewers = reviewerIds.filter(id => data[`reviewer-${id}`] === 'on');
    if (reviewers.length < 2 || !reviewers.includes(data.owner)) return { error: 'Select the owner and at least one additional approver.' };
    key = data.target;
    Object.assign(after, { key, owner: data.owner, reviewers });
  } else if (kind === 'group') {
    const label = data.label?.trim();
    key = data.key || label?.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    const prior = g.demo.rules[`group/${key}`];
    if (prior?.editors && !prior.editors.includes(actor)) return { error: 'This class is maintained by its authorized editors.' };
    if (g.operator && data.retire === 'on') {
      if (!prior) return { error: 'Choose an active class to retire.' };
      return submitRequest(state, { kind: 'demo-control', target: `group/${key}`, before: prior, after: { ...prior, status: 'retired' }, reason: data.reason, label: `Retire ${prior.label}` }, actor);
    }
    const role = data.role || prior?.role;
    if (!key || (!label && !prior) || (!g.operator && ['vip', 'risk'].includes(key)) || !state.roles[role] || (rulesOf(g, 'group').some(rule => rule.role === role && rule.key !== key)) || !rolePermissions(state, role).includes('member-lookup')) return { error: 'Choose a group name and a dedicated published member-lookup role.' };
    if (data.parent && (!clients[data.client] || !['vip', 'risk', ...rulesOf(g, 'group').filter(rule => !rule.parent).map(rule => rule.key)].includes(data.parent) || data.parent === key)) return { error: 'Choose an existing parent classification and one client for the subgroup.' };
    Object.assign(after, { key, label: label || prior.label, role, parent: data.parent || '', client: data.parent ? data.client : '', missing: data.missing === 'mask' ? 'mask' : 'deny' });
    if (g.operator) {
      const access = ids => String(ids ?? '').split(',').filter(id => Object.hasOwn(actors, id));
      Object.assign(after, { editors: access(data.editors).length ? access(data.editors) : classEditors,
        grantors: access(data.grantors).length ? access(data.grantors) : ['admin', 'security', 'privacy'],
        viewers: access(data.viewers).length ? access(data.viewers) : ['admin', 'security', 'privacy'],
        team: data.team || '', people: data.person ? [data.person] : [], status: 'active' });
    }
  } else if (kind === 'nominee') {
    if (!environments[data.environment] || g.bootstrap[data.environment] || !['security', 'identity', 'both'].includes(data.nominee)) return { error: 'Choose a fresh environment and a bootstrap nominee.' };
    Object.assign(after, { environment: data.environment, actors: data.nominee === 'both' ? ['security', 'identity'] : [data.nominee] });
    key = data.environment;
  } else if (kind === 'ownership') {
    if (g.identities[data.person]?.audience !== 'service' || !['admin', 'edi', 'claims', 'security'].includes(data.owner)) return { error: 'Choose a service identity and its accountable owner.' };
    Object.assign(after, { person: data.person, owner: data.owner });
    key = data.person;
  } else return { error: 'Choose a supported policy change.' };
  const target = kind + '/' + key;
  return submitRequest(state, { kind: 'demo-control', target, before: g.demo.rules[target] ?? null, after, reason: data.reason, label: controlNames[kind] }, actor);
}

export function narrowCapability(state, actor, id, minutes, reason) {
  const g = state.governance;
  const grant = g.capabilities?.find(item => item.idKey === id);
  const until = g.now + minutes * 60_000;
  if (!g.demo || !['security', 'admin'].includes(actor) || !grant || grant.until <= g.now) return 'Choose an active capability as an administrator.';
  if (!Number.isInteger(minutes) || minutes < 1 || until >= grant.until || !reason?.trim()) return 'Enter a shorter duration and reason.';
  const before = { ...grant };
  grant.until = until;
  record(state, 'Capability narrowed', actor, peoplePlus[grant.person].name, { request: grant.request, subject: grant.person, reason, before, after: grant });
  return '';
}
