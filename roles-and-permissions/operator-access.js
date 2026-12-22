import { resolvedPermissions } from './model.js';
import { rulesOf } from './demo-controls.js';

const day = 86_400_000;
export const tiers = { none: 'Configuration or de-identified', pii: 'Personal information', phi: 'Health information', status: 'Claim status and dates', plan: 'Plan design only', diagnostic: 'Task-scoped diagnostics' };
export const classRoles = { vip: 'vip-reviewer', risk: 'risk-reviewer', 'ch-on-ch': 'ch-on-ch-reviewer', elite: 'elite-reviewer' };
export const partnerContracts = { 'cedar-claims': 'Cedar claims agreement' };

export function partnerContract(client, tool) {
  return client === 'cedar' && tool === 'claims' ? 'cedar-claims' : '';
}
export const operatorRoles = {
  'delegated-manager': { code: 'CR-51', name: 'Delegated access manager', tool: 'platform', detail: 'Assign existing roles to your team within your delegation ceiling.', permissions: ['delegate-team'], scopes: ['team'], data: 'none', operatorFlow: 'Delegation policy' },
  'claim-status': { name: 'Claim status viewer', tool: 'claims', detail: 'View processing status and dates without claim contents.', permissions: ['claim-status'], scopes: ['client'], data: 'identified', dataClass: 'status', operatorFlow: 'Contextual request' },
  'claim-diagnostics': { name: 'Claim diagnostics reader', tool: 'claims', detail: 'Review the diagnostic fields for one assigned investigation.', permissions: ['claim-diagnostics'], scopes: ['client'], data: 'identified', dataClass: 'diagnostic', operatorFlow: 'Task access' },
  'plan-operations': { name: 'Plan operations associate', tool: 'plans', detail: 'Read plan design for an assigned client without member claims.', permissions: ['plan-design'], scopes: ['client-assignment'], data: 'none', dataClass: 'plan' },
  'ch-on-ch-reviewer': { name: 'CH on CH lookup reviewer', tool: 'falcor', detail: 'Look up records for an approved sensitive class.', permissions: ['member-lookup'], scopes: ['client'], data: 'identified', dataClass: 'phi' },
  'elite-reviewer': { name: 'Elite lookup reviewer', tool: 'falcor', detail: 'Look up records for an approved sensitive class.', permissions: ['member-lookup'], scopes: ['client'], data: 'identified', dataClass: 'phi' },
};

export const operatorWork = {
  'STATUS-101': { label: 'Claim processing status', tool: 'claims', client: 'redwood', type: 'claim-status', read: 'claim-status', data: 'identified', dataClass: 'status', group: 'claim-status', fields: ['Processing', 'Received Dec 18', 'Updated Dec 22'], operator: true },
  'STATUS-102': { label: 'Claim status request', tool: 'claims', client: 'cedar', type: 'claim-status', read: 'claim-status', data: 'identified', dataClass: 'status', group: 'claim-status', member: 'DEMO-102', fields: ['Processing', 'Received Dec 18'], operator: true },
  'TASK-101': { label: 'Claim import investigation', tool: 'claims', client: 'redwood', type: 'diagnostic', read: 'claim-diagnostics', data: 'identified', dataClass: 'diagnostic', group: 'diagnostics', fields: ['Import step: normalization', 'Failure: missing event date'], operator: true },
  'TASK-102': { label: 'Claim status reconciliation', tool: 'claims', client: 'redwood', type: 'diagnostic', read: 'claim-diagnostics', data: 'identified', dataClass: 'diagnostic', group: 'diagnostics', fields: ['Status mismatch: intake and queue'], operator: true },
  'COVER-101': { label: 'Cedar plan design', tool: 'plans', client: 'cedar', type: 'plan-design', read: 'plan-design', data: 'none', dataClass: 'plan', group: 'plan-design', fields: ['Coverage: Preferred plan', 'Plan year: 2027', 'Enrollment: Open'], operator: true },
};

export const coveringTeams = { claims: 'Claims', edi: 'Operations' };
const standardClasses = [
  ['vip', 'VIP'], ['risk', 'High-risk'], ['ch-on-ch', 'CH on CH'], ['elite', 'Elite'],
];
export const classEditors = ['privacy', 'security'];
export const coverageTargets = {
  'resource:claim-status': 'Claim processing status', 'resource:diagnostics': 'Claim diagnostics', 'resource:plan-design': 'Plan design',
};

