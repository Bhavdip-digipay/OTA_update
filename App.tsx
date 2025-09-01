import React, { useEffect } from "react";
import { Alert, Platform, View, Text, Button } from "react-native";
import hotUpdate from "react-native-ota-hot-update";
import ReactNativeBlobUtil from "react-native-blob-util";

export default function App() {
  // Example props you can tweak
  const updateConfig = {
    branch: Platform.OS === "ios" ? "ios" : "android", // repo branch
    bundlePath:
      Platform.OS === "ios"
        ? "output/main.jsbundle"
        : "output/index.android.bundle",
    repoUrl: "https://github.com/Bhavdip-digipay/OTA_update.git", // change me!
  };

  useEffect(() => {
    checkForUpdate(updateConfig);
  }, []);

  const checkForUpdate = (config) => {
    hotUpdate.git.checkForGitUpdate({
      branch: config.branch,
      bundlePath: config.bundlePath,
      url: config.repoUrl,
      onPullSuccess() {
        Alert.alert("Update downloaded", "App will restart...");
        hotUpdate.resetApp();
      },
      onError(err) {
        console.log("OTA update failed:", err);
      },
    });
  };

  const manualServerUpdate = () => {
    hotUpdate.downloadBundleUri(
      ReactNativeBlobUtil,
      "https://your-server.com/index.android.bundle.zip", // zipped bundle URL
      2, // version number
      {
        updateSuccess: () => {
          Alert.alert("Update installed", "Restarting...");
          hotUpdate.resetApp();
        },
        updateFail: (msg) => console.log("Update failed", msg),
        restartAfterInstall: true,
      }
    );
  };

  return (
    <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
      <Text style={{ fontSize: 18, marginBottom: 20 }}>OTA Demo App</Text>
      <Button title="Check GitHub Update" onPress={() => checkForUpdate(updateConfig)} />
      <View style={{ marginTop: 10 }} />
      <Button title="Check Server Update" onPress={manualServerUpdate} />
    </View>
  );
}

// import React, { useState } from "react";
// import { SafeAreaView, StyleSheet, Alert } from "react-native";
// import QRScannerComponent from "./src/components/QRScanner";

// const App: React.FC = () => {
//   const [isScannerFocused, setIsScannerFocused] = useState<boolean>(true);

//   const handleQRScanned = (qrValue: string) => {
//     // Handle the scanned QR code here
//     console.log("Scanned QR:", qrValue);
    
//     Alert.alert(
//       "QR Code Scanned Successfully!",
//       `QR Content: ${qrValue}`,
//       [
//         {
//           text: "Scan Again",
//           onPress: () => {
//             setIsScannerFocused(true);
//           }
//         },
//         {
//           text: "OK",
//           style: "cancel"
//         }
//       ]
//     );
//   };

//   return (
//     <SafeAreaView style={styles.container}>
//       <QRScannerComponent
//         isFocused={isScannerFocused}
//         onQRScanned={handleQRScanned}
//         showTorchButton={true}
//         enableVibration={true}
//         resetOnSuccess={false}
//         pauseAfterScan={true}
//       />
//     </SafeAreaView>
//   );
// };

// const styles = StyleSheet.create({
//   container: {
//     flex: 1,
//     backgroundColor: "#000",
//   },
// });

// export default App;
