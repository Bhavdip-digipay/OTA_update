import React, { useState } from "react";
import { 
  SafeAreaView, 
  StyleSheet, 
  View, 
  Text, 
  TouchableOpacity, 
  Alert 
} from "react-native";
import QRScannerComponent from "./src/components/QRScanner";

const App: React.FC = () => {
  const [isScannerFocused, setIsScannerFocused] = useState<boolean>(true);
  const [lastScannedQR, setLastScannedQR] = useState<string>("");
  const [showResult, setShowResult] = useState<boolean>(false);

  const handleQRScanned = (qrValue: string) => {
    setLastScannedQR(qrValue);
    setShowResult(true);
    setIsScannerFocused(false); // Stop scanning after successful scan
    
    // Show alert with QR value
    Alert.alert(
      "QR Code Scanned",
      `Scanned QR: ${qrValue}`,
      [
        {
          text: "Copy",
          onPress: () => {
            // In a real app, you might use Clipboard API here
            console.log("Copied:", qrValue);
          }
        },
        {
          text: "Scan Again",
          onPress: () => {
            setIsScannerFocused(true);
            setShowResult(false);
          }
        },
        {
          text: "Close",
          style: "cancel",
          onPress: () => {
            setShowResult(false);
          }
        }
      ]
    );
  };

  const startScanning = () => {
    setIsScannerFocused(true);
    setShowResult(false);
  };

  const stopScanning = () => {
    setIsScannerFocused(false);
  };

  return (
    <SafeAreaView style={styles.container}>
      <QRScannerComponent
        isFocused={isScannerFocused}
        onQRScanned={handleQRScanned}
        scanAreaSize={280}
        showTorchButton={true}
        enableVibration={true}
        resetOnSuccess={false}
        pauseAfterScan={true}
      />
      
      {/* Control Panel */}
      <View style={styles.controlPanel}>
        <View style={styles.buttonContainer}>
          <TouchableOpacity 
            style={[styles.controlButton, styles.startButton]}
            onPress={startScanning}
            disabled={isScannerFocused}
          >
            <Text style={styles.buttonText}>Start Scanning</Text>
          </TouchableOpacity>
          
          <TouchableOpacity 
            style={[styles.controlButton, styles.stopButton]}
            onPress={stopScanning}
            disabled={!isScannerFocused}
          >
            <Text style={styles.buttonText}>Stop Scanning</Text>
          </TouchableOpacity>
        </View>
        
        {/* Status indicator */}
        <View style={styles.statusContainer}>
          <View style={[
            styles.statusIndicator, 
            { backgroundColor: isScannerFocused ? '#00ff00' : '#ff6b6b' }
          ]} />
          <Text style={styles.statusText}>
            Scanner: {isScannerFocused ? 'Active' : 'Inactive'}
          </Text>
        </View>
        
        {/* Last scanned result */}
        {showResult && lastScannedQR && (
          <View style={styles.resultContainer}>
            <Text style={styles.resultLabel}>Last Scanned QR:</Text>
            <Text style={styles.resultValue} numberOfLines={2}>
              {lastScannedQR}
            </Text>
          </View>
        )}
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#000",
  },
  controlPanel: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: 'rgba(0,0,0,0.8)',
    paddingHorizontal: 20,
    paddingVertical: 15,
    paddingBottom: 30,
  },
  buttonContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: 15,
  },
  controlButton: {
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 8,
    minWidth: 120,
    alignItems: 'center',
  },
  startButton: {
    backgroundColor: '#007AFF',
  },
  stopButton: {
    backgroundColor: '#FF3B30',
  },
  buttonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
  },
  statusContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  statusIndicator: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginRight: 8,
  },
  statusText: {
    color: 'white',
    fontSize: 14,
  },
  resultContainer: {
    backgroundColor: 'rgba(255,255,255,0.1)',
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#00ff00',
  },
  resultLabel: {
    color: '#00ff00',
    fontSize: 14,
    fontWeight: 'bold',
    marginBottom: 5,
  },
  resultValue: {
    color: 'white',
    fontSize: 12,
  },
});

export default App;
