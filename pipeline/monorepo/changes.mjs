#!/usr/bin/env node
// What a version changes for a user is written by each pull request in a file of its own under
// changes/, never in CHANGELOG.md: two pull requests then never write the same line, and a merge
// of one leaves the others mergeable as they are. The release folds the files into CHANGELOG.md.
//
//   node pipeline/monorepo/changes.mjs --check --base <git-ref>   what a pull request has to hold
//
// `foldChanges` and `breakingChanges` are called by `release-version.mjs --set`.
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
export const CHANGES = 'changes';
const README = 'README.md';
const PLUGIN_MANIFEST = 'plugin/.claude-plugin/plugin.json';
/** A release states its version here: a pull request that changes it is the release. */
const RELEASE_MARK = 'packages/cli/src/version.ts';

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  process.exit(main(process.argv.slice(2)));
}

function main(args) {
  const at = args.indexOf('--base');
  const base = at === -1 ? undefined : args[at + 1];

  if (!args.includes('--check') || base === undefined || base === '') {
    console.error('Usage: changes.mjs --check --base <git-ref>');

    return 2;
  }

  const problems = problemsOf(changedSince(base), {
    read: (file) => fs.readFileSync(path.join(ROOT, file), 'utf8'),
    readAtBase: (file) => {
      const show = spawnSync('git', ['show', `${base}:${file}`], { cwd: ROOT, encoding: 'utf8' });

      return show.status === 0 ? show.stdout : undefined;
    },
    exists: (file) => fs.existsSync(path.join(ROOT, file)),
    packages: packageNames(ROOT),
  });

  for (const problem of problems) {
    console.error(problem);
  }

  return problems.length === 0 ? 0 : 1;
}

function changedSince(base) {
  const diff = spawnSync('git', ['diff', '--name-only', '--no-renames', '--diff-filter=d', '-z', base, 'HEAD'], {
    cwd: ROOT,
    encoding: 'utf8',
  });

  if (diff.status !== 0) {
    throw new Error(`git cannot tell what changed since ${base}: ${diff.stderr}`);
  }

  return diff.stdout.split('\0').filter(Boolean);
}

/**
 * What keeps a pull request off the shared lines: CHANGELOG.md and the version of the plugin are
 * written by the release only, a change of the plugin says what it changes in a file of changes/,
 * and that file opens with its bold summary, links to pages from the root, where CHANGELOG.md
 * reads it, and names the packages of the kit as they are published.
 */
export function problemsOf(changed, files) {
  const fragments = changed.filter(isFragment);
  const shared = changed.includes(RELEASE_MARK) ? [] : sharedLinesWritten(changed, fragments, files);

  return [
    ...shared,
    ...fragments.flatMap((fragment) => {
      const text = files.read(fragment);

      return [
        ...(opensInBold(text) ? [] : [withoutSummary(fragment)]),
        ...unresolvedLinks(fragment, text, files.exists),
        ...unknownPackages(fragment, text, files.packages),
      ];
    }),
  ];
}

/** Outside the release: an edit of CHANGELOG.md, a new version of the plugin, a change of the plugin without its file. */
function sharedLinesWritten(changed, fragments, { read, readAtBase }) {
  const pluginChanged = changed.some((file) => file.startsWith('plugin/') && file !== PLUGIN_MANIFEST);
  const versionMoved =
    changed.includes(PLUGIN_MANIFEST) && versionOf(read(PLUGIN_MANIFEST)) !== versionOf(readAtBase(PLUGIN_MANIFEST));

  return [
    ...(changed.includes('CHANGELOG.md')
      ? [
          'CHANGELOG.md is written by the release: say what this change does for a user in a file of its own, changes/<what-it-does>.md (changes/README.md).',
        ]
      : []),
    ...(versionMoved
      ? [
          `The version of the plugin is the version of the kit, set by the release: leave ${PLUGIN_MANIFEST} as it is, and say what the plugin gains in changes/<what-it-does>.md.`,
        ]
      : []),
    ...(pluginChanged && fragments.length === 0
      ? [
          'This change reaches the plugin: say what it changes for a user in changes/<what-it-does>.md, which the release folds into CHANGELOG.md; the plugin ships under the version of that release.',
        ]
      : []),
  ];
}

