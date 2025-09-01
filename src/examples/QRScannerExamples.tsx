import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  SafeAreaView,
  ScrollView,
  Clipboard,
  Linking,
} from 'react-native';
import QRScannerComponent from '../components/QRScanner';

interface QRScanExample1Props {
  navigation?: any;
}

// Example 1: Basic QR Scanner with manual controls
export const BasicQRScannerExample: React.FC<QRScanExample1Props> = ({ navigation }) => {
  const [isScannerActive, setIsScannerActive] = useState(false);
  const [lastScannedQR, setLastScannedQR] = useState<string>('');
  const [scanHistory, setScanHistory] = useState<string[]>([]);

  const handleQRScanned = (qrValue: string) => {
    setLastScannedQR(qrValue);
    setScanHistory(prev => [qrValue, ...prev.slice(0, 4)]); // Keep last 5 scans
    setIsScannerActive(false); // Stop scanning after scan

    Alert.alert(
      '✅ QR Code Scanned!',
      qrValue,
      [
        {
          text: 'Copy',
          onPress: () => Clipboard.setString(qrValue),
        },
        {
          text: 'Open Link',
          onPress: () => {
            if (qrValue.startsWith('http')) {
              Linking.openURL(qrValue);
            } else {
              Alert.alert('Not a URL', 'This QR code does not contain a valid URL');
            }
          },
        },
        {
          text: 'Scan Again',
          onPress: () => setIsScannerActive(true),
        },
        {
          text: 'Close',
          style: 'cancel',
        },
      ]
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      {isScannerActive ? (
        <QRScannerComponent
          isFocused={isScannerActive}
          onQRScanned={handleQRScanned}
          showTorchButton={true}
          scanAreaSize={280}
        />
      ) : (
        <ScrollView contentContainerStyle={styles.contentContainer}>
          <Text style={styles.title}>QR Scanner Example</Text>
          
          <TouchableOpacity
            style={styles.scanButton}
            onPress={() => setIsScannerActive(true)}
          >
            <Text style={styles.scanButtonText}>📱 Start QR Scan</Text>
          </TouchableOpacity>

          {lastScannedQR ? (
            <View style={styles.resultContainer}>
              <Text style={styles.resultTitle}>Last Scanned QR:</Text>
              <Text style={styles.resultText} selectable>
                {lastScannedQR}
              </Text>
            </View>
          ) : null}

          {scanHistory.length > 0 && (
            <View style={styles.historyContainer}>
              <Text style={styles.historyTitle}>Recent Scans:</Text>
              {scanHistory.map((qr, index) => (
                <TouchableOpacity
                  key={index}
                  style={styles.historyItem}
                  onPress={() => {
                    Alert.alert('QR Content', qr, [
                      { text: 'Copy', onPress: () => Clipboard.setString(qr) },
                      { text: 'OK' },
                    ]);
                  }}
                >
                  <Text style={styles.historyText} numberOfLines={1}>
                    {qr}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          )}
        </ScrollView>
      )}
    </SafeAreaView>
  );
};

// Example 2: Continuous QR Scanner (for inventory/multiple scans)
export const ContinuousQRScannerExample: React.FC = () => {
  const [isScanning, setIsScanning] = useState(false);
  const [scannedItems, setScannedItems] = useState<Array<{id: string, value: string, timestamp: Date}>>([]);

  const handleQRScanned = (qrValue: string) => {
    // Check for duplicates
    const isDuplicate = scannedItems.some(item => item.value === qrValue);
    
    if (!isDuplicate) {
      const newItem = {
        id: Date.now().toString(),
        value: qrValue,
        timestamp: new Date(),
      };
      setScannedItems(prev => [newItem, ...prev]);
    }
    
    // Continue scanning (don't stop)
  };

  const clearAll = () => {
    setScannedItems([]);
  };

  const removeItem = (id: string) => {
    setScannedItems(prev => prev.filter(item => item.id !== id));
  };

  return (
    <SafeAreaView style={styles.container}>
      {isScanning ? (
        <View style={styles.container}>
          <QRScannerComponent
            isFocused={isScanning}
            onQRScanned={handleQRScanned}
            resetOnSuccess={true} // Auto reset for continuous scanning
            pauseAfterScan={false} // Keep camera active
            showTorchButton={true}
          />
          
          {/* Floating controls */}
          <View style={styles.floatingControls}>
            <TouchableOpacity
              style={styles.stopButton}
              onPress={() => setIsScanning(false)}
            >
              <Text style={styles.controlButtonText}>⏹️ Stop</Text>
            </TouchableOpacity>
            
            <View style={styles.counterContainer}>
              <Text style={styles.counterText}>
                Scanned: {scannedItems.length}
              </Text>
            </View>
          </View>
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.contentContainer}>
          <Text style={styles.title}>Continuous QR Scanner</Text>
          <Text style={styles.subtitle}>Perfect for inventory scanning</Text>
          
          <TouchableOpacity
            style={styles.scanButton}
            onPress={() => setIsScanning(true)}
          >
            <Text style={styles.scanButtonText}>🔄 Start Continuous Scan</Text>
          </TouchableOpacity>

          <View style={styles.statsContainer}>
            <Text style={styles.statsText}>
              Total Items Scanned: {scannedItems.length}
            </Text>
            {scannedItems.length > 0 && (
              <TouchableOpacity style={styles.clearButton} onPress={clearAll}>
                <Text style={styles.clearButtonText}>Clear All</Text>
              </TouchableOpacity>
            )}
          </View>

          {scannedItems.map((item) => (
            <View key={item.id} style={styles.scannedItem}>
              <View style={styles.itemContent}>
                <Text style={styles.itemValue} numberOfLines={2}>
                  {item.value}
                </Text>
                <Text style={styles.itemTimestamp}>
                  {item.timestamp.toLocaleTimeString()}
                </Text>
              </View>
              <TouchableOpacity
                style={styles.removeButton}
                onPress={() => removeItem(item.id)}
              >
                <Text style={styles.removeButtonText}>✕</Text>
              </TouchableOpacity>
            </View>
          ))}
        </ScrollView>
      )}
    </SafeAreaView>
  );
};

// Example 3: QR Scanner with custom validation
export const ValidatedQRScannerExample: React.FC = () => {
  const [isScanning, setIsScanning] = useState(false);
  const [validationMode, setValidationMode] = useState<'url' | 'email' | 'any'>('any');

  const validateQR = (qrValue: string): { isValid: boolean; message: string } => {
    switch (validationMode) {
      case 'url':
        const urlPattern = /^(https?:\/\/)?([\da-z\.-]+)\.([a-z\.]{2,6})([\/\w \.-]*)*\/?$/;
        return {
          isValid: urlPattern.test(qrValue),
          message: urlPattern.test(qrValue) ? 'Valid URL detected!' : 'Please scan a valid URL QR code'
        };
      case 'email':
        const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        return {
          isValid: emailPattern.test(qrValue),
          message: emailPattern.test(qrValue) ? 'Valid email detected!' : 'Please scan a valid email QR code'
        };
      default:
        return { isValid: true, message: 'QR code scanned successfully!' };
    }
  };

  const handleQRScanned = (qrValue: string) => {
    const validation = validateQR(qrValue);
    
    if (validation.isValid) {
      setIsScanning(false);
      Alert.alert(
        '✅ Valid QR Code',
        `${validation.message}\n\nContent: ${qrValue}`,
        [
          {
            text: 'Process',
            onPress: () => {
              if (validationMode === 'url') {
                Linking.openURL(qrValue);
              } else if (validationMode === 'email') {
                Linking.openURL(`mailto:${qrValue}`);
              }
            }
          },
          {
            text: 'Scan Again',
            onPress: () => setIsScanning(true)
          },
          { text: 'Close' }
        ]
      );
    } else {
      Alert.alert(
        '❌ Invalid QR Code',
        validation.message,
        [
          { text: 'Try Again', onPress: () => setIsScanning(true) },
          { text: 'Cancel', onPress: () => setIsScanning(false) }
        ]
      );
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      {isScanning ? (
        <QRScannerComponent
          isFocused={isScanning}
          onQRScanned={handleQRScanned}
          showTorchButton={true}
        />
      ) : (
        <ScrollView contentContainerStyle={styles.contentContainer}>
          <Text style={styles.title}>Validated QR Scanner</Text>
          <Text style={styles.subtitle}>Only accepts specific QR code types</Text>
          
          <View style={styles.validationContainer}>
            <Text style={styles.validationTitle}>Validation Mode:</Text>
            {(['any', 'url', 'email'] as const).map((mode) => (
              <TouchableOpacity
                key={mode}
                style={[
                  styles.validationOption,
                  validationMode === mode && styles.validationOptionActive
                ]}
                onPress={() => setValidationMode(mode)}
              >
                <Text style={[
                  styles.validationOptionText,
                  validationMode === mode && styles.validationOptionTextActive
                ]}>
                  {mode.charAt(0).toUpperCase() + mode.slice(1)}
                  {mode === 'any' && ' (Accept all)'}
                  {mode === 'url' && ' (URLs only)'}
                  {mode === 'email' && ' (Emails only)'}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
          
          <TouchableOpacity
            style={styles.scanButton}
            onPress={() => setIsScanning(true)}
          >
            <Text style={styles.scanButtonText}>
              🔍 Scan {validationMode === 'any' ? 'Any' : validationMode.toUpperCase()} QR
            </Text>
          </TouchableOpacity>
        </ScrollView>
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  contentContainer: {
    flexGrow: 1,
    padding: 20,
    backgroundColor: '#1a1a1a',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#ffffff',
    textAlign: 'center',
    marginBottom: 10,
  },
  subtitle: {
    fontSize: 16,
    color: '#cccccc',
    textAlign: 'center',
    marginBottom: 30,
  },
  scanButton: {
    backgroundColor: '#007AFF',
    paddingVertical: 15,
    paddingHorizontal: 30,
    borderRadius: 10,
    alignItems: 'center',
    marginBottom: 20,
  },
  scanButtonText: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: 'bold',
  },
  resultContainer: {
    backgroundColor: 'rgba(0, 255, 0, 0.1)',
    padding: 15,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#00ff00',
    marginBottom: 20,
  },
  resultTitle: {
    color: '#00ff00',
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 10,
  },
  resultText: {
    color: '#ffffff',
    fontSize: 14,
    lineHeight: 20,
  },
  historyContainer: {
    marginTop: 20,
  },
  historyTitle: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 10,
  },
  historyItem: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    padding: 10,
    borderRadius: 5,
    marginBottom: 5,
  },
  historyText: {
    color: '#cccccc',
    fontSize: 12,
  },
  floatingControls: {
    position: 'absolute',
    top: 60,
    left: 20,
    right: 20,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  stopButton: {
    backgroundColor: '#FF3B30',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 20,
  },
  controlButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  counterContainer: {
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    paddingHorizontal: 15,
    paddingVertical: 8,
    borderRadius: 15,
  },
  counterText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: 'bold',
  },
  statsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  statsText: {
    color: '#ffffff',
    fontSize: 16,
  },
  clearButton: {
    backgroundColor: '#FF3B30',
    paddingHorizontal: 15,
    paddingVertical: 8,
    borderRadius: 5,
  },
  clearButtonText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: 'bold',
  },
  scannedItem: {
    flexDirection: 'row',
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    padding: 15,
    borderRadius: 8,
    marginBottom: 10,
    alignItems: 'center',
  },
  itemContent: {
    flex: 1,
  },
  itemValue: {
    color: '#ffffff',
    fontSize: 14,
    marginBottom: 5,
  },
  itemTimestamp: {
    color: '#cccccc',
    fontSize: 12,
  },
  removeButton: {
    backgroundColor: '#FF3B30',
    width: 30,
    height: 30,
    borderRadius: 15,
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 10,
  },
  removeButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  validationContainer: {
    marginBottom: 30,
  },
  validationTitle: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 15,
  },
  validationOption: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    padding: 12,
    borderRadius: 8,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  validationOptionActive: {
    backgroundColor: 'rgba(0, 122, 255, 0.2)',
    borderColor: '#007AFF',
  },
  validationOptionText: {
    color: '#cccccc',
    fontSize: 14,
  },
  validationOptionTextActive: {
    color: '#007AFF',
    fontWeight: 'bold',
  },
});

export default BasicQRScannerExample;
