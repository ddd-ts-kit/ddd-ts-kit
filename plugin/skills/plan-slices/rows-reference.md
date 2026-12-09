# The rows of the plan: what the generator and `plan-waves` refuse

Read before writing a row in a context divided into modules, a row that erases a person or sits on
an event-sourced context, and when `plan-waves` refuses a row: it prints the fix, this page says
what stands behind it.

## What a row carries

- **The repository of an aggregate.** `generate repository <ctx> <Aggregate>` takes no flag: it
  reads the aggregate, and writes the event store adapter, with no table, when it is
  event-sourced (`generate aggregate <ctx> <Aggregate> --event-sourced`, which needs
  `stack.eventSourcing` on). A worker runs `generate command` with `--local-only`, which refuses
  the command that would create the missing repository (it writes shared files): hence the
  `skeleton` row the command rows depend on.
- **Erasing a person** is no row for an event-sourced context: `privacy:erase` destroys the key of
  the subject, which erases its sealed values (`personalData`), and `generate erasure-handler`
  refuses it. Plan `erasure-handler <ctx>` only for a context with a table
  (`generate repository <ctx> <Aggregate> --personal ...`) that runs as a service of its own; a
  retention date on an event-sourced context is a `job` row whose command destroys the key.
- **A job or an integration event** that a row needs is a conductor row because a worker's
  `--local-only` run of either is refused: both write shared files. The worker merges the trunk,
  then fills the TODOs.
- **`--term`.** A command of a kind held to the glossary (`heldToGlossary: true` in
  `npx ddd-ts-kit generate --help --json`, the kinds whose usage shows `--term`) adds the term
  for a word of its name the glossary does not define (`--term "<Term>=<meaning>"`). The kinds
  whose `heldToGlossary` is false (`builder`, `test-world`, `property`, `vocabulary`,
  `repository`, `port`, `route`, `controller`, `route-group`, `guard`, `representation`, `form`,
  `schema`, `personal-fields`, `erasure-handler`, `acl`, `e2e`, `acceptance`, `gateway`,
  `adapter`, `service`, `worker`, `adr`) take no `--term`, which the generator refuses: what they
  name is read from the concept they serve, or was named by an earlier command.
- **The order inside a row.** The commands of a row run in the order written, each after the
  command that writes what it builds on, as the summary of its kind says (`After generate ...`):
  the aggregate before its repository, its builder, its state machine and the command that names
  it with `--aggregate`; the command or query before its route; the route before its
  `representation` and its `form`; a port before its adapter; the integration event before its
  handler and its projection; the command before the job that sends it. That order inside a row
  is the row's own business: `plan-waves` says `put <command> first` when a row breaks it, and
  names the row to add to `Depends on` when a command builds on the file of another row.
- **`--module`.** When `contexts.<name>.modules` of `ddd-ts-kit.config.json` is not empty, each
  row of that context names its module, and every generator command of the row whose usage shows
  `[--module <module>]` (`npx ddd-ts-kit generate --help --json`, `writesInModules: true`)
  carries `--module <module>`: aggregates, entities, value objects, domain events, errors, domain
  services, repositories, commands, queries, ports, adapters, gateways, ACLs, routes, policies,
  integration events and handlers, jobs and projections included. The generator refuses such a
  command of that context without it. The generator itself keeps at the level of the context
  what belongs to no module: the codes and permissions at its root, and in its `shared/` folder
  the schema of the database, route groups, guards, shared schemas, worlds and the fakes and
  builders of no module. The kinds that write only those (`test-world`, `route-group`, `guard`,
  `schema`), an `e2e` spec and a `service` refuse `--module`, so their commands never carry it;
  `builder` takes it, a builder following its aggregate. A row that serves two modules is split,
  one row per module.

## What `plan-waves` refuses

It refuses a cycle in `Depends on`, an id no row carries and a row without owner. It then replays
the generator commands of the rows, in a copy of the project and in the order of the waves, and
refuses each name a command introduces whose words the glossary of its context does not define,
counting the `--term` of the row and of the rows it waits for: add the `--term` it names to that
row, or to a row it depends on, rather than renaming against the glossary.

It refuses just as well, with exit 1, each command the generator refuses for another reason
(`refused-command`: a missing `--module` in a context divided into modules, `--grant` where the
rights are not roles, an aggregate no earlier row generates), the refusal and the fix of the
generator printed under the row: fix the row as it says, and when it names the rows that generate
what the command builds on, of its context or of another, add each to `Depends on` (or move the
command, when that row waits for this one). When a refused command also says `then:`, fix that
second refusal in the same pass.

It refuses as well a command that builds on a file a row it does not wait for generates
(`missing-dependency`), which the replay found only because it runs every row in one copy: add
that row to `Depends on`.

A row `in progress` is replayed but its refusals are listed apart, and neither its names, nor its
refusals, nor what it builds on are counted, its commands having run already and its worker
holding its terms.