export function enableOperatorAccess(state, tools) {
  const g = state.governance;
  if (g.operator) return false;
  const workers = {
    engineer: { team: 'Engineering', country: 'US', entity: 'Collective Health' },
    trainee: { team: 'Claims', country: 'CA', entity: 'Collective Health' },
    claimsLead: { team: 'Claims', country: 'US', entity: 'Collective Health' },
  };
  for (const [person, profile] of Object.entries(workers)) g.identities[person] = { ...profile, status: 'active', audience: 'workforce', training: {} };
  for (const profile of Object.values(g.identities)) {
    profile.country ??= 'US';
    profile.entity ??= 'Collective Health';
  }
  for (const [id, role] of Object.entries(operatorRoles)) {
    state.roles[id] = { ...structuredClone(role), signed: true, version: 1 };
    g.versions[id] = [{ ...state.roles[id], actor: 'system', at: g.now }];
  }
  const coverage = Object.fromEntries(Object.keys(tools).map(tool => [`tool:${tool}`, { owner: tool === 'claims' ? 'claims' : 'edi', reviewers: [tool === 'claims' ? 'claims' : 'edi', 'privacy', 'security'] }]));
  Object.assign(coverage, {
    'resource:claim-status': { owner: 'claims', reviewers: ['claims', 'privacy', 'security'] },
    'resource:diagnostics': { owner: 'claims', reviewers: ['claims', 'privacy', 'security'] },
    'resource:plan-design': { owner: 'edi', reviewers: ['edi', 'privacy', 'security'] },
  });
  for (const [id, label] of standardClasses) {
    const key = `group/${id}`;
    if (!Object.values(g.demo.rules).some(rule => rule.kind === 'group' && rule.key === id)) {
      g.demo.rules[key] = { kind: 'group', key: id, label, role: classRoles[id], missing: id === 'risk' ? 'mask' : 'deny',
        editors: classEditors, grantors: ['admin', 'security'], viewers: ['admin', 'security', 'privacy'], status: 'active' };
    }
    coverage[`class:${id}`] = { owner: 'privacy', reviewers: ['privacy', 'security'] };
  }
  g.demo.rules['restriction/cedar-claims'] = { kind: 'restriction', key: 'cedar-claims', label: 'Cedar claims partner agreement', contract: 'cedar-claims', attribute: 'country', required: 'US', version: 1, status: 'active' };
  g.demo.rules['ceiling/claims:claims-examiner'] = { kind: 'ceiling', key: 'claims:claims-examiner', manager: 'claims', role: 'claims-examiner', scope: 'client', tier: 'phi' };
  g.operator = {
    coverage: Object.fromEntries(Object.entries(coverage).map(([key, value]) => [key, { ...value, reviewAt: g.now + 90 * day }])),
    approvers: Object.fromEntries(Object.entries({ edi: 'Operations', claims: 'Claims', privacy: 'Privacy', security: 'Security' }).map(([actor, team]) => [actor, { team, status: 'active', trained: true, ...(actor === 'claims' ? { person: 'claimsLead' } : {}) }])),
    tasks: {
      'TASK-101': { ticket: 'ENG-104', person: 'engineer', status: 'Open' },
      'TASK-102': { ticket: 'ENG-105', person: 'engineer', status: 'Open' },
    },
    clientAssignments: [
      { person: 'priya', client: 'cedar', team: 'Operations' }, { person: 'sam', client: 'redwood', team: 'Operations' },
      { person: 'trainee', client: 'redwood', team: 'Claims' }, { person: 'nora', client: 'cedar', team: 'Claims' },
    ],
    issues: [
      { key: 'plan-date', team: 'Operations', client: 'cedar', label: 'Plan effective-date discrepancy' },
      { key: 'plan-date', team: 'Operations', client: 'redwood', label: 'Plan effective-date discrepancy' },
      { key: 'claim-sync', team: 'Claims', client: 'cedar', label: 'Claim status synchronization delay' },
      { key: 'claim-sync', team: 'Claims', client: 'redwood', label: 'Claim status synchronization delay' },
    ],
  };
  g.eligibility.push({ person: 'sam', client: 'cedar', role: 'plan-operations', scope: 'client-assignment', environment: 'production', maxHours: 336 });
  state.grants.push({ id: 'cedar-plan-assignment', person: 'priya', role: 'plan-operations', tool: 'plans', client: 'cedar', scope: 'client-assignment', source: 'Client assignment', environment: 'production', from: g.now });
  state.grants.push({ id: 'claims-lead-delegation', person: 'claimsLead', role: 'delegated-manager', tool: 'platform', client: 'redwood', scope: 'team', scopeValue: 'Claims', source: 'Delegation policy', environment: 'production', from: g.now });
  return true;
}

