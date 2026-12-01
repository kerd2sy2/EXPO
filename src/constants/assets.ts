/**
 * Centralized asset registry for AAMS mobile app.
 * All animations are separated cleanly into `assets/animations/lottie/` (.lottie)
 * and `assets/animations/json/` (unique .json only, zero duplicates).
 */

export const APP_IMAGES = {
  brand: {
    logo: require('../../assets/images/brand/logo.png'),
    icon: require('../../assets/images/brand/icon.png'),
  },
  platforms: {
    keeta: require('../../assets/images/platforms/keeta.png'),
    ninja: require('../../assets/images/platforms/ninja.png'),
    hunger: require('../../assets/images/platforms/HungerStation.png'),
  },
  symbols: {
    saudiRiyal: require('../../assets/images/symbols/saudi_riyal.webp'),
    saudiRiyalPng: require('../../assets/images/symbols/saudi_riyal_pdf.png'),
    saudiPlateEmblem: require('../../assets/images/symbols/saudi_plate_emblem.svg'),
  },
} as const;

export const LOTTIE_ANIMS = {
  courierBike: require('../../assets/animations/lottie/courier_bike.lottie'),
  oilMaintenance: require('../../assets/animations/lottie/oil_maintenance.lottie'),
  emptyInvoices: require('../../assets/animations/lottie/empty_invoices.lottie'),
  noInvoicesNotice: require('../../assets/animations/lottie/no_invoices_notice.lottie'),
  avatarSavedSuccess: require('../../assets/animations/lottie/avatar_saved_success.lottie'),
  appUpdateAvailable: require('../../assets/animations/lottie/app_update_available.lottie'),
  appUpToDate: require('../../assets/animations/lottie/app_up_to_date.lottie'),
  securityVerify: require('../../assets/animations/lottie/security_verify.lottie'),
  notificationsEmpty: require('../../assets/animations/lottie/notifications_empty.lottie'),
  plateScanIntro: require('../../assets/animations/lottie/plate_scan_intro.lottie'),
  celebrationConfetti: require('../../assets/animations/lottie/celebration_confetti.lottie'),
} as const;

export const JSON_ANIMS = {
  alertAttention: require('../../assets/animations/json/alert_attention.json'),
  alertError: require('../../assets/animations/json/alert_error.json'),
  alertSuccess: require('../../assets/animations/json/alert_success.json'),
  pdfExport: require('../../assets/animations/json/pdf_export.json'),
  autoUpdate: require('../../assets/animations/json/auto_update.json'),
} as const;

export const APP_FONTS = {
  tahomaRegular: require('../../assets/fonts/Tahoma.ttf'),
  tahomaBold: require('../../assets/fonts/Tahoma-Bold.ttf'),
} as const;

export const APP_DATA = {
  licensePlatesDataset: require('../../assets/data/license_plates_dataset.json'),
} as const;
