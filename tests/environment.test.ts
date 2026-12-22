import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { isInstalledCopy, parseTestFeed } from '../electron/updater/environment';
import { buildHelperScript } from '../electron/updater/helper';

describe('test feed switch', () => {
    it('accepts loopback http only', () => {
        const feed = (url: string) => parseTestFeed(['app.exe', `--update-feed=${url}`]);
        expect(feed('http://127.0.0.1:8099/')).toBe('http://127.0.0.1:8099');
        expect(feed('http://localhost:8099')).toBe('http://localhost:8099');
        expect(feed('http://example.com')).toBeNull();
        expect(feed('http://127.0.0.1.example.com')).toBeNull();
        expect(feed('https://127.0.0.1')).toBeNull();
        expect(feed('nonsense')).toBeNull();
        expect(parseTestFeed(['app.exe'])).toBeNull();
    });
});

describe('installed copy', () => {
    it('needs the uninstaller beside the app', () => {
        const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'cta-installed-'));
        try {
            const exe = path.join(folder, 'App.exe');
            expect(isInstalledCopy(exe)).toBe(false);
            fs.writeFileSync(path.join(folder, 'Uninstall App.exe'), '');
            expect(isInstalledCopy(exe)).toBe(true);
            expect(fs.readdirSync(folder)).toEqual(['Uninstall App.exe']);
        } finally {
            fs.rmSync(folder, { recursive: true });
        }
    });
});

describe('relaunch helper', () => {
    const script = buildHelperScript({
        appName: 'CTA Video Generator',
        version: '1.3.0',
        pid: 1234,
        installerPath: "C:\\Users\\O'Neil\\setup.exe",
        appPath: "C:\\Users\\O'Neil\\CTA Video Generator.exe",
        appArgs: ['--updated', '--update-feed=http://127.0.0.1:8099'],
    });

    it('waits for the app, installs silently, then always starts the app', () => {
        const order = ['Wait-Process -Id 1234', "'--updated','/S'", 'if ($code -ne 0)', "CTA Video Generator.exe' -ArgumentList '--updated','--update-feed="];
        const positions = order.map((part) => script.indexOf(part));
        expect(positions).not.toContain(-1);
        expect(positions).toEqual([...positions].sort((a, b) => a - b));
    });

    it('doubles quotes in paths', () => {
        expect(script).toContain("'C:\\Users\\O''Neil\\setup.exe'");
    });
});
