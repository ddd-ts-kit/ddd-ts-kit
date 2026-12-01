import { Command } from '@ddd-ts-kit/kernel/application';

export class CancelOrder extends Command {
  constructor(readonly orderId: string) {
    super();
  }
}
