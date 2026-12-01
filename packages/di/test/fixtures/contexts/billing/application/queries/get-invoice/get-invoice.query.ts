import { Query } from '@ddd-ts-kit/kernel/application';
import { Public } from '@ddd-ts-kit/kernel/declarations';
import type { Invoice } from '../../../domain/invoice';

@Public()
export class GetInvoice extends Query<Invoice | undefined> {
  constructor(readonly invoiceId: string) {
    super();
  }
}
