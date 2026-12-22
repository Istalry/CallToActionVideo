import { describe, expect, it } from 'vitest';
import { UPDATE_PUBLIC_KEY, verifySignedRelease } from '../electron/updater/signature';
import { makeSigner, manifestOf } from './signing';

describe('release signature', () => {
    const signer = makeSigner();
    const manifest = manifestOf('1.3.0', 'top-level==');

    it('reads the version and the top-level hash of a signed release', () => {
        expect(verifySignedRelease(manifest, `${signer.sign(manifest)}\n`, signer.publicKey))
            .toEqual({ version: '1.3.0', sha512: 'top-level==' });
    });

    it('refuses another key, a changed file and a missing signature', () => {
        const refused = /not signed/;
        expect(() => verifySignedRelease(manifest, makeSigner().sign(manifest), signer.publicKey)).toThrow(refused);
        expect(() => verifySignedRelease(manifestOf('1.3.0', 'other=='), signer.sign(manifest), signer.publicKey)).toThrow(refused);
        expect(() => verifySignedRelease(manifest, '', signer.publicKey)).toThrow(refused);
    });

    it('refuses a throwaway key with the public key that ships', () => {
        expect(UPDATE_PUBLIC_KEY).not.toBe(signer.publicKey);
        expect(() => verifySignedRelease(manifest, signer.sign(manifest))).toThrow(/not signed/);
    });

    it('refuses a signed file that names no hash', () => {
        const incomplete = Buffer.from('version: 1.3.0\n');
        expect(() => verifySignedRelease(incomplete, signer.sign(incomplete), signer.publicKey)).toThrow(/incomplete/);
    });
});
