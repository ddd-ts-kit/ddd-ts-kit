import { Command } from '@ddd-ts-kit/kernel/application';

export class IssueInvoice extends Command {
  constructor(readonly orderId: string) {
    super();
  }
}
