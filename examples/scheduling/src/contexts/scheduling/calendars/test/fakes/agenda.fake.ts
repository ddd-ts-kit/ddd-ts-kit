import { InMemoryReadModelStore } from '@ddd-ts-kit/kernel/read-model';
import {
  agendaCriteria,
  type Agenda,
  type AgendaEntry,
} from '@/contexts/scheduling/calendars/application/ports/agenda.port';

export class FakeAgenda extends InMemoryReadModelStore<AgendaEntry> implements Agenda {
  constructor() {
    super(agendaCriteria);
  }
}