function opensInBold(text) {
  return text.trimStart().startsWith('**');
}

/** A link of the text read from the root, as CHANGELOG.md and the CLI package that copies it read it: a page outside the repository, or one that is not there. */
function unresolvedLinks(fragment, text, exists) {
  return [...text.matchAll(/\]\(([^)\s]+)\)/g)]
    .map((match) => match[1])
    .filter((target) => !/^(?:[a-z]+:|#)/i.test(target))
    .flatMap((target) => {
      const file = path.posix.normalize(target.split('#')[0]);

      if (file.startsWith('../') || file.startsWith('/')) {
        return [
          `${fragment} links to ${target}, outside the repository: the file is read in CHANGELOG.md, at the root, so a link names its page from the root (${file.replace(/^(?:\.\.\/|\/)+/, '')}, not ${target}).`,
        ];
      }

      return exists(file)
        ? []
        : [
            `${fragment} links to ${target}, which is no file of the repository read from its root, where CHANGELOG.md reads it.`,
          ];
    });
}

/** A scoped name of the kit (`@ddd-ts-kit/<name>`, its subpath left out) that no package of packages/ is published as. */
function unknownPackages(fragment, text, packages) {
  const named = new Set(
    [...text.matchAll(/@ddd-ts-kit\/([a-z][a-z0-9-]*)/g)].map((match) => `@ddd-ts-kit/${match[1]}`),
  );

  return [...named]
    .filter((name) => !packages.includes(name))
    .map(
      (name) =>
        `${fragment} names ${name}, which no package of packages/ is published as: write the name of its package.json (the CLI is ddd-ts-kit).`,
    );
}

/** The names the packages of packages/ are published under. */
function packageNames(root) {
  const directory = path.join(root, 'packages');

  return fs
    .readdirSync(directory)
    .map((name) => path.join(directory, name, 'package.json'))
    .filter((manifest) => fs.existsSync(manifest))
    .map((manifest) => JSON.parse(fs.readFileSync(manifest, 'utf8')).name);
}

function withoutSummary(fragment) {
  return `${fragment} opens with its summary in bold, as an entry of CHANGELOG.md does: **What changes.** Then the detail.`;
}

/** Only the version tells a release from another edit of the manifest (its description, its keywords). */
function versionOf(manifest) {
  return manifest === undefined ? undefined : JSON.parse(manifest).version;
}

function isFragment(file) {
  return file.startsWith(`${CHANGES}/`) && file.endsWith('.md') && file !== `${CHANGES}/${README}`;
}

/**
 * The files of changes/ become the section of `version` at the top of CHANGELOG.md, in the order
 * they reached the trunk (the commit that added each one), and are deleted. What a section
 * `## Unreleased` holds, written before this folder existed, comes first. The head gains the pointer
 * for someone who upgrades when it lacks it. Answers how many it folded.
 */
/**
 * The files of changes/ that ask a project to act: a `To move:` line other than one that says
 * there is nothing to do. They break, so the version that carries them is a new minor before 1.0
 * and a new major from 1.0 (`docs/versioning.md`).
 */
export function breakingChanges(root) {
  const directory = path.join(root, CHANGES);

  if (!fs.existsSync(directory)) {
    return [];
  }

  return fs
    .readdirSync(directory)
    .filter((name) => name.endsWith('.md') && name !== README)
    .filter((name) => asksToMove(fs.readFileSync(path.join(directory, name), 'utf8')))
    .map((name) => `${CHANGES}/${name}`)
    .sort();
}

export function asksToMove(text) {
  return /^To move:(?!\s*nothing\b)/im.test(text);
}

/** Whether going from `current` to `next` may break: a new minor before 1.0, a new major from 1.0. */
export function allowsABreak(current, next) {
  const [major, minor] = current.split(/[.-]/).map(Number);
  const [nextMajor, nextMinor] = next.split(/[.-]/).map(Number);

  return major === 0 ? nextMajor > 0 || nextMinor > minor : nextMajor > major;
}

/**
 * What the head of CHANGELOG.md says to someone who upgrades: where the steps are, and the two
 * commands that read the `To move:` lines for a project. The release writes it under the
 * introduction when the head does not hold it yet; nobody edits CHANGELOG.md by hand.
 */
export const UPGRADE_POINTER = [
  'To upgrade, follow [Upgrading](docs/versioning.md#upgrading). Once the new version is installed,',
  '`npx ddd-ts-kit doctor --since <the version you leave>` lists the `To move:` lines below that it',
  'finds in the files of your project, and `npx ddd-ts-kit apply-moves --since <the version you leave>`',
  'makes those whose new form is certain. It looks for the moves a pattern finds exactly: the others',
  'are here alone.',
].join('\n');

export function foldChanges(root, version) {
  const directory = path.join(root, CHANGES);
  const files = fs.existsSync(directory)
    ? fs
        .readdirSync(directory)
        .filter((name) => name.endsWith('.md') && name !== README)
        .map((name) => `${CHANGES}/${name}`)
    : [];

  const entries = files
    .map((file) => ({ file, added: addedAt(root, file), text: fs.readFileSync(path.join(root, file), 'utf8').trim() }))
    .sort((left, right) => left.added - right.added || left.file.localeCompare(right.file));

  const changelog = path.join(root, 'CHANGELOG.md');
  const { head, unreleased, released } = sectionsOf(fs.readFileSync(changelog, 'utf8'));
  const body = [...unreleased, ...entries.map((entry) => entry.text)];

  if (body.length > 0) {
    fs.writeFileSync(
      changelog,
      `${[withUpgradePointer(head), `## ${version}`, ...body, released].join('\n\n').trimEnd()}\n`,
    );
  }

  for (const { file } of entries) {
    fs.rmSync(path.join(root, file));
  }

  return entries.length;
}

/** The head with the pointer for someone who upgrades, written once. */
function withUpgradePointer(head) {
  return head.includes(UPGRADE_POINTER) ? head : `${head}\n\n${UPGRADE_POINTER}`;
}

/** When the commit that added the file was committed, the squash merge of its pull request on the trunk; last for a file not committed yet. */
function addedAt(root, file) {
  const log = spawnSync('git', ['log', '--diff-filter=A', '--format=%ct', '-1', '--', file], {
    cwd: root,
    encoding: 'utf8',
  });
  const seconds = Number.parseInt(log.stdout.trim(), 10);

  return Number.isNaN(seconds) ? Number.MAX_SAFE_INTEGER : seconds;
}

/** The introduction, the entries of a section `## Unreleased` if there is one, and the released versions from the first `## <version>` on. */
function sectionsOf(text) {
  const first = text.search(/^## /m);
  const head = (first === -1 ? text : text.slice(0, first)).trimEnd();
  const rest = first === -1 ? '' : text.slice(first);

  if (!rest.startsWith('## Unreleased')) {
    return { head, unreleased: [], released: rest.trimEnd() };
  }

  const next = rest.slice('## Unreleased'.length).search(/^## /m);
  const section = next === -1 ? rest : rest.slice(0, next + '## Unreleased'.length);
  const released = next === -1 ? '' : rest.slice(next + '## Unreleased'.length);
  const unreleased = section.slice('## Unreleased'.length).trim();

  return { head, unreleased: unreleased === '' ? [] : [unreleased], released: released.trimEnd() };
}
