import { inspect } from 'node:util';
import { describe, expect, it } from 'vitest';
import { anonymousActor } from '@ddd-ts-kit/kernel/application';
import { SignJWT, UnsecuredJWT, exportJWK, generateKeyPair, type JWTPayload } from 'jose';
import { DEFAULT_JWT_ALGORITHMS, InvalidCredentialError } from '../src';
import { JwtAuthenticator } from '../src/jwt';
import { AUDIENCE, ISSUER, authenticator, foreign, refusalOf, signing, token, verifying } from './support/tokens';

describe('JwtAuthenticator', () => {
  it('answers the anonymous actor without credential', async () => {
    expect(await authenticator().authenticate(undefined)).toEqual(anonymousActor());
  });

  it('turns a valid token into an actor that keeps nothing of the token', async () => {
    const credential = await token({
      realm_access: { roles: ['accountant', 'clerk'] },
      tenant_id: 'acme',
      preferred_username: 'ada.l',
      email: 'ada@example.test',
      email_verified: true,
    });

    const actor = await authenticator().authenticate(credential);

    expect(actor).toEqual({
      id: 'ada',
      type: 'user',
      tenantId: 'acme',
      roles: ['accountant', 'clerk'],
      attributes: { username: 'ada.l', email: 'ada@example.test', emailVerified: true },
    });

    expect(JSON.stringify(actor)).not.toContain(credential);
  });

  it('reads a list of tenants as the tenants of an actor of several, none of them the default', async () => {
    const several = await authenticator().authenticate(await token({ tenant_id: ['acme', 'globex'] }));
    const one = await authenticator().authenticate(await token({ tenant_id: ['acme'] }));

    expect(several).toMatchObject({ attributes: { tenants: ['acme', 'globex'] } });
    expect(several.tenantId).toBeUndefined();
    expect(one).toMatchObject({ tenantId: 'acme', attributes: {} });
  });

  it('refuses an expired token', async () => {
    const refusal = await refusalOf(await token({}, { expiresIn: Math.floor(Date.now() / 1000) - 60 }));

    expect(refusal).toBeInstanceOf(InvalidCredentialError);
    expect(refusal).toMatchObject({ code: 'UNAUTHORIZED', reason: 'TOKEN_EXPIRED' });
  });

  it('tolerates the clock difference it was told to', async () => {
    const justExpired = await token({}, { expiresIn: Math.floor(Date.now() / 1000) - 5 });
    const tolerant = new JwtAuthenticator({ key: verifying, issuer: ISSUER, audience: AUDIENCE, clockTolerance: 60 });

    expect((await tolerant.authenticate(justExpired)).id).toBe('ada');
  });

  it('a token without exp is refused', async () => {
    const endless = await new SignJWT({ sub: 'ada' })
      .setProtectedHeader({ alg: 'RS256' })
      .setIssuer(ISSUER)
      .setAudience(AUDIENCE)
      .sign(signing);

    const refusal = await refusalOf(endless);

    expect(refusal).toBeInstanceOf(InvalidCredentialError);
    expect(refusal).toMatchObject({ code: 'UNAUTHORIZED', reason: 'NO_EXPIRY' });
  });

  it('a token without exp is accepted when the expiry is not required, and an expired one is still refused', async () => {
    const endless = await new SignJWT({ sub: 'ada' })
      .setProtectedHeader({ alg: 'RS256' })
      .setIssuer(ISSUER)
      .setAudience(AUDIENCE)
      .sign(signing);

    const expired = await token({}, { expiresIn: Math.floor(Date.now() / 1000) - 60 });
    const lenient = new JwtAuthenticator({ key: verifying, issuer: ISSUER, audience: AUDIENCE, requireExpiry: false });

    const accepted = await lenient.authenticate(endless);
    const refusal = await refusalOf(expired, lenient);

    expect(accepted.id).toBe('ada');
    expect(refusal).toMatchObject({ reason: 'TOKEN_EXPIRED' });
  });

  it('refuses a token that is not valid yet', async () => {
    expect(await refusalOf(await token({}, { notBefore: '10m' }))).toMatchObject({ reason: 'CLAIM_MISMATCH' });
  });

  it('refuses a token meant for another audience', async () => {
    expect(await refusalOf(await token({}, { audience: 'another-api' }))).toMatchObject({
      code: 'UNAUTHORIZED',
      reason: 'CLAIM_MISMATCH',
    });
  });

  it('refuses a token of another issuer', async () => {
    expect(await refusalOf(await token({}, { issuer: 'https://evil.example.test' }))).toMatchObject({
      code: 'UNAUTHORIZED',
      reason: 'CLAIM_MISMATCH',
    });
  });

  it('refuses a token signed with another key', async () => {
    expect(await refusalOf(await token({}, { key: foreign }))).toMatchObject({
      code: 'UNAUTHORIZED',
      reason: 'BAD_SIGNATURE',
    });
  });
});

