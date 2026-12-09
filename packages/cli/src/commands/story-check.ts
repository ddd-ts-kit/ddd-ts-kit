import { CliError } from '../cli-error';
import { archiveStory } from '../story/archive-story';
import { briefClosing } from '../story/brief-closing';
import { formatStoryClosing } from '../story/format-story-closing';
import { readStoryClosing } from '../story/read-story-closing';
import { defineCommand } from './command';
import { stdoutJson } from '../json/stdout-json';

/**
 * Says whether a story or a milestone can close: every row of it done in the plan, no
 * marker of its own left (named by its text, written by a commit of one of its rows, or alone in
 * a context no other open story works in), and no done row departed from its design review
 * without the report listing the compromise; with `--strict`, no marker at all in its contexts.
 * `--brief` gives each marker its first words, the file holding the rest, and in `--json` the
 * markers grouped by kind and reason. Reads only; with `--archive`, once it can close, moves its
 * plan to the archive in the working tree, for the caller's commit. Exits 1 while something keeps it open, 2 on a code no row carries
 * or without a plan.
 */
export const storyCheckCommand = defineCommand({
  name: 'story-check',
  positionals: '<code>',
  options: { strict: { type: 'boolean' }, archive: { type: 'boolean' }, brief: { type: 'boolean' } },
  run(args, io) {
    const [story] = args.positionals;

    if (story === undefined) {
      throw new CliError(
        'story-check takes the code of a story or a milestone.',
        'Name it as the ids of its rows start: `npx ddd-ts-kit story-check M1` for the rows M1.01, M1.02, ...',
      );
    }

    const read = readStoryClosing(args.projectRoot, story, args.flag('strict'));
    const archive = read.canClose && args.flag('archive') ? archiveStory(args.projectRoot, read.story) : undefined;
    const closing = archive === undefined ? read : { ...read, archive };

    const brief = args.flag('brief');

    io.out(args.json ? stdoutJson(brief ? briefClosing(closing) : closing) : formatStoryClosing(closing, brief));

    return closing.canClose ? 0 : 1;
  },
});
