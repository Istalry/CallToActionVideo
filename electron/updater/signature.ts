import crypto from 'node:crypto';
import { UpdateError } from './errors.js';

/**
 * Public half of the Ed25519 key that signs latest.yml in .github/workflows/release.yml.
 * Installed copies refuse every release signed with another key. Change it only in a release
 * that is itself signed with the old key.
 */
export const UPDATE_PUBLIC_KEY = 'MCowBQYDK2VwAyEAHsIarYB+zv+xEDjVEu6xAQjI2uKUnABk5atTZj3iKec=';

export interface SignedRelease {
    version: string;
    /** Base64 SHA-512 of the installer. */
    sha512: string;
}

/** Checks the signature over the exact bytes of latest.yml, then reads the release it describes. */
export function verifySignedRelease(
    manifest: Buffer,
    signature: string,
    publicKey: string = UPDATE_PUBLIC_KEY,
): SignedRelease {
    const key = crypto.createPublicKey({ key: Buffer.from(publicKey, 'base64'), format: 'der', type: 'spki' });
    if (!crypto.verify(null, manifest, key, Buffer.from(signature.trim(), 'base64'))) {
        throw new UpdateError("The release is not signed with this app's key, so it was not installed.");
    }
    // Top-level keys only: the indented entries under "files:" repeat sha512.
    const text = manifest.toString('utf8');
    const version = /^version:\s*(\S+)/m.exec(text)?.[1];
    const sha512 = /^sha512:\s*(\S+)/m.exec(text)?.[1];
    if (!version || !sha512) throw new UpdateError('The release description is incomplete.');
    return { version, sha512 };
}
