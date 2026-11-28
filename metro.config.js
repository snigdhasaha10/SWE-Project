const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// let Metro bundle the SQLite web database file
config.resolver.assetExts.push('wasm');

// headers the browser needs for SQLite on web
config.server.enhanceMiddleware = (middleware) => {
  return (req, res, next) => {
    res.setHeader('Cross-Origin-Embedder-Policy', 'credentialless');
    res.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
    middleware(req, res, next);
  };
};

module.exports = config;
