const fs = require('fs')
const path = require('path')
const crypto = require('crypto')
const os = require('os')

function digest(file) {
    return crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex')
}

// Only remove files previously installed by the launcher and still unchanged.
function syncMods(gameDir, mods) {
    const dir = path.join(gameDir, 'mods')
    const state = path.join(gameDir, '.catheris-managed-mods.json')
    fs.mkdirSync(dir, { recursive: true })
    const previous = fs.existsSync(state) ? JSON.parse(fs.readFileSync(state, 'utf8')) : {}
    const next = {}
    for (const mod of mods) {
        const source = mod.getPath()
        const name = path.basename(source)
        if (next[name]) throw new Error('Duplicate mod filename: ' + name)
        next[name] = digest(source)
    }
    for (const [name, hash] of Object.entries(previous)) {
        if (path.basename(name) !== name) throw new Error('Invalid managed mod name')
        const target = path.join(dir, name)
        if (fs.existsSync(target) && digest(target) !== hash) {
            throw new Error('Managed mod was modified: ' + name)
        }
    }
    for (const mod of mods) {
        const name = path.basename(mod.getPath())
        const target = path.join(dir, name)
        if (fs.existsSync(target) && !Object.hasOwn(previous, name) && digest(target) !== next[name]) {
            throw new Error('Unmanaged mod conflicts with launcher: ' + name)
        }
    }
    for (const name of Object.keys(previous)) {
        if (!next[name] && fs.existsSync(path.join(dir, name))) fs.unlinkSync(path.join(dir, name))
    }
    for (const mod of mods) fs.copyFileSync(mod.getPath(), path.join(dir, path.basename(mod.getPath())))
    fs.writeFileSync(state + '.tmp', JSON.stringify(next, null, 2))
    fs.renameSync(state + '.tmp', state)
}

function allowed(rules, features = {}) {
    if (!rules) return true
    let result = false
    const platform = { win32: 'windows', darwin: 'osx', linux: 'linux' }[process.platform]
    for (const rule of rules) {
        const p = rule.os
        if (p && ((p.name && p.name !== platform) ||
            (p.arch && p.arch !== process.arch) ||
            (p.version && !new RegExp(p.version).test(os.release())))) continue
        if (rule.features && Object.entries(rule.features).some(([key, value]) => Boolean(features[key]) !== value)) continue
        result = rule.action === 'allow'
    }
    return result
}

function expandArguments(args, variables, features) {
    const result = []
    for (const entry of args || []) {
        if (typeof entry !== 'string' && !allowed(entry.rules, features)) continue
        const values = typeof entry === 'string' ? [entry] : [].concat(entry.value)
        for (const value of values) {
            result.push(value.replace(/\$\{([^}]+)\}/g, (_, key) => {
                if (!Object.hasOwn(variables, key)) throw new Error('Unknown launch variable: ' + key)
                return String(variables[key])
            }))
        }
    }
    return result
}

module.exports = { syncMods, expandArguments, allowed }
