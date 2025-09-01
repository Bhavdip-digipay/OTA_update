# QRScannerComponent Usage Guide

## Overview

The `QRScannerComponent` is a refactored, reusable React Native component for QR code scanning with the following features:

- ✅ Returns QR string via callback
- 🔦 Manual torch/flashlight toggle
- ⏹️ Stops scanning once scan is successful
- 🎯 Starts scanning when `isFocused` prop is true
- 🎨 Smooth animations and visual feedback
- 📱 App state handling (background/foreground)

## Installation Requirements

Make sure you have these dependencies in your `package.json`:

```json
{
  "react-native-vision-camera": "^4.7.1",
  "react-native-svg": "^15.12.1",
  "react-native-reanimated": "^3.13.0"
}
```

## Basic Usage

```tsx
import React, { useState } from 'react';
import QRScannerComponent from './src/components/QRScannerComponent';

const MyApp = () => {
  const [isScannerActive, setIsScannerActive] = useState(true);

  const handleQRScanned = (qrValue: string) => {
    console.log('Scanned QR:', qrValue);
    setIsScannerActive(false); // Stop scanning after successful scan
  };

  return (
    <QRScannerComponent
      isFocused={isScannerActive}
      onQRScanned={handleQRScanned}
    />
  );
};
```

## Props

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `isFocused` | `boolean` | **Required** | Controls when the scanner is active |
| `onQRScanned` | `(qrValue: string) => void` | **Required** | Callback function called with QR code value |
| `scanAreaSize` | `number` | `250` | Size of the scanning area in pixels |
| `showTorchButton` | `boolean` | `true` | Show/hide the flashlight toggle button |
| `enableVibration` | `boolean` | `true` | Enable haptic feedback on successful scan |
| `resetOnSuccess` | `boolean` | `false` | Auto-reset scanner after successful scan |
| `pauseAfterScan` | `boolean` | `true` | Pause camera after successful scan |

## Advanced Usage Examples

### 1. Auto-Reset Scanner

```tsx
<QRScannerComponent
  isFocused={true}
  onQRScanned={handleQRScanned}
  resetOnSuccess={true} // Automatically reset after 2 seconds
  pauseAfterScan={false} // Keep camera active
/>
```

### 2. Custom Scan Area Size

```tsx
<QRScannerComponent
  isFocused={isScannerActive}
  onQRScanned={handleQRScanned}
  scanAreaSize={300} // Larger scanning area
  showTorchButton={false} // Hide torch button
/>
```

### 3. Manual Control with Buttons

```tsx
const [isScanning, setIsScanning] = useState(false);

const startScanning = () => setIsScanning(true);
const stopScanning = () => setIsScanning(false);

return (
  <View>
    <QRScannerComponent
      isFocused={isScanning}
      onQRScanned={(qr) => {
        console.log('QR:', qr);
        setIsScanning(false);
      }}
    />
    
    <Button title="Start Scan" onPress={startScanning} />
    <Button title="Stop Scan" onPress={stopScanning} />
  </View>
);
```

### 4. With Navigation (React Navigation)

```tsx
import { useIsFocused } from '@react-navigation/native';

const QRScanScreen = () => {
  const isFocused = useIsFocused();
  
  return (
    <QRScannerComponent
      isFocused={isFocused} // Automatically pause when screen is not focused
      onQRScanned={(qr) => {
        // Navigate to result screen or handle QR
        navigation.navigate('Result', { qrData: qr });
      }}
    />
  );
};
```

## Features Explained

### 1. **isFocused Control**
- When `isFocused` is `true`: Scanner starts automatically
- When `isFocused` is `false`: Scanner stops and camera becomes inactive
- Handles app background/foreground states automatically

### 2. **Torch/Flashlight Toggle**
- Manual torch control with toggle button
- Button appears only if device supports torch
- Visual feedback when torch is on/off

### 3. **Scan Success Behavior**
- Scanner stops automatically after successful scan (if `pauseAfterScan` is true)
- Success animation with checkmark
- Option to auto-reset or require manual reset

### 4. **Visual Feedback**
- Animated scanning line
- Pulsing corner indicators
- Success animations
- Status messages

## Permissions

The component automatically requests camera permissions. Make sure to add camera permissions to your platform-specific files:

### iOS (ios/QRCode/Info.plist)
```xml
<key>NSCameraUsageDescription</key>
<string>This app needs camera access to scan QR codes</string>
```

### Android (android/app/src/main/AndroidManifest.xml)
```xml
<uses-permission android:name="android.permission.CAMERA" />
```

## Handling QR Results

```tsx
const handleQRScanned = (qrValue: string) => {
  // Validate QR code
  if (qrValue.startsWith('https://')) {
    // Handle URL
    Linking.openURL(qrValue);
  } else if (qrValue.includes('@')) {
    // Handle email
    Linking.openURL(`mailto:${qrValue}`);
  } else {
    // Handle other QR types
    Alert.alert('QR Content', qrValue);
  }
};
```

## Error Handling

```tsx
const handleQRScanned = (qrValue: string) => {
  try {
    // Process QR value
    const data = JSON.parse(qrValue);
    // Handle structured data
  } catch (error) {
    // Handle plain text QR
    console.log('Plain text QR:', qrValue);
  }
};
```

## Performance Tips

1. Set `isFocused={false}` when scanner is not needed to save battery
2. Use `resetOnSuccess={true}` for continuous scanning scenarios
3. Set `pauseAfterScan={true}` for single-scan scenarios
4. The component automatically handles app state changes

## Customization

The component uses styled animations and can be customized by modifying the `styles` object in the component file. Key customizable elements:

- Scan area colors and borders
- Animation speeds and effects
- Button styles and positions
- Text and messaging
