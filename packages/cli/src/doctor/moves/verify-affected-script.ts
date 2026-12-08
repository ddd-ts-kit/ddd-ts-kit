import { isRecord } from '../../config/values/is-record';
import type { Places } from './places';

const MANIFEST = 'package.json';

/** `package.json` when it reads as a manifest and holds no script `verify:affected`; a project without a manifest that reads is not judged. */
export const verifyAffectedScript: Places = (project) => {
  const manifest = parsed(project.textOf(MANIFEST));

  if (!isRecord(manifest)) {
    return [];
  }

  const scripts = isRecord(manifest['scripts']) ? manifest['scripts'] : {};

  return typeof scripts['verify:affected'] === 'string' ? [] : [MANIFEST];
};

function parsed(text: string | undefined): unknown {
  try {
    return JSON.parse(text ?? '');
  } catch {
    return undefined;
  }
}
