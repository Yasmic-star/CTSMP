const fs = require('fs-extra')
const path = require('path')
const crypto = require('crypto')
const got = require('got')
const AdmZip = require('adm-zip')

// Install defaults only when absent, preserving each player's configuration.
async function installDefaults(gameDir, defaults) {
    if (!defaults) return
    const response = await got(defaults.url, { timeout: 120000, retry: 2 })
    const data = Buffer.from(response.rawBody)
    if (crypto.createHash('sha256').update(data).digest('hex') !== defaults.sha256) {
        throw new Error('NeoForge defaults checksum mismatch.')
    }
    const zip = new AdmZip(data)
    for (const entry of zip.getEntries()) {
        if (entry.isDirectory) continue
        const name = entry.entryName.replaceAll('\\', '/')
        const parts = name.split('/')
        if (!['config', 'kubejs'].includes(parts[0]) || parts.some(p => !p || p === '.' || p === '..' || p.includes(':'))) {
            throw new Error('Invalid defaults archive entry.')
        }
        const target = path.join(gameDir, ...parts)
        if (!await fs.pathExists(target)) {
            await fs.ensureDir(path.dirname(target))
            await fs.writeFile(target, entry.getData(), { flag: 'wx' })
        }
    }
}
module.exports = { installDefaults }
