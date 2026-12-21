# Neo Access Studio

Three interactive prototypes for managing workforce access in Neo.

- [Client access prototype](https://ch-michaelraver.github.io/neo-access-prototypes/) compares a person, a client, a guided action, and an access request as starting points.
- [Roles and permissions prototype](https://ch-michaelraver.github.io/neo-access-prototypes/roles-and-permissions/) compares People, Clients, Roles, and Guided actions. Each experience connects a person’s client access to the roles and permissions that grant it. Changes to shared roles preview their effect across clients.
- [Access Controls prototype](https://ch-michaelraver.github.io/neo-access-prototypes/access-controls/) opens to the Actions tab in User Management. Role Management also opens to its own Actions tab. The Workforce navigation includes a mock Neo Dashboard and a Workforce Suites picker with Access Controls enabled.

In Access Controls, choose **View someone’s access** to find a person and review the permissions their active roles give them for a client. The access simulator is under **Role Management → Governance → Enforcement** when acting as the Security official.

## Run it

Open the [GitHub Pages site](https://ch-michaelraver.github.io/neo-access-prototypes/) or serve this folder locally with `python3 -m http.server 8000` and open `http://localhost:8000/`. The site uses plain HTML, CSS, and JavaScript and needs no build step.

Each prototype saves its changes in the current browser. In the first two prototypes, use **Reset example data** in the task panel to restore one experience. The Access Controls account menu lets you switch between sample identities for requests and approvals. All three prototypes use sample data and simulate access decisions locally.

## Evaluate the design

The first two prototypes include an **Evaluation guide** that explains what each approach tests and links to the research behind it. Compare task completion, time, person or client mix-ups, and whether participants can explain the access that remains after a change.
