// Splash animata dentro l'app: visibile anche in Expo Go (che mostra la propria
// splash nativa al posto di quella configurata in app.json). Nelle build vere
// parte esattamente dove finisce la splash nativa (stesso rosso, stesso martello),
// quindi il passaggio non si nota.
import * as SplashScreen from 'expo-splash-screen';
import { Image } from 'expo-image';
import { useEffect, useState } from 'react';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';
import { BRAND_RED } from './theme';

const HAMMER = require('../../assets/brand/hammer.png');
const MIN_VISIBLE_MS = 1100; // abbastanza per vedere il logo, non abbastanza da annoiare
const MAX_VISIBLE_MS = 8000; // paracadute se la rete non risponde

let ready = false;
const listeners = new Set<() => void>();

/** Da chiamare quando la prima schermata ha i dati: fa sparire la splash. */
export function markAppReady() {
  if (ready) return;
  ready = true;
  listeners.forEach((l) => l());
}

export function AnimatedSplash() {
  const [gone, setGone] = useState(false);
  const [enter] = useState(() => new Animated.Value(0)); // 0 → 1: comparsa del logo
  const [exit] = useState(() => new Animated.Value(0)); // 0 → 1: uscita della splash
  const [pulse] = useState(() => new Animated.Value(0)); // barra di caricamento

  useEffect(() => {
    // La splash nativa lascia il posto a questa, identica nel colore.
    SplashScreen.hide();

    Animated.timing(enter, {
      toValue: 1,
      duration: 650,
      easing: Easing.out(Easing.back(1.6)),
      useNativeDriver: true,
    }).start();

    const loop = Animated.loop(
      Animated.timing(pulse, { toValue: 1, duration: 1100, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
    );
    loop.start();

    const shownAt = Date.now();
    const leave = () => {
      const wait = Math.max(0, MIN_VISIBLE_MS - (Date.now() - shownAt));
      setTimeout(() => {
        Animated.timing(exit, {
          toValue: 1,
          duration: 420,
          easing: Easing.in(Easing.cubic),
          useNativeDriver: true,
        }).start(() => {
          loop.stop();
          setGone(true);
        });
      }, wait);
    };

    if (ready) leave();
    else listeners.add(leave);
    const fallback = setTimeout(leave, MAX_VISIBLE_MS);
    return () => {
      listeners.delete(leave);
      clearTimeout(fallback);
    };
  }, [enter, exit, pulse]);

  if (gone) return null;

  const logoStyle = {
    opacity: enter,
    transform: [
      { scale: enter.interpolate({ inputRange: [0, 1], outputRange: [0.6, 1] }) },
      { rotate: enter.interpolate({ inputRange: [0, 1], outputRange: ['-25deg', '0deg'] }) },
    ],
  };
  const textStyle = {
    opacity: enter,
    transform: [{ translateY: enter.interpolate({ inputRange: [0, 1], outputRange: [16, 0] }) }],
  };
  const barStyle = {
    transform: [{ translateX: pulse.interpolate({ inputRange: [0, 1], outputRange: [-60, 60] }) }],
  };

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        StyleSheet.absoluteFill,
        styles.root,
        {
          opacity: exit.interpolate({ inputRange: [0, 1], outputRange: [1, 0] }),
          transform: [{ scale: exit.interpolate({ inputRange: [0, 1], outputRange: [1, 1.08] }) }],
        },
      ]}
    >
      <Animated.View style={logoStyle}>
        <Image source={HAMMER} style={styles.hammer} contentFit="contain" />
      </Animated.View>
      <Animated.View style={[styles.words, textStyle]}>
        <Text style={styles.brand}>{"Tom's Hardware"}</Text>
        <Text style={styles.forum}>F O R U M</Text>
      </Animated.View>
      <View style={styles.track}>
        <Animated.View style={[styles.bar, barStyle]} />
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  root: { backgroundColor: BRAND_RED, alignItems: 'center', justifyContent: 'center', zIndex: 100 },
  hammer: { width: 140, height: 140 },
  words: { alignItems: 'center', marginTop: 18 },
  brand: { color: '#fff', fontSize: 30, fontWeight: '900', letterSpacing: -0.5 },
  forum: { color: 'rgba(255,255,255,0.85)', fontSize: 13, fontWeight: '800', marginTop: 4 },
  track: {
    position: 'absolute',
    bottom: 90,
    width: 120,
    height: 3,
    borderRadius: 2,
    overflow: 'hidden',
    backgroundColor: 'rgba(255,255,255,0.25)',
  },
  bar: { width: 60, height: 3, borderRadius: 2, backgroundColor: '#fff' },
});
