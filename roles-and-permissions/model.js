export const people = {
  maya: { name: 'Maya Chen', job: 'Benefits operations', tone: 'moss' },
  jordan: { name: 'Jordan Ellis', job: 'Plan operations', tone: 'sky' },
  leon: { name: 'Leon Brooks', job: 'Plan operations', tone: 'sand' },
  priya: { name: 'Priya Shah', job: 'Benefits operations', tone: 'rose' },
  sam: { name: 'Sam Rivera', job: 'Client support', tone: 'lavender' },
  nora: { name: 'Nora Kim', job: 'Plan operations', tone: 'sage' },
};

export const clients = {
  redwood: { name: 'Redwood Works', initials: 'RW', tone: 'moss' },
  cedar: { name: 'Cedar & Co.', initials: 'CC', tone: 'sand' },
  northstar: { name: 'Northstar Foods', initials: 'NF', tone: 'sky' },
};

export const permissions = {
  view: { name: 'View plans', detail: 'Open plans and read their details.' },
  edit: { name: 'Edit plan drafts', detail: 'Save changes to draft plans.', requires: 'view' },
  review: { name: 'Review plan findings', detail: 'Read and mark findings that need follow-up.', requires: 'view' },
  export: { name: 'Export plan summaries', detail: 'Download plan summaries to share outside Neo.', requires: 'view' },
  manage: { name: 'Manage client access', detail: 'Assign, change, or remove roles for a client.' },
  'edi-read': { name: 'View EDI errors', detail: 'Read assigned feed errors.', tool: 'edi' },
  'edi-edit': { name: 'Edit partner configuration', detail: 'Update a partner feed configuration.', tool: 'edi', requires: 'edi-read' },
  'claim-read': { name: 'View claims', detail: 'Open a claim within the assigned scope.', tool: 'claims' },
  'claim-edit': { name: 'Edit claims', detail: 'Update a claim within the assigned scope.', tool: 'claims', requires: 'claim-read' },
  reassign: { name: 'Reassign claims', detail: 'Move work to another qualified examiner.', tool: 'claims' },
  'claim-pay': { name: 'Release claim payments', detail: 'Release approved payments for assigned claims.', tool: 'claims' },
  'member-lookup': { name: 'Look up members', detail: 'Submit an exact member lookup in Falcor.', tool: 'falcor' },
  'restricted-vip': { name: 'View approved VIP records', detail: 'Open VIP records with an independently approved grant.', tool: 'falcor', requires: 'member-lookup' },
  'restricted-risk': { name: 'View approved high-risk records', detail: 'See identifying fields for the approved high-risk group.', tool: 'falcor', requires: 'member-lookup' },
  'insight-read': { name: 'View conversation insights', detail: 'Read authorized summaries, transcripts, and saved views.', tool: 'insights' },
  'report-read': { name: 'View governed reports', detail: 'Open a de-identified report or examination sample.', tool: 'reporting' },
  'broker-read': { name: 'View represented client reports', detail: 'Read reports for a client with a recorded representation relationship.', tool: 'reporting' },
  'own-claim': { name: 'View own claim', detail: 'Open a claim through a recorded member or representative relationship.', tool: 'claims' },
  'feed-write': { name: 'Write intake records', detail: 'Use a scoped service capability to write intake records.', tool: 'edi' },
  bootstrap: { name: 'Make the first administrator assignment', detail: 'Initialize access in a fresh environment.', tool: 'platform' },
  'delegate-team': { name: 'Assign approved team roles', detail: 'Assign existing catalog roles to team members within the approved ceiling.', tool: 'platform', screens: 'User Management → Assign a role', data: 'Team and role assignments' },
  'claim-status': { name: 'Read claim status and dates', detail: 'See whether a claim is processing and when its status changed.', tool: 'claims', screens: 'My work → Claim processing status', data: 'Processing status and dates. Claim contents are excluded.' },
  'claim-diagnostics': { name: 'Read task diagnostics', detail: 'Read diagnostic fields for an approved engineering investigation.', tool: 'claims', screens: 'My work → Assigned investigation', data: 'Diagnostic fields for that investigation only' },
  'plan-design': { name: 'Read plan design', detail: 'See coverage and enrollment details for an assigned client.', tool: 'plans', screens: 'My work → Client plan design', data: 'Plan design. Member claims are excluded.' },
};

