import * as ImageManipulator from 'expo-image-manipulator';
import { workApi } from '../../../services/shift/work';
import { toArabicDigits } from '../../../utils/plateUtils';
import { PlateResultData } from '../types/plateScanner.types';
import {
  SAUDI_EN_TO_AR_MAP,
  SAUDI_AR_TO_EN_MAP,
  cleanAndNormalizeOcrLetters,
  parseArabicLetters,
  formatPlateLetters,
} from './plateOcrMaps';
import {
  FLEET_PLATES_REGISTRY,
  registerVehicleInLocalFleet,
  getOcrSimilarityScore,
  findExactFleetEntry,
} from './plateFleetRegistry';
import {
  ARABIC_LETTER_COMBOS,
  detectExplicitThreeLetterCarPlate,
  cleanOcrTextOfCountryStrip,
  matchOldSaudiMotorcyclePlate,
  parseAssignedPlateInfo,
  findBestFleetPlateMatch,
} from './plateFleetMatcher';
import { parseMLKitPlateText } from './plateMlKitParser';
import { parseMLKitSpatialPlate } from './plateSpatialParser';

export {
  SAUDI_EN_TO_AR_MAP,
  SAUDI_AR_TO_EN_MAP,
  cleanAndNormalizeOcrLetters,
  parseArabicLetters,
  formatPlateLetters,
  FLEET_PLATES_REGISTRY,
  registerVehicleInLocalFleet,
  getOcrSimilarityScore,
  ARABIC_LETTER_COMBOS,
  detectExplicitThreeLetterCarPlate,
  cleanOcrTextOfCountryStrip,
  matchOldSaudiMotorcyclePlate,
  parseAssignedPlateInfo,
  findBestFleetPlateMatch,
  parseMLKitPlateText,
};

let MLKitTextRecognition: any = null;
try {
  const mlk = require('@react-native-ml-kit/text-recognition');
  MLKitTextRecognition = mlk.default || mlk;
} catch {
  // ML Kit native module not linked in current runtime
}

/**
 * Crops the captured camera frame to the centered ScannerHUD target region so background motorcycles and signs do not pollute OCR.
 */
export const cropPhotoToHudRegion = async (
  uri: string,
  width?: number,
  height?: number
): Promise<string> => {
  if (!uri || !width || !height || width <= 200 || height <= 200) {
    return uri;
  }
  try {
    // Wide forgiving crop (14%..86% vertical, 96% horizontal) so shaky/off-center drivers never chop off the plate
    const cropWidth = Math.max(100, Math.round(width * 0.96));
    const cropHeight = Math.max(100, Math.round(height * 0.72));
    const originX = Math.max(0, Math.round((width - cropWidth) / 2));
    const originY = Math.max(0, Math.round(height * 0.14));

    const cropped = await ImageManipulator.manipulateAsync(
      uri,
      [{ crop: { originX, originY, width: cropWidth, height: cropHeight } }],
      { compress: 0.92, format: ImageManipulator.SaveFormat.JPEG }
    );
    return cropped.uri || uri;
  } catch {
    return uri;
  }
};

// Cloud Plate Recognizer calls are intentionally disabled on the client to prevent API token exposure in the app bundle.
// Plate recognition runs via on-device ML Kit + authenticated backend (/api/v1/work/scan-plate).
export const callPlateRecognizerApi = async (_base64Data: string): Promise<PlateResultData | null> => {
  return null;
};

// Scan image through Google ML Kit, configured ALPR API, or Backend OCR Fallback
export const executeAiScan = async (
  rawUri: string,
  rawB64?: string | null,
  assignedPlate?: string
): Promise<PlateResultData | null> => {
  try {
    // 1. Try On-Device Google ML Kit first (0° and rotated 90°/270°)
    if (MLKitTextRecognition && typeof MLKitTextRecognition.recognize === 'function') {
      try {
        const mlkResult = await MLKitTextRecognition.recognize(rawUri);
        if (mlkResult?.text) {
          const spatial = parseMLKitSpatialPlate(mlkResult);
          if (spatial && spatial.digits && spatial.digits.length >= 3 && spatial.letters) {
            return spatial;
          }
          const parsed = parseMLKitPlateText(mlkResult.text, assignedPlate);
          if (parsed && parsed.digits && parsed.digits.length >= 3 && parsed.letters) {
            return parsed;
          }
        }

        for (const angle of [90, 270] as const) {
          try {
            const rotated = await ImageManipulator.manipulateAsync(
              rawUri,
              [{ rotate: angle }],
              { format: ImageManipulator.SaveFormat.JPEG }
            );
            const mlkRot = await MLKitTextRecognition.recognize(rotated.uri);
            if (mlkRot?.text) {
              const spatialRot = parseMLKitSpatialPlate(mlkRot);
              if (spatialRot && spatialRot.digits && spatialRot.digits.length >= 3 && spatialRot.letters) {
                return spatialRot;
              }
              const parsedRot = parseMLKitPlateText(mlkRot.text, assignedPlate);
              if (parsedRot && parsedRot.digits && parsedRot.digits.length >= 3 && parsedRot.letters) {
                return parsedRot;
              }
            }
          } catch {}
        }
      } catch (mlkErr) {
        console.log('ML Kit on-device scan fallback:', mlkErr);
      }
    }

    // 2. Prepare optimized base64 image
    const manipulated = await ImageManipulator.manipulateAsync(
      rawUri,
      [{ resize: { width: 900 } }],
      { compress: 0.85, format: ImageManipulator.SaveFormat.JPEG, base64: true }
    );

    const base64Uri = manipulated.base64
      ? `data:image/jpeg;base64,${manipulated.base64}`
      : rawB64 || rawUri;

    // 3. Backend OCR Engine Fallback (keeps third-party OCR tokens server-side only)
    const res: any = await workApi.scanPlate(base64Uri);
    if (
      res &&
      res.digits &&
      String(res.digits).length >= 3 &&
      res.letters &&
      res.letters.trim().length > 0 &&
      res.letters !== '- -'
    ) {
      return {
        digits: String(res.digits),
        letters: res.letters || '',
        full_plate: res.full_plate || `${res.digits || ''} ${res.letters || ''}`.trim(),
        arabic_digits: res.arabic_digits || toArabicDigits(String(res.digits)),
        arabic_letters: res.arabic_letters || res.letters || '',
        english_letters: res.english_letters || '',
      };
    }
  } catch (err) {
    console.warn('executeAiScan error:', err);
  }
  return null;
};
