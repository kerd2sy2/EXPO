const path = require('path');
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// Add support for .lottie animation files
config.resolver.assetExts.push('lottie');

const sharedRoot = path.resolve(__dirname, 'src/shared');
const srcRoot = path.resolve(__dirname, 'src');

// Explicit path aliases matching tsconfig.json (works reliably on Windows, Android, iOS & EAS)
config.resolver.extraNodeModules = {
  ...(config.resolver.extraNodeModules || {}),
  '@shared': sharedRoot,
  '@': srcRoot,
};

function toRelativePosix(fromFile, targetAbsPath) {
  const fromDir = fromFile ? path.dirname(fromFile) : __dirname;
  const rel = path.relative(fromDir, targetAbsPath).replace(/\\/g, '/');
  return rel.startsWith('.') ? rel : `./${rel}`;
}

const defaultResolveRequest = config.resolver.resolveRequest;
config.resolver.resolveRequest = (context, moduleName, platform) => {
  if (moduleName === '@shared' || moduleName.startsWith('@shared/')) {
    const sub = moduleName === '@shared' ? '' : moduleName.slice('@shared/'.length);
    const target = path.join(sharedRoot, sub);
    const relTarget = toRelativePosix(context.originModulePath, target);
    return (defaultResolveRequest || context.resolveRequest)(context, relTarget, platform);
  }
  if (moduleName.startsWith('@/')) {
    const sub = moduleName.slice('@/'.length);
    const target = path.join(srcRoot, sub);
    const relTarget = toRelativePosix(context.originModulePath, target);
    return (defaultResolveRequest || context.resolveRequest)(context, relTarget, platform);
  }
  return (defaultResolveRequest || context.resolveRequest)(context, moduleName, platform);
};

module.exports = config;
