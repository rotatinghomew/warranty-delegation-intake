import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

test('本地来源资料包含业务需要区分的事实', async () => {
    const data = JSON.parse(await readFile(new URL('./materials/delegation.json', import.meta.url), 'utf8'));
    const accounts = data.directory.filter((row) => row.person === 'P21');
    assert.equal(new Set(accounts.map((row) => row.organization)).size, 2);
    const eligible = data.reports.filter((report) => report.district === data.equipment[0].district);
    assert.equal(eligible.length, 2);
    assert.ok(data.reports.some((report) => report.district !== data.equipment[0].district));
});
