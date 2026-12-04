import { CliError } from '../../cli-error';

/** The version the project leaves, as `--since` of a command writes it (`0.114.1`, `v0.114.1`); refused when it is not one. */
export function versionLeft(given: string | undefined, command: string): string | undefined {
  if (given !== undefined && !/^v?\d+\.\d+\.\d+$/.test(given)) {
    throw new CliError(
      `--since takes the version of the kit the project leaves, and "${given}" is not one.`,
      `Write it whole, as package.json held it before the upgrade: \`ddd-ts-kit ${command} --since 0.114.1\`.`,
    );
  }

  return given?.replace(/^v/, '');
}
