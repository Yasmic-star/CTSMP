const { DistributionAPI } = require('hasta-core/common')

const ConfigManager = require('./configmanager')

// Old WesterosCraft url.
// exports.REMOTE_DISTRO_URL = 'https://raw.githubusercontent.com/Yasmic-star/launcher-files/neoforge-1.21.1/distribution.json'
exports.REMOTE_DISTRO_URL = 'https://raw.githubusercontent.com/Yasmic-star/launcher-files/neoforge-1.21.1/distribution.json'

const api = new DistributionAPI(
    ConfigManager.getLauncherDirectory(),
    null, // Injected forcefully by the preloader.
    null, // Injected forcefully by the preloader.
    exports.REMOTE_DISTRO_URL,
    false
)

exports.DistroAPI = api