const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const { expandArguments, syncMods } = require('../app/assets/js/neoforge')

test('expands arguments and respects platform and feature rules', () => {
    const token = String.fromCharCode(36) + '{directory}'
    assert.deepEqual(expandArguments(['-Ddir=' + token, {
        rules: [{ action: 'allow', features: { has_custom_resolution: true } }],
        value: ['--width', '800']
    }], { directory: '/test' }, { has_custom_resolution: true }), ['-Ddir=/test', '--width', '800'])
    assert.throws(() => expandArguments([token], {}), /Unknown launch variable/)
})

test('preserves unmanaged mods and removes only unchanged managed mods', () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'neo-test-'))
    try {
        const source = path.join(root, 'example.jar')
        const game = path.join(root, 'game')
        fs.writeFileSync(source, 'mod')
        syncMods(game, [{ getPath: () => source }])
        fs.writeFileSync(path.join(game, 'mods', 'personal.jar'), 'personal')
        syncMods(game, [])
        assert.equal(fs.existsSync(path.join(game, 'mods', 'example.jar')), false)
        assert.equal(fs.readFileSync(path.join(game, 'mods', 'personal.jar'), 'utf8'), 'personal')
        syncMods(game, [{ getPath: () => source }])
        fs.writeFileSync(path.join(game, 'mods', 'example.jar'), 'edited')
        assert.throws(() => syncMods(game, []), /modified/)
    } finally { fs.rmSync(root, { recursive: true, force: true }) }
})
