import { InMemoryReadModelStore } from '@ddd-ts-kit/kernel/read-model';
import {
  practitionerCriteria,
  type PractitionerDirectory,
  type PractitionerEntry,
} from '@/contexts/scheduling/calendars/application/ports/practitioner-directory.port';

export class FakePractitionerDirectory
  extends InMemoryReadModelStore<PractitionerEntry>
  implements PractitionerDirectory
{
  constructor() {
    super(practitionerCriteria);
  }
}
