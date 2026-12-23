const fs = require('fs-extra')
const path = require('path')
const crypto = require('crypto')
const { spawn } = require('child_process')
const got = require('got')

const version = '21.1.268'
const installerHash = '6e9da1f350ab34b303ebdec2d446389bd176632d84b61f7ba52eb5a80086c8ff'
const clientHash = '374997701b28d3c9374d5dd5fa8bdd96e4143a6786ccba660246b4451a0be23d'
const installerUrl = 'https://maven.neoforged.net/releases/net/neoforged/neoforge/' + version + '/neoforge-' + version + '-installer.jar'
const clientPath = path.join('libraries', 'net', 'neoforged', 'neoforge', version, 'neoforge-' + version + '-client.jar')
const sha256 = data => crypto.createHash('sha256').update(data).digest('hex')

async function ensureNeoForgeClient(commonDir, java) {
    const destination = path.join(commonDir, clientPath)
    if (await fs.pathExists(destination) && sha256(await fs.readFile(destination)) === clientHash) return
    if (!java) throw new Error('Java 21 is required to install NeoForge.')
    await fs.ensureDir(commonDir)
    const staging = await fs.mkdtemp(path.join(commonDir, 'neoforge-install-'))
    try {
        const installer = path.join(staging, 'installer.jar')
        const response = await got(installerUrl, { timeout: 120000, retry: 2 })
        const data = Buffer.from(response.rawBody)
        if (sha256(data) !== installerHash) throw new Error('NeoForge installer checksum mismatch.')
        await fs.writeFile(installer, data)
        await fs.writeJson(path.join(staging, 'launcher_profiles.json'), { profiles: {} })
        await new Promise((resolve, reject) => {
            const child = spawn(java, ['-jar', installer, '--installClient', staging], { cwd: staging, windowsHide: true, stdio: 'ignore' })
            child.on('error', reject)
            child.on('close', code => code === 0 ? resolve() : reject(new Error('NeoForge installer exited with code ' + code)))
        })
        const generated = await fs.readFile(path.join(staging, clientPath))
        if (sha256(generated) !== clientHash) throw new Error('NeoForge client checksum mismatch.')
        await fs.outputFile(destination, generated)
    } finally {
        await fs.remove(staging)
    }
}

module.exports = { ensureNeoForgeClient }
