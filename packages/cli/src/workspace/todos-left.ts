import { gistOf } from './gist-of';
import { isLanguageStep } from './is-language-step';
import type { TodoPlace } from './todo-place';
import { todosIn } from './todos-in';

/**
 * What a command leaves to decide: the `TODO(domain)` of the files it wrote, each by its first
 * words, then the steps on the lines it changed. The language comes before the code: its
 * definition is the first thing to do.
 */
export function todosLeft(
  written: readonly { readonly file: string; readonly content: string }[],
  steps: readonly TodoPlace[],
): TodoPlace[] {
  const markers = written
    .flatMap(({ file, content }) => todosIn(file, content))
    .map(({ file, line, text }): TodoPlace => ({ file, line, gist: gistOf(text) }));

  return [...markers, ...steps].sort((left, right) => Number(isLanguageStep(right)) - Number(isLanguageStep(left)));
}
