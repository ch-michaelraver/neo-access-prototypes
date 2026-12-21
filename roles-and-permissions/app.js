import { startAccessWorkspace } from './workspace.js';
import { actorBar } from './governance-ui.js';
import { allGrants } from './model.js';

const experiences = {
  people: { title: 'People', tabs: 'People', icon: 'people', question: 'What can this person do?', detail: 'Open a person’s profile. Assign a role and follow it to the permissions it gives and the other people who use it.' },
  clients: { title: 'Clients', tabs: 'Clients', icon: 'clients', question: 'Who can do what for this client?', detail: 'Open a client roster. Manage assignments there and see where else a role is used before editing it.' },
  roles: { title: 'Roles', tabs: 'Roles', icon: 'roles', question: 'What does this role let people do?', detail: 'Start with the role catalog. Change a role’s permissions, see the people affected, and assign it for a client.' },
  guided: { title: 'Guided actions', tabs: 'Actions', icon: 'guided', question: 'How do I make this change?', detail: 'Choose a task and answer one question at a time. Check the impact on people and clients before saving.' },
};

const tasks = [
  { label: 'Look up Maya’s access', text: 'Open Maya Chen’s profile and explain which role lets her edit drafts for Redwood Works.', done: state => state.inspected },
  { label: 'Give Jordan a role', text: 'Assign Plan viewer to Jordan Ellis for Redwood Works.', done: state => allGrants(state).some(g => g.person === 'jordan' && g.client === 'redwood' && g.role === 'plan-viewer') },
  { label: 'Change Leon’s role', text: 'Change Leon Brooks to Plan viewer for Cedar & Co.', done: state => allGrants(state).some(g => g.person === 'leon' && g.client === 'cedar' && g.role === 'plan-viewer') },
  { label: 'Add a permission to a role', text: 'Add Export plan summaries to Plan viewer. Check who gains it before saving.', done: state => state.roles['plan-viewer']?.permissions.includes('export') },
  { label: 'Create a role', text: 'Create Review coordinator with View plans and Review plan findings.', done: state => Object.values(state.roles).some(role => role.name.toLowerCase() === 'review coordinator' && role.permissions.length === 2 && role.permissions.includes('view') && role.permissions.includes('review')) },
  { label: 'Remove Maya’s direct role', text: 'Remove Maya’s direct Plan editor role for Redwood Works. Confirm she can still view plans through her team.', done: state => !allGrants(state).some(g => g.person === 'maya' && g.client === 'redwood' && g.role === 'plan-editor') },
];

function home({ title, icon }) {
  return `${title('Manage people, roles, and permissions', 'Try four ways to give people access, see what they can do, and understand what changes when you update a role.', '<a class="button primary" href="#people/requests">Try governed access</a>')}
    <section aria-labelledby="choose-title">
      <div class="section-heading"><div><h2 id="choose-title">Choose an experience</h2><p>Each starts with the same people, roles, and evaluation tasks.</p></div><a class="text-link" href="#guide">How to evaluate <span aria-hidden="true">↗</span></a></div>
      <div class="experience-grid">${Object.entries(experiences).map(([id, item]) => `<a class="experience-card" href="#${id}">
        <span class="card-icon">${icon(item.icon)}</span><h3>${item.title}</h3><strong>${item.question}</strong><p>${item.detail}</p>
        <span class="card-link">Try ${item.title.toLowerCase()} <span aria-hidden="true">↗</span></span></a>`).join('')}</div>
    </section>
    <section class="panel concept-strip" aria-label="How access works"><div><strong>Person</strong><p>Who needs access</p></div><div><strong>Client</strong><p>Where the access applies</p></div><div><strong>Role</strong><p>A named set of permissions</p></div><div><strong>Permission</strong><p>Something the person can do</p></div></section>`;
}

function taskPanel({ data, button }) {
  const count = tasks.filter(task => task.done(data)).length;
  return `<aside class="tasks" aria-labelledby="task-title"><div class="task-heading"><h2 id="task-title" tabindex="-1">Try these tasks</h2><span>${count} of ${tasks.length} done</span></div>
    <progress value="${count}" max="${tasks.length}" aria-label="Task progress"></progress>
    <ol>${tasks.map(task => {
      const done = task.done(data);
      return `<li${done ? ' class="done"' : ''}><span class="task-check" aria-hidden="true">${done ? '✓' : ''}</span><div><strong>${task.label}${done ? '<span class="sr-only"> (completed)</span>' : ''}</strong><p>${task.text}</p></div></li>`;
    }).join('')}</ol><div class="task-footer">${button('Reset example data', 'reset', {}, 'quiet')}</div></aside>`;
}

