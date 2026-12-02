const path = require('path');
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// Add support for .lottie animation files
config.resolver.assetExts.push('lottie');

// Explicit path aliases matching tsconfig.json (works reliably on Windows & EAS)
config.resolver.extraNodeModules = {
  ...(config.resolver.extraNodeModules || {}),
  '@shared': path.resolve(__dirname, 'src/shared'),
  '@': path.resolve(__dirname, 'src'),
};

module.exports = config;
