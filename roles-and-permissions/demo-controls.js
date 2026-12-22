import { allGrants, permissions, resolvedPermissions } from './model.js';

const minute = 60_000;
export const controlNames = {
  authority: 'Grant authority', 'team-policy': 'Team approval policy', 'data-exception': 'Non-production data exception',
  'lookup-exception': 'Lookup exception', group: 'Sensitive access group', nominee: 'Bootstrap eligibility', ownership: 'Service ownership',
  ceiling: 'Delegation ceiling', restriction: 'Restriction rule', coverage: 'Owner and approver coverage',
};
export const teams = ['Operations', 'Benefits Support', 'Claims'];
export const reviewerIds = ['edi', 'claims', 'privacy', 'security'];
export const phiLookupSystems = {
  falcor: 'Falcor', claims: 'Claims', insights: 'Conversational Insights', zendesk: 'Zendesk', edi: 'EDI',
};

export function enablePhiLookup(state) {
  const g = state.governance;
  if (g.demo.phiLookup) return false;
  g.policies.zendesk ??= { ...structuredClone(g.policies.claims), mode: 'manual', training: '', dataClass: 'phi', defaultScope: 'client',
    reviewers: ['edi', 'privacy'], reviewerCount: undefined, lookupLimit: 3, explicit: false };
  g.consumers.zendesk ??= { pattern: 'Change events', state: 'current', applied: g.now, lastReconciled: g.now,
    expected: g.demo.sequence, observed: g.demo.sequence, visible: [] };
  for (const tool of Object.keys(phiLookupSystems).filter(id => id !== 'falcor')) {
    const id = `phi-lookup-${tool}`;
    const role = { name: `${phiLookupSystems[tool]} lookup reviewer`, detail: 'Run an exact member lookup within the assigned client.',
      tool, permissions: ['member-lookup'], scopes: ['client'], data: 'identified', dataClass: 'phi', signed: true, version: 1 };
    if (!g.versions[id]) {
      state.roles[id] = role;
      g.versions[id] = [{ ...role, at: g.now, actor: 'system' }];
    }
    if (!state.roles[id]) continue;
    for (const client of ['redwood', 'cedar']) {
      const grant = { id: `${id}-${client}`, person: 'sam', role: id, tool, client, scope: 'client',
        environment: 'production', from: g.now, source: 'Published example',
        evidence: { policy: 'Starting example', reason: 'Compare the same synthetic lookup across PHI systems.' } };
      if (state.grants.some(item => item.id === grant.id)) continue;
      state.grants.push(grant);
      g.consumers[tool].visible ??= [];
      g.consumers[tool].visible.push({ id: grant.id, version: role.version, actions: role.permissions });
    }
  }
  g.demo.phiLookup = true;
  return true;
}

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

export function activeException(g, kind, person, key, environment = 'production') {
  return rulesOf(g, kind).find(rule => rule.person === person && (kind === 'data-exception'
    ? rule.resource + '/' + rule.environment === key
    : rule.tool === key && (rule.environment ?? 'production') === environment) && rule.until > g.now);
}

export function demoEntitlements(state, tool) {
  const actions = Object.keys(permissions).filter(id => (permissions[id].tool ?? 'plans') === tool);
  return allGrants(state).map(grant => ({
    id: grant.id,
    version: state.roles[grant.role]?.version,
    actions: resolvedPermissions(state.roles, grant.role).filter(id => actions.includes(id) || state.roles[grant.role]?.tool === tool),
  })).filter(item => item.actions.length);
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
