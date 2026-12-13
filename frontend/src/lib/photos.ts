// Real photographs from Wikimedia Commons, resized for the web.
// CC BY-SA photos must keep their credit and licence link wherever they appear.

export interface Photo {
  src: string
  alt: string
  place: string
  author: string
  license: string
  licenseUrl: string
  source: string
}

export const photos = {
  underpassNight: {
    src: '/photos/underpass-night.jpg',
    alt: 'Long-exposure light trails of traffic through an underpass at night',
    place: 'Mekhri Circle underpass, Bengaluru',
    author: 'Prateek Karandikar',
    license: 'CC BY-SA 3.0',
    licenseUrl: 'https://creativecommons.org/licenses/by-sa/3.0/',
    source: 'https://commons.wikimedia.org/wiki/File:Mekhri_Circle_underpass_at_night_(6).JPG',
  },
  expresswayNight: {
    src: '/photos/expressway-night.jpg',
    alt: 'An empty, lit expressway at night with a bus in the far lane',
    place: 'Ahmedabad–Vadodara Expressway',
    author: 'Ridham Nagralawala',
    license: 'CC0',
    licenseUrl: 'https://creativecommons.org/publicdomain/zero/1.0/',
    source: 'https://commons.wikimedia.org/wiki/File:Ahmedabad%E2%80%93Vadodara_Expressway,_India_(2015).jpg',
  },
  signalDusk: {
    src: '/photos/signal-dusk.jpg',
    alt: 'Riders and auto-rickshaws waiting at a traffic signal at dusk',
    place: 'Egipura signal, Bengaluru',
    author: 'psubhashish',
    license: 'CC BY-SA 3.0',
    licenseUrl: 'https://creativecommons.org/licenses/by-sa/3.0/',
    source: 'https://commons.wikimedia.org/wiki/File:Vehicles_stuck_in_traffic_at_Egipura_signal,_Bangalore.jpg',
  },
  expresswayDay: {
    src: '/photos/expressway-day.jpg',
    alt: 'A wide, empty concrete expressway under a clear sky',
    place: 'Samruddhi Expressway, Maharashtra',
    author: 'Amitbalani',
    license: 'CC0',
    licenseUrl: 'https://creativecommons.org/publicdomain/zero/1.0/',
    source: 'https://commons.wikimedia.org/wiki/File:Samruddhi_Expressway_2.jpg',
  },
} satisfies Record<string, Photo>
