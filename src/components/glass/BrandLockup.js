import React from 'react';
import {Image} from 'react-native';

const RATIO = 576 / 124;

const BrandLockup = ({width = 288, style, onImageLoad}) => (
  <Image
    source={require('../../assets/brand-lockup.png')}
    style={[{width, height: width / RATIO, alignSelf: 'center'}, style]}
    resizeMode="contain"
    fadeDuration={0}
    onLoadEnd={onImageLoad}
    accessibilityLabel="Ticket Wave"
  />
);

export default BrandLockup;
