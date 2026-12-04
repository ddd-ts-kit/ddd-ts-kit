import type { Project } from '../check/model/project';
import type { Declaration } from './declaration';
import { declaredNames } from './declared-names';
import type { NameIndex } from './name-index';
import { nameIndexOf } from './name-index-of';

/** What the working tree has, from the project the checker loaded: its files and the names its sources declare. */
export function indexOfProject(project: Project): NameIndex {
  const declarations = project.files.flatMap((file) =>
    declaredNames(file.scan.code).map((name): Declaration => ({ file: file.path, name })),
  );

  const files = [
    ...project.files.map((file) => file.path),
    ...project.contextEntries.filter((entry) => !entry.endsWith('/')),
  ];

  return nameIndexOf(declarations, [...new Set(files)]);
}
