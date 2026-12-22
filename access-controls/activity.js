import { clients } from '../roles-and-permissions/model.js';
import { actors, eventsInEnvironment, hours, peoplePlus } from '../roles-and-permissions/governance.js';
import { escape } from '../roles-and-permissions/governance-ui.js';

const examples = [
  {
    hoursAgo: 2, label: 'Role granted', actor: 'system', requester: 'admin', person: 'priya', client: 'cedar',
    message: 'Plan viewer assigned', reason: 'Priya needed to review plan details during open enrollment.',
  },
  {
    hoursAgo: 3, label: 'Approved', actor: 'privacy', person: 'priya', client: 'cedar',
    message: 'Plan viewer request approved', reason: 'Confirmed that view access was enough for the enrollment review.',
  },
  {
    hoursAgo: 5, label: 'Expired', actor: 'system', person: 'sam', client: 'northstar',
    message: 'Temporary Member services associate access ended', reason: 'The access window for the support shift closed.',
  },
  {
    hoursAgo: 23, label: 'Role published', actor: 'edi',
    message: 'Benefits reviewer published as version 1', reason: 'Added Review plan findings for Benefits Support across its assigned clients.',
  },
  {
    hoursAgo: 25, label: 'Role removed', actor: 'system', requester: 'admin', person: 'leon', client: 'northstar',
    message: 'Plan editor removed', reason: 'Leon completed the Northstar project. His Cedar & Co. assignment continued.',
  },
  {
    hoursAgo: 27, label: 'Request denied', actor: 'privacy', person: 'jordan', client: 'redwood',
    message: 'Plan editor request denied', reason: 'Jordan needed to read plan details. The reviewer asked for a Plan viewer request.',
  },
  {
    hoursAgo: 29, label: 'Requested', actor: 'jordan', person: 'jordan', client: 'redwood',
    message: 'Plan editor requested', reason: 'Jordan asked for access to compare plan details for a client review.',
  },
  {
    hoursAgo: 48, label: 'Role changed', actor: 'system', requester: 'admin', person: 'maya', client: 'redwood',
    message: 'Plan viewer changed to Plan editor', reason: 'Maya took over responsibility for maintaining Redwood’s plan drafts.',
  },
  {
    hoursAgo: 51, label: 'Reviewed', actor: 'privacy', person: 'nora', client: 'redwood',
    message: 'Claims examiner access reviewed', reason: 'The reviewer confirmed that Nora was still working the claims queue.',
  },
];

const activityLabels = {
  Requested: 'Requested', Approved: 'Approved', Denied: 'Request denied', Applied: 'Change applied',
  Published: 'Role published', Staged: 'Ready to publish', Scheduled: 'Publication scheduled',
  Expired: 'Expired', 'Recertification expired': 'Review expired', Recertified: 'Reviewed',
  'Identity event': 'Identity updated', 'Training lapsed': 'Training expired',
  'Bootstrap complete': 'Initial access granted', 'Emergency review': 'Emergency access reviewed',
};
const appliedLabels = { grant: 'Role granted', change: 'Role changed', remove: 'Role removed' };
const dateFormat = new Intl.DateTimeFormat('en', { dateStyle: 'medium', timeStyle: 'short' });

function changesFrom(event, request) {
  const assignments = request?.grants?.length ? request.grants : [request?.before ?? event.before];
  const people = new Set(assignments.flatMap(grant => grant?.person ? [grant.person] : []));
  const scopedClients = new Set(assignments.flatMap(grant => grant?.scope === 'bounded' ? grant.clients ?? [] : grant?.client ? [grant.client] : []));
  return {
    person: people.size === 1 ? [...people][0] : event.subject,
    client: scopedClients.size === 1 ? [...scopedClients][0] : event.client ?? event.resource,
  };
}

function activityRow(event, route) {
  const person = Object.hasOwn(peoplePlus, event.person) ? peoplePlus[event.person] : null;
  const client = Object.hasOwn(clients, event.client) ? clients[event.client] : null;
  const actor = event.actor === 'system' ? 'Neo' : actors[event.actor]?.name ?? peoplePlus[event.actor]?.name;
  const requester = event.requester && actors[event.requester]?.name;
  const tone = event.label === 'Request denied' ? ' denied' : ['Approved', 'Role granted', 'Role published'].includes(event.label) ? ' applied' : '';
  const date = new Date(event.at);
  return `<li class="access-event">
    <div class="access-event-main">
      <div class="access-event-heading"><strong>${escape(event.message)}</strong><span class="gov-badge${tone}">${escape(event.label)}</span></div>
      <ul class="access-event-context">
        ${actor ? `<li>By ${escape(actor)}</li>` : ''}
        ${requester ? `<li>Requested by ${escape(requester)}</li>` : ''}
        ${person ? `<li><a href="${route('person', event.person, client ? event.client : '')}">${escape(person.name)}</a></li>` : ''}
        ${client ? `<li><a href="${route('client', event.client)}">${escape(client.name)}</a></li>` : ''}
      </ul>
      ${event.reason ? `<p>${escape(event.reason)}</p>` : ''}
    </div>
    <div class="access-event-aside">
      <time datetime="${date.toISOString()}">${dateFormat.format(date)}</time>
      ${event.sample ? '<span>Sample</span>' : event.request ? `<a class="text-link" href="${route('requests', event.request)}">View request</a>` : ''}
    </div>
  </li>`;
}

export function renderAccessActivity({ actor, environment, data, route, title }) {
  const { requests, timeline, now } = data.governance;
  const subject = actors[actor].person;
  const requestsById = new Map(requests.map(request => [request.id, request]));
  const visible = eventsInEnvironment(data, environment, actor).filter(event => {
    const request = requestsById.get(event.request);
    return !subject || (request ? request.requester === actor : event.subject === subject);
  });
  const logged = visible.filter(event => Object.hasOwn(activityLabels, event.type)).map(event => {
    const request = requestsById.get(event.request);
    const label = event.type === 'Applied' ? appliedLabels[request?.kind] ?? activityLabels.Applied : activityLabels[event.type];
    return { ...event, ...changesFrom(event, request), label, reason: event.reason ?? request?.reason, request: request?.id };
  });
  const baseline = timeline[0]?.at ?? now;
  const samples = (environment === 'production' ? examples : []).filter(event => !subject || event.person === subject).map(event => ({
    ...event, at: baseline - event.hoursAgo * hours, sample: true,
  }));
  const rows = [...logged, ...samples].sort((first, second) => second.at - first.at);
  const otherEvents = [...visible.filter(event => event.type !== 'Initialized' && !Object.hasOwn(activityLabels, event.type)), ...(subject || environment !== 'production' ? [] : data.history)];
  return `${title('Access activity', 'See what changed, who made or approved the change, and why.')}
    <section class="panel access-activity" aria-label="Access history">
      ${rows.length ? `<ul class="list">${rows.map(event => activityRow(event, route)).join('')}</ul>` : '<p class="empty">Access changes will appear here.</p>'}
    </section>
    ${otherEvents.length ? `<details class="panel activity-other">
      <summary>Other recorded events</summary>
      <ul class="list">${otherEvents.map(event => `<li class="activity-row"><div><strong>${escape(event.message)}</strong><small>${dateFormat.format(event.at ?? event.time)}</small></div></li>`).join('')}</ul>
    </details>` : ''}`;
}
