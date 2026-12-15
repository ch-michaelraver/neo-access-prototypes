# Neo Access Studio

Two interactive usability prototypes for managing people’s access to clients.

- [Client access prototype](https://ch-michaelraver.github.io/neo-access-prototypes/) compares a person, a client, a guided action, and an access request as starting points.
- [Roles and permissions prototype](https://ch-michaelraver.github.io/neo-access-prototypes/roles-and-permissions/) compares People, Clients, Roles, and Guided actions. Each experience connects a person’s client access to the roles and permissions that grant it. Changes to shared roles preview their effect across clients.

## Run it

Open the [GitHub Pages site](https://ch-michaelraver.github.io/neo-access-prototypes/) or serve this folder locally with `python3 -m http.server 8000` and open `http://localhost:8000/`. The site uses plain HTML, CSS, and JavaScript and needs no build step.

Each experience saves its own changes in the current browser. Use **Reset example data** in the task panel to restore one experience. The app uses a sample workforce directory, role descriptions, team memberships, and approval requests. It simulates access decisions locally and connects to no identity provider or Neo service.

## Evaluate the design

The in-app **Evaluation guide** explains what each approach tests and links to the research behind it. Compare task completion, time, person or client mix-ups, and whether participants can explain the access that remains after a change.
