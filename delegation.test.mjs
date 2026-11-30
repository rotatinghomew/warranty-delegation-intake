import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

test('本地来源资料包含业务需要区分的事实', async () => {
    const data = JSON.parse(await readFile(new URL('./materials/delegation.json', import.meta.url), 'utf8'));
    const notice = data.identity_notices[0];
    assert.equal(notice.accounts.length, 2);
    assert.equal(new Set(notice.accounts.map((id) => id.split('/')[0])).size, 2);
    assert.notEqual(data.directory[0].person, data.directory[3].person);
    assert.ok(data.profile.pressure.factory_only.includes('values'));
    const eligible = data.reports.filter((report) => report.district === data.equipment[0].district);
    assert.equal(eligible.length, 3);
    assert.equal(eligible[0].id, eligible[2].id);
    assert.notEqual(eligible[0].revision, eligible[2].revision);
    assert.ok(data.reports.some((report) => report.district !== data.equipment[0].district));
});
