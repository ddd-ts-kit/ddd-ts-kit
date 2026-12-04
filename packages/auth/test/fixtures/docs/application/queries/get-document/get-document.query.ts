import { AuthorizedQuery, type Actor } from '@ddd-ts-kit/kernel/application';
import type { Document } from '../../../domain/document';

export class GetDocument extends AuthorizedQuery<Document> {
  constructor(
    actor: Actor,
    readonly documentId: string,
  ) {
    super(actor);
  }
}
