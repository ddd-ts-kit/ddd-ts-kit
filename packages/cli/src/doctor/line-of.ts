import type { DoctorFinding } from './doctor-finding';

/** One finding as a line of the diagnosis: its area and its name, the problem, what this version writes and what the project has. */
export function lineOf({ area, name, problem, expected, found }: DoctorFinding): string {
  const yours = found === undefined ? '' : `; yours: ${found}`;

  return `  ${area} ${name}: ${problem} (${version(area)}${expected}${yours})`;
}

function version(area: DoctorFinding['area']): string {
  return area === 'package' ? 'range ' : '';
}
