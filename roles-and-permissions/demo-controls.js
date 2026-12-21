import { allGrants, permissions, resolvedPermissions } from './model.js';

const minute = 60_000;
export const controlNames = {
  authority: 'Grant authority', 'team-policy': 'Team approval policy', 'data-exception': 'Non-production data exception',
  'lookup-exception': 'Lookup exception', group: 'Sensitive access group', nominee: 'Bootstrap eligibility', ownership: 'Service ownership',
};
export const teams = ['Operations', 'Benefits Support', 'Claims'];
export const reviewerIds = ['edi', 'claims', 'privacy', 'security'];

export function enableDemoControls(state) {
  const g = state.governance;
  if (g.demo) return;
  g.demo = { rules: {}, identityInbox: [], reconciliationAt: g.now + 10 * minute, sequence: 0 };
  g.identities.provider ??= { status: 'active', audience: 'provider', team: 'Operations', training: {} };
  g.identities.bootstrapIdentityNominee ??= { status: 'active', audience: 'workforce', team: 'Operations', training: {} };
  g.identities.newOperator ??= { status: 'inactive', audience: 'workforce', team: 'Operations', training: {} };
  state.grants.push({ id: 'provider-example', person: 'provider', client: 'redwood', role: 'member-self', environment: 'production', source: 'Published example', from: g.now });
  for (const [tool, consumer] of Object.entries(g.consumers)) {
    consumer.expected = 0;
    consumer.observed = 0;
    consumer.visible = demoEntitlements(state, tool);
    consumer.lastReconciled = g.now;
  }
  for (const [tool, policy] of Object.entries(g.policies)) {
    policy.dataClass ??= ['edi', 'claims', 'falcor', 'insights'].includes(tool) ? 'phi' : 'none';
    policy.defaultScope ??= 'client';
  }
  for (const grant of state.grants) {
    if (grant.request) continue;
    grant.evidence ??= { policy: 'Starting example', reason: 'Existing assignment in the sample directory.' };
  }
}

export function rulesOf(governance, kind) {
  return Object.values(governance.demo?.rules ?? {}).filter(rule => rule.kind === kind);
}

export function approvalPolicy(state, tool, person) {
  const g = state.governance;
  const base = g.policies[tool];
  if (!g.demo || !base) return base;
  const team = g.identities[person]?.team;
  const teamRules = rulesOf(g, 'team-policy').filter(rule => rule.team === team);
  const platform = teamRules.find(rule => rule.tool === 'platform');
  const specific = teamRules.find(rule => rule.tool === tool);
  const defaults = g.policies.platform.defaultForTools ? g.policies.platform : {};
  return { ...base, ...defaults, ...(base.explicit ? base : {}), ...platform, ...specific };
}

export function grantAuthority(state, actor, role, client) {
  const rules = rulesOf(state.governance, 'authority');
  return rules.find(rule => rule.actor === actor && rule.role === role && rule.client === client)?.enabled;
}

export function activeException(g, kind, person, key) {
  return rulesOf(g, kind).find(rule => rule.person === person && (kind === 'data-exception' ? rule.resource + '/' + rule.environment : rule.tool) === key && rule.until > g.now);
}

export function demoEntitlements(state, tool) {
  const actions = Object.keys(permissions).filter(id => (permissions[id].tool ?? 'plans') === tool);
  return allGrants(state).filter(grant => resolvedPermissions(state.roles, grant.role).some(id => actions.includes(id)))
    .map(grant => ({ id: grant.id, version: state.roles[grant.role]?.version, actions: resolvedPermissions(state.roles, grant.role).filter(id => actions.includes(id)) }));
}

export function demoSubjects(state, tool, resource, environment) {
  const g = state.governance;
  return Object.entries(g.identities).filter(([id, identity]) => identity.status === 'active' && identity.audience === 'workforce'
    && allGrants(state).some(grant => grant.person === id && (grant.environment ?? 'production') === environment
      && (grant.scope === 'bounded' ? grant.clients?.includes(resource.client) : grant.scope === 'platform' || grant.client === resource.client)
      && (!grant.resource || grant.resource === resource.id)
      && (grant.scope !== 'team' || grant.scopeValue === identity.team)
      && (grant.scope !== 'network' || grant.scopeValue === resource.network)
      && (!approvalPolicy(state, tool, id)?.training || identity.training[approvalPolicy(state, tool, id).training] > g.now)
      && resolvedPermissions(state.roles, grant.role).includes(resource.read))).map(([id]) => id);
}
