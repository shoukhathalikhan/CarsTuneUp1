import React, { forwardRef, useImperativeHandle } from 'react';
import { StyleSheet, View } from 'react-native';
import { unstable_createElement } from 'react-native-web';

export const PROVIDER_GOOGLE = 'google';

export function Marker() {
  return null;
}

const WebMapView = forwardRef(function WebMapView(
  { style, region, initialRegion },
  ref
) {
  useImperativeHandle(ref, () => ({
    animateToRegion: () => {},
  }), []);

  const visibleRegion = region || initialRegion;
  const latitude = visibleRegion?.latitude ?? 12.9716;
  const longitude = visibleRegion?.longitude ?? 77.5946;
  const bbox = [
    longitude - 0.015,
    latitude - 0.015,
    longitude + 0.015,
    latitude + 0.015,
  ].join(',');
  const mapUrl =
    `https://www.openstreetmap.org/export/embed.html` +
    `?bbox=${bbox}&layer=mapnik&marker=${latitude},${longitude}`;

  return (
    <View style={[styles.container, style]}>
      {unstable_createElement('iframe', {
        src: mapUrl,
        title: 'Location map',
        style: styles.iframe,
        frameBorder: 0,
        loading: 'lazy',
      })}
    </View>
  );
});

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#e8eef5',
  },
  iframe: {
    width: '100%',
    height: '100%',
    border: 0,
  },
});

export default WebMapView;
