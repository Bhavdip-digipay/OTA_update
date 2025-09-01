import React, { useEffect, useState, useRef } from "react";
import { View, Text, StyleSheet, Alert, Dimensions, AppState, AppStateStatus, Animated } from "react-native";
import {
  Camera,
  useCameraDevices,
  CameraDevice,
  useCodeScanner,
} from "react-native-vision-camera";
import Svg, { Defs, Mask, Rect } from "react-native-svg";

const { width: screenWidth, height: screenHeight } = Dimensions.get('window');
const scanAreaSize = 250;

export default function QRScanner(): React.JSX.Element {
  const [hasPermission, setHasPermission] = useState<boolean>(false);
  const [isActive, setIsActive] = useState<boolean>(true);
  const [scannedData, setScannedData] = useState<string | null>(null);
  const [isScanning, setIsScanning] = useState<boolean>(false);
  const appState = useRef<AppStateStatus>(AppState.currentState);
  
  // Animation values
  const scanAnimation = useRef(new Animated.Value(0)).current;
  const pulseAnimation = useRef(new Animated.Value(1)).current;
  const successAnimation = useRef(new Animated.Value(0)).current;
  const fadeAnimation = useRef(new Animated.Value(1)).current;
  
  const devices = useCameraDevices();
  const device: CameraDevice | undefined = devices.find((d) => d.position === 'back');

  // Start scanning animation
  const startScanAnimation = () => {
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
  };

  // Stop scanning animation
  const stopScanAnimation = () => {
    setIsScanning(false);
    scanAnimation.stopAnimation();
    pulseAnimation.stopAnimation();
    pulseAnimation.setValue(1);
  };

  // Success animation
  const showSuccessAnimation = () => {
    stopScanAnimation();
    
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
  };

  // Reset animations
  const resetAnimations = () => {
    successAnimation.setValue(0);
    fadeAnimation.setValue(1);
    scanAnimation.setValue(0);
    pulseAnimation.setValue(1);
  };

  const codeScanner = useCodeScanner({
    codeTypes: ['qr', 'ean-13', 'code-128', 'code-39'],
    onCodeScanned: (codes) => {
      if (codes.length > 0 && !scannedData && isActive) {
        const qr: string | undefined = codes[0]?.value;
        if (qr) {
          setScannedData(qr);
          setIsActive(false);
          showSuccessAnimation();
          
          // Show alert after animation
          setTimeout(() => {
            Alert.alert(
              "✅ QR Code Scanned Successfully!", 
              qr,
              [
                {
                  text: "Scan Again",
                  onPress: () => {
                    setScannedData(null);
                    setIsActive(true);
                    resetAnimations();
                    startScanAnimation();
                  }
                },
                {
                  text: "OK",
                  style: "cancel",
                  onPress: () => {
                    resetAnimations();
                  }
                }
              ]
            );
          }, 500);
        }
      }
    }
  });

  // Handle app state changes (background/foreground)
  useEffect(() => {
    const handleAppStateChange = (nextAppState: AppStateStatus) => {
      if (appState.current.match(/inactive|background/) && nextAppState === 'active') {
        setIsActive(true);
        if (!scannedData) {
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
  }, [scannedData]);

  // Start animation when component mounts and camera is active
  useEffect(() => {
    if (hasPermission && isActive && !scannedData) {
      startScanAnimation();
    }
    
    return () => {
      stopScanAnimation();
    };
  }, [hasPermission, isActive, scannedData]);

  // Request permission once on mount
  useEffect(() => {
    (async () => {
      const status = await Camera.requestCameraPermission();
      setHasPermission(status === "granted");
    })();
  }, []);

  if (device == null) return <Text style={styles.message}>Loading camera...</Text>;
  if (!hasPermission) return <Text style={styles.message}>No camera permission</Text>;

  const scanLineTranslateY = scanAnimation.interpolate({
    inputRange: [0, 1],
    outputRange: [0, scanAreaSize - 4],
  });
 return (
    <View style={styles.container}>
      <Animated.View style={[StyleSheet.absoluteFill, { opacity: fadeAnimation }]}>
        <Camera
          style={StyleSheet.absoluteFill}
          device={device}
          isActive={isActive}
          codeScanner={codeScanner}
        />
      </Animated.View>
      
      {/* SVG Overlay with rectangular scanning area */}
      <View style={styles.overlay}>
        <Svg height="100%" width="100%" style={StyleSheet.absoluteFill}>
          <Defs>
            <Mask id="mask" x="0" y="0" height="100%" width="100%">
              <Rect height="100%" width="100%" fill="white" />
              <Rect
                x={(screenWidth - scanAreaSize) / 2}
                y={(screenHeight - scanAreaSize) / 2}
                width={scanAreaSize}
                height={scanAreaSize}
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
            top: (screenHeight - scanAreaSize) / 2,
            left: (screenWidth - scanAreaSize) / 2,
            transform: [{ scale: pulseAnimation }]
          }
        ]}>
          {/* Corner borders with animation */}
          <Animated.View style={[
            styles.corner, 
            styles.topLeft,
            { 
              borderColor: scannedData ? '#00ff00' : '#ffffff',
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
              borderColor: scannedData ? '#00ff00' : '#ffffff',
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
              borderColor: scannedData ? '#00ff00' : '#ffffff',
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
              borderColor: scannedData ? '#00ff00' : '#ffffff',
              transform: [{ scale: successAnimation.interpolate({
                inputRange: [0, 1],
                outputRange: [1, 1.2]
              })}]
            }
          ]} />
          
          {/* Scanning line animation */}
          {isScanning && !scannedData && (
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
          {scannedData && (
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
        
        {/* Status and instructions */}
        <View style={styles.instructionContainer}>
          {scannedData ? (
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
          ) : isScanning ? (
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
          
          {!isActive && !scannedData && (
            <Text style={styles.statusText}>📱 Camera paused</Text>
          )}
        </View>
      </View>
    </View>
  );
 

}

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
    width: scanAreaSize,
    height: scanAreaSize,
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
    left: 10,
    right: 10,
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