describe('JwtAuthenticator, signature, key and shape of the token', () => {
  it('refuses a token altered after it was signed', async () => {
    const [header = '', , signature = ''] = (await token({ roles: ['clerk'] })).split('.');

    const forged = Buffer.from(JSON.stringify({ sub: 'ada', iss: ISSUER, aud: AUDIENCE, roles: ['admin'] })).toString(
      'base64url',
    );

    expect(await refusalOf(`${header}.${forged}.${signature}`)).toMatchObject({ reason: 'BAD_SIGNATURE' });
  });

  it('refuses an unsigned token, alg none', async () => {
    const unsigned = new UnsecuredJWT({ sub: 'ada', roles: ['admin'] })
      .setIssuer(ISSUER)
      .setAudience(AUDIENCE)
      .setExpirationTime('5m')
      .encode();

    const refusal = await refusalOf(unsigned);

    expect(refusal).toBeInstanceOf(InvalidCredentialError);
    expect(refusal).toMatchObject({ code: 'UNAUTHORIZED' });
  });

  it('refuses an algorithm outside the allow-list, such as a shared secret passed off as a key', async () => {
    const secret = new TextEncoder().encode('a-shared-secret-of-at-least-32-bytes!');

    const symmetric = await new SignJWT({ sub: 'ada' })
      .setProtectedHeader({ alg: 'HS256' })
      .setIssuer(ISSUER)
      .setAudience(AUDIENCE)
      .setExpirationTime('5m')
      .sign(secret);

    expect(await refusalOf(symmetric)).toMatchObject({ reason: 'ALGORITHM_NOT_ALLOWED' });

    expect(
      await new JwtAuthenticator({
        key: secret,
        issuer: ISSUER,
        audience: AUDIENCE,
        algorithms: ['HS256'],
      }).authenticate(symmetric),
    ).toMatchObject({ id: 'ada' });
  });

  it('allows by default the algorithms DEFAULT_JWT_ALGORITHMS names, EdDSA among them', async () => {
    const { publicKey, privateKey } = await generateKeyPair('EdDSA');

    const edwards = await new SignJWT({ sub: 'ada' })
      .setProtectedHeader({ alg: 'EdDSA' })
      .setIssuer(ISSUER)
      .setAudience(AUDIENCE)
      .setExpirationTime('5m')
      .sign(privateKey);

    const authenticated = await new JwtAuthenticator({
      key: publicKey,
      issuer: ISSUER,
      audience: AUDIENCE,
    }).authenticate(edwards);

    expect(DEFAULT_JWT_ALGORITHMS).toEqual(['RS256', 'PS256', 'ES256', 'EdDSA']);
    expect(authenticated.id).toBe('ada');
  });

  it('shows no verification key when it is logged, spread or serialized', () => {
    const secret = new TextEncoder().encode('a-shared-secret-of-at-least-32-bytes!');
    const subject = new JwtAuthenticator({ key: secret, issuer: ISSUER, audience: AUDIENCE, algorithms: ['HS256'] });

    expect(JSON.stringify(subject)).toBe('{}');
    expect(Object.values({ ...subject }).every((value) => typeof value === 'function')).toBe(true);

    expect(inspect(subject, { depth: null, showHidden: true }).replace(/\s+/g, '')).not.toContain(
      secret.slice(0, 8).join(','),
    );
  });

  it.each(['', 'not-a-token', 'a.b.c'])('refuses the malformed credential %j', async (credential) => {
    expect(await refusalOf(credential)).toMatchObject({ code: 'UNAUTHORIZED', reason: 'MALFORMED_TOKEN' });
  });

  it('refuses a token without subject', async () => {
    const anonymous = await new SignJWT({})
      .setProtectedHeader({ alg: 'RS256' })
      .setIssuer(ISSUER)
      .setAudience(AUDIENCE)
      .setExpirationTime('5m')
      .sign(signing);

    expect(await refusalOf(anonymous)).toMatchObject({ reason: 'NO_SUBJECT' });
  });

  it('accepts a key given as a JWK', async () => {
    const jwk = await exportJWK(verifying);
    const fromJwk = new JwtAuthenticator({ key: { ...jwk, alg: 'RS256' }, issuer: ISSUER, audience: AUDIENCE });

    expect((await fromJwk.authenticate(await token({}))).id).toBe('ada');
  });
});

