import React, { useEffect, useState, useRef, useCallback } from "react";
import { 
  View, 
  Text, 
  StyleSheet, 
  Dimensions, 
  AppState, 
  AppStateStatus, 
  Animated, 
  TouchableOpacity,
  Platform 
} from "react-native";
import {
  Camera,
  useCameraDevices,
  CameraDevice,
  useCodeScanner,
} from "react-native-vision-camera";
import Svg, { Defs, Mask, Rect } from "react-native-svg";
import type { QRScannerProps, TorchMode } from "../types/QRScanner.types";

const { width: screenWidth, height: screenHeight } = Dimensions.get('window');

const QRScanner: React.FC<QRScannerProps> = ({
  isFocused,
  onQRScanned,
  scanAreaSize: customScanAreaSize = 250,
  showTorchButton = true,
  enableVibration = true,
  resetOnSuccess = false,
  pauseAfterScan = true,
}) => {
  const [hasPermission, setHasPermission] = useState<boolean>(false);
  const [isActive, setIsActive] = useState<boolean>(false);
  const [isScanning, setIsScanning] = useState<boolean>(false);
  const [torchMode, setTorchMode] = useState<TorchMode>('off');
  const [scanSuccessful, setScanSuccessful] = useState<boolean>(false);
  const appState = useRef<AppStateStatus>(AppState.currentState);
  
  // Animation values
  const scanAnimation = useRef(new Animated.Value(0)).current;
  const pulseAnimation = useRef(new Animated.Value(1)).current;
  const successAnimation = useRef(new Animated.Value(0)).current;
  const fadeAnimation = useRef(new Animated.Value(1)).current;
  
  const devices = useCameraDevices();
  const device: CameraDevice | undefined = devices.find((d) => d.position === 'back');

  // Start scanning animation
  const startScanAnimation = useCallback(() => {
    if (scanSuccessful) return;
    
    setIsScanning(true);
    Animated.loop(
      Animated.sequence([
        Animated.timing(scanAnimation, {
          toValue: 1,
          duration: 2000,
          useNativeDriver: true,
        }),
        Animated.timing(scanAnimation, {
          toValue: 0,
          duration: 0,
          useNativeDriver: true,
        }),
      ])
    ).start();

    // Pulse animation for corners
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnimation, {
          toValue: 1.2,
          duration: 1000,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnimation, {
          toValue: 1,
          duration: 1000,
          useNativeDriver: true,
        }),
      ])
    ).start();
  }, [scanSuccessful, scanAnimation, pulseAnimation]);

  // Stop scanning animation
  const stopScanAnimation = useCallback(() => {
    setIsScanning(false);
    scanAnimation.stopAnimation();
    pulseAnimation.stopAnimation();
    pulseAnimation.setValue(1);
  }, [scanAnimation, pulseAnimation]);

  // Success animation
  const showSuccessAnimation = useCallback(() => {
    stopScanAnimation();
    setScanSuccessful(true);
    
    // Success scale animation
    Animated.sequence([
      Animated.timing(successAnimation, {
        toValue: 1,
        duration: 300,
        useNativeDriver: true,
      }),
      Animated.timing(fadeAnimation, {
        toValue: 0.7,
        duration: 200,
        useNativeDriver: true,
      }),
    ]).start();
  }, [stopScanAnimation, successAnimation, fadeAnimation]);

  // Reset animations and scanner state
  const resetScanner = useCallback(() => {
    setScanSuccessful(false);
    successAnimation.setValue(0);
    fadeAnimation.setValue(1);
    scanAnimation.setValue(0);
    pulseAnimation.setValue(1);
    
    if (isFocused) {
      setIsActive(true);
      startScanAnimation();
    }
  }, [isFocused, successAnimation, fadeAnimation, scanAnimation, pulseAnimation, startScanAnimation]);

  // Toggle torch
  const toggleTorch = useCallback(() => {
    setTorchMode((prev: TorchMode) => prev === 'off' ? 'on' : 'off');
  }, []);

  // QR Code scanner configuration
  const codeScanner = useCodeScanner({
    codeTypes: ['qr', 'ean-13', 'code-128', 'code-39'],
    onCodeScanned: (codes) => {
      if (codes.length > 0 && !scanSuccessful && isActive && isFocused) {
        const qrValue: string | undefined = codes[0]?.value;
        if (qrValue) {
          // Vibrate if enabled and platform supports it
          if (enableVibration && Platform.OS === 'ios') {
            // For iOS, you might want to add react-native-haptic-feedback
            // For now, we'll skip vibration to avoid additional dependencies
          }
          
          showSuccessAnimation();
          
          // Stop camera if pauseAfterScan is true
          if (pauseAfterScan) {
            setIsActive(false);
          }
          
          // Call the callback with QR value
          onQRScanned(qrValue);
          
          // Auto reset if enabled
          if (resetOnSuccess) {
            setTimeout(() => {
              resetScanner();
            }, 2000);
          }
        }
      }
    }
  });

  // Handle app state changes (background/foreground)
  useEffect(() => {
    const handleAppStateChange = (nextAppState: AppStateStatus) => {
      if (appState.current.match(/inactive|background/) && nextAppState === 'active') {
        if (isFocused && !scanSuccessful) {
          setIsActive(true);
          startScanAnimation();
        }
      } else if (nextAppState.match(/inactive|background/)) {
        setIsActive(false);
        stopScanAnimation();
      }
      appState.current = nextAppState;
    };

    const subscription = AppState.addEventListener('change', handleAppStateChange);
    return () => subscription?.remove();
  }, [isFocused, scanSuccessful, startScanAnimation, stopScanAnimation]);

  // Handle isFocused prop changes
  useEffect(() => {
    if (isFocused && hasPermission && !scanSuccessful) {
      setIsActive(true);
      startScanAnimation();
    } else {
      setIsActive(false);
      stopScanAnimation();
    }
  }, [isFocused, hasPermission, scanSuccessful, startScanAnimation, stopScanAnimation]);

  // Request camera permission once on mount
  useEffect(() => {
    (async () => {
      const status = await Camera.requestCameraPermission();
      setHasPermission(status === "granted");
    })();
  }, []);

  // Cleanup animations on unmount
  useEffect(() => {
    return () => {
      stopScanAnimation();
    };
  }, [stopScanAnimation]);

  if (device == null) {
    return (
      <View style={styles.container}>
        <Text style={styles.message}>Loading camera...</Text>
      </View>
    );
  }

  if (!hasPermission) {
    return (
      <View style={styles.container}>
        <Text style={styles.message}>Camera permission is required to scan QR codes</Text>
      </View>
    );
  }

  const scanLineTranslateY = scanAnimation.interpolate({
    inputRange: [0, 1],
    outputRange: [0, customScanAreaSize - 4],
  });

  return (
    <View style={styles.container}>
      <Animated.View style={[StyleSheet.absoluteFill, { opacity: fadeAnimation }]}>
        <Camera
          style={StyleSheet.absoluteFill}
          device={device}
          isActive={isActive}
          codeScanner={codeScanner}
          torch={torchMode}
        />
      </Animated.View>
      
      {/* SVG Overlay with rectangular scanning area */}
      <View style={styles.overlay}>
        <Svg height="100%" width="100%" style={StyleSheet.absoluteFill}>
          <Defs>
            <Mask id="mask" x="0" y="0" height="100%" width="100%">
              <Rect height="100%" width="100%" fill="white" />
              <Rect
                x={(screenWidth - customScanAreaSize) / 2}
                y={(screenHeight - customScanAreaSize) / 2}
                width={customScanAreaSize}
                height={customScanAreaSize}
                fill="black"
              />
            </Mask>
          </Defs>
          <Rect 
            height="100%" 
            width="100%" 
            fill="rgba(0,0,0,0.6)" 
            mask="url(#mask)" 
          />
        </Svg>
        
        {/* Rectangular scanning area */}
        <Animated.View style={[
          styles.scanArea, 
          {
            top: (screenHeight - customScanAreaSize) / 2,
            left: (screenWidth - customScanAreaSize) / 2,
            width: customScanAreaSize,
            height: customScanAreaSize,
            transform: [{ scale: pulseAnimation }]
          }
        ]}>
          {/* Corner borders with animation */}
          <Animated.View style={[
            styles.corner, 
            styles.topLeft,
            { 
              borderColor: scanSuccessful ? '#00ff00' : '#ffffff',
              transform: [{ scale: successAnimation.interpolate({
                inputRange: [0, 1],
                outputRange: [1, 1.2]
              })}]
            }
          ]} />
          <Animated.View style={[
            styles.corner, 
            styles.topRight,
            { 
              borderColor: scanSuccessful ? '#00ff00' : '#ffffff',
              transform: [{ scale: successAnimation.interpolate({
                inputRange: [0, 1],
                outputRange: [1, 1.2]
              })}]
            }
          ]} />
          <Animated.View style={[
            styles.corner, 
            styles.bottomLeft,
            { 
              borderColor: scanSuccessful ? '#00ff00' : '#ffffff',
              transform: [{ scale: successAnimation.interpolate({
                inputRange: [0, 1],
                outputRange: [1, 1.2]
              })}]
            }
          ]} />
          <Animated.View style={[
            styles.corner, 
            styles.bottomRight,
            { 
              borderColor: scanSuccessful ? '#00ff00' : '#ffffff',
              transform: [{ scale: successAnimation.interpolate({
                inputRange: [0, 1],
                outputRange: [1, 1.2]
              })}]
            }
          ]} />
          
          {/* Scanning line animation */}
          {isScanning && !scanSuccessful && (
            <Animated.View 
              style={[
                styles.scanLine,
                {
                  transform: [{ translateY: scanLineTranslateY }]
                }
              ]}
            />
          )}
          
          {/* Success checkmark */}
          {scanSuccessful && (
            <Animated.View style={[
              styles.successIcon,
              {
                opacity: successAnimation,
                transform: [{ scale: successAnimation }]
              }
            ]}>
              <Text style={styles.checkmark}>✓</Text>
            </Animated.View>
          )}
        </Animated.View>
        
        {/* Torch/Flashlight Button */}
        {showTorchButton && device?.hasTorch && (
          <TouchableOpacity 
            style={[styles.torchButton, { backgroundColor: torchMode === 'on' ? '#FFD700' : 'rgba(255,255,255,0.2)' }]}
            onPress={toggleTorch}
            activeOpacity={0.7}
          >
            <Text style={[styles.torchIcon, { color: torchMode === 'on' ? '#000' : '#FFF' }]}>
              💡
            </Text>
          </TouchableOpacity>
        )}
        
        {/* Status and instructions */}
        <View style={styles.instructionContainer}>
          {scanSuccessful ? (
            <Animated.View style={{ 
              opacity: successAnimation,
              transform: [{ translateY: successAnimation.interpolate({
                inputRange: [0, 1],
                outputRange: [20, 0]
              })}]
            }}>
              <Text style={[styles.instructionText, styles.successText]}>
                ✅ QR Code Scanned Successfully!
              </Text>
            </Animated.View>
          ) : isScanning && isFocused ? (
            <View>
              <Text style={styles.instructionText}>
                📱 Scanning for QR code...
              </Text>
              <View style={styles.dotsContainer}>
                <Animated.Text style={[
                  styles.dot,
                  {
                    opacity: scanAnimation.interpolate({
                      inputRange: [0, 0.33, 0.66, 1],
                      outputRange: [0.3, 1, 0.3, 0.3]
                    })
                  }
                ]}>●</Animated.Text>
                <Animated.Text style={[
                  styles.dot,
                  {
                    opacity: scanAnimation.interpolate({
                      inputRange: [0, 0.33, 0.66, 1],
                      outputRange: [0.3, 0.3, 1, 0.3]
                    })
                  }
                ]}>●</Animated.Text>
                <Animated.Text style={[
                  styles.dot,
                  {
                    opacity: scanAnimation.interpolate({
                      inputRange: [0, 0.33, 0.66, 1],
                      outputRange: [0.3, 0.3, 0.3, 1]
                    })
                  }
                ]}>●</Animated.Text>
              </View>
            </View>
          ) : (
            <Text style={styles.instructionText}>
              📷 Point camera at QR code to scan
            </Text>
          )}
          
          {!isFocused && (
            <Text style={styles.statusText}>📱 Scanner paused</Text>
          )}
        </View>
        
        {/* Reset button (only show if scan was successful and auto-reset is disabled) */}
        {scanSuccessful && !resetOnSuccess && (
          <TouchableOpacity 
            style={styles.resetButton}
            onPress={resetScanner}
            activeOpacity={0.7}
          >
            <Text style={styles.resetButtonText}>Scan Again</Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#000",
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
  },
  scanArea: {
    position: 'absolute',
  },
  corner: {
    position: 'absolute',
    width: 30,
    height: 30,
    borderWidth: 4,
  },
  topLeft: {
    top: 0,
    left: 0,
    borderBottomWidth: 0,
    borderRightWidth: 0,
    borderTopLeftRadius: 10,
  },
  topRight: {
    top: 0,
    right: 0,
    borderBottomWidth: 0,
    borderLeftWidth: 0,
    borderTopRightRadius: 10,
  },
  bottomLeft: {
    bottom: 0,
    left: 0,
    borderTopWidth: 0,
    borderRightWidth: 0,
    borderBottomLeftRadius: 10,
  },
  bottomRight: {
    bottom: 0,
    right: 0,
    borderTopWidth: 0,
    borderLeftWidth: 0,
    borderBottomRightRadius: 10,
  },
  scanLine: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: 2,
    backgroundColor: '#00ff00',
    shadowColor: '#00ff00',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.8,
    shadowRadius: 3,
    elevation: 5,
  },
  successIcon: {
    position: 'absolute',
    top: '50%',
    left: '50%',
    marginTop: -25,
    marginLeft: -25,
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: '#00ff00',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#00ff00',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.8,
    shadowRadius: 10,
    elevation: 10,
  },
  checkmark: {
    fontSize: 30,
    color: 'white',
    fontWeight: 'bold',
  },
  torchButton: {
    position: 'absolute',
    top: 60,
    right: 20,
    width: 50,
    height: 50,
    borderRadius: 25,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  torchIcon: {
    fontSize: 20,
  },
  instructionContainer: {
    position: 'absolute',
    bottom: 100,
    left: 20,
    right: 20,
    alignItems: 'center',
  },
  instructionText: {
    color: 'white',
    fontSize: 18,
    textAlign: 'center',
    backgroundColor: 'rgba(0,0,0,0.7)',
    paddingHorizontal: 20,
    paddingVertical: 15,
    borderRadius: 10,
    overflow: 'hidden',
  },
  successText: {
    backgroundColor: 'rgba(0,255,0,0.2)',
    borderColor: '#00ff00',
    borderWidth: 1,
  },
  statusText: {
    color: '#ff6b6b',
    fontSize: 14,
    marginTop: 10,
    textAlign: 'center',
    backgroundColor: 'rgba(255,107,107,0.2)',
    paddingHorizontal: 15,
    paddingVertical: 8,
    borderRadius: 8,
    borderColor: '#ff6b6b',
    borderWidth: 1,
  },
  dotsContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: 10,
  },
  dot: {
    color: '#00ff00',
    fontSize: 20,
    marginHorizontal: 5,
  },
  resetButton: {
    position: 'absolute',
    bottom: 30,
    alignSelf: 'center',
    backgroundColor: '#007AFF',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  resetButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
  },
  message: {
    flex: 1,
    color: 'white',
    fontSize: 18,
    textAlign: 'center',
    textAlignVertical: 'center',
    backgroundColor: '#000',
    paddingHorizontal: 20,
  },
});

export default QRScanner;