export const permissionContext = {
  view: ['Plan Intentions → Plan details', 'Plan design and configuration'],
  edit: ['Plan Intentions → Draft editor', 'Draft plan configuration'],
  review: ['Plan Intentions → Findings', 'Plan findings and review notes'],
  export: ['Plan Intentions → Summaries', 'Plan summaries for the assigned client'],
  manage: ['User Management → Actions', 'User and role assignments for the client'],
  'edi-read': ['EDI → Assigned exceptions', 'Feed error details from the assigned queue'],
  'edi-edit': ['EDI → Partner configuration', 'Feed and partner settings within scope'],
  'claim-read': ['Claims → Assigned claims', 'Claim details within the approved assignment'],
  'claim-edit': ['Claims → Claim editor', 'Assigned claim details and status'],
  reassign: ['Claims → Work queue', 'Claims routing and assigned operators'],
  'claim-pay': ['Claims → Payment release', 'Approved claim payment details'],
  'member-lookup': ['Falcor → Member lookup', 'Minimum lookup fields for matching authorized members'],
  'restricted-vip': ['Falcor → Approved member records', 'Records in the approved sensitive class'],
  'restricted-risk': ['Falcor → Approved member records', 'Identifying fields for authorized records'],
  'insight-read': ['Conversational Insights → Authorized conversations', 'Permitted transcripts, summaries and derived views'],
  'report-read': ['Governed reports → Reports', 'De-identified reports or an approved sample'],
  'broker-read': ['Client tools → Client reports', 'Reports for the represented client'],
  'own-claim': ['Member portal → Claims', 'Own or authorized represented claims'],
  'feed-write': ['EDI → Intake staging', 'The intake record named in the capability'],
  bootstrap: ['Governance → Enforcement', 'First administrator assignment in an approved recovery window'],
};

const teamGrants = [
  { id: 'team-1', person: 'maya', client: 'redwood', role: 'benefits-reviewer', team: 'Benefits Support' },
  { id: 'team-2', person: 'maya', client: 'northstar', role: 'benefits-reviewer', team: 'Benefits Support' },
  { id: 'team-3', person: 'priya', client: 'redwood', role: 'benefits-reviewer', team: 'Benefits Support' },
  { id: 'team-4', person: 'priya', client: 'northstar', role: 'benefits-reviewer', team: 'Benefits Support' },
];

export const sampleRoles = {
  'edi-analyst': { name: 'EDI analyst', code: 'ROLE-01', detail: 'Work on assigned feed errors with identifying fields masked.', permissions: ['edi-read'], data: 'masked', scopes: ['client', 'network'], emergency: 'Invoke' },
  'edi-config': { name: 'EDI configuration author', code: 'ROLE-02', detail: 'Edit partner configuration for an assigned network.', parent: 'edi-analyst', permissions: ['edi-read', 'edi-edit'], data: 'masked', scopes: ['client', 'network'] },
  'claims-examiner': { name: 'Claims examiner', code: 'CR-18', detail: 'Read and edit cases assigned through the Claims queue.', permissions: ['claim-read', 'claim-edit'], data: 'identified', scopes: ['client', 'network', 'team'], emergency: 'Invoke' },
  'claims-lead': { name: 'Claims operations lead', code: 'CR-19', detail: 'Supervise work for a defined client and reassign cases.', parent: 'claims-examiner', permissions: ['claim-read', 'reassign'], data: 'masked', scopes: ['client', 'team'] },
  'payment-analyst': { name: 'Payments analyst', code: 'CR-21', detail: 'Review and release payments in the assigned scope.', permissions: ['claim-read', 'claim-pay'], data: 'masked', scopes: ['client'] },
  'falcor-associate': { name: 'Member services associate', code: 'CR-12', detail: 'Use Falcor after completing member-lookup training.', permissions: ['member-lookup'], data: 'identified', scopes: ['client', 'tool'], emergency: 'Invoke' },
  'vip-reviewer': { name: 'VIP access group', detail: 'Look up VIP records within the client named in the approved grant.', permissions: ['member-lookup', 'restricted-vip'], data: 'identified', scopes: ['client'] },
  'risk-reviewer': { name: 'High-risk access group', detail: 'See identifying fields for an approved high-risk member group.', permissions: ['member-lookup', 'restricted-risk'], data: 'identified', scopes: ['client'] },
  'insights-reader': { name: 'Conversation reviewer', detail: 'Review masked conversations and derived summaries.', permissions: ['insight-read'], data: 'masked', scopes: ['client', 'tool'] },
  'sample-auditor': { name: 'Examination auditor', code: 'CR-09', detail: 'Read an explicitly assigned examination sample.', permissions: ['claim-read', 'report-read'], data: 'masked', scopes: ['sample'] },
  'cross-client-reviewer': { name: 'Cross-client reporting reviewer', detail: 'Review reports in the approved client set.', permissions: ['report-read'], data: 'none', scopes: ['bounded'], crossClient: true },
  'broker-reporting': { name: 'Broker', code: 'CR-31', detail: 'See aggregate reports for represented clients.', permissions: ['broker-read'], data: 'none', scopes: ['client'] },
  'member-self': { name: 'Member self-service', code: 'CR-32', detail: 'Read claims for a recorded member relationship.', permissions: ['own-claim'], data: 'identified', scopes: ['client'] },
  'feed-service': { name: 'EDI intake service', code: 'CR-49', detail: 'Write only through a short-lived intake capability.', permissions: ['feed-write'], data: 'none', scopes: ['tool'] },
  'fresh-admin': { name: 'Bootstrap administrator', code: 'CR-01', detail: 'First administrator assignment in a fresh environment.', permissions: ['bootstrap'], data: 'none', scopes: ['platform'], emergency: 'Bootstrap' },
};

