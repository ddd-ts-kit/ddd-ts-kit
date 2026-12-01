import { Command } from '../../../../../../../../src/application';
import { Public } from '../../../../../../../../src/declarations';

@Public({ audited: ['reason'] })
export class RequestCallback extends Command {
  constructor(readonly reason: string) {
    super();
  }
}
