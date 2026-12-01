const fs = require('fs');
const path = require('path');

/**
 * app.json plus phone-OTP wiring. With google-services.json beside this file
 * (downloaded from the Firebase console) the app sends real SMS codes through
 * Firebase Phone Auth. Without it the app runs OTP in demo mode (code 123456,
 * no SMS), so builds never fail and testers can still see the flow.
 * See docs/otp.md.
 */
/**
 * PF_VARIANT=v2 builds "ProgressFlow v2": a second app with its own ID, name, icon and
 * storage, so it installs beside the original for A/B testing (scripts/build-apk-v2.sh).
 * Firebase only knows the original app's ID, so v2 uses demo sign-in codes.
 */
const V2_ID = 'in.ac.iith.des.progressflow.v2';
const asV2 = (config) => ({
  ...config,
  name: 'ProgressFlow v2',
  scheme: 'progressflow-v2',
  icon: './assets/v2/icon.png',
  splash: { ...config.splash, image: './assets/v2/splash.png' },
  ios: { ...config.ios, bundleIdentifier: V2_ID },
  android: {
    ...config.android,
    package: V2_ID,
    adaptiveIcon: {
      foregroundImage: './assets/v2/adaptive-icon.png',
      backgroundColor: '#B8432F',
    },
  },
});

module.exports = ({ config: base }) => {
  const isV2 = process.env.PF_VARIANT === 'v2';
  const config = isV2 ? asV2(base) : base;
  // PF_SKIP_FIREBASE=1 is set for iOS builds until a GoogleService-Info.plist exists.
  const hasFirebase =
    !isV2 &&
    fs.existsSync(path.join(__dirname, 'google-services.json')) &&
    process.env.PF_SKIP_FIREBASE !== '1';
  return {
    ...config,
    android: {
      ...config.android,
      ...(hasFirebase ? { googleServicesFile: './google-services.json' } : {}),
    },
    plugins: [...(config.plugins ?? []), ...(hasFirebase ? ['@react-native-firebase/app'] : [])],
    extra: { ...config.extra, otpMode: hasFirebase ? 'firebase' : 'demo' },
  };
};
