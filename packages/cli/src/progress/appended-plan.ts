/** The plan of a story written after the one its file already holds, when it holds one: its title left out, its table added. */
export function appendedPlan(present: string | undefined, plan: string): string {
  return present === undefined ? plan : `${present.trimEnd()}\n\n${plan.slice(plan.indexOf('\n') + 1).trimStart()}`;
}
