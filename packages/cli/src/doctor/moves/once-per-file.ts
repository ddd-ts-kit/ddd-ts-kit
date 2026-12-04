import type { Places } from './places';

/** The first place of each file: one class to rewrite is one step, however many lines of it the pattern meets. */
export function oncePerFile(places: Places): Places {
  return (project) => {
    const all = places(project);

    return all.filter((place, index) => all.findIndex((other) => fileOf(other) === fileOf(place)) === index);
  };
}

function fileOf(place: string): string {
  return place.slice(0, place.lastIndexOf(':'));
}
