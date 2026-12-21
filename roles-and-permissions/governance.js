import { allGrants, clients, people, permissions, sampleRoles, unique, resolvedPermissions } from './model.js';

export const hours = 3_600_000;
export const day = 24 * hours;
export const peoplePlus = {
  ...people,
  broker: { name: 'Avery Ellis', job: 'External broker' },
  member: { name: 'Fictional member', job: 'Member portal user' },
  caregiver: { name: 'Fictional caregiver', job: 'Authorized representative' },
  intake: { name: 'EDI intake', job: 'Service identity' },
  agent: { name: 'Intake assistant', job: 'Agent identity' },
  bootstrapOperator: { name: 'Taylor Moss', job: 'Nominated bootstrap operator' },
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
};
export const tools = {
  platform: 'Neo platform', plans: 'Plan Intentions', edi: 'EDI', claims: 'Claims', falcor: 'Falcor',
  insights: 'Conversational Insights', reporting: 'Governed reports',
};
export const networks = {
  summit: { name: 'Summit Network', client: 'redwood' },
  river: { name: 'River Network', client: 'redwood' },
  cedar: { name: 'Cedar Network', client: 'cedar' },
  orchard: { name: 'Orchard Network', client: 'northstar' },
};
export const defaultNetwork = { redwood: 'summit', cedar: 'cedar', northstar: 'orchard' };
export const environments = { production: 'Production', staging: 'Staging', test: 'Test', development: 'Development' };
export const scopeTypes = {
  client: 'Client', network: 'Network', team: 'Team', tool: 'Tool within a client', platform: 'Platform',
  bounded: 'Named clients', sample: 'Examination sample',
};
export const defaultPolicies = Object.fromEntries(Object.keys(tools).map(key => [key, {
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
  'RPT-101': { label: 'De-identified report · Redwood Works', tool: 'reporting', client: 'redwood', type: 'report', read: 'report-read', data: 'none' },
  'RPT-102': { label: 'De-identified report · Cedar & Co.', tool: 'reporting', client: 'cedar', type: 'report', read: 'report-read', data: 'none' },
  'RPT-103': { label: 'De-identified report · Northstar Foods', tool: 'reporting', client: 'northstar', type: 'report', read: 'report-read', data: 'none' },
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
  const identities = Object.fromEntries(Object.entries(peoplePlus).map(([id, person]) => [id, {
    status: 'active', audience: id === 'broker' ? 'partner' : ['member', 'caregiver'].includes(id) ? 'member' : ['intake', 'agent'].includes(id) ? 'service' : 'workforce',
    team: ['maya', 'priya'].includes(id) ? 'Benefits Support' : 'Operations', training: id === 'jordan' ? {} : { edi: now + 30 * day, falcor: now + 30 * day },
    ...(id === 'intake' || id === 'agent' ? { owner: 'Alex Morgan', rotates: now + 30 * day } : {}),
  }]));
  state.grants.push(...seedGrants.map(([person, client, role], i) => ({ id: `governed-seed-${i}`, person, client, role, source: 'Published example', environment: 'production', from: now - day })));
  state.governance = {
    now, identities, available: true, policies: structuredClone(defaultPolicies), requests: [], events: [], timeline: [],
    assignments: { 'EDI-101': 'priya', 'CLM-101': 'nora', 'CLM-102': 'leon' },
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
    const { now, identities, available, policies, assignments, privacy, relationships, consumers, controls, capabilities, claimActions } = g;
    g.timeline.push(structuredClone({ at: now, roles: state.roles, grants: state.grants,
      governance: { now, identities, available, policies, assignments, privacy, relationships, consumers, controls, capabilities, claimActions } }));
  }
}

const audience = (person, state) => state.governance.identities[person]?.audience;
const version = (state, role) => state.roles[role]?.version ?? 0;
const isWrite = permission => /edit|write|pay|manage|bootstrap|reassign/.test(permission);
const grantIdentity = grant => [grant.person, grant.role, grant.environment ?? 'production', grant.scope ?? 'client', grant.client, ['network', 'team'].includes(grant.scope) ? grant.scopeValue : '', grant.resource ?? '', (grant.clients ?? []).join(',')].join('|');

function authorizedGrantor(actor, role, scope) {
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
  if (!role || (!clients[client] && scope !== 'platform') || !environments[environment] || !scopeTypes[scope] || !tools[tool]) return 'Choose a role, a valid scope, a tool, and an environment.';
  if ((role.scopes ?? ['client', 'tool']).includes(scope) === false) return 'This role cannot be assigned at that scope.';
  if (id === 'fresh-admin' && grant.source !== 'Bootstrap') return 'Use a bootstrap activation in a fresh environment.';
  if (!g.identities[person] || g.identities[person].status !== 'active') return 'The recipient must have an active identity.';
  if (requester && ['admin', 'edi', 'claims', 'security'].includes(requester) && !authorizedGrantor(requester, role, scope)) return 'Your granting role cannot submit this assignment.';
  if (roleTool(role) !== tool) return 'Choose the tool associated with this role.';
  if (g.policies[tool].mode === 'closed' && !['Emergency', 'Bootstrap'].includes(grant.source)) return 'The applicable policy is set to no access.';
  if (scope === 'bounded' && (!role.crossClient || !grant.clients?.length || grant.clients.some(id => !clients[id]))) return 'Choose the named clients for this cross-client role.';
  if (scope === 'sample' && (!work[resource]?.sample || work[resource]?.client !== client)) return 'Choose a sample belonging to the selected client.';
  if (scope === 'network' && networks[grant.scopeValue]?.client !== client) return 'Choose the named network for this client.';
  if (scope === 'team' && grant.scopeValue !== g.identities[person].team) return 'Choose the recipient’s current team.';
  if (grant.until && grant.until <= (grant.from ?? g.now)) return 'The end must be after the start.';
  if (['intake', 'agent'].includes(person) || role.permissions.includes('feed-write')) return 'Use a short-lived service capability for this access.';
  const current = state.grants.filter(item => item.id !== except && item.person === person && overlaps(item, grant));
  if (current.some(item => grantIdentity({ ...item, tool }) === grantIdentity(grant))) return 'This person already has this role for this scope and time.';
  if (current.some(item => (id === 'fresh-admin' || item.role === 'fresh-admin') && (item.environment ?? 'production') === environment)) return 'Bootstrap access cannot be combined with standing roles in this environment.';
  return '';
}

export function reviewersFor(state, request) {
  if (['definition', 'policy', 'privacy', 'relationship', 'capability', 'bootstrap'].includes(request.kind)) return request.kind === 'bootstrap' ? ['claims', 'privacy'] : ['edi', 'privacy'];
  if (request.kind === 'breakglass') return [];
  const grant = request.grants?.[0];
  const policy = state.governance.policies[grant?.tool ?? request.policyTool ?? 'plans'];
  const reviewers = policy.reviewers.filter(id => id !== request.requester);
  if (reviewers.length < policy.reviewers.length) reviewers.push(['edi', 'claims', 'privacy', 'security'].find(id => id !== request.requester && !reviewers.includes(id)));
  if (grant && (grant.scope === 'bounded' || grant.environment === 'production' && rolePermissions(state, grant.role).some(isWrite)
      || rolePermissions(state, grant.role).some(p => p.startsWith('restricted')) || ['activate', 'eligibility'].includes(request.kind))) {
    return unique([reviewers[0], 'privacy', ...reviewers]).filter(id => id !== request.requester);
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
  if (kind === 'policy') return JSON.stringify(state.governance.policies[target]) === JSON.stringify(before) ? '' : 'The policy changed. Submit it again.';
  if (kind === 'privacy') return (state.governance.privacy[target] ?? '') === before ? '' : 'The classification changed. Submit it again.';
  if (kind === 'relationship') return JSON.stringify(state.governance.relationships[target] ?? []) === JSON.stringify(before) ? '' : 'The relationship changed. Submit it again.';
  if (request.replaces) {
    if (JSON.stringify(state.grants.find(item => item.id === request.replaces)) !== JSON.stringify(before) || (before.until && before.until <= state.governance.now)) return 'The assignment changed. Submit a fresh request.';
    if (!request.recertification && !authorizedGrantor(requester, state.roles[before.role], before.scope)) return 'Your granting role cannot replace or revoke this assignment.';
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
  for (const [tool, consumer] of Object.entries(g.consumers)) {
    if (!selected.includes(tool) || (consumer.state !== 'current' && consumer.state !== 'pending')) continue;
    const latency = type === 'revocation' ? g.policies[tool].revokeMinutes : g.policies[tool].grantMinutes;
    if (consumer.pattern === 'Live decision') {
      consumer.state = 'current';
      consumer.applied = g.now;
      consumer.change = target;
    } else {
      consumer.state = 'pending';
      consumer.due = Math.min(consumer.due ?? Infinity, g.now + latency * 60_000);
      consumer.change = target;
    }
  }
}

function applyRequest(state, request) {
  const g = state.governance;
  const { kind, target, after, grants, replaces, requester } = request;
  if (kind === 'eligibility') {
    const grant = grants[0];
    g.eligibility.push({ person: grant.person, client: grant.client, role: grant.role, maxHours: request.maxHours });
  } else if (kind === 'policy') {
    g.policies[target] = after;
  } else if (kind === 'privacy') {
    g.privacy[target] = after;
  } else if (kind === 'relationship') {
    g.relationships[target] = after;
    propagate(state, 'revocation', request.label, ['claims', 'reporting']);
  } else if (kind === 'capability') {
    (g.capabilities ??= []).push({ ...after, until: g.now + after.minutes * 60_000, approvals: request.ballots.map(b => b.actor) });
  } else {
    if (replaces) {
      const old = state.grants.find(grant => grant.id === replaces);
      old.until = g.now;
    }
    for (const grant of grants ?? []) {
      const from = Math.max(grant.from ?? g.now, g.now);
      const limit = grant.duration ? from + grant.duration * hours : grant.until;
      const training = g.policies[grant.tool].training || grant.training;
      const reviewAt = Math.min(from + g.policies[grant.tool].reviewDays * day, grant.duration >= 168 ? from + grant.duration * hours / 2 : Infinity);
      state.grants.push({ ...grant, id: crypto.randomUUID(), from, until: limit, source: grant.source ?? 'Governed request', training,
        reviewAt, request: request.id, requester, approvers: request.ballots.map(b => b.actor) });
    }
  }
  request.status = 'applied';
  request.applied = g.now;
  request.attestation = request.automatic || 'Two-person demo attestation';
  if (['grant', 'change', 'remove', 'activate', 'breakglass', 'privacy'].includes(kind)) {
    const changedTools = kind === 'privacy' ? ['falcor', 'claims', 'insights'] : unique([request.policyTool, ...(grants ?? []).map(grant => grant.tool)].filter(Boolean));
    propagate(state, replaces || kind === 'privacy' ? 'revocation' : 'grant', request.label, changedTools);
  }
  record(state, 'Applied', 'system', request.label, { request: request.id, requester, before: request.before, after: request.after ?? grants ?? [], reason: request.reason, attestation: request.attestation });
}

export function submitRequest(state, input, actor) {
  const g = state.governance;
  const request = { ...structuredClone(input), id: crypto.randomUUID(), requester: actor, submitted: g.now, status: 'pending', ballots: [] };
  if (!request.reason?.trim()) return { error: 'Enter a reason for the request.' };
  if (request.grants?.some(grant => grant.person !== actors[actor]?.person) && actors[actor]?.person) return { error: 'Submit only for your own demo identity.' };
  if (['policy', 'privacy', 'relationship', 'capability', 'definition', 'change', 'remove'].includes(request.kind) && !['admin', 'security'].includes(actor) && !(request.kind === 'remove' && request.recertification && ['edi', 'claims', 'privacy'].includes(actor))) return { error: 'Switch to an administrator or role author to submit this change.' };
  if (request.kind === 'bootstrap' && (actor !== 'security' || g.bootstrap[request.grants[0].environment] || !request.stepup)) return { error: 'Bootstrap requires a nominated operator, step-up, and a fresh environment.' };
  const problem = requestProblem(state, request);
  if (problem) return { error: problem };
  const grant = request.grants?.[0];
  const policy = g.policies[grant?.tool];
  if (grant && ['grant', 'change'].includes(request.kind) && !policy.allowStanding && !(grant.duration || grant.until)) return { error: 'This tool requires an end date. Submit a time-boxed access request.' };
  if (grant && grant.duration > policy.maxHours) return { error: `This policy allows up to ${policy.maxHours} hours.` };
  if (request.grants?.some(item => item.until && item.until <= g.now)) return { error: 'Choose an end time in the future.' };
  if (request.kind === 'activate' || request.kind === 'breakglass') {
    const ent = g.eligibility.find(item => item.person === grant.person && item.role === grant.role && item.client === grant.client);
    const baseline = allGrants(state).filter(item => item.person === grant.person && item.client === grant.client && (item.environment ?? 'production') === grant.environment);
    if (request.kind === 'activate' && (!ent || grant.duration > ent.maxHours)) return { error: 'Activation needs a matching eligibility and a duration within its limit.' };
    if (request.kind === 'breakglass' && (!baseline.some(item => state.roles[item.role]?.emergency === 'Invoke') || !request.stepup || !work[grant.resource] || work[grant.resource].client !== grant.client || !grant.duration || grant.duration > 1)) return { error: 'Emergency access needs an eligible role, a named resource, step-up, and at most one hour.' };
    if (request.kind === 'activate' && ['identified', 'masked'].includes(state.roles[grant.role].data) && !request.stepup) return { error: 'Complete demo step-up authentication for this activation.' };
    const used = g.requests.filter(item => item.kind === 'activate' && item.status === 'applied' && item.grants[0].person === grant.person && item.grants[0].role === grant.role && item.applied >= g.now - policy.windowDays * day).reduce((total, item) => total + item.grants[0].duration, 0);
    const sameClass = baseline.some(item => state.roles[item.role].data === state.roles[grant.role].data);
    if (request.kind === 'activate' && sameClass && !rolePermissions(state, grant.role).some(isWrite) && used + grant.duration <= policy.capHours) request.automatic = 'Approved self-service policy';
    if (request.kind === 'activate' && used + grant.duration > policy.capHours) record(state, 'Alert', 'system', 'Cumulative activation limit reached. Independent approval required.', { subject: grant.person, reason: request.reason }, false);
    if (request.kind === 'breakglass') request.automatic = 'Emergency policy with independent review';
  }
  const trainingTier = request.kind === 'grant' && policy?.mode === 'training' && grant.scope === 'client'
    && request.grants.every(item => !rolePermissions(state, item.role).some(permission => isWrite(permission) || permission.startsWith('restricted')));
  if (trainingTier) {
    if (request.grants.every(item => g.identities[item.person].training[policy.training] > g.now)) request.automatic = 'Training policy';
    else request.status = 'training';
  }
  if (policy?.mode === 'closed' && ['grant', 'change', 'activate'].includes(request.kind)) return { error: 'This tool’s policy is set to no access.' };
  request.reviewers = request.automatic || request.status === 'training' ? [] : reviewersFor(state, request);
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
  g.releases.unshift({ role: req.target, version: number, at: g.now, request: req.id });
  const changedTools = unique([req.before, next].filter(Boolean).flatMap(role => [roleTool(role), ...role.permissions.map(id => permissions[id]?.tool)].filter(Boolean)));
  propagate(state, 'revocation', `${req.target} v${number}`, changedTools);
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
  for (const consumer of Object.values(g.consumers)) {
    if (consumer.state !== 'pending' || consumer.due > g.now) continue;
    consumer.state = 'current';
    consumer.applied = consumer.due;
    delete consumer.due;
  }
  for (const grant of state.grants) {
    if (grant.until > before && grant.until <= g.now) record(state, 'Expired', 'system', `${state.roles[grant.role]?.name ?? grant.role} expired.`, { subject: grant.person, role: grant.role, resource: grant.client, before: grant }, false);
    if (grant.reviewAt > before && grant.reviewAt <= g.now && (!grant.until || grant.until > g.now)) {
      grant.until = grant.reviewAt;
      record(state, 'Recertification expired', 'system', 'Access ended because the review date passed.', { subject: grant.person, role: grant.role, resource: grant.client }, false);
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
  record(state, 'Clock advanced', 'system', 'Rechecked scheduled changes, expiry, reviews, and downstream updates.');
}

export function identityChange(state, actor, subject, operation, tool, nextTeam = '') {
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
    for (const key of Object.keys(g.assignments)) if (g.assignments[key] === subject) g.assignments[key] = '';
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
      for (const req of g.requests.filter(r => r.kind === 'grant' && r.status === 'training' && r.grants.every(item => g.policies[item.tool].training === tool && g.identities[item.person].training[tool] > g.now))) {
        if (!g.controls.signature || g.policies[req.grants[0].tool].mode !== 'training' || requestProblem(state, req)) continue;
        req.automatic = 'Training policy';
        applyRequest(state, req);
      }
    }
  }
  record(state, 'Identity event', actor, `${peoplePlus[subject].name} · ${operation}`, { subject, before, after: identity });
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
  grant.reviewAt = g.now + g.policies[grant.tool].reviewDays * day;
  record(state, 'Recertified', actor, state.roles[grant.role].name, { subject: grant.person, reason, before, after: grant });
  return '';
}

export function changeAssignment(state, actor, id, subject, reason, environment) {
  const g = state.governance;
  const item = work[id];
  if (!item?.queue || !['claims', 'edi'].includes(actor) || (item.tool === 'claims' ? actor !== 'claims' : actor !== 'edi')) return 'A lead for this work queue can reassign the item.';
  if (!reason.trim()) return 'Enter a reassignment reason.';
  if (subject && !allGrants(state).some(grant => grant.person === subject && rolePermissions(state, grant.role).includes(item.read) && scopeMatches(grant, item, id, environment, g.identities[subject]))) return 'Choose an active person with matching access to this queue.';
  const before = g.assignments[id];
  g.assignments[id] = subject;
  record(state, 'Work reassigned', actor, item.label, { resource: id, subject, reason, before, after: subject });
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

export function checkAccess(state, { person, id, action, environment, token, mfa, purpose, suspicious, surface = 'API', official = false }) {
  const g = state.governance;
  const record = work[id];
  if (!record) return denied('Choose a resource.');
  const resource = record.source ? work[record.source] : record;
  const resourceId = record.source ?? id;
  const privacy = g.privacy[resourceId] || (resource.member && g.privacy[resource.member]);
  const suppress = Boolean(privacy) || resource.tool === 'falcor';
  const refuse = reason => denied(reason, { restricted: suppress && !official, client: resource.client, tool: resource.tool, surface });
  const identity = g.identities[person];
  const acceptable = token === 'workforce' || (token === 'member' && resource.type === 'claim') || (token === 'partner' && resource.type === 'report') || (token === 'service' && resource.type === 'intake');
  if (!acceptable || token !== identity?.audience) return refuse('The token is for a different audience.');
  if (!g.available || identity.status !== 'active') return refuse('The identity service cannot confirm an active account.');
  if (!official && ['Timed out', 'Refresh required'].includes(g.sessions?.[person])) return refuse('Refresh this demo SSO session before continuing.');
  if (!mfa || !purpose) return refuse('Complete authentication and select a purpose of use.');
  if (suspicious) return refuse('A security hold was placed on this simulated session.');
  if (!environments[environment]) return refuse('The environment is unknown.');
  const consumer = g.consumers[resource.tool];
  const policy = g.policies[resource.tool];
  if (policy.mode === 'closed') return refuse('Policy disables access to this tool.');
  if (consumer && (consumer.state === 'paused' || consumer.state === 'drift' || consumer.state === 'pending') && g.now - consumer.applied > policy.staleMinutes * 60_000) return refuse('The tool cannot confirm current entitlements.');
  if (!g.controls.database) return refuse('The database privilege check failed.');
  if (resource.type === 'intake') {
    const capability = g.capabilities?.find(item => item.person === person && item.id === resourceId && item.environment === environment && item.action === action && item.until > g.now);
    if (token !== 'service' || !capability || identity.rotates <= g.now) return refuse('A valid, scoped service capability is required.');
    return { outcome: 'Allow', reason: 'The approved capability matches this action and resource.', roles: ['feed-service'], versions: [], client: resource.client, tool: resource.tool, fields: ['intake status'], surface };
  }
  if (token === 'service') return refuse('Service identities require a scoped capability.');
  if (token === 'partner' && !g.relationships[person]?.includes(resource.client)) return refuse('A current client representation is required.');
  if (token === 'member' && (action !== 'read' || !g.relationships[person]?.includes(resource.member))) return refuse('A recorded relationship to this member is required.');
  if (token === 'workforce' && g.relationships[person]?.includes(resource.member ?? '')) return refuse('Workforce access to your own or a related record is restricted.');
  let permission = resource[action];
  if (token === 'partner' && action === 'read') permission = 'broker-read';
  if (token === 'member' && action === 'read') permission = 'own-claim';
  if (!permission) return refuse('This action is outside the resource’s permitted operations.');
  const priorDuty = g.claimActions?.[`${environment}:${resourceId}:${person}`];
  if ((priorDuty === 'edit' && action === 'pay') || (priorDuty === 'pay' && action === 'edit')) return refuse('Claim adjudication and payment release require separate people for this claim.');
  const matching = allGrants(state).filter(grant => grant.person === person && scopeMatches(grant, resource, resourceId, environment, identity));
  const qualified = matching.filter(grant => (state.roles[grant.role].scopes ?? ['client', 'tool']).includes(grant.scope ?? 'client') && rolePermissions(state, grant.role).includes(permission));
  if (!qualified.length) return refuse('No active role grants this action in the work item’s scope.');
  if (!g.controls.signature || qualified.some(grant => state.roles[grant.role].signed !== true)) return refuse('A current role definition could not be verified.');
  if (policy.training && !(identity.training[policy.training] > g.now) && token === 'workforce') return refuse('Required training is due.');
  const emergency = qualified.some(grant => grant.source === 'Emergency' && grant.resource === resourceId);
  const sample = qualified.some(grant => grant.scope === 'sample' && grant.resource === resourceId);
  if (resource.queue && token === 'workforce' && g.assignments[resourceId] !== person && !emergency && !sample) return refuse('The work item is assigned to someone else.');
  const privacyGrant = matching.some(grant => state.roles[grant.role].signed && rolePermissions(state, grant.role).includes(`restricted-${privacy}`));
  if (privacy === 'vip' && !privacyGrant) return refuse('The approved VIP group is required.');
  if (privacy === 'risk' && !privacyGrant && action !== 'read') return refuse('The approved high-risk group is required.');
  const contextualMask = environment !== 'production' && resource.data !== 'none';
  const masked = contextualMask || (privacy === 'risk' && !privacyGrant) || (!emergency && resource.data !== 'none' && qualified.every(grant => state.roles[grant.role].data !== 'identified'));
  if (masked && action === 'edit') return refuse('This context permits only masked reads.');
  return {
    outcome: masked ? 'Mask' : 'Allow', reason: masked ? 'The policy permits a minimum-necessary view with identity fields hidden.' : 'Identity, role, scope, and work context match.',
    roles: unique(qualified.map(grant => grant.role)), versions: unique(qualified.map(grant => `${grant.role} v${version(state, grant.role)}`)),
    client: resource.client, tool: resource.tool, surface, fields: masked ? ['status', 'category', 'anonymized label'] : resource.type === 'member' ? ['synthetic record ID', 'status'] : ['status', 'work item ID'],
  };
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
  const data = { subject, resource: work[input.id] ? input.id : '', tool: result.tool, client: result.client, outcome: result.outcome, reason: result.reason,
    versions: result.versions ?? [], fields: result.fields ?? [], hash, resultCount: result.outcome === 'Deny' ? 0 : 1, duration, before, after, reach: input.reach };
  record(state, type, subject, `${result.outcome} · ${input.surface ?? 'API'}`, data, false);
  if (input.suspicious) record(state, 'Alert', 'system', 'An unusual sign-in location triggered a security hold.', { subject, tool: result.tool }, false);
  const recent = g.events.filter(event => event.subject === subject && event.outcome === 'Deny' && event.at >= g.now - hours);
  if (recent.length && recent.length % 3 === 0) record(state, 'Alert', 'system', 'Repeated denied requests require Privacy review.', { subject, tool: result.tool }, false);
}

export function lookup(state, input, hash) {
  const g = state.governance;
  const recent = g.events.filter(event => event.type === 'Lookup' && event.subject === input.person && event.at >= g.now - 10 * 60_000);
  const exact = /^DEMO-\d{3}$/.test(input.id);
  let result;
  if (!exact) result = denied('Submit a complete synthetic member identifier.', { tool: 'falcor' });
  else if (recent.length >= g.policies.falcor.lookupLimit) {
    result = denied('Lookup limit reached. Wait for the window to reset or use governed reporting.', { tool: 'falcor' });
    record(state, 'Alert', 'system', 'Falcor lookup volume threshold reached.', { subject: input.person }, false);
  } else if (work[input.id]?.type !== 'member') result = denied('No matching authorized record.', { restricted: true, tool: 'falcor' });
  else result = checkAccess(state, input);
  logDecision(state, input, result, { hash, lookedUp: true });
  return result;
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
  const did = g.events.filter(event => ['Record opened', 'Record edited', 'Payment released'].includes(event.type) && event.resource === input.id && event.at <= at && event.at >= at - day && event.outcome !== 'Deny');
  return { could, did };
}

export function completeBootstrap(state, actor, environment, person, reason) {
  const g = state.governance;
  const grant = allGrants(state).find(item => item.role === 'fresh-admin' && item.person === 'bootstrapOperator' && item.environment === environment);
  if (!grant || g.bootstrap[environment] || actor !== 'security' || !g.controls.signature) return 'An approved bootstrap activation must be open in this environment.';
  if (!reason.trim() || !g.identities[person] || g.identities[person].status !== 'active') return 'Choose an active first administrator and enter a reason.';
  const first = { id: crypto.randomUUID(), person, role: 'access-manager', client: grant.client, scope: 'platform', tool: 'plans', environment, from: g.now, source: 'Bootstrap assignment', requester: actor, approvers: grant.approvers, request: grant.request, reviewAt: g.now + 90 * day };
  state.grants.push(first);
  grant.until = g.now;
  g.bootstrap[environment] = true;
  record(state, 'Bootstrap complete', actor, 'First administrator assignment recorded. The bootstrap window is closed.', { subject: person, after: first, reason, request: grant.request });
  return '';
}

export function checkReportReach(state, person, actor) {
  if (!['privacy', 'security'].includes(actor)) return { error: 'An auditor must run the reach check.' };
  const grants = allGrants(state).filter(item => item.person === person && item.scope === 'bounded');
  const reach = unique(grants.flatMap(item => item.clients));
  if (!reach.length) return { error: 'Choose a person with bounded cross-client reporting access.' };
  const matches = Object.entries(work).filter(([, item]) => item.type === 'report' && reach.includes(item.client));
  const count = matches.filter(([id]) => checkAccess(state, { person, id, action: 'read', environment: 'production', token: 'workforce', mfa: true, purpose: 'Reporting review' }).outcome !== 'Deny').length;
  record(state, 'Cross-client read', actor, `${count} allowed report results`, { subject: person, reach, resultCount: count, tool: 'reporting' }, false);
  return { message: `Audited ${reach.length} clients and ${count} allowed results.` };
}
