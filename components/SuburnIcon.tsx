import React from 'react';
import Svg, { Path, Rect } from 'react-native-svg';

interface SuburnIconProps {
  size?: number;
}

export default function SuburnIcon({ size = 20 }: SuburnIconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 44 44" fill="none">
      <Rect width="44" height="44" rx="22" fill="#170F04" />
      <Path
        d="M28.3442 20.6712L17.2804 30.9885L22.2004 31L30.7516 22.9633C32.4296 21.3917 32.4142 18.8328 30.7164 17.2458C29.0175 15.6579 26.2774 15.6445 24.5963 17.2159L16.8454 24.4604C16.5064 24.7773 15.9538 24.7746 15.6111 24.4544C15.2685 24.1341 15.2656 23.6176 15.6047 23.3007L26.6862 13H21.7663L13.2516 20.9578C11.5704 22.5292 11.5847 25.0903 13.2836 26.6782C14.9814 28.2651 17.7192 28.2795 19.4006 26.711L27.1034 19.5114C27.4425 19.1945 27.9951 19.1972 28.3377 19.5175C28.6803 19.8377 28.6832 20.3543 28.3442 20.6712Z"
        fill="#D7F266"
      />
    </Svg>
  );
}
