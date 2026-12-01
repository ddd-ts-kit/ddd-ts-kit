/** The name a binding takes from its module: `Clock` of `type Clock as Time`. */
export function importedName(binding: string): string {
  return binding.replace(/^type /, '').split(' ')[0] ?? '';
}
