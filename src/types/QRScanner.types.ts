export interface QRScannerProps {
  /**
   * Controls when the scanner is active and scanning
   * When true: Scanner starts and camera becomes active
   * When false: Scanner stops and camera becomes inactive
   */
  isFocused: boolean;

  /**
   * Callback function called when a QR code is successfully scanned
   * @param qrValue - The string value of the scanned QR code
   */
  onQRScanned: (qrValue: string) => void;

  /**
   * Size of the scanning area in pixels
   * @default 250
   */
  scanAreaSize?: number;

  /**
   * Whether to show the torch/flashlight toggle button
   * Button will only appear if device supports torch
   * @default true
   */
  showTorchButton?: boolean;

  /**
   * Enable haptic feedback/vibration on successful scan
   * Currently supports iOS, Android implementation may require additional setup
   * @default true
   */
  enableVibration?: boolean;

  /**
   * Automatically reset the scanner after a successful scan
   * If true, scanner will reset after 2 seconds
   * If false, manual reset is required
   * @default false
   */
  resetOnSuccess?: boolean;

  /**
   * Pause the camera after a successful scan
   * If true, camera stops after scan (recommended for single scans)
   * If false, camera continues running (useful for continuous scanning)
   * @default true
   */
  pauseAfterScan?: boolean;
}

export interface QRScanResult {
  value: string;
  timestamp: number;
  success: boolean;
}

export type TorchMode = 'on' | 'off';

export interface ScannerState {
  hasPermission: boolean;
  isActive: boolean;
  isScanning: boolean;
  torchMode: TorchMode;
  scanSuccessful: boolean;
}