function guide({ title }) {
  return `<article class="guide"><a class="back-link" href="#home">← Experiences</a>
    ${title('Evaluation guide', 'Run the same six tasks in each experience and compare how people understand the effect of their changes.')}
    <section class="panel guide-section"><h2>What to observe</h2>
      <ol><li>Rotate the starting experience between participants. Ask them to think aloud and record whether they complete each task unaided.</li>
      <li>Ask what changes when they assign one person a different role, then ask who could be affected by editing a shared role.</li>
      <li>After removing Maya’s direct role, ask what she can still do, for which clients, and how she keeps that access.</li></ol>
      <p>The checklist records that Maya’s profile was opened. Ask participants to explain her access to confirm they understood it. Each experience stores its own fictional data in the current browser. Activity shows saved changes.</p></section>
    <section class="panel guide-section"><h2>What the prototype models</h2><p>A role groups permissions. A person can hold several distinct roles for the same client. The prototype combines permissions from their direct and team roles. A role can be used by multiple clients, so editing its permissions can affect people across clients.</p>
      <p>The sample permissions are a fixed catalog of actions. Use Requests to approve changes from a different demo identity, then use Governance to stage and publish a role definition. Use the demo clock to exercise expiry and propagation. The prototype uses synthetic records and simulated controls.</p></section>
    <section class="panel guide-section"><h2>Evaluate governance</h2><ol><li>Submit an EDI request as Jordan. Switch to the EDI lead and then the Privacy reviewer to approve it. Confirm the assignment on Jordan’s profile.</li><li>Use Check access to evaluate Nora’s assigned claim and Sam’s restricted member lookup. Inspect the resulting events in Governance → Audit as the Privacy reviewer.</li><li>Propose a version of Plan viewer, collect both approvals, then stage and publish it. Review consumer status and try a rollback proposal.</li></ol></section>
    <section class="panel guide-section"><h2>Design references</h2><p>Present choices in plain language, scope access to the work, and give people a chance to check the effect before committing. <a href="https://www.nngroup.com/articles/ten-usability-heuristics/">Nielsen Norman Group</a> · <a href="https://learn.microsoft.com/en-us/entra/identity/role-based-access-control/best-practices">Microsoft Entra</a> · <a href="https://design-system.service.gov.uk/patterns/check-answers/">GOV.UK Design System</a></p></section></article>`;
}

startAccessWorkspace({
  storageKey: 'neo-access-studio-roles-v1',
  recordProfileVisits: true,
  resolveView(hash) {
    const [mode, page, id] = (hash.slice(1) || 'home').split('/');
    return Object.hasOwn(experiences, mode) ? { mode, page, id } : { mode: mode === 'guide' ? 'guide' : 'home' };
  },
  makeRoute({ mode }, page, id) {
    return `#${mode}${page ? `/${page}` : ''}${id ? `/${id}` : ''}`;
  },
  pageTitle({ mode }) {
    return `${experiences[mode]?.title ?? 'Roles & permissions'} · Neo Access Studio`;
  },
  renderStatic(context) {
    const { mode } = context.view;
    document.querySelectorAll('[data-top]').forEach(link => {
      if (link.dataset.top === (mode === 'guide' ? 'guide' : 'home')) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    });
    if (mode === 'guide') return guide(context);
    if (mode === 'home') return home(context);
    return null;
  },
  renderWorkspace({ view, current, contents, actor, data, browse, icon, button }) {
    const { mode } = view;
    const item = experiences[mode];
    const tabs = [[mode, item.tabs], ['people', 'People'], ['clients', 'Clients'], ['roles', 'Roles'], ['permissions', 'Permissions'], ['requests', 'Requests'], ['check', 'Check access'], ['governance', 'Governance'], ['activity', 'Activity']].filter(([key], i) => i === 0 || key !== mode);
    return `<div class="experience-top"><div class="experience-label"><span class="card-icon">${icon(item.icon)}</span><strong>${item.title} experience</strong></div>
      <nav aria-label="Experience sections">${tabs.map(([key, label]) => `<a href="${browse(key)}"${key === current ? ' aria-current="page"' : ''}>${label}</a>`).join('')}</nav>
      <a class="text-link switch-link" href="#home">Switch experience <span aria-hidden="true">↗</span></a></div>
      ${actorBar(actor, data.governance)}
      ${['requests', 'check', 'governance'].includes(current) ? `<div class="gov-workspace">${contents}</div>` : `<a class="text-link mobile-tasks" href="#task-title" data-jump>Jump to evaluation tasks ↓</a><div class="work-grid"><div class="work-body">${contents}</div>${taskPanel({ data, button })}</div>`}`;
  },
});