export function starterState() {
  return {
    roles: {
      ...structuredClone(sampleRoles),
      'plan-viewer': { name: 'Plan viewer', detail: 'Look up plan details during day-to-day work.', permissions: ['view'] },
      'plan-editor': { name: 'Plan editor', detail: 'Maintain and update plan drafts.', permissions: ['view', 'edit'] },
      'benefits-reviewer': { name: 'Benefits reviewer', detail: 'Review plan findings with the Benefits Support team.', permissions: ['view', 'review'] },
      'access-manager': { name: 'Client access manager', detail: 'Manage who can work with a client.', permissions: ['manage'], scopes: ['client', 'platform'] },
    },
    grants: [
      { id: 'maya-redwood', person: 'maya', client: 'redwood', role: 'plan-editor' },
      { id: 'leon-cedar', person: 'leon', client: 'cedar', role: 'plan-editor' },
      { id: 'priya-cedar', person: 'priya', client: 'cedar', role: 'plan-viewer' },
      { id: 'nora-redwood', person: 'nora', client: 'redwood', role: 'plan-editor' },
      { id: 'nora-northstar', person: 'nora', client: 'northstar', role: 'plan-viewer' },
    ],
    history: [], inspected: false,
  };
}

export function allGrants(state, at = state.governance?.now ?? Date.now()) {
  return [...state.grants, ...teamGrants].filter(grant => {
    const identity = state.governance?.identities[grant.person];
    return state.roles[grant.role] && (!grant.from || grant.from <= at) && (!grant.until || at < grant.until)
      && (!grant.training || identity?.training?.[grant.training] > at)
      && (!identity || (identity.status === 'active' && (!grant.team || !identity.moved)));
  });
}

export function unique(values) {
  return [...new Set(values)];
}

export function effectivePermissions(roles, grants) {
  return unique(grants.flatMap(grant => resolvedPermissions(roles, grant.role)));
}

export function resolvedPermissions(roles, roleId) {
  const visited = new Set();
  const actions = [];
  while (roles[roleId] && !visited.has(roleId)) {
    visited.add(roleId);
    actions.push(...roles[roleId].permissions);
    roleId = roles[roleId].parent;
  }
  return unique(actions);
}

function inheritsFrom(roles, role, ancestor) {
  const chain = new Set();
  while (roles[role] && !chain.has(role)) {
    if (role === ancestor) return true;
    chain.add(role);
    role = roles[role].parent;
  }
  return false;
}

export function difference(before, after) {
  return { added: after.filter(id => !before.includes(id)), removed: before.filter(id => !after.includes(id)) };
}

export function roleImpact(state, roleId, nextPermissions, parent = state.roles[roleId].parent) {
  const grants = allGrants(state);
  const holders = grants.filter(grant => inheritsFrom(state.roles, grant.role, roleId));
  const nextRoles = { ...state.roles, [roleId]: { permissions: nextPermissions, parent } };
  const holderPairs = new Map(holders.map(grant => [`${grant.person}:${grant.client}`, grant]));
  const affected = [...holderPairs.values()].map(({ person, client }) => {
    const assignments = grants.filter(grant => grant.person === person && grant.client === client);
    return { person, client, ...difference(effectivePermissions(state.roles, assignments), effectivePermissions(nextRoles, assignments)) };
  }).filter(holder => holder.added.length || holder.removed.length);
  return { holders, affected };
}

export function permissionError(selected) {
  if (!selected.length) return 'Choose at least one permission for this role.';
  const missing = selected.map(id => permissions[id].requires).find(id => id && !selected.includes(id));
  return missing ? `Include ${permissions[missing].name} when selecting permissions that work with plan content.` : '';
}
