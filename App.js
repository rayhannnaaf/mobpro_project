import React, { useState } from "react";
import {
  View,
  Text,
  Button,
  StyleSheet,
  ActivityIndicator,
  Alert,
} from "react-native";
import * as DocumentPicker from "expo-document-picker";

const API_KEY = "dbe39b25fa84bc461187b069fd6a4314be388bbf663b8068eac6a5b7fbfd7ab3";

export default function App() {
  const [fileName, setFileName] = useState("");
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);

  const pickAndScanFile = async () => {
    try {
      const file = await DocumentPicker.getDocumentAsync({
        copyToCacheDirectory: true,
      });

      if (file.canceled) return;

      const selectedFile = file.assets[0];
      setFileName(selectedFile.name);
      setLoading(true);
      setResult(null);

      const formData = new FormData();

      formData.append("file", {
        uri: selectedFile.uri,
        name: selectedFile.name,
        type: selectedFile.mimeType || "application/octet-stream",
      });

      // Upload file ke VirusTotal
      const uploadResponse = await fetch(
        "https://www.virustotal.com/api/v3/files",
        {
          method: "POST",
          headers: {
            "x-apikey": API_KEY,
          },
          body: formData,
        }
      );

      const uploadData = await uploadResponse.json();

      if (!uploadData.data?.id) {
        throw new Error("Upload gagal");
      }

      const analysisId = uploadData.data.id;

      // Tunggu beberapa detik agar proses scan selesai
      await new Promise((resolve) => setTimeout(resolve, 5000));

      const analysisResponse = await fetch(
        `https://www.virustotal.com/api/v3/analyses/${analysisId}`,
        {
          headers: {
            "x-apikey": API_KEY,
          },
        }
      );

      const analysisData = await analysisResponse.json();

      const stats =
        analysisData.data?.attributes?.stats || {};

      setResult(stats);
    } catch (error) {
      Alert.alert("Error", error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Virus Scanner</Text>

      <Button
        title="Pilih dan Scan File"
        onPress={pickAndScanFile}
      />

      {fileName ? (
        <Text style={styles.file}>
          File: {fileName}
        </Text>
      ) : null}

      {loading && (
        <ActivityIndicator
          size="large"
          style={{ marginTop: 20 }}
        />
      )}

      {result && (
        <View style={styles.result}>
          <Text>Malicious: {result.malicious || 0}</Text>
          <Text>Suspicious: {result.suspicious || 0}</Text>
          <Text>Undetected: {result.undetected || 0}</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "center",
    padding: 20,
  },
  title: {
    fontSize: 24,
    fontWeight: "bold",
    marginBottom: 20,
    textAlign: "center",
  },
  file: {
    marginTop: 15,
    textAlign: "center",
  },
  result: {
    marginTop: 20,
    padding: 15,
    borderWidth: 1,
    borderRadius: 10,
  },
});