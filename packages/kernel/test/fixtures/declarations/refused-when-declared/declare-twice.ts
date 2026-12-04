import { Command } from '../../../../src/application';
import { Public } from '../../../../src/declarations';

export function declareTwice(): void {
  @Public()
  @Public()
  class Twice extends Command {}

  void Twice;
}
