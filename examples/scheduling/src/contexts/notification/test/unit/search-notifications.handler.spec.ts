import { describe, expect, it } from 'vitest';
import { RoleBasedAuthorizer, type AccessScope, type Authorizer } from '@ddd-ts-kit/auth';
import { authorizationModule } from '@ddd-ts-kit/auth/di';
import { anActor } from '@ddd-ts-kit/auth/testing';
import { contextModule, fake } from '@ddd-ts-kit/di';
import { createTestApplication } from '@ddd-ts-kit/di/tsyringe';
import * as notificationDeclarations from '@/contexts/notification/notification.declarations';
import { cursorPage, offsetPage } from '@ddd-ts-kit/kernel/application';
import { platformTestModule } from '@/platform/composition/platform-test.module';
import { notificationPermissions } from '@/contexts/notification/notification.permissions';
import { SearchNotificationsReader } from '@/contexts/notification/application/ports/search-notifications-reader.port';
import { SearchNotificationsQuery } from '@/contexts/notification/application/queries/search-notifications/search-notifications.query';
import type { SearchNotificationsItem } from '@/contexts/notification/application/queries/search-notifications/search-notifications.result';
import { FakeSearchNotificationsReader } from '@/contexts/notification/test/fakes/search-notifications-reader.fake';

const roles = new RoleBasedAuthorizer({ roles: { holder: [notificationPermissions['notification.read']] } });
const holder = anActor().withRole('holder').build();

const LINES: readonly SearchNotificationsItem[] = [
  line('notification-1', 'patient-1', '2026-01-01T08:00:00.000Z'),
  line('notification-2', 'patient-2', '2026-01-02T08:00:00.000Z'),
  line('notification-3', 'patient-1', '2026-01-03T08:00:00.000Z'),
];

/** Roles say who may list; the relationships say whose notifications: here every actor is the person of their own id, as in the application. */
const themselves: Authorizer = {
  check: (request) => roles.check(request),
  listAccessible: async (request): Promise<AccessScope> => ({ kind: 'ids', ids: [request.actor.id] }),
};

describe('Search notifications', () => {
  it('answers one page of what the actor may see, with the total, latest first', async () => {
    const application = arrange(LINES);

    const page = await application.queryBus.execute(new SearchNotificationsQuery(holder, offsetPage({ limit: 2 })));

    expect(page).toEqual({ items: [LINES[2], LINES[1]], total: 3 });
  });

  it('is refused to an actor who does not hold the permission notification.read', async () => {
    const application = arrange(LINES);

    await expect(
      application.queryBus.execute(new SearchNotificationsQuery(anActor().build(), offsetPage())),
    ).rejects.toMatchObject({ code: 'FORBIDDEN' });
  });

  it("shows a person the notifications sent to themselves, and no one else's", async () => {
    const application = arrange(LINES, themselves);
    const patient = anActor().named('patient-1').withRole('holder').build();

    const page = await application.queryBus.execute(new SearchNotificationsQuery(patient, offsetPage()));

    expect(page.items.map((item) => item.id)).toEqual(['notification-3', 'notification-1']);
    expect(page.total).toBe(2);
  });

  it('shows nothing to a person nothing was sent to', async () => {
    const application = arrange(LINES, themselves);
    const newcomer = anActor().named('patient-9').withRole('holder').build();

    const page = await application.queryBus.execute(new SearchNotificationsQuery(newcomer, offsetPage()));

    expect(page).toEqual({ items: [], total: 0 });
  });

  it('lists the oldest first when the client asks for it', async () => {
    const application = arrange(LINES);

    const page = await application.queryBus.execute(
      new SearchNotificationsQuery(holder, offsetPage({ sort: [{ field: 'sentAt', direction: 'asc' }] })),
    );

    expect(page.items.map((item) => item.id)).toEqual(['notification-1', 'notification-2', 'notification-3']);
  });

  it('resumes after the last notification of the previous page', async () => {
    const application = arrange(LINES);
    const first = await application.queryBus.execute(new SearchNotificationsQuery(holder, cursorPage({ limit: 2 })));

    const second = await application.queryBus.execute(new SearchNotificationsQuery(holder, pageAfter(first, 2)));

    expect(first.items.map((item) => item.id)).toEqual(['notification-3', 'notification-2']);
    expect(second.items.map((item) => item.id)).toEqual(['notification-1']);
    expect(second.nextCursor).toBeUndefined();
  });
});

function arrange(lines: readonly SearchNotificationsItem[], authorizer: Authorizer = roles) {
  return createTestApplication({
    modules: [
      platformTestModule,
      contextModule('notification', notificationDeclarations),
      authorizationModule({ authorizer }),
    ],
    fakes: [fake(SearchNotificationsReader, new FakeSearchNotificationsReader(lines))],
  });
}

function line(id: string, recipientId: string, sentAt: string): SearchNotificationsItem {
  return {
    id,
    recipientId,
    kind: 'confirmation',
    appointmentId: 'appointment-' + id,
    startsAt: new Date('2026-02-01T09:00:00.000Z'),
    sentAt: new Date(sentAt),
  };
}

/** The page that follows `page`, `limit` items long. */
function pageAfter<Field extends string>(page: { readonly nextCursor?: string | undefined }, limit: number) {
  return cursorPage<Field>({ limit, ...(page.nextCursor === undefined ? {} : { cursor: page.nextCursor }) });
}
