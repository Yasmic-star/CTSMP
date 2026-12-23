const fs = require('fs')
const path = require('path')
const crypto = require('crypto')

// Usage: node generate-neoforge.cjs <distribution-repo> <installed-neoforge-dir> <pack-instance-dir> [raw-base-url]
const [repo, installed, instance, base = 'https://raw.githubusercontent.com/Yasmic-star/launcher-files/neoforge-1.21.1'] = process.argv.slice(2)
if (!repo || !installed || !instance) throw new Error('Missing paths')
const version = '21.1.268'
const id = 'Catheris-NeoForge-1.21.1'
const out = path.join(repo, 'servers', id)
const hash = (data, algo) => crypto.createHash(algo).update(data).digest('hex')
const url = rel => base + '/' + rel.split('/').map(encodeURIComponent).join('/')
function artifact(file, remote, relative) {
    const data = fs.readFileSync(file)
    return { size: data.length, MD5: hash(data, 'md5'), url: remote, ...(relative ? { path: relative } : {}) }
}
function write(file, data) {
    fs.mkdirSync(path.dirname(file), { recursive: true })
    fs.writeFileSync(file, data)
}
function walk(dir) {
    return fs.readdirSync(dir, { withFileTypes: true }).flatMap(e =>
        e.isDirectory() ? walk(path.join(dir, e.name)) : e.isFile() ? [path.join(dir, e.name)] : [])
}
const manifestPath = path.join(installed, 'versions', 'neoforge-' + version, 'neoforge-' + version + '.json')
const manifest = JSON.parse(fs.readFileSync(manifestPath))
if (manifest.inheritsFrom !== '1.21.1' || manifest.id !== 'neoforge-' + version) throw new Error('Unexpected NeoForge version')
const versionRel = 'repo/versions/neoforge-' + version + '/neoforge-' + version + '.json'
write(path.join(repo, versionRel), fs.readFileSync(manifestPath))
const universalRel = 'net/neoforged/neoforge/' + version + '/neoforge-' + version + '-universal.jar'
const universal = path.join(installed, 'libraries', universalRel)
const subs = [{
    id: manifest.id, name: 'NeoForge version manifest', type: 'VersionManifest',
    artifact: artifact(manifestPath, url(versionRel))
}]
for (const lib of manifest.libraries) {
    const a = lib.downloads?.artifact
    if (!a?.url || !a.path) throw new Error('Missing library URL: ' + lib.name)
    const local = path.join(installed, 'libraries', a.path)
    const data = fs.readFileSync(local)
    if (hash(data, 'sha1') !== a.sha1) throw new Error('Library checksum mismatch: ' + lib.name)
    subs.push({ id: lib.name, name: lib.name, type: 'Library', artifact: artifact(local, a.url, a.path) })
}
// The distribution format uses ForgeHosted/ForgeMod as compatibility labels.
// The actual loader artifact and manifest above are exclusively NeoForge.
const loader = {
    id: 'net.neoforged:neoforge:' + version + ':universal', name: 'NeoForge ' + version,
    type: 'ForgeHosted', artifact: artifact(universal,
        'https://maven.neoforged.net/releases/' + universalRel, universalRel),
    subModules: subs
}
const modules = [loader]
const optional = /^(colorfulhearts-|enchdesc-|better-advanced-tooltips-|LegendaryTooltips-|AsyncParticles-|betterfpsdist-|configured-|fancymenu_|iris-|IAS-|sodium_dynamic_lights-)/i
for (const file of walk(path.join(instance, 'mods'))) {
    if (!file.endsWith('.jar') || /^automodpack/i.test(path.basename(file))) continue
    const name = path.basename(file)
    const rel = 'servers/' + id + '/mods/' + name
    write(path.join(repo, rel), fs.readFileSync(file))
    modules.push({
        id: 'catheris.mods:m' + hash(Buffer.from(name), 'sha256').slice(0, 20) + ':1',
        name, type: 'ForgeMod', artifact: artifact(file, url(rel), name),
        ...(optional.test(name) ? { required: { value: false, def: true } } : {})
    })
}
const AdmZip = require('adm-zip')
const zip = new AdmZip()
for (const folder of ['config', 'kubejs']) {
    for (const file of walk(path.join(instance, folder))) {
        const relative = path.relative(instance, file).split(path.sep).join('/')
        if (/secret|password|credential|access.?token|account/i.test(relative)) continue
        zip.addFile(relative, fs.readFileSync(file))
    }
}
const defaultsData = zip.toBuffer()
const defaultsRel = 'servers/' + id + '/defaults.zip'
write(path.join(repo, defaultsRel), defaultsData)
const defaults = { url: url(defaultsRel), sha256: hash(defaultsData, 'sha256') }
const distribution = {
    version: '1.0.0',
    servers: [{
        id, name: 'Catheris (NeoForge 1.21.1)', description: 'Minecraft 1.21.1 com NeoForge ' + version,
        version: '1.0.0', address: 'jogar.cantheris.com.br', minecraftVersion: '1.21.1',
        modLoader: 'neoforge', defaults, mainServer: true, autoconnect: false,
        javaOptions: { suggestedMajor: 21, supported: '21.x' }, modules
    }]
}
write(path.join(repo, 'distribution.json'), JSON.stringify(distribution, null, 2) + '\n')
console.log('Generated NeoForge distribution with ' + modules.length + ' modules.')
