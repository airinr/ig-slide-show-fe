import { ResizeMode, Video } from "expo-av";
import { Image } from "expo-image";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Dimensions,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import {
  GestureHandlerRootView,
  ScrollView,
} from "react-native-gesture-handler";
import Carousel from "react-native-reanimated-carousel";

// --- 1. Definisi Interface ---
interface InstagramPost {
  id: string;
  media_type: "IMAGE" | "VIDEO" | "CAROUSEL";
  media_url: string;
  caption: string;
  permalink: string;
}

const { width: windowWidth, height: windowHeight } = Dimensions.get("window");

// --- 2. Komponen Caption (Hanya Scroll Manual) ---
interface CaptionProps {
  text: string;
  color: string;
}

const ManualScrollText: React.FC<CaptionProps> = ({ text, color }) => {
  return (
    <View style={styles.scrollContainer}>
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={styles.textContainer}
        nestedScrollEnabled={true}
        showsVerticalScrollIndicator={true}
      >
        <TouchableOpacity activeOpacity={1}>
          <Text style={[styles.captionText, { color: color }]}>{text}</Text>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
};

// --- 3. Komponen Utama HomeScreen ---
export default function HomeScreen() {
  const [entries, setEntries] = useState<InstagramPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [slideshowDuration, setSlideshowDuration] = useState(15000);

  const [isDarkMode, setIsDarkMode] = useState(false);
  const [tapCount, setTapCount] = useState(0);

  const fetchData = async () => {
    try {
      const response = await fetch("http://ig.rutherweb.my.id/posts");
      const json = await response.json();

      if (json.status === "success") {
        const modifiedData = json.data.map((item: InstagramPost) => ({
          ...item,
          media_url: item.media_url.replace("https://", "http://"),
        }));
        setEntries(modifiedData);
        setSlideshowDuration(
          Math.max(10000, json.config?.slideshow_duration || 10000),
        );
      }
    } catch (error) {
      console.error("Fetch Error:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
    const autoReload = setInterval(fetchData, 30 * 60 * 1000);
    return () => clearInterval(autoReload);
  }, []);

  const toggleTheme = () => {
    if (tapCount + 1 >= 5) {
      setIsDarkMode(!isDarkMode);
      setTapCount(0);
      alert(`Mode ${!isDarkMode ? "Gelap" : "Terang"} Aktif`);
    } else {
      setTapCount(tapCount + 1);
    }
  };

  const theme = {
    bg: isDarkMode ? "#121212" : "#ffffff", // Background Utama (Putih)
    text: isDarkMode ? "#ffffff" : "#333333",
    sectionBg: isDarkMode ? "#121212" : "#ffffff", // Background Media (Putih)
  };

  const renderItem = ({ item }: { item: InstagramPost }) => (
    <View style={[styles.slide, { backgroundColor: theme.bg }]}>
      {/* Bagian Kiri: Media */}
      <View style={[styles.imageSection, { backgroundColor: theme.sectionBg }]}>
        {item.media_type === "VIDEO" ? (
          <Video
            source={{ uri: item.media_url }}
            style={styles.mainMedia}
            resizeMode={ResizeMode.CONTAIN}
            shouldPlay={true}
            isLooping={true}
            isMuted={true}
            useNativeControls={false}
          />
        ) : (
          <Image
            source={{
              uri: item.media_url,
              headers: { "User-Agent": "Mozilla/5.0" },
            }}
            style={styles.mainMedia}
            contentFit="contain"
            transition={500} // Efek memudar halus saat gambar muncul
          />
        )}
      </View>

      {/* Bagian Kanan: Caption */}
      <View style={[styles.captionSection, { backgroundColor: theme.bg }]}>
        <ManualScrollText text={item.caption} color={theme.text} />
      </View>
    </View>
  );

  if (loading) {
    return (
      <View
        style={[styles.container, styles.center, { backgroundColor: theme.bg }]}
      >
        <ActivityIndicator size="large" color="#0000ff" />
        <Text style={{ marginTop: 10, color: theme.text }}>
          Memuat SlideShow UNIKOM...
        </Text>
      </View>
    );
  }

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <View style={[styles.container, { backgroundColor: theme.bg }]}>
        <TouchableOpacity
          style={styles.hiddenTrigger}
          onPress={toggleTheme}
          activeOpacity={0}
        />

        {entries.length > 0 ? (
          <Carousel
            key={entries.length}
            loop
            width={windowWidth}
            height={windowHeight}
            autoPlay={true}
            autoPlayInterval={slideshowDuration}
            data={entries}
            scrollAnimationDuration={1500}
            renderItem={renderItem}
            enabled={false}
          />
        ) : (
          <View style={styles.center}>
            <Text style={{ color: theme.text }}>Data tidak tersedia.</Text>
          </View>
        )}
      </View>
    </GestureHandlerRootView>
  );
}

// --- 4. Styles ---
const styles = StyleSheet.create({
  container: { flex: 1 },
  center: { justifyContent: "center", alignItems: "center" },
  hiddenTrigger: {
    position: "absolute",
    top: 0,
    right: 0,
    width: 60,
    height: 60,
    zIndex: 999,
  },
  slide: {
    width: windowWidth,
    height: windowHeight,
    flexDirection: "row",
    overflow: "hidden",
  },
  imageSection: {
    flex: 1,
    height: windowHeight,
    justifyContent: "center",
    alignItems: "center",
    // Tanpa padding agar gambar portrait terlihat lebih bersih
  },
  mainMedia: {
    width: "100%",
    height: "100%",
  },
  captionSection: {
    flex: 1,
    height: windowHeight,
  },
  scrollContainer: {
    flex: 1,
  },
  textContainer: {
    paddingHorizontal: 40,
    paddingVertical: 60,
    paddingBottom: 100,
  },
  captionText: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: "400",
    textAlign: "left",
  },
});
