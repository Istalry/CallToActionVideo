import { describe, expect, it } from 'vitest';
import { isNewer, parseVersion } from '../electron/updater/version';

describe('versions', () => {
    it('compares numbers, not text', () => {
        expect(isNewer('1.10.0', '1.9.9')).toBe(true);
        expect(isNewer('1.9.9', '1.10.0')).toBe(false);
        expect(isNewer('2.0.0', '1.99.99')).toBe(true);
        expect(isNewer('v1.2.1', '1.2.0')).toBe(true);
    });

    it('never offers the same or an older version', () => {
        expect(isNewer('1.2.0', '1.2.0')).toBe(false);
        expect(isNewer('1.1.9', '1.2.0')).toBe(false);
    });

    it('ignores tags it cannot read', () => {
        for (const tag of ['Release', 'Release_1.1', '1.3', '1.3.0-beta.1', '']) {
            expect(parseVersion(tag)).toBeNull();
            expect(isNewer(tag, '1.2.0')).toBe(false);
        }
    });
});
