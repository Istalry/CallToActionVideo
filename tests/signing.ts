import crypto from 'node:crypto';

/** A throwaway key pair that signs like the release workflow does. */
export function makeSigner() {
    const { publicKey, privateKey } = crypto.generateKeyPairSync('ed25519');
    return {
        publicKey: publicKey.export({ type: 'spki', format: 'der' }).toString('base64'),
        sign: (bytes: Buffer) => crypto.sign(null, bytes, privateKey).toString('base64'),
    };
}

export const manifestOf = (version: string, sha512: string) => Buffer.from(
    `version: ${version}\nfiles:\n  - url: setup.exe\n    sha512: nested-value\n    size: 1\npath: setup.exe\nsha512: ${sha512}\n`,
);
