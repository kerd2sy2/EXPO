const { withAndroidManifest } = require('expo/config-plugins');

/**
 * Marks `android.hardware.screen.portrait` as optional (`android:required="false"`)
 * in AndroidManifest.xml so Google Play Console does not restrict availability
 * on tablets, foldables, ChromeOS desktop, or Android XR devices.
 */
module.exports = function withOptionalPortraitFeature(config) {
  return withAndroidManifest(config, (cfg) => {
    const manifest = cfg.modResults.manifest;
    if (!Array.isArray(manifest['uses-feature'])) {
      manifest['uses-feature'] = [];
    }

    const featureName = 'android.hardware.screen.portrait';
    const existing = manifest['uses-feature'].find(
      (item) => item?.$?.['android:name'] === featureName
    );

    if (existing) {
      existing.$['android:required'] = 'false';
    } else {
      manifest['uses-feature'].push({
        $: {
          'android:name': featureName,
          'android:required': 'false',
        },
      });
    }

    return cfg;
  });
};