describe('JwtAuthenticator default claim mapping', () => {
  const rolesOf = async (claims: JWTPayload) => (await authenticator().authenticate(await token(claims))).roles;

  it('reads the realm roles first', async () => {
    expect(await rolesOf({ realm_access: { roles: ['accountant'] }, roles: ['clerk'], scope: 'openid' })).toEqual([
      'accountant',
    ]);
  });

  it('reads a roles claim otherwise, as a list or as words', async () => {
    expect(await rolesOf({ roles: ['clerk', 'auditor'], scope: 'openid' })).toEqual(['clerk', 'auditor']);
    expect(await rolesOf({ roles: 'clerk auditor' })).toEqual(['clerk', 'auditor']);
  });

  it('a token that carries only scopes gives an actor with no role, the scopes staying in the session', async () => {
    const credential = await token({ scope: 'openid admin' });

    const session = await authenticator().authenticateSession(credential);

    expect(session.actor.roles).toEqual([]);
    expect(session.scopes).toEqual(['openid', 'admin']);
  });

  it('never mixes the scopes with the roles a token carries', async () => {
    expect(await rolesOf({ roles: ['clerk'], scope: 'admin' })).toEqual(['clerk']);
    expect(await rolesOf({ roles: [], scope: 'admin' })).toEqual([]);
  });

  it('gives no role without any of these claims, and ignores what is not text', async () => {
    expect(await rolesOf({})).toEqual([]);
    expect(await rolesOf({ roles: ['clerk', 42, null] })).toEqual(['clerk']);
  });

  it('reads the tenant from the claim it is told', async () => {
    const perOrganization = new JwtAuthenticator({
      key: verifying,
      issuer: ISSUER,
      audience: AUDIENCE,
      tenantClaim: 'org',
    });

    const credential = await token({ org: 'globex', tenant_id: 'acme' });

    expect((await perOrganization.authenticate(credential)).tenantId).toBe('globex');
    expect((await authenticator().authenticate(await token({ tenant_id: 42 }))).tenantId).toBeUndefined();
  });

  it('lets the project map the claims itself', async () => {
    const custom = new JwtAuthenticator({
      key: verifying,
      issuer: ISSUER,
      audience: AUDIENCE,
      toActor: (claims) => ({
        id: `client-${claims.sub ?? ''}`,
        type: 'service',
        roles: ['integration'],
        attributes: { region: String(claims['region']) },
      }),
    });

    expect(await custom.authenticate(await token({ region: 'eu' }))).toEqual({
      id: 'client-ada',
      type: 'service',
      roles: ['integration'],
      attributes: { region: 'eu' },
    });
  });
});

describe('JwtAuthenticator with a remote key set', () => {
  it('leaves an unreachable key set an infrastructure fault, not a refusal', async () => {
    const remote = new JwtAuthenticator({ jwksUri: 'http://127.0.0.1:9/jwks', issuer: ISSUER, audience: AUDIENCE });

    const failure = await refusalOf(await token({}), remote);

    expect(failure).toBeInstanceOf(Error);
    expect(failure).not.toBeInstanceOf(InvalidCredentialError);
  });
});
