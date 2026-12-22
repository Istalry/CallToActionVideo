type Version = [number, number, number];

/** Reads "1.2.3" or "v1.2.3". Anything else, such as the old "Release_1.1" tags, gives null. */
export function parseVersion(text: string): Version | null {
    const match = /^v?(\d+)\.(\d+)\.(\d+)$/.exec(text.trim());
    return match ? [Number(match[1]), Number(match[2]), Number(match[3])] : null;
}

/** True only when both versions are readable and the candidate is strictly newer. */
export function isNewer(candidate: string, current: string): boolean {
    const a = parseVersion(candidate);
    const b = parseVersion(current);
    if (!a || !b) return false;
    const i = a.findIndex((part, index) => part !== b[index]);
    return i >= 0 && a[i] > b[i];
}