export function accessTier(role) {
  return role?.dataClass ?? (role?.data && role.data !== 'none' ? 'phi' : 'none');
}

export function matchingRestriction(g, person, context) {
  const profile = g.identities[person];
  if (!g.operator || !profile) return undefined;
  return rulesOf(g, 'restriction').find(rule => rule.status === 'active'
    && (!rule.client || rule.client === context.client) && (!rule.network || rule.network === context.network)
    && (!rule.contract || rule.contract === partnerContract(context.client, context.tool))
    && (!rule.tool || rule.tool === context.tool) && (!rule.classification || rule.classification === context.classification)
    && (rule.attribute === 'all' || profile[rule.attribute] !== rule.required));
}

export function sensitiveClass(g, id) {
  return rulesOf(g, 'group').find(rule => rule.key === id && !rule.parent);
}

export function maySeeClass(rule, actor) {
  return !rule.viewers || rule.viewers.includes(actor);
}

export function classRoleVisible(g, role, actor) {
  return !g.operator || !rulesOf(g, 'group').some(rule => rule.role === role && (!maySeeClass(rule, actor)
    || (rule.parent && !maySeeClass(sensitiveClass(g, rule.parent) ?? {}, actor))));
}

export function classRequestVisible(g, request, actor) {
  if (!g.operator) return true;
  if (request.after?.kind === 'group' && (request.reviewers?.includes(actor) || request.requester === actor)) return true;
  return (request.grants ?? []).every(grant => classRoleVisible(g, grant.role, actor))
    && (!request.before?.role || classRoleVisible(g, request.before.role, actor))
    && (request.after?.kind !== 'group' || maySeeClass(request.after, actor));
}

export function mayUseClass(rule, person, identity) {
  if (rule.status === 'retired') return false;
  const restricted = rule.people?.length || rule.team;
  return !restricted || rule.people?.includes(person) || rule.team === identity?.team;
}

export function delegationDecision(state, actor, grant) {
  const g = state.governance;
  const team = g.operator?.approvers[actor]?.team;
  if (!team || team !== coveringTeams[actor]) return undefined;
  const role = state.roles[grant.role];
  const sensitive = rulesOf(g, 'group').some(item => item.role === grant.role) || resolvedPermissions(state.roles, grant.role).some(p => p.startsWith('restricted-'));
  const ceiling = rulesOf(g, 'ceiling').find(rule => rule.manager === actor && rule.role === grant.role);
  const within = g.operator.approvers[actor].status === 'active' && ceiling && !sensitive && role && g.identities[grant.person]?.team === team
    && ceiling.scope === grant.scope && ceiling.tier === accessTier(role);
  return within ? { immediate: true, reason: 'This catalog role and scope are within your team’s delegation ceiling.' }
    : { immediate: false, reason: 'This assignment requires approval under the standard access policy.' };
}

export function reviewerAvailable(g, actor) {
  const person = g.operator?.approvers[actor];
  return !person || (person.status === 'active' && person.trained);
}

export function requestCoverage(g, request) {
  if (!g.operator || !request.grants?.length) return undefined;
  const grant = request.grants[0];
  const rule = rulesOf(g, 'group').find(group => group.role === grant.role && group.status !== 'retired');
  const tag = operatorWork[grant.resource]?.group;
  return (rule && `class:${rule.parent || rule.key}`) || (tag && `resource:${tag}`) || `tool:${grant.tool}`;
}

export function teamTrends(state, actor, environment) {
  const { operator, identities } = state.governance;
  const lead = operator?.approvers[actor];
  if (lead?.status !== 'active' || lead.team !== coveringTeams[actor] || environment !== 'production') return undefined;
  const clients = new Set(operator.clientAssignments.filter(item => item.team === lead.team && identities[item.person]?.status === 'active').map(item => item.client));
  const trends = new Map();
  for (const issue of operator.issues.filter(item => item.team === lead.team && clients.has(item.client))) {
    const trend = trends.get(issue.key) ?? { label: issue.label, clients: new Set() };
    trend.clients.add(issue.client);
    trends.set(issue.key, trend);
  }
  return { trends: [...trends.values()].map(item => ({ label: item.label, clients: [...item.clients], count: item.clients.size })) };
}
