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
};

const teamGrants = [
  { id: 'team-1', person: 'maya', client: 'redwood', role: 'benefits-reviewer', team: 'Benefits Support' },
  { id: 'team-2', person: 'maya', client: 'northstar', role: 'benefits-reviewer', team: 'Benefits Support' },
  { id: 'team-3', person: 'priya', client: 'redwood', role: 'benefits-reviewer', team: 'Benefits Support' },
  { id: 'team-4', person: 'priya', client: 'northstar', role: 'benefits-reviewer', team: 'Benefits Support' },
];

export function starterState() {
  return {
    roles: {
      'plan-viewer': { name: 'Plan viewer', detail: 'Look up plan details during day-to-day work.', permissions: ['view'] },
      'plan-editor': { name: 'Plan editor', detail: 'Maintain and update plan drafts.', permissions: ['view', 'edit'] },
      'benefits-reviewer': { name: 'Benefits reviewer', detail: 'Review plan findings with the Benefits Support team.', permissions: ['view', 'review'] },
      'access-manager': { name: 'Client access manager', detail: 'Manage who can work with a client.', permissions: ['manage'] },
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

export function allGrants(state) {
  return [...state.grants, ...teamGrants];
}

export function unique(values) {
  return [...new Set(values)];
}

export function effectivePermissions(roles, grants) {
  return unique(grants.flatMap(grant => roles[grant.role].permissions));
}

export function difference(before, after) {
  return { added: after.filter(id => !before.includes(id)), removed: before.filter(id => !after.includes(id)) };
}

export function roleImpact(state, roleId, nextPermissions) {
  const grants = allGrants(state);
  const holders = grants.filter(grant => grant.role === roleId);
  const nextRoles = { ...state.roles, [roleId]: { permissions: nextPermissions } };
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
