import React, { useState, useRef, useEffect } from 'react';
import {
  Radar,
  Sparkles,
  Gift,
  User,
  MapPin,
  Check,
  X,
  EyeOff,
  Radio,
  Award,
  Send,
  QrCode,
  ChevronRight,
  Smartphone,
  Monitor,
  Download,
  ArrowUpRight,
  Play,
  Image as ImageIcon,
  Navigation,
  Camera,
  AtSign,
  Lock,
  Crop,
  ZoomIn,
  ZoomOut,
  Layers,
  Settings,
  Clock,
  Compass,
  Plus,
  Search,
  Cast,
  Film,
  FileText,
  Pause,
  Maximize2,
  Eye,
  Coffee,
  ShoppingBag,
  Plane,
  Wrench,
  ShieldAlert,
  Sparkle
} from 'lucide-react';
// "Dawn Logo" by KRNBEATZ, via Pixabay.
import connectionConfirmationSound from './assets/connection-confirmation.mp3';

// Initial nearby peers around 11 Salem St, Medford, MA 02155
const INITIAL_PEERS = [
  {
    id: 'elena',
    username: 'elena.writes',
    name: 'Elena',
    connectionsCount: 248,
    distanceFt: 12,
    distanceLabel: '12 ft away',
    walkMinutes: 1,
    venueSpot: 'Ground-floor espresso bar • 11 Salem St',
    walkDirection: 'Right inside the lobby cafe counter',
    mapCoord: { x: 52.5, y: 47.5 },
    matchScore: 96,
    photo:
      'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=900&q=85',
    sharedTags: ['Indie Publishing', 'Specialty Coffee', 'Analog Synths'],
    commonGround: [
      'Both of you write long-form essays & creative notes on Substack',
      'Shared obsession with specialty pour-over coffee spots around Medford Sq',
      'Both love analog synth textures & world-building storytelling'
    ],
    icebreakers: [
      {
        platform: 'Substack',
        topic: 'Indie Publishing',
        prompt: 'Just sent my debut sci-fi novella to final print proofs this morning!',
        opener: 'Congrats on finishing your novella—what is the premise about?',
        media: {
          type: 'image',
          url: 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?auto=format&fit=crop&w=900&q=80',
          caption: 'Final galley proofs & cover typography test before sending to the press.',
          timestamp: 'Posted 2h ago on Substack'
        }
      },
      {
        platform: 'Instagram',
        topic: 'Specialty Coffee',
        prompt: 'Testing single-origin Ethiopian pour-overs around Medford Square.',
        opener: 'Have you found the best pour-over in Medford Square yet?',
        media: {
          type: 'image',
          url: 'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?auto=format&fit=crop&w=900&q=80',
          caption: 'Morning washed Yirgacheffe dial-in by the window.',
          timestamp: 'Posted yesterday on Instagram'
        }
      }
    ]
  },
  {
    id: 'marcus',
    username: 'marcus.reels',
    name: 'Marcus',
    connectionsCount: 682,
    distanceFt: 95,
    distanceLabel: '95 ft away',
    walkMinutes: 1,
    venueSpot: 'Medford Square Plaza • Outside 11 Salem St',
    walkDirection: 'Step out onto Salem St & head west toward Main St',
    mapCoord: { x: 42, y: 53 },
    matchScore: 91,
    photo:
      'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=900&q=85',
    sharedTags: ['Documentary Film', 'A24 Cinema', 'Street Photography'],
    commonGround: [
      'Both direct & produce independent films and obsess over sound design',
      'Mutual love for A24 cinema, 70s thrillers & visual moodboards on Pinterest',
      'Both shoot street photography and scout architectural locations around Boston'
    ],
    icebreakers: [
      {
        platform: 'IMDb / X',
        topic: 'Documentary Film',
        prompt: 'Sound-mixing an independent documentary short before festival deadlines.',
        opener: 'Saw you are finishing a doc short—what story are you telling?',
        media: {
          type: 'video',
          poster:
            'https://images.unsplash.com/photo-1598488035139-bdbb2231ce04?auto=format&fit=crop&w=900&q=80',
          videoUrl: 'https://assets.mixkit.co/videos/preview/mixkit-hands-of-a-sound-engineer-working-on-a-mixing-console-43554-large.mp4',
          duration: '0:14',
          caption: 'Late-night 5.1 surround mix pass on the final festival cut.',
          timestamp: 'Clip shared 4h ago on X'
        }
      },
      {
        platform: 'Pinterest',
        topic: 'Visual Moodboards',
        prompt: 'Collecting 1970s architectural brutalism & neon rain aesthetics.',
        opener: 'Are you scouting locations in Boston for your next shoot?',
        media: {
          type: 'image',
          url: 'https://images.unsplash.com/photo-1518005020951-eccb494ad742?auto=format&fit=crop&w=900&q=80',
          caption: 'Concrete geometry & overcast light study board.',
          timestamp: 'Pinned 1d ago on Pinterest'
        }
      }
    ]
  },
  {
    id: 'sora',
    username: 'sora.spatial',
    name: 'Sora',
    connectionsCount: 412,
    distanceFt: 380,
    distanceLabel: '380 ft away',
    walkMinutes: 2,
    venueSpot: 'Chevalier Theatre • 30 Forest St',
    walkDirection: 'Head north across Salem St onto Forest St (2 min walk)',
    mapCoord: { x: 47, y: 24 },
    matchScore: 88,
    photo:
      'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=900&q=85',
    sharedTags: ['Product Design', 'Ceramics', 'Trail Running'],
    commonGround: [
      'Both prototype calm, tactile spatial UI & refractive glass interfaces',
      'Both share visual craft & material studies across Instagram and Pinterest',
      'Great match to swap local coffee & creative studio recommendations'
    ],
    icebreakers: [
      {
        platform: 'Instagram',
        topic: 'Ceramics',
        prompt: 'Pulled my first speckled stoneware matcha bowls out of the kiln.',
        opener: 'Your stoneware bowls look awesome—how long have you been throwing?',
        media: {
          type: 'video',
          poster:
            'https://images.unsplash.com/photo-1565193566173-7a0ee3dbe261?auto=format&fit=crop&w=900&q=80',
          videoUrl: 'https://assets.mixkit.co/videos/preview/mixkit-potter-shaping-clay-on-a-pottery-wheel-42874-large.mp4',
          duration: '0:11',
          caption: 'Trimming foot rings on a fresh batch of speckled stoneware.',
          timestamp: 'Reel posted 5h ago on Instagram'
        }
      },
      {
        platform: 'LinkedIn',
        topic: 'Spatial UI',
        prompt: 'Prototyping tactile glass interfaces for ambient computing.',
        opener: 'What spatial design tools are you enjoying most right now?',
        media: {
          type: 'image',
          url: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=900&q=80',
          caption: 'Refractive frosted glass depth experiments for spatial HUDs.',
          timestamp: 'Shared 3d ago on LinkedIn'
        }
      }
    ]
  },
  {
    id: 'devon',
    username: 'devon.records',
    name: 'Devon',
    connectionsCount: 1085,
    distanceFt: 1450,
    distanceLabel: '0.3 mi away',
    walkMinutes: 6,
    venueSpot: 'Mystic Riverfront Park • Riverside Ave',
    walkDirection: 'Follow Riverside Ave east toward the Mystic River boardwalk',
    mapCoord: { x: 79, y: 69 },
    matchScore: 84,
    photo:
      'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=900&q=85',
    sharedTags: ['Vinyl Collecting', 'Jazz Fusion', 'Architecture'],
    commonGround: [
      'Both collect analog vinyl pressings & appreciate warm tape-driven soundtracks',
      'Shared interest in mid-century & brutalist architecture on Pinterest',
      'Both active on X / Twitter sharing music & film discoveries'
    ],
    icebreakers: [
      {
        platform: 'X / Twitter',
        topic: 'Vinyl Digging',
        prompt: 'Found an original 1974 Japanese pressing of Head Hunters in Harvard Sq.',
        opener: 'No way you found a 74 Japanese pressing—how does it sound?',
        media: {
          type: 'image',
          url: 'https://images.unsplash.com/photo-1603048588665-791ca8aea617?auto=format&fit=crop&w=900&q=80',
          caption: 'Mint obi strip intact—straight onto the turntable tonight.',
          timestamp: 'Posted 6h ago on X'
        }
      }
    ]
  },
  {
    id: 'nina',
    username: 'nina.botanica',
    name: 'Nina',
    connectionsCount: 156,
    distanceFt: 2400,
    distanceLabel: '0.45 mi away',
    walkMinutes: 9,
    venueSpot: 'High Street Artisans • West Medford Border',
    walkDirection: 'Head west along High St past Winthrop Square (9 min walk)',
    mapCoord: { x: 14, y: 38 },
    matchScore: 86,
    photo:
      'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&w=900&q=85',
    sharedTags: ['Botanical Design', 'Film Photography', 'Matcha'],
    commonGround: [
      'Both shoot 35mm film photography & share natural-light frames on Instagram',
      'Shared appreciation for warm, tactile studio spaces & slow-living craft',
      'Both love discovering neighborhood espresso & matcha bars'
    ],
    icebreakers: [
      {
        platform: 'Instagram',
        topic: 'Botanical Design',
        prompt: 'Curating sculptural indoor olive trees & moss terrariums for studios.',
        opener: 'Your studio terrariums look incredible—where do you source your moss?',
        media: {
          type: 'image',
          url: 'https://images.unsplash.com/photo-1459411552884-841db9b3cc2a?auto=format&fit=crop&w=900&q=80',
          caption: 'Morning misting in the High St plant studio.',
          timestamp: 'Posted 3h ago on Instagram'
        }
      }
    ]
  },
  {
    id: 'theo',
    username: 'theo.roasts',
    name: 'Theo',
    connectionsCount: 530,
    distanceFt: 3400,
    distanceLabel: '0.65 mi away',
    walkMinutes: 13,
    venueSpot: 'Fells Way Roastery • North Medford',
    walkDirection: 'Head north up Governors Ave toward Middlesex Fells (13 min walk)',
    mapCoord: { x: 64, y: 12 },
    matchScore: 83,
    photo:
      'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=900&q=85',
    sharedTags: ['Small-Batch Roasting', 'Bouldering', 'Industrial Design'],
    commonGround: [
      'Both publish behind-the-scenes craft & process notes on Substack',
      'Shared love for single-origin coffee dialing & minimalist industrial design',
      'Easy conversation starter on local roasteries & creative projects'
    ],
    icebreakers: [
      {
        platform: 'Substack',
        topic: 'Small-Batch Roasting',
        prompt: 'Profiling a honey-processed Costa Rican micro-lot on a 5kg drum roaster.',
        opener: 'Have you dialed in the Costa Rican honey roast yet?',
        media: {
          type: 'image',
          url: 'https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?auto=format&fit=crop&w=900&q=80',
          caption: 'First crack temperature curve looking super clean today.',
          timestamp: 'Posted 1d ago on Substack'
        }
      }
    ]
  },
  {
    id: 'claire',
    username: 'claire.arch',
    name: 'Claire',
    connectionsCount: 845,
    distanceFt: 4600,
    distanceLabel: '0.85 mi away',
    walkMinutes: 17,
    venueSpot: 'Cradock Bridge Lock • South Mystic Trail',
    walkDirection: 'Cross Main St bridge south onto Mystic Valley Pkwy (17 min walk)',
    mapCoord: { x: 28, y: 84 },
    matchScore: 89,
    photo:
      'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=900&q=85',
    sharedTags: ['Urban Architecture', 'Cycling', 'Architectural Sketching'],
    commonGround: [
      'Both curate architectural lighting & historic brick textures on Pinterest',
      'Shared eye for framing bridges, rivers & urban cinema locations',
      'Great walking-route companion along the Mystic River trail'
    ],
    icebreakers: [
      {
        platform: 'Pinterest',
        topic: 'Urban Architecture',
        prompt: 'Sketching historic brick mill conversions along the Mystic River.',
        opener: 'Which bridge along the Mystic has your favorite sightline?',
        media: {
          type: 'image',
          url: 'https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&w=900&q=80',
          caption: 'Ink & watercolor elevation study by Cradock Lock.',
          timestamp: 'Pinned 5h ago on Pinterest'
        }
      }
    ]
  }
];

const MYSTERY_MAP_REWARD_POOL = [
  {
    type: 'points',
    title: '+5 Bonus Points',
    partner: 'HELLOW Drop',
    subtitle: 'Instant proximity discovery boost',
    pointsValue: 5,
    badge: '5 PTS DROP',
    emoji: '✨'
  },
  {
    type: 'points',
    title: '+10 Bonus Points',
    partner: 'HELLOW Surge',
    subtitle: 'Rare nearby radar cache unlocked',
    pointsValue: 10,
    badge: '10 PTS DROP',
    emoji: '⚡'
  },
  {
    type: 'voucher',
    title: "Dunkin' Free Hot or Iced Coffee",
    partner: "Dunkin'",
    subtitle: 'Redeemable at 11 Salem St & Medford Sq',
    pointsValue: 0,
    badge: 'FREE COFFEE',
    emoji: '☕',
    code: 'DD-HLW-1FT'
  },
  {
    type: 'voucher',
    title: 'Grubhub $10 Lunch Drop',
    partner: 'Grubhub',
    subtitle: 'Instant delivery or pickup credit',
    pointsValue: 0,
    badge: 'GRUBHUB PERK',
    emoji: '🥡',
    code: 'GH-HLW-10'
  },
  {
    type: 'voucher',
    title: 'Uber Eats Free Delivery + $8 Off',
    partner: 'Uber Eats',
    subtitle: 'Valid on your next local order',
    pointsValue: 0,
    badge: 'UBER EATS',
    emoji: '🍔',
    code: 'UE-HLW-88'
  },
  {
    type: 'voucher',
    title: 'Uber Rides $12 Free Ride Credit',
    partner: 'Uber Rides',
    subtitle: 'Instant ride voucher for your next meetup',
    pointsValue: 0,
    badge: 'FREE RIDE',
    emoji: '🚗',
    code: 'UBR-HLW-12'
  },
  {
    type: 'voucher',
    title: 'Groupon 40% Off Local Experience',
    partner: 'Groupon',
    subtitle: 'Valid on nearby dining, shows & activities',
    pointsValue: 0,
    badge: 'GROUPON DEAL',
    emoji: '🎟️',
    code: 'GRP-HLW-40'
  }
];

// Impact.com Partner Promotions, Promo Codes & Catalog Deals (Coarse Signals -> Full Reveal at Catch)
const IMPACT_SIGNAL_DROPS_POOL = [
  {
    promoId: 'imp-promo-901',
    category: 'Food & Drink',
    categoryConfidence: 'Likely Food & Drink • 88% certainty',
    rarity: 'Rare',
    discountPct: 50,
    fuzzyValueBand: '$5–$10 value',
    timeLeftLabel: '2h 40m left',
    redemptionType: 'In-Store Visit',
    brandTier: 'National Chain',
    payoffLabel: 'Worth ~2.5x your walk',
    isExpiredOnArrival: false,
    actualBrand: "Dunkin'",
    actualTitle: 'Free Signature Latte + Hash Browns',
    actualSubtitle: 'Impact.com Partner Deal • Salem St & Medford Sq',
    code: 'DD-IMP-50',
    emoji: '☕'
  },
  {
    promoId: 'imp-promo-902',
    category: 'Retail',
    categoryConfidence: 'Likely Retail • 82% certainty',
    rarity: 'Epic',
    discountPct: 40,
    fuzzyValueBand: '$20–$35 value',
    timeLeftLabel: '5h 15m left',
    redemptionType: 'Promo Code',
    brandTier: 'National Chain',
    payoffLabel: 'Worth ~4x your walk',
    isExpiredOnArrival: false,
    actualBrand: 'Nike / REI Partner Catalog',
    actualTitle: '$25 Off Running & Outdoor Gear',
    actualSubtitle: 'Impact.com Catalog ItemSearch Deal',
    code: 'GEAR-IMP-25',
    emoji: '👟'
  },
  {
    promoId: 'imp-promo-903',
    category: 'Travel',
    categoryConfidence: 'Likely Travel & Rides • 91% certainty',
    rarity: 'Rare',
    discountPct: 35,
    fuzzyValueBand: '$10–$18 value',
    timeLeftLabel: '1h 20m left',
    redemptionType: 'Promo Code',
    brandTier: 'National Chain',
    payoffLabel: 'Worth ~3x your walk',
    isExpiredOnArrival: false,
    actualBrand: 'Uber Rides',
    actualTitle: '$15 Off Evening Ride Credit',
    actualSubtitle: 'Impact.com Limited-Time Transit Promo',
    code: 'UBR-IMP-15',
    emoji: '🚗'
  },
  {
    promoId: 'imp-promo-904',
    category: 'Services',
    categoryConfidence: 'Likely Local Services • 79% certainty',
    rarity: 'Common',
    discountPct: 25,
    fuzzyValueBand: '$4–$9 value',
    timeLeftLabel: '45m left',
    redemptionType: 'Online Purchase',
    brandTier: 'Local',
    payoffLabel: 'Worth ~1.8x your walk',
    isExpiredOnArrival: true,
    actualBrand: 'Medford Express Dry Clean & Tailoring',
    actualTitle: '25% Off Same-Day Garment Care',
    actualSubtitle: 'Flash inventory just claimed by another walker',
    code: 'CLN-IMP-25',
    emoji: '🧥'
  },
  {
    promoId: 'imp-promo-905',
    category: 'Food & Drink',
    categoryConfidence: 'Likely Food & Drink • 94% certainty',
    rarity: 'Epic',
    discountPct: 60,
    fuzzyValueBand: '$15–$25 value',
    timeLeftLabel: '3h 50m left',
    redemptionType: 'Promo Code',
    brandTier: 'Local',
    payoffLabel: 'Worth ~3.5x your walk',
    isExpiredOnArrival: false,
    actualBrand: 'Cafe Luna & Medford Artisans',
    actualTitle: '$20 Bistro & Pour-Over Tasting Credit',
    actualSubtitle: 'Impact.com Local Partner Promotion',
    code: 'LUNA-IMP-20',
    emoji: '🥐'
  }
];

function generateImpactSignalDrops(seedOffset = 0) {
  // Spawn 3 tiered-distance Partner Signal Beacons:
  // 0: Open Point (4 ft away — within the 5 ft open threshold)
  // 1: Mid-Range (~40m / 130 ft away - reveals Category + Rarity glow)
  // 2: Far Range (~185m / 610 ft away - reveals Category silhouette only; Inspect unlocks deeper hints)
  const presets = [
    { distanceFt: 4, distanceMeters: 1, walkMins: 0, radiusPct: 3.1, baseAngle: 35 },
    { distanceFt: 130, distanceMeters: 40, walkMins: 1, radiusPct: 14.5, baseAngle: 215 },
    { distanceFt: 610, distanceMeters: 185, walkMins: 3, radiusPct: 30.5, baseAngle: 315 }
  ];

  return presets.map((preset, idx) => {
    const poolIdx = (seedOffset + idx) % IMPACT_SIGNAL_DROPS_POOL.length;
    const signal = IMPACT_SIGNAL_DROPS_POOL[poolIdx];
    const angle = (preset.baseAngle + seedOffset * 47) * (Math.PI / 180);

    return {
      id: `imp-drop-${seedOffset}-${idx}-${Date.now()}`,
      distanceFt: preset.distanceFt,
      distanceMeters: preset.distanceMeters,
      distanceLabel:
        preset.distanceFt <= 5
          ? `${preset.distanceFt} ft away`
          : `${preset.distanceMeters}m (${preset.walkMins} min)`,
      walkMinutes: preset.walkMins,
      mapCoord: {
        x: Math.max(12, Math.min(88, Number((50 + Math.cos(angle) * preset.radiusPct).toFixed(1)))),
        y: Math.max(15, Math.min(83, Number((47 + Math.sin(angle) * preset.radiusPct).toFixed(1))))
      },
      inspected: false,
      caught: false,
      signal
    };
  });
}

function generateRandomMapRewardDrops(seedOffset = 0) {
  // Rare procedural spawn: 1 testable drop within 5 ft (4 ft away) + 1 distant rare drop spread far across the map
  const dropCount = 2;
  const drops = [];
  for (let i = 0; i < dropCount; i++) {
    const entropy = Math.sin((seedOffset + 1) * 97.13 + i * 41.7) * 10000;
    const frac = entropy - Math.floor(entropy);
    const poolIdx = Math.floor(frac * MYSTERY_MAP_REWARD_POOL.length);
    const rewardTemplate = MYSTERY_MAP_REWARD_POOL[poolIdx];

    if (i === 0) {
      // First calculated drop spawns within 5 ft (4 ft away) of the user's live location
      const angle = ((seedOffset * 73) % 360) * (Math.PI / 180);
      drops.push({
        id: `drop-${seedOffset}-${i}-${Date.now()}`,
        distanceFt: 4,
        distanceLabel: '4 ft away',
        mapCoord: {
          x: Number((50 + Math.cos(angle) * 2.8).toFixed(1)),
          y: Number((47 + Math.sin(angle) * 2.6).toFixed(1))
        },
        claimed: false,
        reward: rewardTemplate
      });
    } else {
      const angle = (145 + ((seedOffset * 83) % 190)) * (Math.PI / 180);
      const radiusPct = 28 + (Math.floor(frac * 10) % 9);
      const estFeet = Math.round(radiusPct * 24);
      drops.push({
        id: `drop-${seedOffset}-${i}-${Date.now()}`,
        distanceFt: estFeet,
        distanceLabel: `${estFeet} ft away`,
        mapCoord: {
          x: Math.max(10, Math.min(90, Number((50 + Math.cos(angle) * radiusPct).toFixed(1)))),
          y: Math.max(12, Math.min(86, Number((47 + Math.sin(angle) * radiusPct).toFixed(1))))
        },
        claimed: false,
        reward: rewardTemplate
      });
    }
  }
  return drops;
}

const REWARD_PARTNERS = [
  {
    id: 'dunkin-medford',
    partner: "Dunkin'",
    tagline: 'America Runs on Dunkin’ • Medford Sq',
    offer: '2-for-1 Iced Signature Lattes + 2 Donuts',
    description: 'Valid when two HELLOW connections redeem together at the Salem St counter.',
    pointsCost: 120,
    distance: '140 ft away',
    category: 'Coffee & Bakery',
    badge: 'Most Popular',
    brandType: 'dunkin'
  },
  {
    id: 'grubhub-credit',
    partner: 'Grubhub',
    tagline: 'Shared Table Delivery & Pickup Perk',
    offer: '$15 Shared Table Dining Credit',
    description: 'Instant promo voucher for split lunch or dinner orders after a verified Hello.',
    pointsCost: 220,
    distance: 'Instant Digital Code',
    category: 'Dining & Delivery',
    badge: 'Partner Perk',
    brandType: 'grubhub'
  },
  {
    id: 'cafe-luna',
    partner: 'Cafe Luna',
    tagline: 'Artisan Espresso & Pour-Over Bar',
    offer: '2-for-1 Pour-Over Flight & Croissants',
    description: 'Sit down together and redeem your mutual handshake code at the bar.',
    pointsCost: 150,
    distance: '110 ft away',
    category: 'Coffee & Bakery',
    badge: 'Local Partner',
    brandType: 'cafeluna'
  },
  {
    id: 'chevalier-lounge',
    partner: 'Chevalier Theatre Lounge',
    tagline: 'Historic Medford Square Stage & Lobby',
    offer: '25% Off Pre-Show Drinks & Tapas',
    description: 'Unlocked automatically for festival & event attendees within 0.5 mi.',
    pointsCost: 280,
    distance: '380 ft away',
    category: 'Festivals & Events',
    badge: 'Event Exclusive',
    brandType: 'chevalier'
  }
];

const REWARD_SPONSORED_ADS = [
  {
    id: 'ad-openai-business',
    advertiser: 'ChatGPT',
    verified: true,
    caption: 'Make ChatGPT Ads part of your holiday marketing plan and reach local customers nearby.',
    image:
      'https://images.unsplash.com/photo-1512909006721-3d6018887383?auto=format&fit=crop&w=900&q=85',
    headline: 'Try ChatGPT Ads with $500 in ad credit',
    subheadline: 'Claim your holiday offer • While supplies last',
    ctaLabel: 'Sign up',
    toastCopy: 'Opening ChatGPT Ads $500 credit offer...'
  },
  {
    id: 'ad-sony-audio',
    advertiser: 'Sony Audio',
    verified: true,
    caption: 'Step out of the noise and into real-world conversations with adaptive transparency mode.',
    image:
      'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=900&q=85',
    headline: 'WH-1000XM6 Spatial Wireless',
    subheadline: 'Instant Speak-to-Chat when someone says Hellow',
    ctaLabel: 'Shop now',
    toastCopy: 'Opening Sony Audio partner showcase...'
  }
];

const EVENT_INTEREST_CATEGORIES = [
  { id: 'Arts & Cinema', label: 'Arts & Cinema', emoji: '🎬' },
  { id: 'Coffee & Culinary', label: 'Coffee & Culinary', emoji: '☕' },
  { id: 'Nature & Outdoors', label: 'Nature & Outdoors', emoji: '🌲' },
  { id: 'Sports & Fitness', label: 'Sports & Fitness', emoji: '🏃' },
  { id: 'Live Music', label: 'Live Music', emoji: '🎵' },
  { id: 'Community & Crafts', label: 'Community & Crafts', emoji: '🏺' },
  { id: 'Charity', label: 'Charity', emoji: '🤝' }
];

const LOCAL_EVENTS_FEED = [
  {
    id: 'evt-brattle-noir',
    category: 'Arts & Cinema',
    publisher: 'BRATTLE',
    publisherSub: 'FILM ARCHIVE',
    source: 'Eventbrite',
    stateCode: 'MA',
    eventbriteUrl: 'https://www.eventbrite.com/e/35mm-neo-noir-double-feature-qa-cambridge-tickets',
    title: '35mm Neo-Noir Double Feature & Q&A',
    when: 'Tonight • 7:30 PM',
    where: 'Cambridge, MA • 12 min away',
    matchReason: 'Matches your Film & Letterboxd posts',
    isInterestMatch: true,
    image:
      'https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?auto=format&fit=crop&w=900&q=85',
    goingCount: 18
  },
  {
    id: 'evt-north-end-tasting',
    category: 'Coffee & Culinary',
    publisher: 'INFATUATION',
    publisherSub: 'BOSTON',
    source: 'Eventbrite',
    stateCode: 'MA',
    eventbriteUrl: 'https://www.eventbrite.com/e/boston-espresso-pastry-crawl-tickets',
    title: 'The Best Espresso & Pastry Crawl',
    when: 'Tomorrow • 10:00 AM',
    where: 'Boston, MA • 14 min away',
    matchReason: 'Matches your Substack & Coffee posts',
    isInterestMatch: true,
    image:
      'https://images.unsplash.com/photo-1509042239860-f550ce710b93?auto=format&fit=crop&w=900&q=85',
    goingCount: 24
  },
  {
    id: 'evt-isabella-gallery',
    category: 'Arts & Cinema',
    publisher: 'YOLO',
    publisherSub: 'JOURNAL',
    source: 'Eventbrite',
    stateCode: 'MA',
    eventbriteUrl: 'https://www.eventbrite.com/e/bostons-timeless-gallery-evenings-fenway-tickets',
    title: "Boston's Timeless Gallery Evenings",
    when: 'Thu • 6:00 PM',
    where: 'Fenway, MA • 18 min away',
    matchReason: 'Matches your Pinterest architecture board',
    isInterestMatch: true,
    image:
      'https://images.unsplash.com/photo-1518998053901-5348d3961a04?auto=format&fit=crop&w=900&q=85',
    goingCount: 31
  },
  {
    id: 'evt-mystic-cleanup-charity',
    category: 'Charity',
    publisher: 'MYSTIC RIVER',
    publisherSub: 'WATERSHED CHARITY',
    source: 'Eventbrite',
    stateCode: 'MA',
    eventbriteUrl: 'https://www.eventbrite.com/e/mystic-riverfront-cleanup-community-drive-medford-tickets',
    title: 'Mystic Riverfront Cleanup & Community Drive',
    when: 'Sat • 9:00 AM',
    where: 'Medford, MA • 0.3 mi away',
    matchReason: 'Local Massachusetts charity volunteer event',
    isInterestMatch: true,
    image:
      'https://images.unsplash.com/photo-1593113598332-cd288d649433?auto=format&fit=crop&w=900&q=85',
    goingCount: 54
  },
  {
    id: 'evt-greater-boston-foodbank',
    category: 'Charity',
    publisher: 'BOSTON HARVEST',
    publisherSub: 'CHARITY KITCHEN',
    source: 'Eventbrite',
    stateCode: 'MA',
    eventbriteUrl: 'https://www.eventbrite.com/e/evening-meal-packing-winter-coat-sort-boston-tickets',
    title: 'Evening Meal Packing & Winter Coat Sort',
    when: 'Sun • 1:00 PM',
    where: 'Boston, MA • 15 min away',
    matchReason: 'Massachusetts local community charity',
    isInterestMatch: false,
    image:
      'https://images.unsplash.com/photo-1488521787991-ed7bbaae773c?auto=format&fit=crop&w=900&q=85',
    goingCount: 68
  },
  {
    id: 'evt-mystic-run-club',
    category: 'Sports & Fitness',
    publisher: 'MYSTIC',
    publisherSub: 'RUN CLUB',
    source: 'Eventbrite',
    stateCode: 'MA',
    eventbriteUrl: 'https://www.eventbrite.com/e/sunset-5k-river-loop-cold-brew-medford-tickets',
    title: 'Sunset 5K River Loop & Cold Brew',
    when: 'Wed • 6:15 PM',
    where: 'Medford, MA • 0.3 mi',
    matchReason: 'Popular in Sports & Fitness',
    isInterestMatch: false,
    image:
      'https://images.unsplash.com/photo-1476480862126-209bfaa8edc8?auto=format&fit=crop&w=900&q=85',
    goingCount: 42
  },
  {
    id: 'evt-pickup-tennis',
    category: 'Sports & Fitness',
    publisher: 'COMMON',
    publisherSub: 'COURTS',
    source: 'Eventbrite',
    stateCode: 'MA',
    eventbriteUrl: 'https://www.eventbrite.com/e/casual-doubles-twilight-rally-medford-common-tickets',
    title: 'Casual Doubles & Twilight Rally',
    when: 'Fri • 5:30 PM',
    where: 'Medford Common, MA • 0.2 mi',
    matchReason: 'Popular in Sports & Fitness',
    isInterestMatch: false,
    image:
      'https://images.unsplash.com/photo-1554068865-24cecd4e34b8?auto=format&fit=crop&w=900&q=85',
    goingCount: 14
  },
  {
    id: 'evt-fells-hike',
    category: 'Nature & Outdoors',
    publisher: 'FELLS',
    publisherSub: 'TRAIL GUIDE',
    source: 'Eventbrite',
    stateCode: 'MA',
    eventbriteUrl: 'https://www.eventbrite.com/e/skyline-ridge-golden-hour-hike-middlesex-fells-tickets',
    title: 'Skyline Ridge Golden Hour Hike',
    when: 'Sat • 4:00 PM',
    where: 'Middlesex Fells, MA • 0.7 mi',
    matchReason: 'Popular in Nature & Outdoors',
    isInterestMatch: false,
    image:
      'https://images.unsplash.com/photo-1551632811-561732d1e306?auto=format&fit=crop&w=900&q=85',
    goingCount: 29
  },
  {
    id: 'evt-kayak-mystic',
    category: 'Nature & Outdoors',
    publisher: 'PADDLE',
    publisherSub: 'BOSTON',
    source: 'Eventbrite',
    stateCode: 'MA',
    eventbriteUrl: 'https://www.eventbrite.com/e/morning-mystic-river-kayak-social-somerville-tickets',
    title: 'Morning Mystic River Kayak Social',
    when: 'Sun • 9:30 AM',
    where: 'Somerville, MA • 0.8 mi',
    matchReason: 'Popular in Nature & Outdoors',
    isInterestMatch: false,
    image:
      'https://images.unsplash.com/photo-1544551763-46a013bb70d5?auto=format&fit=crop&w=900&q=85',
    goingCount: 19
  },
  {
    id: 'evt-ceramics-studio',
    category: 'Community & Crafts',
    publisher: 'KILN',
    publisherSub: 'COLLECTIVE',
    source: 'Eventbrite',
    stateCode: 'MA',
    eventbriteUrl: 'https://www.eventbrite.com/e/open-wheel-throwing-matcha-night-medford-tickets',
    title: 'Open Wheel Throwing & Matcha Night',
    when: 'Thu • 7:00 PM',
    where: 'Medford, MA • 0.4 mi',
    matchReason: 'Popular in Community & Crafts',
    isInterestMatch: false,
    image:
      'https://images.unsplash.com/photo-1565193566173-7a0ee3dbe261?auto=format&fit=crop&w=900&q=85',
    goingCount: 16
  },
  {
    id: 'evt-vinyl-listening',
    category: 'Live Music',
    publisher: 'HI-FI',
    publisherSub: 'SESSIONS',
    source: 'Eventbrite',
    stateCode: 'MA',
    eventbriteUrl: 'https://www.eventbrite.com/e/analog-jazz-soul-vinyl-listening-room-medford-tickets',
    title: 'Analog Jazz & Soul Vinyl Listening Room',
    when: 'Fri • 8:30 PM',
    where: 'Medford Sq, MA • 380 ft',
    matchReason: 'Matches your Spotify & vinyl posts',
    isInterestMatch: true,
    image:
      'https://images.unsplash.com/photo-1603048588665-791ca8aea617?auto=format&fit=crop&w=900&q=85',
    goingCount: 27
  },
  {
    id: 'evt-neighborhood-table',
    category: 'Community & Crafts',
    publisher: 'SALEM SQ',
    publisherSub: 'GATHERING',
    source: 'Eventbrite',
    stateCode: 'MA',
    eventbriteUrl: 'https://www.eventbrite.com/e/sunday-book-swap-porch-acoustic-medford-tickets',
    title: 'Sunday Book Swap & Porch Acoustic',
    when: 'Sun • 2:00 PM',
    where: '11 Salem St, MA • 40 ft',
    matchReason: 'Popular in Community & Crafts',
    isInterestMatch: false,
    image:
      'https://images.unsplash.com/photo-1529156069898-49953e39b3ac?auto=format&fit=crop&w=900&q=85',
    goingCount: 35
  }
];

const SOCIAL_PLATFORMS = [
  { id: 'instagram', name: 'Instagram', connected: true, handle: '@jordan.creates' },
  { id: 'twitter', name: 'X / Twitter', connected: true, handle: '@jordan_builds' },
  { id: 'substack', name: 'Substack', connected: true, handle: 'Notes on Craft' },
  { id: 'pinterest', name: 'Pinterest', connected: true, handle: 'jordanboards' },
  { id: 'linkedin', name: 'LinkedIn', connected: false, handle: '' },
  { id: 'facebook', name: 'Facebook', connected: false, handle: '' },
  { id: 'threads', name: 'Threads', connected: false, handle: '' },
  { id: 'tiktok', name: 'TikTok', connected: false, handle: '' },
  { id: 'youtube', name: 'YouTube', connected: false, handle: '' },
  { id: 'spotify', name: 'Spotify', connected: false, handle: '' },
  { id: 'imdb', name: 'IMDb', connected: false, handle: '' },
  { id: 'letterboxd', name: 'Letterboxd', connected: false, handle: '' },
  { id: 'reddit', name: 'Reddit', connected: false, handle: '' },
  { id: 'discord', name: 'Discord', connected: false, handle: '' },
  { id: 'twitch', name: 'Twitch', connected: false, handle: '' },
  { id: 'goodreads', name: 'Goodreads', connected: false, handle: '' },
  { id: 'medium', name: 'Medium', connected: false, handle: '' },
  { id: 'github', name: 'GitHub', connected: false, handle: '' }
];

const SOCIAL_ICEBREAKER_POOL = [
  {
    source: 'Instagram',
    title: '35mm Street & Golden Hour Frames',
    prompt: 'Ask me about: Shooting Portra 400 around downtown Medford and Boston bridges.',
    media: {
      type: 'image',
      url: 'https://images.unsplash.com/photo-1516035069371-29a1b244cc32?auto=format&fit=crop&w=900&q=80',
      caption: 'Fresh roll back from the lab — golden hour light over the river.',
      timestamp: 'Synced from Instagram'
    }
  },
  {
    source: 'X / Twitter',
    title: 'Ambient Synth & Film Score Notes',
    prompt: 'Ask me about: Layering analog tape loops with modern spatial sound design.',
    media: {
      type: 'image',
      url: 'https://images.unsplash.com/photo-1598488035139-bdbb2231ce04?auto=format&fit=crop&w=900&q=80',
      caption: 'Late-night studio patch exploration for an upcoming short.',
      timestamp: 'Synced from X / Twitter'
    }
  },
  {
    source: 'Substack',
    title: 'Notes on Tactile Design & Cinema',
    prompt: 'Ask me about: Why physical cinema and thoughtful software share the same pacing.',
    media: {
      type: 'image',
      url: 'https://images.unsplash.com/photo-1455390582262-044cdead277a?auto=format&fit=crop&w=900&q=80',
      caption: 'Drafting this week’s essay on slow technology and real-world spaces.',
      timestamp: 'Synced from Substack'
    }
  },
  {
    source: 'Pinterest',
    title: 'Brutalist & Mid-Century Spaces',
    prompt: 'Ask me about: Collecting warm wood-and-glass interior references for studio sets.',
    media: {
      type: 'image',
      url: 'https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&w=900&q=80',
      caption: 'Pinned architectural lighting and concrete textures.',
      timestamp: 'Synced from Pinterest'
    }
  },
  {
    source: 'Spotify + Letterboxd',
    title: 'Late-Night Soundtrack & Neo-Noir Picks',
    prompt: 'Ask me about: My current heavy-rotation film scores and favorite 70s thrillers.',
    media: {
      type: 'image',
      url: 'https://images.unsplash.com/photo-1603048588665-791ca8aea617?auto=format&fit=crop&w=900&q=80',
      caption: 'Weekend vinyl spin & double-feature watchlist.',
      timestamp: 'Synced from Spotify & Letterboxd'
    }
  }
];

function PlatformLogo({ id, className = 'w-4 h-4' }) {
  switch (id) {
    case 'instagram':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={className}>
          <rect x="2.5" y="2.5" width="19" height="19" rx="5.5" />
          <circle cx="12" cy="12" r="4.2" />
          <circle cx="17.5" cy="6.5" r="1.2" fill="currentColor" stroke="none" />
        </svg>
      );
    case 'twitter':
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className}>
          <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
        </svg>
      );
    case 'substack':
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className}>
          <rect x="4" y="3" width="16" height="2.4" rx="0.5" />
          <rect x="4" y="7.4" width="16" height="2.4" rx="0.5" />
          <path d="M4 11.8h16V21l-8-4.5L4 21v-9.2z" />
        </svg>
      );
    case 'linkedin':
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className}>
          <path d="M6.94 5a2 2 0 1 1-4-.002 2 2 0 0 1 4 .002zM7 8.48H3V21h4V8.48zm6.32 0H9.34V21h3.94v-6.57c0-3.66 4.77-4 4.77 0V21H22v-7.93c0-6.17-7.06-5.94-8.72-2.91l.04-1.68z" />
        </svg>
      );
    case 'facebook':
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className}>
          <path d="M14 13.5h2.5l1-4H14v-2c0-1.03 0-2 2-2h1.5V2.14c-.326-.043-1.557-.14-2.857-.14C11.928 2 10 3.657 10 6.7v2.8H7v4h3V22h4v-8.5z" />
        </svg>
      );
    case 'threads':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" className={className}>
          <path d="M19 12a7 7 0 1 0-2.2 5.1M15.5 12a3.5 3.5 0 1 1-7 0 3.5 3.5 0 0 1 7 0Zm0 0v1.8a2.2 2.2 0 0 0 4.4 0V12" />
        </svg>
      );
    case 'tiktok':
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className}>
          <path d="M16.6 5.82A4.28 4.28 0 0 1 15.54 3h-3.09v12.4a2.59 2.59 0 0 1-2.59 2.5c-1.42 0-2.6-1.16-2.6-2.6 0-1.72 1.66-3.01 3.37-2.48V9.66c-3.45-.46-6.47 2.22-6.47 5.64 0 3.33 2.76 5.7 5.69 5.7 3.14 0 5.69-2.55 5.69-5.7V9.01a7.35 7.35 0 0 0 4.3 1.38V7.3s-1.88.09-3.24-1.48z" />
        </svg>
      );
    case 'youtube':
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className}>
          <path d="M23 7.5a3 3 0 0 0-2.12-2.12C19 4.88 12 4.88 12 4.88s-7 0-8.88.5A3 3 0 0 0 1 7.5 31.4 31.4 0 0 0 .5 12a31.4 31.4 0 0 0 .5 4.5 3 3 0 0 0 2.12 2.12c1.88.5 8.88.5 8.88.5s7 0 8.88-.5A3 3 0 0 0 23 16.5a31.4 31.4 0 0 0 .5-4.5 31.4 31.4 0 0 0-.5-4.5zM9.75 15.02V8.98L15 12l-5.25 3.02z" />
        </svg>
      );
    case 'spotify':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" className={className}>
          <circle cx="12" cy="12" r="9.5" strokeWidth="1.8" />
          <path d="M7.5 9.8c3.2-1 6.8-.7 9.4.8" />
          <path d="M8.3 13c2.5-.8 5.4-.5 7.5.7" />
          <path d="M9.1 16c1.9-.5 4-.3 5.6.6" />
        </svg>
      );
    case 'pinterest':
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className}>
          <path d="M12.017 2C6.486 2 2 6.486 2 12.017c0 4.242 2.636 7.868 6.357 9.328-.088-.792-.167-2.008.035-2.873.182-.781 1.174-4.977 1.174-4.977s-.3-.599-.3-1.485c0-1.391.806-2.43 1.81-2.43.853 0 1.265.641 1.265 1.409 0 .858-.546 2.141-.828 3.33-.236.996.499 1.808 1.481 1.808 1.778 0 3.145-1.875 3.145-4.581 0-2.395-1.721-4.07-4.179-4.07-2.847 0-4.518 2.135-4.518 4.342 0 .86.331 1.782.745 2.283a.3.3 0 0 1 .069.288c-.076.316-.245.996-.278 1.135-.044.183-.145.222-.335.134-1.249-.581-2.03-2.407-2.03-3.874 0-3.154 2.292-6.052 6.608-6.052 3.469 0 6.165 2.473 6.165 5.776 0 3.447-2.173 6.22-5.19 6.22-1.013 0-1.966-.527-2.292-1.148l-.623 2.378c-.226.869-.835 1.958-1.244 2.621.937.29 1.931.446 2.962.446 5.531 0 10.017-4.486 10.017-10.017C22.034 6.486 17.548 2 12.017 2z" />
        </svg>
      );
    case 'imdb':
      return (
        <svg viewBox="0 0 28 24" fill="currentColor" className="w-5 h-4">
          <rect x="1" y="4" width="26" height="16" rx="3" fill="none" stroke="currentColor" strokeWidth="1.8" />
          <text x="14" y="15" fontSize="8.2" fontWeight="900" textAnchor="middle" fontFamily="sans-serif">
            IMDb
          </text>
        </svg>
      );
    case 'letterboxd':
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className}>
          <circle cx="6.5" cy="12" r="3.6" fillOpacity="0.95" />
          <circle cx="12" cy="12" r="3.6" fillOpacity="0.72" />
          <circle cx="17.5" cy="12" r="3.6" fillOpacity="0.95" />
        </svg>
      );
    case 'reddit':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" className={className}>
          <circle cx="12" cy="13.5" r="7" />
          <circle cx="9.5" cy="12.5" r="1" fill="currentColor" />
          <circle cx="14.5" cy="12.5" r="1" fill="currentColor" />
          <path d="M9.5 16c1.5 1.1 3.5 1.1 5 0" strokeLinecap="round" />
          <path d="M12 6.5l1.8-3.5 3.2.8" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="18.2" cy="4" r="1.2" fill="currentColor" />
        </svg>
      );
    case 'discord':
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className}>
          <path d="M19.27 5.33C17.94 4.71 16.5 4.26 15 4a.09.09 0 0 0-.07.03c-.18.33-.39.76-.53 1.09a16.09 16.09 0 0 0-4.8 0c-.14-.34-.35-.76-.54-1.09-.01-.02-.04-.03-.07-.03-1.5.26-2.93.71-4.27 1.33-.01 0-.02.01-.03.02-2.72 4.07-3.47 8.03-3.1 11.95 0 .02.01.04.03.05 1.8 1.32 3.53 2.12 5.24 2.65.03.01.06 0 .07-.02.4-.55.76-1.13 1.07-1.74.02-.04 0-.08-.04-.09-.57-.22-1.11-.48-1.64-.78-.04-.02-.04-.08-.01-.11.11-.08.22-.17.33-.25.02-.02.05-.02.07-.01 3.44 1.57 7.15 1.57 10.55 0 .02-.01.05-.01.07.01.11.09.22.17.33.26.04.03.04.09-.01.11-.52.31-1.07.56-1.64.78-.04.01-.05.06-.04.09.32.61.68 1.19 1.07 1.74.03.01.06.02.09.01 1.72-.53 3.45-1.33 5.25-2.65.02-.01.03-.03.03-.05.44-4.53-.73-8.46-3.1-11.95-.01-.01-.02-.02-.04-.02zM8.52 14.91c-1.03 0-1.89-.95-1.89-2.12s.84-2.12 1.89-2.12c1.06 0 1.9.96 1.89 2.12 0 1.17-.84 2.12-1.89 2.12zm6.97 0c-1.03 0-1.89-.95-1.89-2.12s.84-2.12 1.89-2.12c1.06 0 1.9.96 1.89 2.12 0 1.17-.83 2.12-1.89 2.12z" />
        </svg>
      );
    case 'twitch':
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className}>
          <path d="M4.265 3 3 6.236v13.223h4.502V21l2.531.85 2.392-2.391h3.658l4.923-4.924V3H4.265zm15.052 10.691-2.813 2.814h-4.502l-2.391 2.391v-2.391H5.813V4.688h13.504v9.003zm-2.812-5.767v4.923h-1.688V7.924h1.688zm-4.502 0v4.923h-1.688V7.924h1.688z" />
        </svg>
      );
    case 'goodreads':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" className={className}>
          <circle cx="11.5" cy="10" r="4.8" />
          <path d="M16.3 5.2v9.3a4.8 4.8 0 0 1-9.1 2.1" />
        </svg>
      );
    case 'medium':
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className}>
          <circle cx="6.5" cy="12" r="4.8" />
          <ellipse cx="14.5" cy="12" rx="2.4" ry="4.5" />
          <ellipse cx="19.3" cy="12" rx="1" ry="4.1" />
        </svg>
      );
    case 'github':
    default:
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className}>
          <path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12" />
        </svg>
      );
  }
}

// 11-Tier Social Connection Progression System (Levels 1–11 up to 1,000 connections, then Iconic Presence)
const SOCIAL_LEVEL_TIERS = [
  { level: 1, name: 'Wallflower', emoji: '🌱' },
  { level: 2, name: 'Acquaintance', emoji: '👋' },
  { level: 3, name: 'Regular', emoji: '☕' },
  { level: 4, name: 'Mingler', emoji: '🥂' },
  { level: 5, name: 'Conversationalist', emoji: '💬' },
  { level: 6, name: 'Social Butterfly', emoji: '🦋' },
  { level: 7, name: 'Networker', emoji: '🔗' },
  { level: 8, name: 'Icebreaker', emoji: '🧊' },
  { level: 9, name: 'Storyteller', emoji: '📖' },
  { level: 10, name: 'Charmer', emoji: '✨' },
  { level: 11, name: 'Life-of-the-Party', emoji: '🪩' }
];

function getSocialLevelInfo(totalConnections) {
  const safeCount = Math.max(0, totalConnections);
  if (safeCount >= 1000) {
    return {
      title: 'Iconic Presence',
      emoji: '👑',
      degree: 12,
      isIconic: true,
      count: safeCount,
      tierMin: 1000,
      tierMax: 1000,
      nextLevelDegree: 12,
      nextLevelTitle: 'Iconic Presence',
      progressPct: 100
    };
  }

  const tierSpan = 1000 / SOCIAL_LEVEL_TIERS.length;
  const tierIndex = Math.min(
    SOCIAL_LEVEL_TIERS.length - 1,
    Math.floor(safeCount / tierSpan)
  );
  const tier = SOCIAL_LEVEL_TIERS[tierIndex] || SOCIAL_LEVEL_TIERS[0];
  const nextTier = SOCIAL_LEVEL_TIERS[tierIndex + 1];
  const tierMin = Math.round(tierIndex * tierSpan);
  const tierMax =
    tierIndex === SOCIAL_LEVEL_TIERS.length - 1
      ? 1000
      : Math.round((tierIndex + 1) * tierSpan);
  const progressPct = Math.min(
    100,
    Math.max(4, Math.round(((safeCount - tierMin) / Math.max(1, tierMax - tierMin)) * 100))
  );

  return {
    title: tier.name,
    emoji: tier.emoji,
    degree: tier.level,
    isIconic: false,
    count: safeCount,
    tierMin,
    tierMax,
    nextLevelDegree: nextTier ? nextTier.level : 12,
    nextLevelTitle: nextTier ? nextTier.name : 'Iconic Presence',
    progressPct
  };
}

function parseVideoAttachment(rawUrl) {
  const trimmed = (rawUrl || '').trim();
  if (!trimmed) return null;
  const normalizedUrl = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;

  const ytMatch = normalizedUrl.match(
    /(?:youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/|live\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/
  );
  if (ytMatch && ytMatch[1]) {
    const videoId = ytMatch[1];
    const hasValidHttpOrigin =
      typeof window !== 'undefined' &&
      /^https?:\/\//i.test(window.location?.origin || '');
    const originParam = hasValidHttpOrigin
      ? `&origin=${encodeURIComponent(window.location.origin)}`
      : '';
    return {
      type: 'video',
      provider: 'youtube',
      videoId,
      // In sandboxed srcdoc/null-origin preview frames, YouTube rejects embeds lacking an HTTP Referer (Error 153).
      // Use official YouTube embed when hosted on HTTP/HTTPS, and automatically fall back to Piped/Invidious player in null-origin sandboxes.
      embedUrl: hasValidHttpOrigin
        ? `https://www.youtube.com/embed/${videoId}?autoplay=1&playsinline=1&rel=0&modestbranding=1${originParam}`
        : `https://piped.video/embed/${videoId}?autoplay=1`,
      youtubeDirectEmbedUrl: `https://www.youtube.com/embed/${videoId}?autoplay=1&playsinline=1&rel=0`,
      videoUrl: `https://www.youtube.com/watch?v=${videoId}`,
      poster: `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`
    };
  }

  const vimeoMatch = normalizedUrl.match(/vimeo\.com\/(?:video\/)?(\d+)/);
  if (vimeoMatch && vimeoMatch[1]) {
    const vimeoId = vimeoMatch[1];
    return {
      type: 'video',
      provider: 'vimeo',
      embedUrl: `https://player.vimeo.com/video/${vimeoId}?autoplay=1&playsinline=1`,
      videoUrl: normalizedUrl,
      poster:
        'https://images.unsplash.com/photo-1598488035139-bdbb2231ce04?auto=format&fit=crop&w=900&q=80'
    };
  }

  return {
    type: 'video',
    provider: 'direct',
    videoUrl: normalizedUrl,
    poster:
      'https://images.unsplash.com/photo-1598488035139-bdbb2231ce04?auto=format&fit=crop&w=900&q=80'
  };
}

export default function App() {
  const [previewMode, setPreviewMode] = useState('mobile');
  const [showIosModal, setShowIosModal] = useState(false);

  const [appTheme, setAppTheme] = useState('violet-crimson');
  const [draftAppTheme, setDraftAppTheme] = useState('violet-crimson');
  const [celebrationStyle, setCelebrationStyle] = useState('confetti');
  const [draftCelebrationStyle, setDraftCelebrationStyle] = useState('confetti');
  const [activeCelebration, setActiveCelebration] = useState(null);
  const connectionAudioRef = useRef(null);

  useEffect(() => () => {
    const audio = connectionAudioRef.current;
    connectionAudioRef.current = null;
    if (audio) audio.context.close().catch(() => {});
  }, []);

  const [activeTab, setActiveTab] = useState('radar');
  const [personaHeaderVisible, setPersonaHeaderVisible] = useState(true);

  const [radarActive, setRadarActive] = useState(true);
  const [radarDisplayMode, setRadarDisplayMode] = useState('map');
  const [carouselIndex, setCarouselIndex] = useState(0);
  const [carouselTouchStartX, setCarouselTouchStartX] = useState(null);
  const [mapZoom, setMapZoom] = useState(1.25);
  const [mapPan, setMapPan] = useState({ x: 0, y: 0 });
  const [isPanningMap, setIsPanningMap] = useState(false);
  const panStartRef = useRef({ x: 0, y: 0 });
  const pinchStartDistRef = useRef(null);
  const pinchStartZoomRef = useRef(1.25);

  const [peers] = useState(INITIAL_PEERS);
  const [selectedPeer, setSelectedPeer] = useState(null);
  const [focusedMapPeerId, setFocusedMapPeerId] = useState('elena');
  const [hoveredMapPeerId, setHoveredMapPeerId] = useState(null);
  const [waveStates, setWaveStates] = useState({ elena: 'confirmed' });
  const [conversationSeconds, setConversationSeconds] = useState({ elena: 0 });
  const [conversationSession, setConversationSession] = useState({
    mode: 'single',
    initiatorName: 'Jordan',
    sharedSeconds: 0
  });
  const [pendingConnectPeer, setPendingConnectPeer] = useState(null);
  const [showAddConversationModal, setShowAddConversationModal] = useState(false);
  const [showQuickConnectSheet, setShowQuickConnectSheet] = useState(false);
  const [quickConnectQuery, setQuickConnectQuery] = useState('');
  const [pointsPopups, setPointsPopups] = useState([]);
  const [tapHandshakePeer, setTapHandshakePeer] = useState(null);
  const [isSimulatingPhoneTap, setIsSimulatingPhoneTap] = useState(false);

  // Live Share Screen / Co-Watch State for Active Conversations
  const [showShareScreenPickerModal, setShowShareScreenPickerModal] = useState(false);
  const [activeSharedScreen, setActiveSharedScreen] = useState(null);
  const [isSharedScreenLandscape, setIsSharedScreenLandscape] = useState(false);
  const [shareScreenManagePeer, setShareScreenManagePeer] = useState(null);
  const [shareScreenCustomMediaType, setShareScreenCustomMediaType] = useState('video');
  const [shareScreenCustomUrl, setShareScreenCustomUrl] = useState('');
  const [uploadedMediaDrive, setUploadedMediaDrive] = useState([]);
  const shareScreenFileInputRef = useRef(null);

  // Proximity Mystery Reward Drops on Radar Map
  const [mapRewardSeed, setMapRewardSeed] = useState(1);
  const [mapRewardDrops, setMapRewardDrops] = useState(() =>
    generateRandomMapRewardDrops(1)
  );
  const [activeGiftDrop, setActiveGiftDrop] = useState(null);
  const [giftBoxOpened, setGiftBoxOpened] = useState(false);

  // Impact.com Partner Signal Inspect Mechanic (Silhouette, Rarity Glow, Tiered Reveal & Consolation Refund)
  const [impactSignalDrops, setImpactSignalDrops] = useState(() =>
    generateImpactSignalDrops(1)
  );
  const [userGpsCoords, setUserGpsCoords] = useState({
    lat: 42.4184,
    lng: -71.1062,
    isLiveHardwareGps: false
  });
  const [inspectedSignalDropId, setInspectedSignalDropId] = useState(null);
  const [dailyAreaScansLeft, setDailyAreaScansLeft] = useState(1);
  const [dailySignalOpensLeft, setDailySignalOpensLeft] = useState(3);
  const [caughtImpactReward, setCaughtImpactReward] = useState(null);
  const [openedImpactRewards, setOpenedImpactRewards] = useState([
    {
      id: 'opened-seed-1',
      openedAt: 'Opened today',
      promoId: 'imp-promo-901',
      category: 'Food & Drink',
      rarity: 'Rare',
      discountPct: 50,
      fuzzyValueBand: '$5–$10 value',
      redemptionType: 'In-Store Visit',
      brandTier: 'National Chain',
      actualBrand: "Dunkin'",
      actualTitle: 'Free Signature Latte + Hash Browns',
      actualSubtitle: 'Impact.com Partner Deal • Salem St & Medford Sq',
      code: 'DD-IMP-50',
      emoji: '☕'
    }
  ]);
  const [foundRarityFilter, setFoundRarityFilter] = useState('All');

  const inspectedSignalDrop =
    impactSignalDrops.find((d) => d.id === inspectedSignalDropId) || null;

  const handleOpenImpactSignalInspect = (drop) => {
    if (!drop || drop.caught) return;
    setInspectedSignalDropId(drop.id);
    setCaughtImpactReward(null);
  };

  const handleRunDeepSignalScan = (drop) => {
    if (!drop || drop.inspected) return;

    setImpactSignalDrops((prev) =>
      prev.map((d) => (d.id === drop.id ? { ...d, inspected: true } : d))
    );
    triggerToast('Signal inspected — rarity, expiry & value range revealed!');
  };

  // Real-time Hardware GPS Geolocation Watcher (Updates beacon distances in feet as you physically walk)
  useEffect(() => {
    if (typeof navigator === 'undefined' || !('geolocation' in navigator)) return;

    const toRad = (deg) => (deg * Math.PI) / 180;
    const calcFeetBetweenCoords = (lat1, lng1, lat2, lng2) => {
      const R = 6371000; // Earth radius in meters
      const dLat = toRad(lat2 - lat1);
      const dLng = toRad(lng2 - lng1);
      const a =
        Math.sin(dLat / 2) * Math.sin(dLat / 2) +
        Math.cos(toRad(lat1)) *
          Math.cos(toRad(lat2)) *
          Math.sin(dLng / 2) *
          Math.sin(dLng / 2);
      const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
      const meters = R * c;
      return Math.max(1, Math.round(meters * 3.28084));
    };

    const watchId = navigator.geolocation.watchPosition(
      (pos) => {
        const liveLat = pos.coords.latitude;
        const liveLng = pos.coords.longitude;
        setUserGpsCoords({
          lat: liveLat,
          lng: liveLng,
          isLiveHardwareGps: true
        });

        setImpactSignalDrops((prev) =>
          prev.map((drop) => {
            // Anchor real GPS coordinates on first fix relative to initial offset
            const targetLat =
              drop.gpsLat ??
              liveLat + (47 - drop.mapCoord.y) * 0.000055;
            const targetLng =
              drop.gpsLng ??
              liveLng + (drop.mapCoord.x - 50) * 0.000072;
            const liveFeet = calcFeetBetweenCoords(
              liveLat,
              liveLng,
              targetLat,
              targetLng
            );
            const liveMeters = Math.max(1, Math.round(liveFeet / 3.28084));
            const liveWalkMins = Math.max(0, Math.round(liveMeters / 80));

            return {
              ...drop,
              gpsLat: targetLat,
              gpsLng: targetLng,
              distanceFt: liveFeet,
              distanceMeters: liveMeters,
              walkMinutes: liveWalkMins,
              distanceLabel:
                liveFeet <= 5
                  ? `${liveFeet} ft away`
                  : `${liveMeters}m (${liveWalkMins} min)`
            };
          })
        );
      },
      () => {
        // Keep fallback Medford coordinates when permission is denied or unavailable
      },
      { enableHighAccuracy: true, maximumAge: 2000, timeout: 10000 }
    );

    return () => navigator.geolocation.clearWatch(watchId);
  }, []);

  // Dev-only GPS Movement Stepper (Simulates physically walking toward a beacon when indoors/on desktop)
  const handleSimulateGpsStepTowardDrop = (drop) => {
    if (!drop || drop.distanceFt <= 5) return;
    const stepFeet = Math.min(drop.distanceFt - 4, Math.max(25, Math.round(drop.distanceFt * 0.45)));
    const nextFeet = Math.max(4, drop.distanceFt - stepFeet);
    const nextMeters = Math.max(1, Math.round(nextFeet / 3.28084));
    const nextWalkMins = Math.max(0, Math.round(nextMeters / 80));

    setImpactSignalDrops((prev) =>
      prev.map((d) =>
        d.id === drop.id
          ? {
              ...d,
              distanceFt: nextFeet,
              distanceMeters: nextMeters,
              walkMinutes: nextWalkMins,
              distanceLabel:
                nextFeet <= 5 ? `${nextFeet} ft away` : `${nextMeters}m (${nextWalkMins} min)`,
              mapCoord: {
                x: Number((50 + (d.mapCoord.x - 50) * (nextFeet / Math.max(1, drop.distanceFt))).toFixed(1)),
                y: Number((47 + (d.mapCoord.y - 47) * (nextFeet / Math.max(1, drop.distanceFt))).toFixed(1))
              }
            }
          : d
      )
    );
    triggerToast(
      nextFeet <= 5
        ? `GPS arrived within ${nextFeet} ft — reward unlocked to open!`
        : `GPS moved closer: ${nextFeet} ft away (need ≤ 5 ft to open)`
    );
  };

  const handleOpenImpactDropAtFiveFeet = (drop) => {
    if (!drop) return;
    // Partner signal rewards strictly require GPS proximity <= 5 feet before opening
    if (drop.distanceFt > 5) {
      triggerToast(
        `GPS Lock: You are ${drop.distanceFt} ft away. Physically walk within 5 ft to open.`
      );
      return;
    }

    // Enforce 3 free signal reward opens per day, then 50 points per additional open
    const usingFreeOpen = dailySignalOpensLeft > 0;
    if (usingFreeOpen) {
      setDailySignalOpensLeft((prev) => Math.max(0, prev - 1));
    } else if (points >= 50) {
      setPoints((p) => p - 50);
      triggerPointsPopup(-50);
    } else {
      triggerToast(
        'Daily 3 free opens used & under 50 pts — connect & chat nearby to earn more points!'
      );
      return;
    }

    // At open point (<= 5 ft): reveal full Impact.com reward OR trigger consolation refund if expired/out of stock
    setImpactSignalDrops((prev) =>
      prev.map((d) => (d.id === drop.id ? { ...d, caught: true } : d))
    );

    if (drop.signal.isExpiredOnArrival) {
      const consolationPts = usingFreeOpen ? 15 : 50;
      setPoints((p) => p + consolationPts);
      triggerPointsPopup(consolationPts);
      setCaughtImpactReward({
        status: 'refunded',
        consolationPts,
        signal: drop.signal
      });
      triggerToast(
        `Promo just ran out — refunded +${consolationPts} pts consolation bonus!`
      );
    } else {
      const openedEntry = {
        id: `opened-${drop.id}-${Date.now()}`,
        openedAt: 'Opened just now',
        ...drop.signal
      };
      setOpenedImpactRewards((prev) => [openedEntry, ...prev]);
      setCaughtImpactReward({
        status: 'caught',
        signal: drop.signal
      });
      triggerConnectionCelebration();
      triggerToast(
        usingFreeOpen
          ? `Opened ${drop.signal.actualBrand}: ${drop.signal.actualTitle}! (${dailySignalOpensLeft - 1}/3 free opens left)`
          : `Opened ${drop.signal.actualBrand} (-50 pts)! Chat nearby to earn more points.`
      );
    }
  };

  const handleRefreshImpactSignals = () => {
    if (dailyAreaScansLeft <= 0) {
      triggerToast('Daily Area Scan used (1/1 today) — inspect existing beacons or check back tomorrow!');
      return;
    }
    setDailyAreaScansLeft(0);
    const nextSeed = mapRewardSeed + 2;
    setMapRewardSeed(nextSeed);
    setImpactSignalDrops(generateImpactSignalDrops(nextSeed));
    setInspectedSignalDropId(null);
    setCaughtImpactReward(null);
    triggerToast('Daily Area Scan complete (0/1 left today) — new signal silhouettes found!');
  };

  // Daily Engagement & 24-Hour (-5 pts) Streak Protection System
  const [lastEngagementAt, setLastEngagementAt] = useState(() => Date.now());
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);
  const [twelveHourReminderSent, setTwelveHourReminderSent] = useState(false);
  const [phonePushBanner, setPhonePushBanner] = useState(null);
  const [inactivityDeductionPrompt, setInactivityDeductionPrompt] = useState(null);

  const triggerPhonePushNotification = (title, body, badgeText = 'HELLOW • Reminder') => {
    const id = `push-${Date.now()}`;
    setPhonePushBanner({ id, title, body, badgeText });
    if (
      typeof window !== 'undefined' &&
      'Notification' in window &&
      Notification.permission === 'granted'
    ) {
      try {
        new Notification(title, { body });
      } catch {
        // Fallback to in-app iOS push banner
      }
    }
    setTimeout(() => {
      setPhonePushBanner((prev) => (prev?.id === id ? null : prev));
    }, 6200);
  };

  const handleEnablePushNotifications = async () => {
    setNotificationsEnabled(true);
    if (
      typeof window !== 'undefined' &&
      'Notification' in window &&
      Notification.permission === 'default'
    ) {
      try {
        await Notification.requestPermission();
      } catch {
        // Ignore if sandboxed
      }
    }
    triggerPhonePushNotification(
      'Connect today for more points & rewards ✨',
      "Notifications enabled! We'll send a gentle nudge at 12h so you never lose out on 5 pts.",
      'HELLOW • Streak Guard'
    );
  };

  const handleSimulateTwelveHourReminder = () => {
    const twelveHoursMs = 12 * 60 * 60 * 1000 + 5000;
    setLastEngagementAt(Date.now() - twelveHoursMs);
    setTwelveHourReminderSent(true);
    triggerPhonePushNotification(
      'Connect today for more points & rewards ✨',
      "Don't forget to connect today—you don't want to lose out on 5 points!",
      'HELLOW • 12h Check-In'
    );
  };

  const handleSimulateTwentyFourHourDeduction = () => {
    setLastEngagementAt(Date.now());
    setTwelveHourReminderSent(false);
    setPoints((p) => Math.max(0, p - 5));
    triggerPointsPopup(-5);
    setInactivityDeductionPrompt({
      id: `deduct-${Date.now()}`,
      lostPoints: 5,
      message:
        "24 hours passed without a new connection, so 5 points slipped away. No worries—say Hellow to someone nearby today to earn +50 pts and keep your momentum going!"
    });
  };

  // Monitor real-time 12h reminder & 24h (-5 pts) inactivity window
  useEffect(() => {
    const checkEngagementWindow = () => {
      const elapsedMs = Date.now() - lastEngagementAt;
      const twelveHoursMs = 12 * 60 * 60 * 1000;
      const twentyFourHoursMs = 24 * 60 * 60 * 1000;

      if (elapsedMs >= twentyFourHoursMs) {
        const missedDays = Math.max(1, Math.floor(elapsedMs / twentyFourHoursMs));
        const totalDeducted = missedDays * 5;
        setLastEngagementAt(Date.now());
        setTwelveHourReminderSent(false);
        setPoints((p) => Math.max(0, p - totalDeducted));
        triggerPointsPopup(-totalDeducted);
        setInactivityDeductionPrompt({
          id: `deduct-${Date.now()}`,
          lostPoints: totalDeducted,
          message: `It's been 24 hours since your last connection (-${totalDeducted} pts). Say Hellow to someone nearby today to bounce back with +50 pts!`
        });
      } else if (
        elapsedMs >= twelveHoursMs &&
        !twelveHourReminderSent &&
        notificationsEnabled
      ) {
        setTwelveHourReminderSent(true);
        triggerPhonePushNotification(
          'Connect today for more points & rewards ✨',
          "Don't forget to connect today—you don't want to lose out on 5 points!",
          'HELLOW • 12h Check-In'
        );
      }
    };

    const interval = setInterval(checkEngagementWindow, 15000);
    return () => clearInterval(interval);
  }, [lastEngagementAt, twelveHourReminderSent, notificationsEnabled]);

  const handleSelectMapRewardDrop = (drop) => {
    if (!drop || drop.claimed) return;
    if (drop.distanceFt > 5) {
      triggerToast(
        `Mystery Gift is ${drop.distanceLabel} — move within 5 ft to open!`
      );
      return;
    }
    setGiftBoxOpened(false);
    setActiveGiftDrop(drop);
  };

  const handleOpenMysteryGiftBox = () => {
    if (!activeGiftDrop || giftBoxOpened) return;
    setGiftBoxOpened(true);

    const prize = activeGiftDrop.reward;
    setMapRewardDrops((prev) =>
      prev.map((d) =>
        d.id === activeGiftDrop.id ? { ...d, claimed: true } : d
      )
    );

    if (prize.type === 'points' && prize.pointsValue > 0) {
      setPoints((p) => p + prize.pointsValue);
      triggerPointsPopup(prize.pointsValue);
    }

    triggerConnectionCelebration();
    triggerToast(`Unlocked ${prize.title}!`);
  };

  const handleSpawnNextCalculatedDrops = () => {
    const nextSeed = mapRewardSeed + 1;
    setMapRewardSeed(nextSeed);
    setMapRewardDrops(generateRandomMapRewardDrops(nextSeed));
    triggerToast('Scanned nearby radius — new mystery drop appeared within 5 ft!');
  };

  const triggerPointsPopup = (amount = 5) => {
    const id = `pts-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setPointsPopups((prev) => [...prev, { id, amount }]);
    setTimeout(() => {
      setPointsPopups((prev) => prev.filter((item) => item.id !== id));
    }, 1550);
  };

  const handleLaunchSharedScreen = (payload) => {
    const activeConversationPeers = visiblePeers.filter(
      (p) => waveStates[p.id] === 'confirmed'
    );
    const targetPeers =
      activeConversationPeers.length > 0
        ? activeConversationPeers
        : visiblePeers.slice(0, 1);

    const initialAcceptances = {};
    targetPeers.forEach((p, idx) => {
      initialAcceptances[p.id] = idx === 0 ? 'accepted' : 'pending';
    });

    setShowShareScreenPickerModal(false);
    setSelectedPeer(null);
    setIsSharedScreenLandscape(false);
    setActiveSharedScreen({
      id: `share-${Date.now()}`,
      hostName: displayName,
      isPlaying: true,
      minimized: false,
      progressPct: 18,
      acceptedBy: initialAcceptances,
      ...payload
    });
    triggerToast(
      `Live Party Share started with ${targetPeers.map((p) => p.name).join(', ')}!`
    );

    // Simulate remaining connected friends accepting the pop-up on their phone
    targetPeers.forEach((p, idx) => {
      if (idx > 0) {
        setTimeout(() => {
          setActiveSharedScreen((prev) =>
            prev
              ? {
                  ...prev,
                  acceptedBy: { ...prev.acceptedBy, [p.id]: 'accepted' }
                }
              : prev
          );
          triggerToast(`${p.name} accepted your Party Share!`);
        }, 1200 * idx);
      }
    });
  };

  const handleShareScreenFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const isVideoFile = file.type.startsWith('video/');
    const isImageFile = file.type.startsWith('image/');
    const isPdfOrDoc =
      file.type === 'application/pdf' ||
      (!isVideoFile && !isImageFile);
    const driveUrl = URL.createObjectURL(file);
    const cleanTitle = file.name.replace(/\.[^/.]+$/, '');
    const extBadge = (file.name.split('.').pop() || 'FILE').toUpperCase();

    const newDriveAsset = {
      id: `drive-${Date.now()}`,
      kind: isVideoFile ? 'movie' : isImageFile ? 'photo' : 'link',
      badge: isVideoFile
        ? `Uploaded ${extBadge}`
        : isImageFile
        ? `Uploaded ${extBadge}`
        : `Uploaded ${extBadge} File`,
      title: cleanTitle,
      subtitle: file.name,
      ...(isVideoFile
        ? { videoUrl: driveUrl }
        : isImageFile
        ? { mediaUrl: driveUrl }
        : { linkUrl: driveUrl, isLinkExpanded: true }),
      poster:
        'https://images.unsplash.com/photo-1598488035139-bdbb2231ce04?auto=format&fit=crop&w=900&q=80'
    };

    setUploadedMediaDrive((prev) => [newDriveAsset, ...prev]);
    e.target.value = '';
    handleLaunchSharedScreen(newDriveAsset);
  };

  useEffect(() => {
    if (!activeSharedScreen || !activeSharedScreen.isPlaying) return;
    const interval = setInterval(() => {
      setActiveSharedScreen((prev) => {
        if (!prev || !prev.isPlaying) return prev;
        const nextPct = prev.progressPct >= 100 ? 0 : prev.progressPct + 2;
        return { ...prev, progressPct: nextPct };
      });
    }, 900);
    return () => clearInterval(interval);
  }, [activeSharedScreen?.id, activeSharedScreen?.isPlaying]);

  const getThemeCelebrationPalette = (themeId = appTheme) => {
    if (themeId === 'forest-mint') {
      return ['#95D5B2', '#8BBB92', '#2D6A4F', '#52B788', '#FFFFFF', '#B7E4C7'];
    }
    if (themeId === 'silver-azure') {
      return ['#0088CC', '#5CC4F8', '#ECECEC', '#9A9A9A', '#FFFFFF', '#33A3DB'];
    }
    // Default: obsidian violet ('violet-crimson')
    return ['#6366FF', '#EF1E5A', '#FFFFFF', '#8E90B8', '#A5A6FF', '#FF477E'];
  };

  const prepareConnectionAudio = async () => {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return null;

    const audio = connectionAudioRef.current ??= {
      context: new AudioContext(),
      buffer: null,
      source: null
    };
    const ready = audio.context.state === 'running' ? undefined : audio.context.resume();
    audio.buffer ??= fetch(connectionConfirmationSound)
      .then((response) => {
        if (!response.ok) throw new Error('Could not load the connection sound');
        return response.arrayBuffer();
      })
      .then((bytes) => audio.context.decodeAudioData(bytes))
      .catch((error) => {
        audio.buffer = null;
        throw error;
      });

    const [buffer] = await Promise.all([audio.buffer, ready]);
    return { audio, buffer };
  };

  const playConnectionConfirmation = async () => {
    try {
      const prepared = await prepareConnectionAudio();
      if (!prepared || prepared.audio !== connectionAudioRef.current) return;

      const { audio, buffer } = prepared;
      const source = audio.context.createBufferSource();
      source.buffer = buffer;
      source.connect(audio.context.destination);
      audio.source?.stop();
      audio.source = source;
      source.onended = () => {
        source.disconnect();
        if (audio.source === source) audio.source = null;
      };
      source.start();
    } catch {
      // A blocked or unavailable sound should never interrupt a connection.
    }
  };

  const playBirthdayPartyHornSound = () => {
    try {
      const AudioCtx =
        typeof window !== 'undefined' &&
        (window.AudioContext || window.webkitAudioContext);
      if (!AudioCtx) return;

      const ctx = new AudioCtx();
      if (ctx.state === 'suspended') {
        ctx.resume();
      }

      const now = ctx.currentTime;

      // 1. Confetti Popper Snap / Burst
      const popBufferSize = Math.floor(ctx.sampleRate * 0.08);
      const popBuffer = ctx.createBuffer(1, popBufferSize, ctx.sampleRate);
      const popData = popBuffer.getChannelData(0);
      for (let i = 0; i < popBufferSize; i++) {
        popData[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * 0.018));
      }
      const popSource = ctx.createBufferSource();
      popSource.buffer = popBuffer;
      const popFilter = ctx.createBiquadFilter();
      popFilter.type = 'bandpass';
      popFilter.frequency.setValueAtTime(1150, now);
      const popGain = ctx.createGain();
      popGain.gain.setValueAtTime(0.32, now);
      popGain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
      popSource.connect(popFilter);
      popFilter.connect(popGain);
      popGain.connect(ctx.destination);
      popSource.start(now);

      // 2. Classic Unfurling Birthday Party Horn (Dual Brass-Reed Sawtooths + Pitch Swoop)
      const hornDuration = 0.78;
      const reedOsc1 = ctx.createOscillator();
      const reedOsc2 = ctx.createOscillator();
      const vibratoOsc = ctx.createOscillator();
      const vibratoGain = ctx.createGain();
      const hornFilter = ctx.createBiquadFilter();
      const hornGain = ctx.createGain();

      reedOsc1.type = 'sawtooth';
      reedOsc2.type = 'square';

      // Cheerful party horn pitch envelope: playful scoop up -> celebratory hold -> flick up at end
      reedOsc1.frequency.setValueAtTime(310, now + 0.03);
      reedOsc1.frequency.exponentialRampToValueAtTime(523.25, now + 0.14); // C5
      reedOsc1.frequency.setValueAtTime(523.25, now + 0.56);
      reedOsc1.frequency.exponentialRampToValueAtTime(659.25, now + hornDuration); // E5 flick

      reedOsc2.frequency.setValueAtTime(313, now + 0.03);
      reedOsc2.frequency.exponentialRampToValueAtTime(526.5, now + 0.14);
      reedOsc2.frequency.setValueAtTime(526.5, now + 0.56);
      reedOsc2.frequency.exponentialRampToValueAtTime(663.0, now + hornDuration);

      // Reed flutter / buzz modulation
      vibratoOsc.type = 'sine';
      vibratoOsc.frequency.setValueAtTime(34, now + 0.03);
      vibratoGain.gain.setValueAtTime(14, now + 0.03);
      vibratoOsc.connect(vibratoGain);
      vibratoGain.connect(reedOsc1.frequency);
      vibratoGain.connect(reedOsc2.frequency);

      // Resonant horn bell filter
      hornFilter.type = 'bandpass';
      hornFilter.frequency.setValueAtTime(980, now + 0.03);
      hornFilter.frequency.exponentialRampToValueAtTime(1650, now + 0.18);
      hornFilter.Q.setValueAtTime(2.6, now + 0.03);

      // Crisp attack and natural release
      hornGain.gain.setValueAtTime(0.0001, now);
      hornGain.gain.linearRampToValueAtTime(0.24, now + 0.07);
      hornGain.gain.setValueAtTime(0.21, now + 0.58);
      hornGain.gain.exponentialRampToValueAtTime(0.0001, now + hornDuration + 0.05);

      reedOsc1.connect(hornFilter);
      reedOsc2.connect(hornFilter);
      hornFilter.connect(hornGain);
      hornGain.connect(ctx.destination);

      reedOsc1.start(now + 0.03);
      reedOsc2.start(now + 0.03);
      vibratoOsc.start(now + 0.03);

      reedOsc1.stop(now + hornDuration + 0.06);
      reedOsc2.stop(now + hornDuration + 0.06);
      vibratoOsc.stop(now + hornDuration + 0.06);

      setTimeout(() => {
        ctx.close().catch(() => {});
      }, 1100);
    } catch {
      // Ignore if audio playback is restricted before user gesture
    }
  };

  const triggerConnectionCelebration = (
    overrideStyle,
    overrideTheme,
    connectedPeerName = null
  ) => {
    const styleToUse = overrideStyle || celebrationStyle || 'confetti';
    if (styleToUse === 'confetti') {
      if (connectedPeerName) {
        void playConnectionConfirmation();
      } else {
        playBirthdayPartyHornSound();
      }
    }
    const activeThemeToUse = overrideTheme || appTheme || 'violet-crimson';
    const palette = getThemeCelebrationPalette(activeThemeToUse);

    const particles = Array.from({ length: 32 }).map(
      (_, idx) => {
        const color = palette[idx % palette.length];
        const leftPct = 6 + ((idx * 29 + (idx % 3) * 11) % 88);
        const delaySec = Number(((idx % 8) * 0.08).toFixed(2));
        const durationSec = Number((1.75 + (idx % 6) * 0.18).toFixed(2));
        const driftPx = ((idx % 2 === 0 ? 1 : -1) * (14 + (idx % 5) * 9));
        const rotateDeg = (idx % 2 === 0 ? 1 : -1) * (180 + (idx % 4) * 90);
        const burstPeakPct = 48 + (idx % 4) * 11;
        return {
          id: `cel-${idx}-${Date.now()}`,
          color,
          leftPct,
          delaySec,
          durationSec,
          driftPx,
          rotateDeg,
          burstPeakPct,
          shape: idx % 3 === 0 ? 'circle' : idx % 3 === 1 ? 'ribbon' : 'diamond'
        };
      }
    );

    const burstId = `burst-${Date.now()}`;
    setActiveCelebration({
      id: burstId,
      style: styleToUse,
      theme: activeThemeToUse,
      peerName: connectedPeerName,
      particles
    });
    setTimeout(() => {
      setActiveCelebration((prev) => (prev?.id === burstId ? null : prev));
    }, 3200);
  };

  useEffect(() => {
    const timer = setInterval(() => {
      const activeIds = Object.keys(waveStates).filter(
        (id) => waveStates[id] === 'confirmed'
      );
      if (activeIds.length === 0) return;

      let earnedThisTick = 0;

      if (conversationSession.mode === 'group' && activeIds.length > 1) {
        setConversationSession((prev) => {
          const updatedShared = (prev.sharedSeconds || 0) + 1;
          if (updatedShared > 0 && updatedShared % 60 === 0) {
            earnedThisTick = 5;
          }
          return { ...prev, sharedSeconds: updatedShared };
        });
        setConversationSeconds((prev) => {
          const next = { ...prev };
          activeIds.forEach((id) => {
            next[id] = (prev[id] || 0) + 1;
          });
          return next;
        });
      } else {
        const primaryId = activeIds[0];
        setConversationSeconds((prev) => {
          const updatedSec = (prev[primaryId] || 0) + 1;
          if (updatedSec > 0 && updatedSec % 60 === 0) {
            earnedThisTick = 5;
          }
          return { ...prev, [primaryId]: updatedSec };
        });
      }

      if (earnedThisTick > 0) {
        setPoints((p) => p + earnedThisTick);
        triggerPointsPopup(earnedThisTick);
      }
    }, 1000);

    return () => clearInterval(timer);
  }, [waveStates, conversationSession.mode]);

  const [activeMediaLightbox, setActiveMediaLightbox] = useState(null);

  const [username] = useState('NIHTE');
  const [displayName, setDisplayName] = useState('Jordan');
  const [profession, setProfession] = useState('Film Producer & Director');
  const [contactPhone, setContactPhone] = useState('(617) 555-0194');
  const [contactWorkEmail, setContactWorkEmail] = useState('jordan@nihtestudio.com');
  const [contactAddress, setContactAddress] = useState('11 Salem St, Medford, MA 02155');
  const [userConnectionsCount, setUserConnectionsCount] = useState(142);
  const [showEditProfileModal, setShowEditProfileModal] = useState(false);
  const [draftDisplayName, setDraftDisplayName] = useState('Jordan');
  const [draftProfession, setDraftProfession] = useState('Film Producer & Director');
  const [draftContactPhone, setDraftContactPhone] = useState('(617) 555-0194');
  const [draftContactWorkEmail, setDraftContactWorkEmail] = useState('jordan@nihtestudio.com');
  const [draftContactAddress, setDraftContactAddress] = useState('11 Salem St, Medford, MA 02155');
  const [showAddIcebreakerModal, setShowAddIcebreakerModal] = useState(false);
  const [showShareContactModal, setShowShareContactModal] = useState(false);

  const [profilePhoto, setProfilePhoto] = useState(
    'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?auto=format&fit=crop&w=900&q=85'
  );
  const [photoCrop, setPhotoCrop] = useState({ zoom: 1.05, x: 50, y: 18 });
  const [photoFaceCheck, setPhotoFaceCheck] = useState({
    status: 'solo',
    message: 'Solo face detected — easy for people nearby to recognize you.'
  });
  const [showCropModal, setShowCropModal] = useState(false);
  const [cropTarget, setCropTarget] = useState('profile');
  const [customImageCrop, setCustomImageCrop] = useState({ zoom: 1.0, x: 50, y: 50 });
  const [draftCrop, setDraftCrop] = useState({ zoom: 1.05, x: 50, y: 18 });
  const [isDraggingCrop, setIsDraggingCrop] = useState(false);
  const [cropDragStart, setCropDragStart] = useState({ x: 0, y: 0 });
  const photoInputRef = useRef(null);

  const [platforms, setPlatforms] = useState(SOCIAL_PLATFORMS);
  const [platformPrompt, setPlatformPrompt] = useState(null);
  const [platformHandleInput, setPlatformHandleInput] = useState('');
  const [platformPasswordInput, setPlatformPasswordInput] = useState('');
  const [customIcebreakerTitle, setCustomIcebreakerTitle] = useState('');
  const [customMilestone, setCustomMilestone] = useState('');
  const [customMediaType, setCustomMediaType] = useState('none');
  const [customImagePreview, setCustomImagePreview] = useState('');
  const [customVideoUrl, setCustomVideoUrl] = useState('');
  const [isAiAggregating, setIsAiAggregating] = useState(false);
  const customMediaInputRef = useRef(null);
  const [socialPoolCursor, setSocialPoolCursor] = useState(0);
  const [isGenerating, setIsGenerating] = useState(false);
  const [myCards, setMyCards] = useState([
    {
      id: 'c1',
      source: 'Instagram + Pinterest',
      title: 'Minimalist Glass UI & Product Craft',
      prompt: 'Ask me about: Designing calm, tactile interfaces that bring people together IRL.',
      active: true,
      isCustom: false,
      media: {
        type: 'image',
        url: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=900&q=80',
        caption: 'Latest refractive glass exploration from my studio board.',
        timestamp: 'Synced from Pinterest'
      }
    },
    {
      id: 'c2',
      source: 'Substack',
      title: 'Neighborhood Coffee & Film Walks',
      prompt: 'Always down to swap book recommendations or discover a great espresso spot.',
      active: true,
      isCustom: false,
      media: {
        type: 'image',
        url: 'https://images.unsplash.com/photo-1509042239860-f550ce710b93?auto=format&fit=crop&w=900&q=80',
        caption: 'Sunday morning espresso & notebook notes.',
        timestamp: 'Synced from Instagram'
      }
    },
    {
      id: 'c3',
      source: 'X / Twitter',
      title: 'Ambient Synth & Film Score Notes',
      prompt: 'Ask me about: Layering analog tape loops with modern spatial sound design.',
      active: true,
      isCustom: false,
      media: {
        type: 'image',
        url: 'https://images.unsplash.com/photo-1598488035139-bdbb2231ce04?auto=format&fit=crop&w=900&q=80',
        caption: 'Late-night studio patch exploration for an upcoming short.',
        timestamp: 'Synced from X / Twitter'
      }
    }
  ]);

  const [points, setPoints] = useState(340);
  const [rewardFilter, setRewardFilter] = useState('All');
  const [redeemedIds, setRedeemedIds] = useState([]);
  const [activeRedemption, setActiveRedemption] = useState(null);
  const [dismissedAdIds, setDismissedAdIds] = useState([]);
  const [reportingAdId, setReportingAdId] = useState(null);
  const [adReportReason, setAdReportReason] = useState('');
  const [adReportCustomText, setAdReportCustomText] = useState('');
  const [meltingAdIds, setMeltingAdIds] = useState([]);
  const [selectedInterestCategories, setSelectedInterestCategories] = useState([
    'Arts & Cinema',
    'Coffee & Culinary',
    'Live Music'
  ]);
  const [showInterestsPicker, setShowInterestsPicker] = useState(false);
  const [selectedEventCard, setSelectedEventCard] = useState(null);
  const [rsvpedEventIds, setRsvpedEventIds] = useState([]);
  const [eventsList, setEventsList] = useState(() =>
    LOCAL_EVENTS_FEED.map((ev) => ({
      ...ev,
      host: ev.publisher,
      description: `Hosted by ${ev.publisher}. ${ev.matchReason}. Join fellow HELLOW members in Massachusetts for real-world conversation and shared interests.`,
      cost: 'Free',
      isHellowEvent: false,
      attendees: ['Elena', 'Marcus', 'Sora']
    }))
  );
  const [showCreateEventModal, setShowCreateEventModal] = useState(false);
  const [newEventForm, setNewEventForm] = useState({
    title: '',
    host: 'Jordan',
    category: 'Arts & Cinema',
    description: '',
    where: '11 Salem St, Medford, MA',
    when: 'Fri • 7:00 PM',
    cost: 'Free'
  });
  const [toastMessage, setToastMessage] = useState(null);

  const toggleInterestCategory = (catId) => {
    setSelectedInterestCategories((prev) =>
      prev.includes(catId)
        ? prev.length > 1
          ? prev.filter((c) => c !== catId)
          : prev
        : [...prev, catId]
    );
  };

  const closeAllOverlays = () => {
    setSelectedPeer(null);
    setActiveRedemption(null);
    setShowShareContactModal(false);
    setSelectedEventCard(null);
    setShowCreateEventModal(false);
    setActiveMediaLightbox(null);
    setShowEditProfileModal(false);
    setShowCropModal(false);
    setShowAddIcebreakerModal(false);
    setShowAddConversationModal(false);
    setShowQuickConnectSheet(false);
    setPlatformPrompt(null);
    setPendingConnectPeer(null);
    setShowShareScreenPickerModal(false);
    setActiveSharedScreen((prev) => (prev ? { ...prev, minimized: true } : null));
    setIsSharedScreenLandscape(false);
  };

  const triggerToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 3400);
  };

  const visiblePeers = [...peers].sort((a, b) => a.distanceFt - b.distanceFt);

  // Interleave sponsored ads into the Cards carousel every 2 profiles for natural monetization
  const activeCardAds = REWARD_SPONSORED_ADS.filter(
    (ad) => !dismissedAdIds.includes(ad.id)
  );
  const carouselSlides = [];
  visiblePeers.forEach((peer, idx) => {
    carouselSlides.push({ kind: 'peer', id: peer.id, peer });
    if ((idx + 1) % 2 === 0 && activeCardAds.length > 0) {
      const adItem = activeCardAds[Math.floor(idx / 2) % activeCardAds.length];
      carouselSlides.push({
        kind: 'ad',
        id: `carousel-${adItem.id}-${idx}`,
        ad: adItem
      });
    }
  });

  const normalizedQuickQuery = quickConnectQuery.trim().toLowerCase().replace(/^@/, '');
  const quickConnectPeers = normalizedQuickQuery
    ? visiblePeers
        .filter(
          (p) =>
            p.name.toLowerCase().includes(normalizedQuickQuery) ||
            p.username.toLowerCase().includes(normalizedQuickQuery)
        )
        .sort((a, b) => {
          const aStarts =
            a.name.toLowerCase().startsWith(normalizedQuickQuery) ||
            a.username.toLowerCase().startsWith(normalizedQuickQuery)
              ? 0
              : 1;
          const bStarts =
            b.name.toLowerCase().startsWith(normalizedQuickQuery) ||
            b.username.toLowerCase().startsWith(normalizedQuickQuery)
              ? 0
              : 1;
          return aStarts - bStarts || a.distanceFt - b.distanceFt;
        })
    : visiblePeers;

  const focusedMapPeer =
    visiblePeers.find((p) => p.id === focusedMapPeerId) || visiblePeers[0] || null;

  const clampZoom = (val) => Math.min(2.1, Math.max(0.68, Number(val.toFixed(2))));

  const adjustMapZoom = (delta) => {
    setMapZoom((prev) => {
      const next = clampZoom(prev + delta);
      if (next <= 0.85) setMapPan({ x: 0, y: 0 });
      return next;
    });
  };

  const handleMapWheel = (e) => {
    e.preventDefault();
    const delta = e.deltaY < 0 ? 0.14 : -0.14;
    adjustMapZoom(delta);
  };

  const getTouchDistance = (touches) => {
    const dx = touches[0].clientX - touches[1].clientX;
    const dy = touches[0].clientY - touches[1].clientY;
    return Math.hypot(dx, dy);
  };

  const handleMapTouchStart = (e) => {
    if (e.touches.length === 2) {
      pinchStartDistRef.current = getTouchDistance(e.touches);
      pinchStartZoomRef.current = mapZoom;
      setIsPanningMap(false);
    } else if (e.touches.length === 1) {
      setIsPanningMap(true);
      panStartRef.current = {
        x: e.touches[0].clientX - mapPan.x,
        y: e.touches[0].clientY - mapPan.y
      };
    }
  };

  const handleMapTouchMove = (e) => {
    if (e.touches.length === 2 && pinchStartDistRef.current) {
      const currentDist = getTouchDistance(e.touches);
      const scaleFactor = currentDist / pinchStartDistRef.current;
      setMapZoom(clampZoom(pinchStartZoomRef.current * scaleFactor));
    } else if (e.touches.length === 1 && isPanningMap) {
      const nextX = Math.max(-95, Math.min(95, e.touches[0].clientX - panStartRef.current.x));
      const nextY = Math.max(-75, Math.min(75, e.touches[0].clientY - panStartRef.current.y));
      setMapPan({ x: nextX, y: nextY });
    }
  };

  const handleMapTouchEnd = () => {
    pinchStartDistRef.current = null;
    setIsPanningMap(false);
  };

  const handleMapMouseDown = (e) => {
    if (e.button !== 0) return;
    setIsPanningMap(true);
    panStartRef.current = {
      x: e.clientX - mapPan.x,
      y: e.clientY - mapPan.y
    };
  };

  const handleMapMouseMove = (e) => {
    if (!isPanningMap) return;
    const nextX = Math.max(-95, Math.min(95, e.clientX - panStartRef.current.x));
    const nextY = Math.max(-75, Math.min(75, e.clientY - panStartRef.current.y));
    setMapPan({ x: nextX, y: nextY });
  };

  const handleMapMouseUp = () => {
    setIsPanningMap(false);
  };

  const stepCarousel = (dir) => {
    if (!carouselSlides.length) return;
    setCarouselIndex((prev) => (prev + dir + carouselSlides.length) % carouselSlides.length);
  };

  const handleCarouselTouchStart = (e) => {
    setCarouselTouchStartX(e.touches[0].clientX);
  };

  const handleCarouselTouchEnd = (e) => {
    if (carouselTouchStartX === null) return;
    const diff = e.changedTouches[0].clientX - carouselTouchStartX;
    if (Math.abs(diff) > 36) {
      stepCarousel(diff < 0 ? 1 : -1);
    }
    setCarouselTouchStartX(null);
  };

  const handlePersonaScroll = (e) => {
    const scrollTop = e.currentTarget.scrollTop;
    setPersonaHeaderVisible(scrollTop < 210);
  };

  const handleSendWave = (peer) => {
    if (celebrationStyle === 'confetti') {
      // Unlock audio during the button tap for a later NFC or motion confirmation.
      void prepareConnectionAudio().catch(() => {});
    }
    setWaveStates((prev) => ({ ...prev, [peer.id]: 'waved' }));
    triggerToast(`Wave sent to ${peer.name}! Tap the tops of your iPhones together or tap Accept.`);
  };

  const handlePhoneTapHandshake = (peer) => {
    if (!peer || isSimulatingPhoneTap) return;
    setIsSimulatingPhoneTap(true);
    setTapHandshakePeer(peer);

    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate([35, 45, 70]);
    }

    setTimeout(() => {
      setIsSimulatingPhoneTap(false);
      setTapHandshakePeer(null);
      handleConfirmHello(peer);
    }, 1150);
  };

  // Real Hardware Proximity / NFC / Top-of-Phone Contact Listener for Waved Peers
  useEffect(() => {
    const wavedPeerId = Object.keys(waveStates).find(
      (id) => waveStates[id] === 'waved'
    );
    if (!wavedPeerId) return;
    const targetPeer = peers.find((p) => p.id === wavedPeerId);
    if (!targetPeer) return;

    let nfcAbortController = null;

    // 1. Web NFC Reader (Triggers when two phones touch tops in supported mobile browsers)
    if (typeof window !== 'undefined' && 'NDEFReader' in window) {
      try {
        nfcAbortController = new AbortController();
        const ndef = new window.NDEFReader();
        ndef
          .scan({ signal: nfcAbortController.signal })
          .then(() => {
            ndef.onreading = () => {
              handlePhoneTapHandshake(targetPeer);
            };
          })
          .catch(() => {
            // NFC permission not granted or unsupported on current device
          });
      } catch {
        // Ignore if sandboxed
      }
    }

    // 2. Physical Proximity / Gentle Top-Edge Bump Sensor (DeviceMotion)
    const handleDeviceMotion = (event) => {
      const acc = event.acceleration || event.accelerationIncludingGravity;
      if (!acc) return;
      const magnitude = Math.hypot(acc.x || 0, acc.y || 0, acc.z || 0);
      // Detect intentional gentle phone-to-phone tap impulse when waved peer is ready
      if (event.acceleration && magnitude > 14 && magnitude < 32) {
        handlePhoneTapHandshake(targetPeer);
      }
    };

    if (typeof window !== 'undefined') {
      window.addEventListener('devicemotion', handleDeviceMotion);
    }

    return () => {
      if (nfcAbortController) {
        try {
          nfcAbortController.abort();
        } catch {
          // Ignore abort cleanup
        }
      }
      if (typeof window !== 'undefined') {
        window.removeEventListener('devicemotion', handleDeviceMotion);
      }
    };
  }, [waveStates, peers]);

  const startSingleConversationWithPeer = (peer, initiatorName = displayName) => {
    setLastEngagementAt(Date.now());
    setTwelveHourReminderSent(false);
    setWaveStates((prev) => {
      const next = { ...prev };
      Object.keys(next).forEach((id) => {
        if (next[id] === 'confirmed') next[id] = 'completed';
      });
      next[peer.id] = 'confirmed';
      return next;
    });
    setConversationSeconds((prev) => ({ ...prev, [peer.id]: 0 }));
    setConversationSession({
      mode: 'single',
      initiatorName,
      sharedSeconds: 0
    });
    setPoints((p) => p + 50);
    setUserConnectionsCount((c) => c + 1);
    triggerConnectionCelebration(null, null, peer.name);
    const celebrationLabelMap = {
      confetti: 'Confetti',
      sparkles: 'Sparkles',
      hearts: 'Hearts'
    };
    triggerToast(
      `Connected with ${peer.name}! +50 pts • ${
        celebrationLabelMap[celebrationStyle] || 'Confetti'
      } synced on both screens.`
    );
  };

  const addPeerToGroupConversation = (peer) => {
    setLastEngagementAt(Date.now());
    setTwelveHourReminderSent(false);
    const groupOwner = conversationSession.initiatorName || displayName;
    setWaveStates((prev) => ({ ...prev, [peer.id]: 'confirmed' }));
    setConversationSeconds((prev) => ({ ...prev, [peer.id]: 0 }));
    setConversationSession((prev) => ({
      mode: 'group',
      initiatorName: prev.initiatorName || displayName,
      sharedSeconds: prev.sharedSeconds || 0
    }));
    setPoints((p) => p + 50);
    setUserConnectionsCount((c) => c + 1);
    setActiveSharedScreen((prev) =>
      prev
        ? {
            ...prev,
            acceptedBy: { ...(prev.acceptedBy || {}), [peer.id]: 'accepted' }
          }
        : prev
    );
    triggerConnectionCelebration(null, null, peer.name);
    const celebrationLabelMap = {
      confetti: 'Confetti',
      sparkles: 'Sparkles',
      hearts: 'Hearts'
    };
    triggerToast(
      `${peer.name} joined ${groupOwner}’s Group! ${
        celebrationLabelMap[celebrationStyle] || 'Confetti'
      } synced on both screens.`
    );
  };

  const handleConfirmHello = (peer) => {
    if (waveStates[peer.id] === 'confirmed') return;
    const activeIds = Object.keys(waveStates).filter(
      (id) => waveStates[id] === 'confirmed'
    );
    if (activeIds.length > 0) {
      setPendingConnectPeer(peer);
      return;
    }
    startSingleConversationWithPeer(peer, displayName);
  };

  const handleCompleteConversation = (peer) => {
    const remainingIds = Object.keys(waveStates).filter(
      (id) => waveStates[id] === 'confirmed' && id !== peer.id
    );
    const elapsedSec =
      conversationSession.mode === 'group'
        ? conversationSession.sharedSeconds
        : conversationSeconds[peer.id] || 0;
    const mins = Math.floor(elapsedSec / 60);
    const secs = elapsedSec % 60;
    const formattedDuration = mins > 0 ? `${mins}m ${secs}s` : `${secs}s`;

    setWaveStates((prev) => ({ ...prev, [peer.id]: 'completed' }));

    setActiveSharedScreen((prev) => {
      if (!prev || !prev.acceptedBy) return prev;
      const nextAccepted = { ...prev.acceptedBy };
      delete nextAccepted[peer.id];
      if (Object.keys(nextAccepted).length === 0) {
        setIsSharedScreenLandscape(false);
        return null;
      }
      return { ...prev, acceptedBy: nextAccepted };
    });

    if (remainingIds.length <= 1) {
      setConversationSession((prev) => ({
        ...prev,
        mode: 'single',
        sharedSeconds: remainingIds.length === 1 ? prev.sharedSeconds : 0
      }));
    }

    triggerToast(`Removed ${peer.name} from live share & ended chat (${formattedDuration})!`);
  };

  const handleEndGroupConversation = () => {
    const mins = Math.floor(conversationSession.sharedSeconds / 60);
    const secs = conversationSession.sharedSeconds % 60;
    const formattedDuration = mins > 0 ? `${mins}m ${secs}s` : `${secs}s`;
    const groupOwner = conversationSession.initiatorName || displayName;

    setWaveStates((prev) => {
      const next = { ...prev };
      Object.keys(next).forEach((id) => {
        if (next[id] === 'confirmed') next[id] = 'completed';
      });
      return next;
    });
    setConversationSession({
      mode: 'single',
      initiatorName: displayName,
      sharedSeconds: 0
    });
    setShowShareScreenPickerModal(false);
    setActiveSharedScreen(null);
    setIsSharedScreenLandscape(false);
    setShareScreenManagePeer(null);
    triggerToast(`${groupOwner}’s Group conversation & Party Share ended (${formattedDuration})!`);
  };

  const handleStopSharedScreenEverywhere = (customToastMsg) => {
    setActiveSharedScreen(null);
    setIsSharedScreenLandscape(false);
    setShareScreenManagePeer(null);
    setShowShareScreenPickerModal(false);
    setShareScreenCustomUrl('');
    setUploadedMediaDrive([]);
    triggerToast(customToastMsg || 'Live Party Share ended for everyone.');
  };

  const handleSynthesizeIcebreakers = () => {
    setIsGenerating(true);
    setTimeout(() => {
      let attachedMedia = null;
      if (customMediaType === 'image' && customImagePreview) {
        attachedMedia = {
          type: 'image',
          url: customImagePreview,
          crop: { ...customImageCrop },
          caption: customMilestone.trim() || 'Custom Persona visual highlight.',
          timestamp: 'Added just now'
        };
      } else if (customMediaType === 'video' && customVideoUrl.trim()) {
        const parsedVideo = parseVideoAttachment(customVideoUrl);
        if (parsedVideo) {
          attachedMedia = {
            ...parsedVideo,
            caption: customMilestone.trim() || 'Custom Persona video clip.',
            timestamp: 'Added just now'
          };
        }
      }

      const newCard = {
        id: `c-${Date.now()}`,
        source: 'Custom Icebreaker',
        title: customIcebreakerTitle.trim() || 'Personal Prompt',
        prompt: customMilestone.trim()
          ? customMilestone.trim()
          : 'Exploring creative tech, independent cinema, and great coffee.',
        active: true,
        isCustom: true,
        ...(attachedMedia ? { media: attachedMedia } : {})
      };

      setMyCards((prev) => [newCard, ...prev]);
      setIsGenerating(false);
      setShowAddIcebreakerModal(false);
      setCustomIcebreakerTitle('');
      setCustomMilestone('');
      setCustomMediaType('none');
      setCustomImagePreview('');
      setCustomImageCrop({ zoom: 1.0, x: 50, y: 50 });
      setCustomVideoUrl('');
      triggerToast('Custom red-glass Icebreaker card added to your Persona!');
    }, 300);
  };

  const handleGenerateAiSocialIcebreaker = () => {
    const connectedList = platforms.filter((p) => p.connected);
    if (connectedList.length === 0) {
      setShowAddIcebreakerModal(false);
      openEditProfile();
      triggerToast('Link at least one social platform so AI can build icebreakers for you!');
      return;
    }

    setIsAiAggregating(true);
    setTimeout(() => {
      const nextCursor = socialPoolCursor + 3;
      const freshThreeAiCards = [0, 1, 2].map((offset) => {
        const poolIdx = (socialPoolCursor + offset) % SOCIAL_ICEBREAKER_POOL.length;
        const candidate = SOCIAL_ICEBREAKER_POOL[poolIdx];
        const chosenPlatform =
          connectedList[(socialPoolCursor + offset) % connectedList.length];

        return {
          id: `ai-social-${Date.now()}-${offset}`,
          source: `${chosenPlatform.name} • AI Sync`,
          title: candidate.title,
          prompt: candidate.prompt,
          active: true,
          isCustom: false,
          media: {
            ...candidate.media,
            timestamp: `Aggregated from ${chosenPlatform.name}`
          }
        };
      });

      setSocialPoolCursor(nextCursor);
      setMyCards((prev) => {
        const preservedCustomCards = prev.filter((c) => c.isCustom);
        return [...preservedCustomCards, ...freshThreeAiCards];
      });
      setIsAiAggregating(false);
      setShowAddIcebreakerModal(false);
      triggerToast('Refreshed your 3 AI-synced icebreakers from your linked feeds!');
    }, 450);
  };

  const handleCustomImageUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setCustomImagePreview(reader.result);
        setCustomImageCrop({ zoom: 1.0, x: 50, y: 50 });
        setCustomMediaType('image');
      }
    };
    reader.readAsDataURL(file);
  };

  const handleRemoveIcebreakerCard = (targetCard) => {
    if (targetCard.isCustom) {
      setMyCards((prev) => prev.filter((c) => c.id !== targetCard.id));
      triggerToast('Custom icebreaker card removed.');
      return;
    }

    const connectedNames = platforms.filter((p) => p.connected).map((p) => p.name);
    const candidate = SOCIAL_ICEBREAKER_POOL[socialPoolCursor % SOCIAL_ICEBREAKER_POOL.length];
    const nextCursor = socialPoolCursor + 1;
    setSocialPoolCursor(nextCursor);

    const activeSource =
      connectedNames.length > 0
        ? connectedNames[nextCursor % connectedNames.length]
        : candidate.source;

    const refreshedCard = {
      id: `social-${Date.now()}`,
      source: activeSource,
      title: candidate.title,
      prompt: candidate.prompt,
      active: true,
      isCustom: false,
      media: {
        ...candidate.media,
        timestamp: `Synced from ${activeSource}`
      }
    };

    setMyCards((prev) =>
      prev.map((c) => (c.id === targetCard.id ? refreshedCard : c))
    );
    triggerToast(`Refreshed with a new ${activeSource} icebreaker!`);
  };

  const toggleCardVisibility = (id) => {
    setMyCards((prev) =>
      prev.map((card) => (card.id === id ? { ...card, active: !card.active } : card))
    );
  };

  const handlePlatformIconClick = (plat) => {
    if (plat.connected) {
      setPlatformPrompt({ mode: 'disconnect', platform: plat });
    } else {
      setPlatformHandleInput(`@${username.toLowerCase()}`);
      setPlatformPasswordInput('');
      setPlatformPrompt({ mode: 'connect', platform: plat });
    }
  };

  const handleConfirmConnectPlatform = (e) => {
    e.preventDefault();
    if (!platformPrompt?.platform) return;
    const target = platformPrompt.platform;
    const handleVal = platformHandleInput.trim() || `@${username.toLowerCase()}`;
    setPlatforms((prev) =>
      prev.map((p) =>
        p.id === target.id ? { ...p, connected: true, handle: handleVal } : p
      )
    );
    setPlatformPasswordInput('');
    setPlatformPrompt(null);
    triggerToast(`Logged into ${target.name} (${handleVal}) — aggregating feed for AI icebreakers!`);
  };

  const handleConfirmDisconnectPlatform = () => {
    if (!platformPrompt?.platform) return;
    const target = platformPrompt.platform;
    setPlatforms((prev) =>
      prev.map((p) =>
        p.id === target.id ? { ...p, connected: false, handle: '' } : p
      )
    );
    setPlatformPrompt(null);
    triggerToast(`Disconnected ${target.name} from your Persona.`);
  };

  const loadNeuralFaceDetector = () => {
    if (typeof window === 'undefined') return Promise.resolve(null);
    if (window.__hellowBlazeFaceModel) {
      return Promise.resolve(window.__hellowBlazeFaceModel);
    }
    if (window.__hellowBlazeFacePromise) {
      return window.__hellowBlazeFacePromise;
    }

    const loadScript = (src) =>
      new Promise((resolve, reject) => {
        const existing = document.querySelector(`script[src="${src}"]`);
        if (existing) {
          if (existing.dataset.loaded === 'true') return resolve();
          existing.addEventListener('load', () => resolve());
          existing.addEventListener('error', () => reject(new Error('Script failed')));
          return;
        }
        const s = document.createElement('script');
        s.src = src;
        s.async = true;
        s.crossOrigin = 'anonymous';
        s.onload = () => {
          s.dataset.loaded = 'true';
          resolve();
        };
        s.onerror = () => reject(new Error(`Failed to load ${src}`));
        document.head.appendChild(s);
      });

    window.__hellowBlazeFacePromise = (async () => {
      try {
        if (!window.tf) {
          await loadScript('https://cdn.jsdelivr.net/npm/@tensorflow/tfjs@4.20.0/dist/tf.min.js');
        }
        if (!window.blazeface) {
          await loadScript('https://cdn.jsdelivr.net/npm/@tensorflow-models/blazeface@0.1.0/dist/blazeface.min.js');
        }
        if (window.blazeface) {
          const model = await window.blazeface.load({ maxFaces: 8, scoreThreshold: 0.62 });
          window.__hellowBlazeFaceModel = model;
          return model;
        }
      } catch {
        // Fallback cleanly if offline or blocked by CSP
      }
      return null;
    })();

    return window.__hellowBlazeFacePromise;
  };

  const analyzeUploadedPortrait = (dataUrl) => {
    const img = new Image();
    img.onload = async () => {
      try {
        // 1. Real Neural Human Face Detector (BlazeFace TFJS — ignores blurry trees, pets, graphics & objects)
        const neuralModel = await loadNeuralFaceDetector();
        if (neuralModel) {
          const predictions = await neuralModel.estimateFaces(img, false);
          const validFaces = (predictions || []).filter((pred) => {
            const prob = Array.isArray(pred.probability)
              ? pred.probability[0]
              : pred.probability ?? 0;
            if (prob < 0.68) return false;
            const [x1, y1] = pred.topLeft;
            const [x2, y2] = pred.bottomRight;
            const boxW = Math.abs(x2 - x1);
            const boxH = Math.abs(y2 - y1);
            // Ignore tiny background passersby (< 6% of image width)
            return boxW >= img.width * 0.06 && boxH >= img.height * 0.06;
          });

          if (validFaces.length > 1) {
            setPhotoFaceCheck({
              status: 'warning',
              message: `Seems like there are more people inside your frame (${validFaces.length} faces detected). We recommend solo face framing so people nearby can find you.`
            });
            return;
          }
          if (validFaces.length === 0) {
            setPhotoFaceCheck({
              status: 'warning',
              message:
                "No human face detected — avoid graphics, animals, or objects and upload a clear solo face photo so people nearby can recognize you."
            });
            return;
          }
          setPhotoFaceCheck(null);
          return;
        }

        // 2. Native Browser FaceDetector API fallback
        if (typeof window !== 'undefined' && 'FaceDetector' in window) {
          try {
            const detector = new window.FaceDetector({ fastMode: false, maxDetectedFaces: 8 });
            const faces = await detector.detect(img);
            if (faces.length > 1) {
              setPhotoFaceCheck({
                status: 'warning',
                message: `Seems like there are more people inside your frame (${faces.length} faces detected). We recommend solo face framing so people nearby can find you.`
              });
              return;
            }
            if (faces.length === 0) {
              setPhotoFaceCheck({
                status: 'warning',
                message:
                  "No human face detected — upload a solo photo of your face so people nearby can recognize you."
              });
              return;
            }
            setPhotoFaceCheck(null);
            return;
          } catch {
            // Fall through to 2D connected-component portrait analyzer
          }
        }

        // 3. 2D Connected-Component Face-Blob Fallback (ignores blurry background foliage & flat graphics)
        const canvas = document.createElement('canvas');
        const size = 96;
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        ctx.drawImage(img, 0, 0, size, size);
        const { data } = ctx.getImageData(0, 0, size, size);

        const mask = new Uint8Array(size * size);
        const visited = new Uint8Array(size * size);
        let flatColorTransitions = 0;

        for (let y = 4; y < size - 4; y++) {
          for (let x = 4; x < size - 4; x++) {
            const idx = (y * size + x) * 4;
            const r = data[idx];
            const g = data[idx + 1];
            const b = data[idx + 2];

            // Measure local pixel contrast to reject flat vector graphics/cartoons
            const rightIdx = (y * size + (x + 1)) * 4;
            const diff =
              Math.abs(r - data[rightIdx]) +
              Math.abs(g - data[rightIdx + 1]) +
              Math.abs(b - data[rightIdx + 2]);
            if (diff === 0) flatColorTransitions++;

            // Strict YCbCr skin-chrominance gate (excludes autumn leaves, wood & foliage)
            const cb = 128 - 0.168736 * r - 0.331264 * g + 0.5 * b;
            const cr = 128 + 0.5 * r - 0.418688 * g - 0.081312 * b;
            const isHumanSkin =
              r > 55 &&
              g > 32 &&
              b > 18 &&
              r > g &&
              g >= b * 0.88 &&
              cr >= 134 &&
              cr <= 173 &&
              cb >= 77 &&
              cb <= 126;

            if (isHumanSkin) {
              mask[y * size + x] = 1;
            }
          }
        }

        const isGraphicOrCartoon = flatColorTransitions / (size * size) > 0.52;
        if (isGraphicOrCartoon) {
          setPhotoFaceCheck({
            status: 'warning',
            message:
              'This looks like a graphic or illustration — upload a real solo photo of your face so people nearby can recognize you.'
          });
          return;
        }

        // Find contiguous 2D blobs that match realistic human head aspect ratio & minimum size
        const faceBlobs = [];
        const queue = new Int32Array(size * size);

        for (let y = 6; y < size - 12; y++) {
          for (let x = 6; x < size - 6; x++) {
            const start = y * size + x;
            if (!mask[start] || visited[start]) continue;

            let head = 0;
            let tail = 0;
            queue[tail++] = start;
            visited[start] = 1;

            let minX = x;
            let maxX = x;
            let minY = y;
            let maxY = y;
            let area = 0;

            while (head < tail) {
              const curr = queue[head++];
              const cx = curr % size;
              const cy = (curr - cx) / size;
              area++;
              if (cx < minX) minX = cx;
              if (cx > maxX) maxX = cx;
              if (cy < minY) minY = cy;
              if (cy > maxY) maxY = cy;

              const neighbors = [curr - 1, curr + 1, curr - size, curr + size];
              for (let n = 0; n < 4; n++) {
                const nb = neighbors[n];
                if (nb >= 0 && nb < size * size && mask[nb] && !visited[nb]) {
                  visited[nb] = 1;
                  queue[tail++] = nb;
                }
              }
            }

            const w = maxX - minX + 1;
            const h = maxY - minY + 1;
            const aspect = h / Math.max(1, w);
            const fillRatio = area / Math.max(1, w * h);

            // Real face/head regions are compact ovals (not scattered blurry tree bokeh)
            if (
              area >= 48 &&
              w >= 7 &&
              h >= 8 &&
              aspect >= 0.65 &&
              aspect <= 2.3 &&
              fillRatio >= 0.36
            ) {
              faceBlobs.push({ area, minX, maxX, minY, maxY });
            }
          }
        }

        if (faceBlobs.length === 0) {
          setPhotoFaceCheck({
            status: 'warning',
            message:
              'This looks like an object, animal, or scene — we recommend solo face framing so people nearby can find you.'
          });
        } else if (faceBlobs.length >= 2) {
          setPhotoFaceCheck({
            status: 'warning',
            message:
              'Seems like there are more people inside your frame. We recommend solo face framing so people nearby can find you.'
          });
        } else {
          setPhotoFaceCheck(null);
        }
      } catch {
        setPhotoFaceCheck(null);
      }
    };
    img.src = dataUrl;
  };

  const handlePhotoUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setProfilePhoto(reader.result);
        const initialCrop = { zoom: 1.05, x: 50, y: 0 };
        setCropTarget('profile');
        setPhotoCrop(initialCrop);
        setDraftCrop(initialCrop);
        setPhotoFaceCheck({
          status: 'checking',
          message: 'Checking portrait framing...'
        });
        analyzeUploadedPortrait(reader.result);
        setShowCropModal(true);
      }
    };
    reader.readAsDataURL(file);
  };

  const openCropStudio = (target = 'profile') => {
    setCropTarget(target);
    setDraftCrop(target === 'customIcebreaker' ? { ...customImageCrop } : { ...photoCrop });
    setShowCropModal(true);
  };

  const handleCropPointerDown = (e) => {
    e.preventDefault();
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;
    setIsDraggingCrop(true);
    setCropDragStart({ x: clientX, y: clientY });
  };

  const handleCropPointerMove = (e) => {
    if (!isDraggingCrop) return;
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;
    const dx = clientX - cropDragStart.x;
    const dy = clientY - cropDragStart.y;
    setCropDragStart({ x: clientX, y: clientY });

    setDraftCrop((prev) => ({
      ...prev,
      x: Math.max(0, Math.min(100, Number((prev.x - dx * 0.28).toFixed(1)))),
      y: Math.max(0, Math.min(100, Number((prev.y - dy * 0.28).toFixed(1))))
    }));
  };

  const handleCropPointerUp = () => {
    setIsDraggingCrop(false);
  };

  const handleSaveCrop = () => {
    if (cropTarget === 'customIcebreaker') {
      setCustomImageCrop({ ...draftCrop });
      setShowCropModal(false);
      triggerToast('Icebreaker image framing updated!');
      return;
    }
    setPhotoCrop({ ...draftCrop });
    setShowCropModal(false);
    triggerToast('1:1 profile framing updated!');
  };

  const openEditProfile = () => {
    setDraftDisplayName(displayName);
    setDraftProfession(profession);
    setDraftContactPhone(contactPhone);
    setDraftContactWorkEmail(contactWorkEmail);
    setDraftContactAddress(contactAddress);
    setDraftAppTheme(appTheme);
    setDraftCelebrationStyle(celebrationStyle);
    setShowEditProfileModal(true);
  };

  const handleSaveProfileIdentity = (e) => {
    e.preventDefault();
    const cleanedDisplay = draftDisplayName.trim() || 'Jordan';
    const cleanedProfession = draftProfession.trim() || 'Film Producer & Director';
    setDisplayName(cleanedDisplay);
    setProfession(cleanedProfession);
    setContactPhone(draftContactPhone.trim());
    setContactWorkEmail(draftContactWorkEmail.trim());
    setContactAddress(draftContactAddress.trim());
    setAppTheme(draftAppTheme);
    setCelebrationStyle(draftCelebrationStyle);
    setShowEditProfileModal(false);
    const themeLabelMap = {
      'violet-crimson': 'Obsidian Violet',
      'forest-mint': 'Forest Mint',
      'silver-azure': 'Silver Azure'
    };
    const celebrationLabelMap = {
      confetti: 'Confetti',
      sparkles: 'Sparkle Stars',
      hearts: 'Hearts'
    };
    triggerToast(
      `Saved ${themeLabelMap[draftAppTheme] || 'Obsidian Violet'} theme & ${
        celebrationLabelMap[draftCelebrationStyle] || 'Confetti'
      } celebration!`
    );
  };

  const handleRedeemReward = (item) => {
    const isAlreadyRedeemed = redeemedIds.includes(item.id);
    if (isAlreadyRedeemed) {
      setActiveRedemption(item);
      return;
    }

    if (points < item.pointsCost) {
      const needed = item.pointsCost - points;
      triggerToast(`You need ${needed} more pts — connect & chat nearby (+5 pts/min)!`);
      return;
    }

    setPoints((prev) => prev - item.pointsCost);
    setRedeemedIds((prev) => [...prev, item.id]);
    setActiveRedemption(item);
    triggerToast(`Unlocked ${item.partner} 2-Person Pass (-${item.pointsCost} pts)!`);
  };

  const triggerMeltAndRemoveAd = (adId, reasonText) => {
    setReportingAdId(null);
    setAdReportReason('');
    setAdReportCustomText('');
    setMeltingAdIds((prev) => [...prev, adId]);
    triggerToast(`Feedback received (${reasonText}). Dissolving ad...`);

    setTimeout(() => {
      setDismissedAdIds((prev) => [...prev, adId]);
      setMeltingAdIds((prev) => prev.filter((id) => id !== adId));
    }, 920);
  };

  const handleCreateHellowEvent = (e) => {
    e.preventDefault();
    const cleanedTitle = newEventForm.title.trim();
    if (!cleanedTitle) return;

    const createdEvent = {
      id: `hellow-evt-${Date.now()}`,
      category: newEventForm.category || 'Arts & Cinema',
      publisher: (newEventForm.host || displayName).toUpperCase(),
      publisherSub: 'HELLOW HOST',
      source: 'HELLOW Event',
      stateCode: 'MA',
      title: cleanedTitle,
      host: newEventForm.host || displayName,
      description:
        newEventForm.description.trim() ||
        `Community meetup hosted by ${newEventForm.host || displayName} on HELLOW.`,
      when: newEventForm.when.trim() || 'Fri • 7:00 PM',
      where: newEventForm.where.trim() || '11 Salem St, Medford, MA',
      cost: newEventForm.cost.trim() || 'Free',
      matchReason: 'Created by HELLOW member nearby',
      isInterestMatch: true,
      isHellowEvent: true,
      image:
        'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?auto=format&fit=crop&w=900&q=85',
      goingCount: 1,
      attendees: [displayName]
    };

    setEventsList((prev) => [createdEvent, ...prev]);
    setRsvpedEventIds((prev) => [...prev, createdEvent.id]);
    setShowCreateEventModal(false);
    triggerToast(`Published "${createdEvent.title}" under HELLOW Events!`);
  };

  const buildVCardString = () => {
    const lines = [
      'BEGIN:VCARD',
      'VERSION:3.0',
      `FN:${displayName} (@${username})`,
      `N:${displayName};;;;`,
      `NICKNAME:${username}`,
      profession ? `TITLE:${profession}` : '',
      contactPhone ? `TEL;TYPE=CELL,VOICE:${contactPhone}` : '',
      contactWorkEmail ? `EMAIL;TYPE=WORK,INTERNET:${contactWorkEmail}` : '',
      contactAddress ? `ADR;TYPE=WORK:;;${contactAddress};;;;` : '',
      `NOTE:Connected via HELLOW (@${username})`,
      'END:VCARD'
    ].filter(Boolean);
    return lines.join('\n');
  };

  const handleDownloadVCard = () => {
    try {
      const vcardText = buildVCardString();
      const blob = new Blob([vcardText], { type: 'text/vcard;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `${displayName.toLowerCase().replace(/\s+/g, '_')}_hellow.vcf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      triggerToast(`Downloaded ${displayName}'s .vcf Contact Card!`);
    } catch {
      triggerToast('Scan the QR code with your iPhone or Android camera to save contact.');
    }
  };

  const filteredRewards =
    rewardFilter === 'All'
      ? REWARD_PARTNERS
      : REWARD_PARTNERS.filter((r) => r.category === rewardFilter);

  const userLevel = getSocialLevelInfo(userConnectionsCount);

  return (
    <div
      data-theme={appTheme}
      className="hellow-shell min-h-screen w-full bg-[var(--app-outer-bg)] text-[#F1F8F4] font-sans antialiased selection:bg-[var(--accent-primary)]/40 flex flex-col transition-colors duration-500"
    >
      {/* Dynamic Theme Tokens & Specular Glass Edge Styles */}
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:ital,opsz,wght@0,9..40,300;0,9..40,400;0,9..40,500;0,9..40,600;0,9..40,700;1,9..40,400&family=Inter:wght@300;400;500;600;700&display=swap');

        :root, [data-theme="forest-mint"] {
          --app-outer-bg: #040907;
          --surface-top: #060D0A;
          --surface-mid: #08120E;
          --surface-deep: #05161A;
          --accent-primary: #8BBB92;
          --accent-secondary: #95D5B2;
          --accent-hover: #2A835F;
          --accent-cta-text: #05161A;
          --accent-cta-hover-text: #FFFFFF;
          --accent-glow-rgba: rgba(139, 187, 146, 0.45);
          --accent-border-rgba: rgba(149, 213, 178, 0.24);
          --phone-gradient:
            radial-gradient(120% 42% at 50% 103%, #B7E4C7 0%, #74C69D 18%, #2D6A4F 38%, rgba(14, 38, 30, 0.35) 62%, transparent 80%),
            linear-gradient(180deg, #060D0A 0%, #08120E 48%, #0C1F18 76%, #133529 100%);
          --map-land: #050B08;
          --map-water-1: #071510;
          --map-water-2: #030806;
          --map-park-1: #0C1F17;
          --map-park-2: #08150F;
          --map-building: #08120E;
          --map-street: #0F261D;
          --map-highway: #1B4332;
          --map-label: #5D8A73;
          --map-park-label: #52B788;
          --map-water-label: #3A6352;
        }

        [data-theme="violet-crimson"] {
          --app-outer-bg: #0B0B0E;
          --surface-top: #141518;
          --surface-mid: #16171C;
          --surface-deep: #111216;
          --accent-primary: #6366FF;
          --accent-secondary: #8385FF;
          --accent-hover: #EF1E5A;
          --accent-cta-text: #FFFFFF;
          --accent-cta-hover-text: #FFFFFF;
          --accent-glow-rgba: rgba(99, 102, 255, 0.48);
          --accent-border-rgba: rgba(131, 133, 255, 0.28);
          --phone-gradient:
            radial-gradient(125% 46% at 50% 103%, #6B6EFF 0%, #585BF2 22%, #34369E 45%, rgba(28, 29, 72, 0.38) 68%, transparent 85%),
            linear-gradient(180deg, #141518 0%, #16171C 46%, #1E2038 74%, #37398F 100%);
          --map-land: #111216;
          --map-water-1: #17182B;
          --map-water-2: #0D0E14;
          --map-park-1: #1B1C30;
          --map-park-2: #141522;
          --map-building: #17181E;
          --map-street: #242638;
          --map-highway: #3B3E7A;
          --map-label: #8E90B8;
          --map-park-label: #7A7DFF;
          --map-water-label: #5E6099;
        }

        [data-theme="silver-azure"] {
          --app-outer-bg: #1C1E22;
          --surface-top: #5E5E5E;
          --surface-mid: #7A7A7A;
          --surface-deep: #2C2E33;
          --accent-primary: #0088CC;
          --accent-secondary: #5CC4F8;
          --accent-hover: #006EA6;
          --accent-cta-text: #FFFFFF;
          --accent-cta-hover-text: #FFFFFF;
          --accent-glow-rgba: rgba(0, 136, 204, 0.45);
          --accent-border-rgba: rgba(236, 236, 236, 0.35);
          --phone-gradient:
            radial-gradient(125% 46% at 50% 103%, #0088CC 0%, #33A3DB 24%, #9A9A9A 52%, rgba(94, 94, 94, 0.65) 75%, transparent 90%),
            linear-gradient(180deg, #5E5E5E 0%, #7C7C7C 44%, #9A9A9A 74%, #0088CC 100%);
          --map-land: #46484C;
          --map-water-1: #006699;
          --map-water-2: #004C73;
          --map-park-1: #5E6268;
          --map-park-2: #4F5359;
          --map-building: #5E5E5E;
          --map-street: #9A9A9A;
          --map-highway: #ECECEC;
          --map-label: #ECECEC;
          --map-park-label: #D4D4D4;
          --map-water-label: #7CD2FF;
        }

        .font-editorial {
          font-family: 'DM Sans', 'Inter', -apple-system, BlinkMacSystemFont, sans-serif;
          font-weight: 500;
          letter-spacing: -0.03em;
        }
        body, .font-sans {
          font-family: 'DM Sans', 'Inter', -apple-system, BlinkMacSystemFont, sans-serif;
          letter-spacing: -0.012em;
        }
        .hellow-phone-gradient {
          background: var(--phone-gradient);
        }
        .apple-glass {
          position: relative;
          background: linear-gradient(145deg, rgba(255, 255, 255, 0.06) 0%, rgba(16, 17, 22, 0.72) 100%);
          backdrop-filter: blur(24px) saturate(145%);
          -webkit-backdrop-filter: blur(24px) saturate(145%);
          box-shadow: 0 12px 30px -10px rgba(2, 4, 8, 0.78);
        }
        .apple-glass::before {
          content: "";
          position: absolute;
          inset: 0;
          border-radius: inherit;
          padding: 1px;
          background: linear-gradient(135deg, rgba(255, 255, 255, 0.42) 0%, rgba(255, 255, 255, 0.04) 36%, rgba(255, 255, 255, 0) 64%, rgba(255, 255, 255, 0.24) 100%);
          -webkit-mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0);
          -webkit-mask-composite: xor;
          mask-composite: exclude;
          pointer-events: none;
        }
        .apple-glass-strong {
          position: relative;
          background: linear-gradient(155deg, rgba(28, 30, 44, 0.62) 0%, rgba(15, 16, 21, 0.90) 100%);
          backdrop-filter: blur(30px) saturate(160%);
          -webkit-backdrop-filter: blur(30px) saturate(160%);
          box-shadow: 0 18px 40px -12px rgba(2, 4, 8, 0.84);
        }
        .apple-glass-strong::before {
          content: "";
          position: absolute;
          inset: 0;
          border-radius: inherit;
          padding: 1px;
          background: linear-gradient(135deg, rgba(255, 255, 255, 0.52) 0%, rgba(255, 255, 255, 0.06) 38%, rgba(255, 255, 255, 0) 65%, rgba(255, 255, 255, 0.30) 100%);
          -webkit-mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0);
          -webkit-mask-composite: xor;
          mask-composite: exclude;
          pointer-events: none;
        }
        .red-glass {
          position: relative;
          background: linear-gradient(145deg, rgba(239, 30, 90, 0.32) 0%, rgba(92, 12, 36, 0.72) 100%);
          backdrop-filter: blur(24px) saturate(150%);
          -webkit-backdrop-filter: blur(24px) saturate(150%);
          box-shadow: 0 12px 30px -10px rgba(239, 30, 90, 0.32);
        }
        .red-glass::before {
          content: "";
          position: absolute;
          inset: 0;
          border-radius: inherit;
          padding: 1px;
          background: linear-gradient(135deg, rgba(255, 175, 198, 0.58) 0%, rgba(239, 30, 90, 0.14) 38%, rgba(239, 30, 90, 0) 64%, rgba(255, 120, 158, 0.36) 100%);
          -webkit-mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0);
          -webkit-mask-composite: xor;
          mask-composite: exclude;
          pointer-events: none;
        }
        .wood-glass-pill {
          position: relative;
          background: linear-gradient(135deg, rgba(255, 255, 255, 0.11) 0%, rgba(16, 17, 22, 0.44) 100%);
          backdrop-filter: blur(18px) saturate(145%);
          -webkit-backdrop-filter: blur(18px) saturate(145%);
        }
        .wood-glass-pill::before {
          content: "";
          position: absolute;
          inset: 0;
          border-radius: inherit;
          padding: 1px;
          background: linear-gradient(135deg, rgba(255, 255, 255, 0.55) 0%, rgba(255, 255, 255, 0.05) 40%, rgba(255, 255, 255, 0) 66%, rgba(255, 255, 255, 0.28) 100%);
          -webkit-mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0);
          -webkit-mask-composite: xor;
          mask-composite: exclude;
          pointer-events: none;
        }
        .wood-glass-pill-inner {
          position: relative;
          background: rgba(255, 255, 255, 0.08);
        }
        .wood-glass-pill-inner::before {
          content: "";
          position: absolute;
          inset: 0;
          border-radius: inherit;
          padding: 1px;
          background: linear-gradient(135deg, rgba(255, 255, 255, 0.38) 0%, rgba(255, 255, 255, 0) 55%, rgba(255, 255, 255, 0.18) 100%);
          -webkit-mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0);
          -webkit-mask-composite: xor;
          mask-composite: exclude;
          pointer-events: none;
        }
        .liquid-glass-orb {
          position: relative;
          background:
            radial-gradient(125% 110% at 26% 18%, rgba(255, 255, 255, 0.44) 0%, rgba(255, 255, 255, 0.08) 34%, rgba(255, 255, 255, 0.02) 66%, rgba(255, 255, 255, 0.18) 100%);
          backdrop-filter: url(#appleLiquidGlassLens) contrast(1.16) saturate(160%) brightness(1.08);
          -webkit-backdrop-filter: blur(0px) contrast(1.16) saturate(160%) brightness(1.08);
          box-shadow:
            0 6px 16px -4px rgba(2, 4, 10, 0.55),
            inset 0 2px 3px rgba(255, 255, 255, 0.92),
            inset -2px -2px 5px rgba(96, 175, 255, 0.62),
            inset 2px 2px 5px rgba(255, 162, 92, 0.52),
            inset 0 -3px 8px rgba(255, 255, 255, 0.20);
        }
        .liquid-glass-orb::before {
          content: "";
          position: absolute;
          inset: 0;
          border-radius: inherit;
          padding: 1.75px;
          background: conic-gradient(
            from 300deg at 50% 50%,
            rgba(255, 255, 255, 0.95) 0deg,
            rgba(120, 195, 255, 0.85) 68deg,
            rgba(255, 255, 255, 0.15) 140deg,
            rgba(255, 175, 105, 0.82) 220deg,
            rgba(110, 185, 255, 0.78) 295deg,
            rgba(255, 255, 255, 0.95) 360deg
          );
          -webkit-mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0);
          -webkit-mask-composite: xor;
          mask-composite: exclude;
          pointer-events: none;
        }
        .liquid-glass-orb::after {
          content: "";
          position: absolute;
          top: 4px;
          left: 18%;
          width: 46%;
          height: 24%;
          border-radius: 9999px;
          background: linear-gradient(180deg, rgba(255, 255, 255, 0.78) 0%, rgba(255, 255, 255, 0) 100%);
          transform: rotate(-24deg);
          pointer-events: none;
        }
        .liquid-photo-card {
          box-shadow:
            0 26px 56px -14px rgba(2, 4, 10, 0.88),
            inset 0 1.5px 1.5px rgba(255, 255, 255, 0.48),
            inset 0 -10px 22px rgba(255, 255, 255, 0.10),
            inset 0 0 0 1px rgba(255, 255, 255, 0.18);
        }
        .liquid-photo-card::after {
          content: "";
          position: absolute;
          inset: 0;
          border-radius: inherit;
          padding: 1.5px;
          background: linear-gradient(
            145deg,
            rgba(255, 255, 255, 0.65) 0%,
            rgba(255, 255, 255, 0.12) 26%,
            rgba(255, 255, 255, 0.02) 52%,
            rgba(255, 255, 255, 0.16) 78%,
            rgba(255, 255, 255, 0.55) 100%
          );
          -webkit-mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0);
          -webkit-mask-composite: xor;
          mask-composite: exclude;
          pointer-events: none;
          z-index: 25;
        }
        .theme-cta-btn {
          background-color: var(--accent-primary);
          color: var(--accent-cta-text);
          transition: background-color 0.22s ease, color 0.22s ease, transform 0.18s ease, box-shadow 0.22s ease;
        }
        .theme-cta-btn:hover {
          background-color: var(--accent-hover);
          color: var(--accent-cta-hover-text);
          box-shadow: 0 8px 22px -6px rgba(239, 30, 90, 0.55);
        }
        .theme-crimson-pill {
          background-color: #EF1E5A;
          color: #FFFFFF;
        }
        .theme-crimson-pill:hover {
          background-color: #D4154C;
        }
        @keyframes chatStreamFlow {
          0% { stroke-dashoffset: 32; }
          100% { stroke-dashoffset: 0; }
        }
        @keyframes pointsMeterPop {
          0% {
            opacity: 0;
            transform: translateY(8px) scale(0.84);
          }
          22% {
            opacity: 1;
            transform: translateY(0px) scale(1.06);
          }
          72% {
            opacity: 1;
            transform: translateY(-4px) scale(1);
          }
          100% {
            opacity: 0;
            transform: translateY(-12px) scale(0.92);
          }
        }
        .animate-points-popup {
          animation: pointsMeterPop 1.5s cubic-bezier(0.22, 1, 0.36, 1) forwards;
        }
        .animate-chat-stream {
          animation: chatStreamFlow 1.1s linear infinite;
        }
        @keyframes meltingWaterDissolve {
          0% {
            opacity: 1;
            transform: scale(1) translateY(0px);
            filter: blur(0px) saturate(100%);
            max-height: 460px;
          }
          45% {
            opacity: 0.68;
            transform: scaleX(1.015) scaleY(0.95) translateY(8px);
            filter: blur(6px) saturate(135%);
            max-height: 440px;
          }
          80% {
            opacity: 0.16;
            transform: scaleX(1.03) scaleY(0.84) translateY(18px);
            filter: blur(16px) saturate(160%);
            max-height: 160px;
          }
          100% {
            opacity: 0;
            transform: scaleX(1.04) scaleY(0.75) translateY(24px);
            filter: blur(22px) saturate(180%);
            max-height: 0px;
            margin-top: 0px;
            margin-bottom: 0px;
            padding-top: 0px;
            padding-bottom: 0px;
          }
        }
        .animate-melting-glass {
          animation: meltingWaterDissolve 0.95s cubic-bezier(0.22, 1, 0.36, 1) forwards;
          pointer-events: none;
        }
        @keyframes celebrateFlyUp {
          0% {
            opacity: 0;
            transform: translate3d(0, 40px, 0) scale(0.75) rotate(0deg);
          }
          14% {
            opacity: 1;
          }
          82% {
            opacity: 1;
          }
          100% {
            opacity: 0;
            transform: translate3d(var(--drift-x, 18px), -860px, 0) scale(1.06) rotate(var(--spin-deg, 320deg));
          }
        }
        @keyframes balloonRiseUp {
          0% {
            opacity: 0;
            transform: translate3d(0, 60px, 0) scale(0.82) rotate(-5deg);
          }
          15% {
            opacity: 1;
          }
          50% {
            transform: translate3d(calc(var(--drift-x, 20px) * -0.6), -430px, 0) scale(1) rotate(5deg);
          }
          85% {
            opacity: 1;
          }
          100% {
            opacity: 0;
            transform: translate3d(var(--drift-x, 20px), -890px, 0) scale(1.04) rotate(-4deg);
          }
        }
        @keyframes sparkleStarRise {
          0% {
            opacity: 0;
            transform: translate3d(0, 30px, 0) scale(0.3) rotate(0deg);
          }
          22% {
            opacity: 1;
            transform: translate3d(calc(var(--drift-x, 16px) * 0.25), -180px, 0) scale(1.25) rotate(90deg);
          }
          58% {
            opacity: 1;
            transform: translate3d(calc(var(--drift-x, 16px) * 0.7), -520px, 0) scale(0.95) rotate(210deg);
          }
          82% {
            opacity: 1;
            transform: translate3d(var(--drift-x, 16px), -740px, 0) scale(1.35) rotate(300deg);
          }
          100% {
            opacity: 0;
            transform: translate3d(calc(var(--drift-x, 16px) * 1.15), -880px, 0) scale(0.5) rotate(360deg);
          }
        }
        .animate-celebrate-confetti {
          animation: celebrateFlyUp var(--dur, 2.1s) cubic-bezier(0.18, 0.85, 0.32, 1) var(--delay, 0s) forwards;
        }
        .animate-celebrate-balloon {
          animation: balloonRiseUp var(--dur, 2.6s) cubic-bezier(0.22, 0.82, 0.34, 1) var(--delay, 0s) forwards;
        }
        .animate-celebrate-sparkle {
          animation: sparkleStarRise var(--dur, 2.2s) cubic-bezier(0.18, 0.85, 0.32, 1) var(--delay, 0s) forwards;
        }
        @keyframes crimsonToDarkPulse {
          0%, 100% {
            background-color: #EF1E5A;
            box-shadow: 0 0 24px rgba(239, 30, 90, 0.82);
          }
          50% {
            background-color: var(--surface-top);
            box-shadow: 0 0 10px rgba(239, 30, 90, 0.22);
          }
        }
        .animate-tap-phone-alert {
          animation: crimsonToDarkPulse 1.65s ease-in-out infinite;
          color: #FFFFFF;
          border: none;
        }
        @keyframes coWatchOrbFloatA {
          0%, 100% {
            transform: translate3d(0px, 0px, 0) rotate(0deg) scale(1);
          }
          25% {
            transform: translate3d(6px, -6px, 0) rotate(2.5deg) scale(1.03);
          }
          50% {
            transform: translate3d(-4px, -9px, 0) rotate(-2deg) scale(1.01);
          }
          75% {
            transform: translate3d(-7px, -3px, 0) rotate(1.8deg) scale(1.04);
          }
        }
        @keyframes coWatchOrbFloatB {
          0%, 100% {
            transform: translate3d(0px, 0px, 0) rotate(0deg) scale(1);
          }
          25% {
            transform: translate3d(-6px, -5px, 0) rotate(-2.5deg) scale(1.04);
          }
          50% {
            transform: translate3d(5px, -10px, 0) rotate(2deg) scale(1.01);
          }
          75% {
            transform: translate3d(7px, -3px, 0) rotate(-1.8deg) scale(1.03);
          }
        }
        .animate-cowatch-float-a {
          animation: coWatchOrbFloatA 5.4s ease-in-out infinite;
        }
        .animate-cowatch-float-b {
          animation: coWatchOrbFloatB 6.1s ease-in-out infinite;
        }
        .no-scrollbar::-webkit-scrollbar {
          display: none;
        }
        .no-scrollbar {
          -ms-overflow-style: none;
          scrollbar-width: none;
        }
      `}</style>

      {/* Top Desktop Companion / iOS App Bridge Bar */}
      <header className="shrink-0 w-full px-4 sm:px-8 py-3 flex flex-wrap items-center justify-between gap-3 border-b border-white/10 bg-[var(--surface-top)]/92 backdrop-blur-xl sticky top-0 z-40">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-[var(--accent-secondary)] to-[var(--accent-primary)] flex items-center justify-center text-[var(--accent-cta-text)] font-bold text-sm shadow-sm">
            H
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-semibold tracking-[0.22em] text-xs uppercase text-white">
                HELLOW
              </span>
              <span className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-white/10 text-[var(--accent-secondary)] border border-white/15">
                iOS + Web Companion
              </span>
            </div>
            <p className="text-[11px] text-white/60 hidden sm:block">
              Proximity Icebreakers & Shared Local Rewards
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div className="hidden md:flex items-center p-1 rounded-full wood-glass-pill">
            <button
              onClick={() => setPreviewMode('mobile')}
              className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium transition-all cursor-pointer ${
                previewMode === 'mobile'
                  ? 'bg-white text-[#060D0A] font-semibold shadow-xs'
                  : 'text-white/75 hover:text-white'
              }`}
            >
              <Smartphone className="w-3.5 h-3.5" />
              <span>iPhone View</span>
            </button>
            <button
              onClick={() => setPreviewMode('desktop')}
              className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium transition-all cursor-pointer ${
                previewMode === 'desktop'
                  ? 'bg-white text-[#060D0A] font-semibold shadow-xs'
                  : 'text-white/75 hover:text-white'
              }`}
            >
              <Monitor className="w-3.5 h-3.5" />
              <span>Expanded Web</span>
            </button>
          </div>

          <button
            onClick={() => setShowIosModal(true)}
            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full theme-cta-btn text-xs font-semibold shadow-sm cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Get iOS App</span>
          </button>
        </div>
      </header>

      {/* Main Stage with Theme-Aware Ambient Glow */}
      <main className="hellow-stage flex-1 relative overflow-hidden flex items-center justify-center py-4 sm:py-6 px-3 sm:px-6">
        <div
          className="pointer-events-none absolute -top-28 left-1/4 w-[460px] h-[460px] rounded-full opacity-35 blur-3xl"
          style={{
            background:
              appTheme === 'violet-crimson'
                ? 'radial-gradient(circle, #EF1E5A 0%, transparent 70%)'
                : appTheme === 'silver-azure'
                ? 'radial-gradient(circle, #9A9A9A 0%, transparent 70%)'
                : 'radial-gradient(circle, #133529 0%, transparent 70%)'
          }}
        />
        <div
          className="pointer-events-none absolute bottom-0 right-1/5 w-[460px] h-[460px] rounded-full opacity-35 blur-3xl"
          style={{
            background:
              appTheme === 'violet-crimson'
                ? 'radial-gradient(circle, #6366FF 0%, transparent 70%)'
                : appTheme === 'silver-azure'
                ? 'radial-gradient(circle, #0088CC 0%, transparent 70%)'
                : 'radial-gradient(circle, #52B788 0%, transparent 70%)'
          }}
        />

        {/* Responsive Device Frame Container */}
        <div
          className={`relative z-10 w-full transition-all duration-500 flex flex-col overflow-hidden hellow-phone-gradient border border-white/15 shadow-[0_32px_80px_-15px_rgba(2,4,8,0.94)] ${
            previewMode === 'mobile'
              ? 'max-w-[412px] h-[810px] rounded-[46px]'
              : 'max-w-[540px] h-[830px] rounded-[36px]'
          }`}
        >
          {/* Floating Live Feedback Toast */}
          {toastMessage && (
            <div className="absolute top-16 left-4 right-4 z-50 animate-bounce">
              <div className="wood-glass-pill px-3.5 py-2 rounded-full text-xs text-white flex items-center gap-2.5 shadow-xl">
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[10px] font-semibold flex items-center gap-1 shrink-0 ${
                    appTheme === 'violet-crimson'
                      ? 'theme-crimson-pill'
                      : 'wood-glass-pill-inner text-[var(--accent-secondary)]'
                  }`}
                >
                  <Sparkles className="w-3 h-3" />
                  HELLOW
                </span>
                <span className="leading-snug text-white/85 font-normal truncate">
                  {toastMessage}
                </span>
              </div>
            </div>
          )}

          {/* Simulated iOS Lock-Screen / Push Notification Banner (12-Hour Streak Reminder) */}
          {phonePushBanner && (
            <div className="absolute top-14 left-3.5 right-3.5 z-[92] transition-all duration-300">
              <div
                onClick={() => {
                  setPhonePushBanner(null);
                  setActiveTab('radar');
                }}
                className="apple-glass-strong rounded-[26px] p-3.5 shadow-2xl border border-white/30 flex items-start gap-3 cursor-pointer"
              >
                <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-[var(--accent-secondary)] to-[var(--accent-primary)] flex items-center justify-center text-[var(--accent-cta-text)] font-bold text-sm shrink-0 shadow-md">
                  H
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--accent-secondary)]">
                      {phonePushBanner.badgeText}
                    </span>
                    <span className="text-[10px] text-white/55">now</span>
                  </div>
                  <div className="text-xs font-bold text-white leading-snug mt-0.5">
                    {phonePushBanner.title}
                  </div>
                  <p className="text-[11px] text-white/80 leading-snug mt-0.5">
                    {phonePushBanner.body}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setPhonePushBanner(null);
                  }}
                  className="p-1 rounded-full hover:bg-white/15 text-white/65 hover:text-white shrink-0 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}

          {/* App Status & Points Bar */}
          <div
            className={`px-6 pt-5 pb-3 flex items-center justify-between relative z-30 transition-all duration-300 ${
              activeTab === 'radar'
                ? 'bg-transparent pointer-events-none'
                : activeTab === 'persona'
                ? `bg-transparent pointer-events-none ${
                    personaHeaderVisible
                      ? 'opacity-100 translate-y-0'
                      : 'opacity-0 -translate-y-2'
                  }`
                : 'border-b border-white/10 bg-[var(--surface-top)]/78 backdrop-blur-md'
            }`}
          >
            <div
              className={
                activeTab === 'persona' && !personaHeaderVisible
                  ? 'pointer-events-none'
                  : 'pointer-events-auto'
              }
            >
              <h1 className="font-editorial text-2xl tracking-[0.16em] text-white leading-none drop-shadow-[0_2px_12px_rgba(2,4,8,0.95)]">
                HELLOW
              </h1>
              {activeTab !== 'radar' && activeTab !== 'persona' && (
                <div className="flex items-center gap-1.5 mt-1.5">
                  <span
                    className={`w-2 h-2 rounded-full ${
                      radarActive
                        ? 'bg-[var(--accent-secondary)] shadow-[0_0_8px_var(--accent-secondary)] animate-pulse'
                        : 'bg-white/40'
                    }`}
                  />
                  <span className="text-[11px] font-medium text-white/75">
                    {radarActive ? 'Radar Active • Medford Sq' : 'Ghost Mode Paused'}
                  </span>
                </div>
              )}
            </div>

            <div className="flex items-center gap-2 pointer-events-auto">
              {/* Points Pill + Quick Fade-In/Out +5 / -5 pts Meter Pop-Up */}
              <div className="relative">
                {pointsPopups.map((pop) => (
                  <span
                    key={pop.id}
                    className={`pointer-events-none absolute -bottom-7 left-1/2 -translate-x-1/2 z-50 px-2.5 py-0.5 rounded-full text-[11px] font-bold whitespace-nowrap shadow-lg animate-points-popup ${
                      pop.amount < 0
                        ? 'bg-[#EF1E5A] text-white'
                        : appTheme === 'violet-crimson'
                        ? 'bg-[#EF1E5A] text-white'
                        : 'bg-[#95D5B2] text-[#05161A]'
                    }`}
                  >
                    {pop.amount > 0 ? `+${pop.amount} pts` : `${pop.amount} pts`}
                  </span>
                ))}

                <button
                  onClick={() => setActiveTab('rewards')}
                  className="flex items-center gap-1.5 pl-1.5 pr-3 py-1 rounded-full wood-glass-pill hover:bg-white/10 transition-all cursor-pointer group"
                  title="View Hellow Rewards (+5 pts every minute in conversation)"
                >
                  <span className="wood-glass-pill-inner px-2 py-0.5 rounded-full flex items-center gap-1 text-xs font-semibold text-white">
                    <Award
                      className={`w-3 h-3 ${
                        appTheme === 'violet-crimson'
                          ? 'text-[#EF1E5A]'
                          : 'text-[var(--accent-secondary)]'
                      }`}
                    />
                    {points}
                  </span>
                  <span className="text-[11px] font-normal text-white/75 group-hover:text-white">
                    pts
                  </span>
                </button>
              </div>

              {activeTab === 'persona' && (
                <button
                  type="button"
                  onClick={openEditProfile}
                  className="p-2 rounded-full wood-glass-pill hover:bg-[#EF1E5A]/80 text-white transition-all cursor-pointer"
                  title="Edit Profile & Theme"
                >
                  <Settings className="w-4 h-4 text-white" />
                </button>
              )}

              <button
                onClick={() => {
                  setRadarActive(!radarActive);
                  triggerToast(
                    !radarActive
                      ? 'Radar Active — You are discoverable within your chosen range.'
                      : 'Ghost Mode On — You are completely invisible.'
                  );
                }}
                className={`p-2 rounded-full transition-all cursor-pointer ${
                  radarActive
                    ? appTheme === 'violet-crimson'
                      ? 'bg-[#EF1E5A] text-white shadow-[0_0_16px_rgba(239,30,90,0.55)]'
                      : 'bg-white text-[#060D0A] shadow-[0_0_16px_rgba(183,228,199,0.45)]'
                    : 'wood-glass-pill text-white/65'
                }`}
                title={radarActive ? 'Radar Active' : 'Ghost Mode Paused'}
              >
                {radarActive ? <Radio className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {/* Scrollable Content Area */}
          <div
            onScroll={activeTab === 'persona' ? handlePersonaScroll : undefined}
            style={
              activeTab !== 'radar'
                ? {
                    WebkitMaskImage:
                      'linear-gradient(to bottom, #000000 0%, #000000 calc(100% - 132px), rgba(0, 0, 0, 0.72) calc(100% - 92px), rgba(0, 0, 0, 0.28) calc(100% - 54px), rgba(0, 0, 0, 0) 100%)',
                    maskImage:
                      'linear-gradient(to bottom, #000000 0%, #000000 calc(100% - 132px), rgba(0, 0, 0, 0.72) calc(100% - 92px), rgba(0, 0, 0, 0.28) calc(100% - 54px), rgba(0, 0, 0, 0) 100%)'
                  }
                : undefined
            }
            className={`flex-1 ${
              activeTab === 'radar'
                ? `overflow-hidden px-5 -mt-[72px] pt-0 pb-0 flex flex-col ${radarDisplayMode === 'cards' ? 'hellow-radar-cards' : ''}`
                : activeTab === 'persona'
                ? 'overflow-y-auto no-scrollbar overscroll-none px-5 -mt-[72px] pt-0 pb-36'
                : 'overflow-y-auto no-scrollbar px-5 pt-3.5 pb-36 space-y-5'
            }`}
          >
            {/* ==================== TAB 1: RADAR MAP & CARDS ==================== */}
            {activeTab === 'radar' && (
              <>
                <div className="relative z-30 pt-[76px] pb-2 flex items-center justify-between pointer-events-none">
                  <div className="wood-glass-pill rounded-full p-1 inline-flex items-center gap-1 pointer-events-auto shadow-md">
                    <button
                      type="button"
                      onClick={() => setRadarDisplayMode('map')}
                      className={`px-3 py-1 rounded-full text-[11px] transition-all cursor-pointer flex items-center gap-1.5 ${
                        radarDisplayMode === 'map'
                          ? 'bg-white text-[#060D0A] font-semibold shadow-xs'
                          : 'text-white/80 font-normal hover:text-white'
                      }`}
                    >
                      <MapPin className="w-3 h-3" />
                      <span>Map</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setRadarDisplayMode('cards')}
                      className={`px-3 py-1 rounded-full text-[11px] transition-all cursor-pointer flex items-center gap-1.5 ${
                        radarDisplayMode === 'cards'
                          ? 'bg-white text-[#060D0A] font-semibold shadow-xs'
                          : 'text-white/80 font-normal hover:text-white'
                      }`}
                    >
                      <Layers className="w-3 h-3" />
                      <span>Cards</span>
                    </button>
                  </div>

                  {radarActive && radarDisplayMode === 'cards' && (
                    <span className="px-3 py-1 rounded-full wood-glass-pill text-[11px] text-white/85 pointer-events-auto">
                      <strong className="font-semibold text-white">
                        {Math.min(carouselIndex + 1, carouselSlides.length)}
                      </strong>{' '}
                      of {carouselSlides.length}
                    </span>
                  )}
                </div>

                {radarDisplayMode === 'cards' ? (
                  <div className="flex-1 flex flex-col justify-between pt-1 pb-24 select-none">
                    {!radarActive ? (
                      <div className="my-auto apple-glass rounded-3xl p-6 text-center space-y-3">
                        <div className="w-12 h-12 rounded-2xl wood-glass-pill-inner mx-auto flex items-center justify-center text-[var(--accent-primary)]">
                          <EyeOff className="w-6 h-6" />
                        </div>
                        <h3 className="font-semibold text-sm text-white">
                          You are in Ghost Mode
                        </h3>
                        <p className="text-xs text-white/70 leading-relaxed">
                          Turn on Radar to browse nearby people in full-card carousel mode.
                        </p>
                        <button
                          onClick={() => setRadarActive(true)}
                          className="px-5 py-2 rounded-full theme-cta-btn text-xs font-semibold cursor-pointer"
                        >
                          Go Live on Radar
                        </button>
                      </div>
                    ) : (
                      <>
                        <div
                          onTouchStart={handleCarouselTouchStart}
                          onTouchEnd={handleCarouselTouchEnd}
                          className="relative flex-1 min-h-[470px] -mx-5 flex items-center justify-center overflow-hidden touch-pan-y"
                        >
                          {carouselSlides.map((slide, idx) => {
                            const total = carouselSlides.length;
                            let offset = idx - carouselIndex;
                            if (offset > Math.floor(total / 2)) offset -= total;
                            if (offset < -Math.floor(total / 2)) offset += total;

                            const absOffset = Math.abs(offset);
                            if (absOffset > 2) return null;

                            const isCenter = offset === 0;
                            const translateX = offset * 118;
                            const translateY = absOffset * 12;
                            const scale = isCenter ? 1 : absOffset === 1 ? 0.86 : 0.74;
                            const rotateZ = offset * 4.5;
                            const zIndex = 30 - absOffset * 10;

                            if (slide.kind === 'ad') {
                              const ad = slide.ad;
                              return (
                                <div
                                  key={slide.id}
                                  onClick={() => {
                                    if (isCenter) {
                                      triggerToast(ad.toastCopy);
                                    } else {
                                      setCarouselIndex(idx);
                                    }
                                  }}
                                  style={{
                                    transform: `translateX(${translateX}px) translateY(${translateY}px) scale(${scale}) rotate(${rotateZ}deg)`,
                                    zIndex,
                                    opacity: isCenter ? 1 : absOffset === 1 ? 0.88 : 0.6
                                  }}
                                  className={`absolute w-[78%] max-w-[305px] h-[445px] rounded-[36px] overflow-hidden transition-all duration-500 ease-out cursor-pointer liquid-photo-card bg-[var(--surface-top)] ${
                                    isCenter ? 'brightness-100' : 'brightness-90'
                                  }`}
                                >
                                  <img
                                    src={ad.image}
                                    alt={ad.advertiser}
                                    draggable={false}
                                    className="w-full h-full object-cover object-center brightness-75 saturate-90"
                                  />

                                  {/* Slightly Deeper Tinted Smoked Glass Veil for Subtle Ad Differentiation */}
                                  <div
                                    className="absolute inset-0 pointer-events-none backdrop-blur-[2px]"
                                    style={{
                                      background:
                                        appTheme === 'violet-crimson'
                                          ? 'linear-gradient(155deg, rgba(20, 21, 34, 0.42) 0%, rgba(16, 17, 26, 0.56) 100%)'
                                          : appTheme === 'silver-azure'
                                          ? 'linear-gradient(155deg, rgba(24, 28, 36, 0.42) 0%, rgba(18, 22, 28, 0.56) 100%)'
                                          : 'linear-gradient(155deg, rgba(8, 20, 16, 0.42) 0%, rgba(5, 16, 14, 0.56) 100%)'
                                    }}
                                  />

                                  <div
                                    className="absolute inset-0 pointer-events-none"
                                    style={{
                                      background:
                                        'radial-gradient(115% 45% at 22% 0%, rgba(255,255,255,0.22) 0%, rgba(255,255,255,0) 58%), radial-gradient(110% 34% at 50% 102%, rgba(255,255,255,0.20) 0%, rgba(255,255,255,0.04) 42%, transparent 72%)'
                                    }}
                                  />

                                  <div
                                    className="absolute inset-0 pointer-events-none"
                                    style={{
                                      background:
                                        appTheme === 'violet-crimson'
                                          ? 'linear-gradient(to bottom, rgba(20,21,24,0.42) 0%, rgba(20,21,24,0.08) 30%, rgba(20,21,24,0.52) 55%, rgba(20,21,24,0.95) 80%, rgba(20,21,24,0.99) 100%)'
                                          : 'linear-gradient(to bottom, rgba(5,22,26,0.42) 0%, rgba(5,22,26,0.08) 30%, rgba(5,22,26,0.52) 55%, rgba(5,22,26,0.95) 80%, rgba(5,22,26,0.99) 100%)'
                                    }}
                                  />

                                  <div className="absolute top-3.5 inset-x-3.5 flex items-center justify-between gap-2">
                                    <span className="px-2.5 py-1 rounded-full wood-glass-pill text-white text-[10px] font-bold uppercase tracking-wider flex items-center gap-1">
                                      <Sparkles className="w-3 h-3 text-[var(--accent-secondary)]" />
                                      <span>Sponsored</span>
                                    </span>

                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        setDismissedAdIds((prev) => [...prev, ad.id]);
                                        setCarouselIndex(0);
                                        triggerToast(`Hid ${ad.advertiser} sponsored card`);
                                      }}
                                      aria-label="Hide ad"
                                      className="w-7 h-7 rounded-full wood-glass-pill hover:bg-[#EF1E5A] flex items-center justify-center text-white/80 hover:text-white cursor-pointer transition-colors"
                                    >
                                      <X className="w-3.5 h-3.5" />
                                    </button>
                                  </div>

                                  <div className="absolute bottom-4 inset-x-4 space-y-3 text-white">
                                    <div>
                                      <div className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full wood-glass-pill-inner text-[10px] font-semibold text-[var(--accent-secondary)] mb-1">
                                        <span>{ad.advertiser}</span>
                                        {ad.verified && <span>✓</span>}
                                      </div>
                                      <h3 className="font-editorial font-bold text-2xl text-white leading-tight">
                                        {ad.headline}
                                      </h3>
                                      <p className="text-[11px] text-white/80 mt-1 leading-relaxed line-clamp-2">
                                        {ad.caption}
                                      </p>
                                    </div>

                                    <div className="p-2.5 rounded-2xl wood-glass-pill flex items-center justify-between gap-2">
                                      <span className="text-[10px] font-medium text-white/75 truncate">
                                        {ad.subheadline}
                                      </span>
                                      <span className="px-3.5 py-1.5 rounded-full theme-cta-btn text-[11px] font-bold shrink-0 shadow-sm">
                                        {ad.ctaLabel}
                                      </span>
                                    </div>
                                  </div>
                                </div>
                              );
                            }

                            const peer = slide.peer;
                            const isPeerConnected = waveStates[peer.id] === 'confirmed';
                            const peerLevel = getSocialLevelInfo(
                              peer.connectionsCount +
                                (isPeerConnected ? 1 : 0)
                            );

                            return (
                              <div
                                key={slide.id}
                                onClick={() => {
                                  if (isCenter) {
                                    setFocusedMapPeerId(peer.id);
                                    setSelectedPeer(peer);
                                  } else {
                                    setCarouselIndex(idx);
                                  }
                                }}
                                style={{
                                  transform: `translateX(${translateX}px) translateY(${translateY}px) scale(${scale}) rotate(${rotateZ}deg)`,
                                  zIndex,
                                  opacity: isCenter ? 1 : absOffset === 1 ? 0.88 : 0.6
                                }}
                                className={`absolute w-[78%] max-w-[305px] h-[445px] rounded-[36px] overflow-hidden transition-all duration-500 ease-out cursor-pointer liquid-photo-card bg-[var(--surface-top)] ${
                                  isCenter ? 'brightness-100' : 'brightness-90'
                                }`}
                              >
                                <img
                                  src={peer.photo}
                                  alt={peer.name}
                                  draggable={false}
                                  className="w-full h-full object-cover object-top"
                                />

                                {/* Soft Top & Bottom Liquid Glass Refraction Sheen */}
                                <div
                                  className="absolute inset-0 pointer-events-none"
                                  style={{
                                    background:
                                      'radial-gradient(115% 45% at 22% 0%, rgba(255,255,255,0.22) 0%, rgba(255,255,255,0) 58%), radial-gradient(110% 34% at 50% 102%, rgba(255,255,255,0.20) 0%, rgba(255,255,255,0.04) 42%, transparent 72%)'
                                  }}
                                />

                                <div
                                  className="absolute inset-0 pointer-events-none"
                                  style={{
                                    background:
                                      appTheme === 'violet-crimson'
                                        ? 'linear-gradient(to bottom, rgba(20,21,24,0.38) 0%, rgba(20,21,24,0) 28%, rgba(20,21,24,0.34) 52%, rgba(20,21,24,0.92) 78%, rgba(20,21,24,0.99) 100%)'
                                        : 'linear-gradient(to bottom, rgba(5,22,26,0.38) 0%, rgba(5,22,26,0) 28%, rgba(5,22,26,0.34) 52%, rgba(5,22,26,0.92) 78%, rgba(5,22,26,0.99) 100%)'
                                  }}
                                />

                                <div className="absolute top-3.5 inset-x-3.5 flex items-start justify-between gap-2">
                                  <div className="flex flex-col items-start gap-1.5">
                                    <span className="px-2.5 py-1 rounded-full wood-glass-pill text-white text-[10px] font-semibold">
                                      {peer.distanceLabel}
                                    </span>

                                    {isPeerConnected && (
                                      <span className="px-2.5 py-0.5 rounded-full theme-crimson-pill text-[10px] font-semibold flex items-center gap-1.5 shadow-[0_0_14px_rgba(239,30,90,0.65)] animate-pulse">
                                        <span className="w-1.5 h-1.5 rounded-full bg-white" />
                                        <span>Connected</span>
                                      </span>
                                    )}
                                  </div>

                                  <div
                                    className={`px-3.5 py-2 rounded-2xl backdrop-blur-md border flex items-center gap-2.5 shadow-lg ${
                                      peerLevel.isIconic
                                        ? 'bg-[var(--surface-top)]/90 text-[var(--accent-primary)] border-[var(--accent-primary)]/50'
                                        : 'wood-glass-pill text-white'
                                    }`}
                                  >
                                    <span className="text-xl leading-none">{peerLevel.emoji}</span>
                                    <div className="leading-tight">
                                      <div className="text-xs font-bold">{peerLevel.title}</div>
                                      <div className="text-[10px] font-semibold text-[var(--accent-secondary)]">
                                        Lvl {peerLevel.degree} • {peerLevel.count}
                                      </div>
                                    </div>
                                  </div>
                                </div>

                                <div className="absolute bottom-4 inset-x-4 space-y-2.5 text-white">
                                  <div className="flex items-end justify-between gap-2">
                                    <div className="min-w-0">
                                      <div className="inline-block px-2.5 py-0.5 rounded-full wood-glass-pill-inner text-[10px] font-semibold text-[var(--accent-secondary)] mb-1">
                                        @{peer.username}
                                      </div>
                                      <h3 className="font-editorial font-bold text-3xl text-white leading-none truncate">
                                        {peer.name}
                                      </h3>
                                      <p className="text-[11px] text-white/70 mt-1 truncate">
                                        {peer.venueSpot}
                                      </p>
                                    </div>

                                    <span className="w-10 h-10 rounded-full theme-cta-btn flex items-center justify-center shrink-0 shadow-md">
                                      <ArrowUpRight className="w-4 h-4" />
                                    </span>
                                  </div>

                                  {peer.icebreakers[0] && (
                                    <div className="p-2.5 rounded-2xl wood-glass-pill">
                                      <div className="text-[9px] font-semibold uppercase tracking-wider text-[var(--accent-secondary)]">
                                        Top Icebreaker • {peer.sharedTags[0]}
                                      </div>
                                      <p className="text-[11px] text-white/90 leading-snug line-clamp-2 mt-0.5">
                                        “{peer.icebreakers[0].prompt}”
                                      </p>
                                    </div>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                        </div>

                        <div className="flex items-center justify-center gap-3 pt-1">
                          <button
                            type="button"
                            onClick={() => stepCarousel(-1)}
                            className="px-3.5 py-1 rounded-full wood-glass-pill text-[11px] font-semibold text-white hover:bg-[#EF1E5A] cursor-pointer transition-colors"
                          >
                            Prev
                          </button>

                          <div className="flex items-center gap-1.5">
                            {carouselSlides.map((slideItem, i) => (
                              <button
                                key={slideItem.id}
                                type="button"
                                onClick={() => setCarouselIndex(i)}
                                className={`h-1.5 rounded-full transition-all cursor-pointer ${
                                  i === carouselIndex
                                    ? appTheme === 'violet-crimson'
                                      ? 'w-5 bg-[#EF1E5A]'
                                      : 'w-5 bg-[#8BBB92]'
                                    : slideItem.kind === 'ad'
                                    ? 'w-1.5 bg-[var(--accent-secondary)]/55'
                                    : 'w-1.5 bg-white/30'
                                }`}
                              />
                            ))}
                          </div>

                          <button
                            type="button"
                            onClick={() => stepCarousel(1)}
                            className="px-3.5 py-1 rounded-full wood-glass-pill text-[11px] font-semibold text-white hover:bg-[#EF1E5A] cursor-pointer transition-colors"
                          >
                            Next
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                ) : (
                  <div className="flex-1 flex flex-col min-h-0">
                    {/* Upper Apple MapKit Stage */}
                    <div
                      onWheel={handleMapWheel}
                      onMouseDown={handleMapMouseDown}
                      onMouseMove={handleMapMouseMove}
                      onMouseUp={handleMapMouseUp}
                      onMouseLeave={handleMapMouseUp}
                      onTouchStart={handleMapTouchStart}
                      onTouchMove={handleMapTouchMove}
                      onTouchEnd={handleMapTouchEnd}
                      className="relative -mx-5 -mt-[124px] mb-0 flex-1 h-full overflow-hidden select-none touch-none cursor-grab active:cursor-grabbing bg-[var(--map-land)] transition-all duration-500"
                    >
                      <div
                        style={{
                          transform: `translate(${mapPan.x}px, ${mapPan.y}px) scale(${mapZoom})`,
                          transformOrigin: '50% 48%'
                        }}
                        className="absolute inset-0 transition-transform duration-150 ease-out"
                      >
                        <svg
                          viewBox="0 0 400 320"
                          className="w-full h-full object-cover"
                          preserveAspectRatio="xMidYMid slice"
                        >
                          <defs>
                            <linearGradient id="appleMapWater" x1="0" y1="0" x2="1" y2="1">
                              <stop offset="0%" stopColor="var(--map-water-1)" />
                              <stop offset="100%" stopColor="var(--map-water-2)" />
                            </linearGradient>
                            <linearGradient id="appleParkGreen" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="0%" stopColor="var(--map-park-1)" />
                              <stop offset="100%" stopColor="var(--map-park-2)" />
                            </linearGradient>
                          </defs>

                          <rect width="400" height="320" fill="var(--map-land)" />

                          <polygon
                            points="212,24 338,18 346,118 220,126"
                            fill="url(#appleParkGreen)"
                          />
                          <polygon
                            points="12,182 148,170 156,246 18,256"
                            fill="url(#appleParkGreen)"
                            opacity="0.85"
                          />
                          <polygon
                            points="296,142 388,136 392,188 302,196"
                            fill="url(#appleParkGreen)"
                            opacity="0.75"
                          />

                          <g fill="var(--map-building)" stroke="var(--map-street)" strokeWidth="0.6">
                            <rect x="155" y="118" width="22" height="16" rx="2" />
                            <rect x="195" y="132" width="26" height="14" rx="2" />
                            <rect x="232" y="136" width="18" height="15" rx="2" />
                            <rect x="148" y="160" width="24" height="18" rx="2" />
                            <rect x="196" y="162" width="28" height="20" rx="2" />
                            <rect x="92" y="128" width="32" height="18" rx="2" />
                            <rect x="52" y="96" width="26" height="22" rx="2" />
                          </g>

                          <path
                            d="M 105 320 Q 198 266, 272 232 T 405 186 L 405 320 L 105 320 Z"
                            fill="url(#appleMapWater)"
                          />
                          <path
                            d="M 105 320 Q 198 266, 272 232 T 405 186"
                            stroke="var(--map-street)"
                            strokeWidth="1.5"
                            fill="none"
                          />

                          <g stroke="#060609" strokeLinecap="round" fill="none">
                            <path d="M 10 172 L 185 152 L 390 128" strokeWidth="10.5" />
                            <path d="M 185 152 L 172 10" strokeWidth="9.5" />
                            <path d="M 185 152 L 158 310" strokeWidth="10" />
                            <path d="M 185 152 L 368 216" strokeWidth="8.5" />
                            <path d="M 60 85 L 335 70" strokeWidth="6.5" />
                            <path d="M 332 10 L 356 312" strokeWidth="11.5" stroke="var(--surface-top)" />
                          </g>

                          <g stroke="var(--map-street)" strokeLinecap="round" fill="none">
                            <path d="M 10 172 L 185 152 L 390 128" strokeWidth="8.5" />
                            <path d="M 185 152 L 172 10" strokeWidth="7.5" />
                            <path d="M 185 152 L 158 310" strokeWidth="8" />
                            <path d="M 185 152 L 368 216" strokeWidth="6.5" />
                            <path d="M 60 85 L 335 70" strokeWidth="4.8" />
                            <path d="M 332 10 L 356 312" strokeWidth="8.5" stroke="var(--map-highway)" />
                          </g>

                          <g fontFamily="'DM Sans', -apple-system, BlinkMacSystemFont, sans-serif">
                            <text
                              x="246"
                              y="141"
                              fontSize="8"
                              fontWeight="600"
                              fill="var(--map-label)"
                              letterSpacing="0.04em"
                            >
                              Salem St
                            </text>
                            <text
                              x="66"
                              y="163"
                              fontSize="8"
                              fontWeight="600"
                              fill="var(--map-label)"
                              letterSpacing="0.04em"
                            >
                              High St
                            </text>
                            <text
                              x="122"
                              y="238"
                              fontSize="8"
                              fontWeight="600"
                              fill="var(--map-label)"
                              letterSpacing="0.04em"
                            >
                              Main St
                            </text>
                            <text
                              x="252"
                              y="62"
                              fontSize="8"
                              fontWeight="600"
                              fill="var(--map-park-label)"
                            >
                              Medford Common
                            </text>
                            <text
                              x="254"
                              y="272"
                              fontSize="8.5"
                              fontWeight="600"
                              fill="var(--map-water-label)"
                              fontStyle="italic"
                            >
                              Mystic River
                            </text>

                            <rect
                              x="333"
                              y="104"
                              width="22"
                              height="15"
                              rx="4"
                              fill="var(--surface-top)"
                              stroke="var(--accent-primary)"
                              strokeWidth="1"
                            />
                            <text
                              x="344"
                              y="114.5"
                              fontSize="7.5"
                              fontWeight="700"
                              fill="var(--accent-secondary)"
                              textAnchor="middle"
                            >
                              I-93
                            </text>
                          </g>
                        </svg>

                        {/* User Anchor Pin: Foreground Location Icon at 11 Salem St */}
                        <div
                          style={{ left: '50%', top: '47%' }}
                          className="absolute -translate-x-1/2 -translate-y-full z-40 flex flex-col items-center pointer-events-none"
                        >
                          <div className="relative flex flex-col items-center">
                            {radarActive && (
                              <span
                                className={`absolute -bottom-2 w-8 h-8 rounded-full animate-ping opacity-45 ${
                                  appTheme === 'violet-crimson'
                                    ? 'bg-[#EF1E5A]'
                                    : 'bg-[#95D5B2]'
                                }`}
                              />
                            )}
                            <div
                              className={`relative z-10 w-8 h-8 rounded-full flex items-center justify-center border-2 border-white shadow-[0_6px_18px_rgba(0,0,0,0.65)] ${
                                appTheme === 'violet-crimson'
                                  ? 'bg-[#EF1E5A]'
                                  : appTheme === 'silver-azure'
                                  ? 'bg-[#0088CC]'
                                  : 'bg-[#2D6A4F]'
                              }`}
                            >
                              <MapPin className="w-4 h-4 text-white" />
                            </div>
                          </div>
                          <span className="mt-1 px-2 py-0.5 rounded-full bg-white text-[#141518] text-[9px] font-bold shadow-md whitespace-nowrap">
                            You • 11 Salem St
                          </span>
                        </div>

                        {/* Procedural Mystery Reward Drops on Radar Map (Rare & Subtle Purple) */}
                        {radarActive &&
                          mapRewardDrops
                            .filter((drop) => !drop.claimed)
                            .map((drop) => {
                              const isInReach = drop.distanceFt <= 5;
                              return (
                                <button
                                  key={drop.id}
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleSelectMapRewardDrop(drop);
                                  }}
                                  style={{
                                    left: `${drop.mapCoord.x}%`,
                                    top: `${drop.mapCoord.y}%`
                                  }}
                                  className={`absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center cursor-pointer transition-all hover:scale-110 ${
                                    isInReach ? 'z-[45] opacity-90 hover:opacity-100' : 'z-20 opacity-60 hover:opacity-95'
                                  }`}
                                >
                                  <div className="relative flex items-center justify-center">
                                    {isInReach && (
                                      <span className="absolute w-9 h-9 rounded-full bg-[#6366FF]/25 animate-ping" />
                                    )}
                                    <div
                                      className={`relative w-8 h-8 rounded-2xl flex items-center justify-center border backdrop-blur-md shadow-md ${
                                        isInReach
                                          ? 'bg-[#3B3E7A]/85 border-[#8385FF]/55 ring-2 ring-[#6366FF]/35'
                                          : 'bg-[#26284F]/65 border-[#6366FF]/30'
                                      }`}
                                    >
                                      <Gift className="w-3.5 h-3.5 text-[#C7C8FF]" />
                                    </div>
                                  </div>
                                  <span
                                    className={`mt-1 px-2 py-0.5 rounded-full text-[8.5px] font-semibold whitespace-nowrap backdrop-blur-md border ${
                                      isInReach
                                        ? 'bg-[#2B2D59]/85 border-[#8385FF]/40 text-[#E0E1FF]'
                                        : 'bg-[#1D1E3A]/65 border-[#6366FF]/20 text-[#A5A6FF]/85'
                                    }`}
                                  >
                                    {isInReach ? `${drop.distanceFt} ft • Gift` : drop.distanceLabel}
                                  </span>
                                </button>
                              );
                            })}

                        {/* Impact.com Partner Signal Silhouettes (Tiered Distance + Rarity Glow) */}
                        {radarActive &&
                          impactSignalDrops
                            .filter((drop) => !drop.caught)
                            .map((drop) => {
                              const { signal } = drop;
                              const isCatchable = drop.distanceFt <= 5;
                              const knowsRarity =
                                drop.distanceMeters <= 50 || drop.inspected || isCatchable;

                              const rarityGlowClass = !knowsRarity
                                ? 'bg-[#161824]/85 border-white/30 shadow-[0_0_16px_rgba(255,255,255,0.2)]'
                                : signal.rarity === 'Epic'
                                ? 'bg-[#2B1238]/90 border-[#F472B6] ring-2 ring-[#EC4899]/50 shadow-[0_0_24px_rgba(236,72,153,0.75)]'
                                : signal.rarity === 'Rare'
                                ? 'bg-[#172544]/90 border-[#60A5FA] ring-2 ring-[#3B82F6]/45 shadow-[0_0_20px_rgba(59,130,246,0.65)]'
                                : 'bg-[#132A22]/90 border-[#6EE7B7] ring-2 ring-[#10B981]/40 shadow-[0_0_16px_rgba(16,185,129,0.5)]';

                              const renderCategorySilhouette = () => {
                                const iconClass = `w-4 h-4 text-white ${
                                  isCatchable ? '' : 'opacity-85'
                                }`;
                                if (signal.category === 'Food & Drink')
                                  return <Coffee className={iconClass} />;
                                if (signal.category === 'Retail')
                                  return <ShoppingBag className={iconClass} />;
                                if (signal.category === 'Travel')
                                  return <Plane className={iconClass} />;
                                return <Wrench className={iconClass} />;
                              };

                              return (
                                <button
                                  key={drop.id}
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleOpenImpactSignalInspect(drop);
                                  }}
                                  style={{
                                    left: `${drop.mapCoord.x}%`,
                                    top: `${drop.mapCoord.y}%`
                                  }}
                                  className={`absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center cursor-pointer transition-transform hover:scale-110 ${
                                    isCatchable ? 'z-[44]' : 'z-[26]'
                                  }`}
                                >
                                  <div className="relative flex items-center justify-center">
                                    {knowsRarity && (
                                      <span
                                        className={`absolute w-10 h-10 rounded-full animate-ping opacity-35 ${
                                          signal.rarity === 'Epic'
                                            ? 'bg-[#EC4899]'
                                            : signal.rarity === 'Rare'
                                            ? 'bg-[#3B82F6]'
                                            : 'bg-[#10B981]'
                                        }`}
                                      />
                                    )}
                                    <div
                                      className={`relative w-9 h-9 rounded-2xl flex items-center justify-center border backdrop-blur-md transition-all ${rarityGlowClass}`}
                                    >
                                      {renderCategorySilhouette()}
                                      <span className="absolute -top-1 -right-1 w-3.5 h-3.5 rounded-full bg-black/85 border border-white/30 flex items-center justify-center text-[8px] font-bold text-white">
                                        ?
                                      </span>
                                    </div>
                                  </div>

                                  <span className="mt-1 px-2 py-0.5 rounded-full text-[8.5px] font-semibold whitespace-nowrap backdrop-blur-md border bg-black/75 border-white/20 text-white/95">
                                    {isCatchable
                                      ? `Open (${drop.distanceFt} ft) • ?`
                                      : knowsRarity
                                      ? `${signal.rarity} • ${drop.distanceMeters}m`
                                      : `Inspect • ${drop.distanceMeters}m`}
                                  </span>
                                </button>
                              );
                            })}

                        {/* Nearby People Pins on the Map */}
                        {radarActive &&
                          visiblePeers.map((peer, idx) => {
                            const isFocused = focusedMapPeer?.id === peer.id;
                            const isHovered = hoveredMapPeerId === peer.id;
                            const isConnected = waveStates[peer.id] === 'confirmed';
                            return (
                              <button
                                key={peer.id}
                                type="button"
                                onMouseEnter={() => setHoveredMapPeerId(peer.id)}
                                onMouseLeave={() => setHoveredMapPeerId(null)}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setFocusedMapPeerId(peer.id);
                                  setSelectedPeer(peer);
                                }}
                                style={{
                                  left: `${peer.mapCoord.x}%`,
                                  top: `${peer.mapCoord.y}%`
                                }}
                                className={`absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center cursor-pointer ${
                                  isConnected || isFocused || isHovered ? 'z-30' : 'z-20'
                                }`}
                              >
                                <div
                                  className={`w-10 h-10 rounded-full overflow-hidden border-2 transition-colors ${
                                    isConnected
                                      ? `border-[#EF1E5A] ring-4 ring-[#EF1E5A]/45 shadow-[0_0_18px_rgba(239,30,90,0.75)] ${
                                          idx % 2 === 0
                                            ? 'animate-cowatch-float-a'
                                            : 'animate-cowatch-float-b'
                                        }`
                                      : isFocused || isHovered
                                      ? appTheme === 'violet-crimson'
                                        ? 'border-[#EF1E5A] ring-4 ring-[#6366FF]/45 shadow-lg'
                                        : 'border-[#95D5B2] ring-4 ring-[#52B788]/40 shadow-lg'
                                      : 'border-white/55 shadow-md'
                                  }`}
                                >
                                  <img
                                    src={peer.photo}
                                    alt={peer.name}
                                    className="w-full h-full object-cover"
                                  />
                                </div>
                                <span
                                  className={`mt-1 px-2 py-0.5 rounded-full text-[10px] font-semibold whitespace-nowrap ${
                                    isConnected
                                      ? 'theme-crimson-pill shadow-sm'
                                      : isFocused || isHovered
                                      ? 'bg-white text-[#141518] shadow-sm'
                                      : 'wood-glass-pill text-white'
                                  }`}
                                >
                                  {peer.name} • {peer.distanceLabel.replace(' away', '')}
                                </span>
                              </button>
                            );
                          })}
                      </div>
                      {/* Floating Daily Signal Opens & 1x/Day Area Scan Pill above Bottom Menu */}
                      {radarActive && (
                        <div className="absolute inset-x-4 bottom-[86px] z-30 flex items-center justify-between gap-2 pointer-events-none">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              const nextTarget =
                                impactSignalDrops.find((d) => !d.caught) ||
                                impactSignalDrops[0];
                              if (nextTarget) handleOpenImpactSignalInspect(nextTarget);
                            }}
                            className="pointer-events-auto px-3 py-1.5 rounded-full wood-glass-pill hover:bg-white/15 text-[10px] font-semibold text-white flex items-center gap-1.5 shadow-lg cursor-pointer transition-colors"
                          >
                            <Eye className="w-3.5 h-3.5 text-[var(--accent-secondary)]" />
                            <span>
                              {dailySignalOpensLeft > 0 ? (
                                <>
                                  Opens: <strong>{dailySignalOpensLeft}/3</strong> free
                                </>
                              ) : (
                                <>
                                  Extra Opens: <strong>50 pts</strong>
                                </>
                              )}
                            </span>
                          </button>

                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleRefreshImpactSignals();
                            }}
                            className={`pointer-events-auto px-3 py-1.5 rounded-full text-[10px] font-semibold flex items-center gap-1 shadow-lg transition-colors ${
                              dailyAreaScansLeft > 0
                                ? 'wood-glass-pill hover:bg-[#EF1E5A] text-white cursor-pointer'
                                : 'wood-glass-pill-inner text-white/50 cursor-not-allowed'
                            }`}
                          >
                            <Sparkles className="w-3 h-3 text-[var(--accent-secondary)]" />
                            <span>
                              {dailyAreaScansLeft > 0 ? 'Scan Area (1/1)' : 'Scanned Today'}
                            </span>
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </>
            )}

            {/* ==================== TAB 2: MY PERSONA & AI SYNC ==================== */}
            {activeTab === 'persona' && (
              <div className="space-y-4">
                <input
                  ref={photoInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handlePhotoUpload}
                  className="hidden"
                />

                    {/* Full-Bleed 1:1 Square Editorial Portrait Hero with Lower Seamless Edge Dissolve */}
                <div className="relative -mx-5 mt-0 aspect-square w-[calc(100%+2.5rem)] overflow-hidden select-none bg-[var(--surface-top)]">
                  <img
                    src={profilePhoto}
                    alt={displayName}
                    style={{
                      objectPosition: `${photoCrop.x}% ${photoCrop.y}%`,
                      transform: `scale(${Math.max(1.02, photoCrop.zoom)})`,
                      transformOrigin: 'center top',
                      WebkitMaskImage:
                        'linear-gradient(to bottom, #000000 0%, #000000 72%, rgba(0,0,0,0.48) 88%, rgba(0,0,0,0) 100%)',
                      maskImage:
                        'linear-gradient(to bottom, #000000 0%, #000000 72%, rgba(0,0,0,0.48) 88%, rgba(0,0,0,0) 100%)'
                    }}
                    className="w-full h-full object-cover transition-transform duration-300 block"
                  />

                  <div
                    className="absolute inset-x-0 top-0 h-24 pointer-events-none z-10"
                    style={{
                      background:
                        appTheme === 'violet-crimson'
                          ? 'linear-gradient(to bottom, rgba(20, 21, 24, 0.78) 0%, rgba(20, 21, 24, 0.28) 55%, rgba(20, 21, 24, 0) 100%)'
                          : appTheme === 'silver-azure'
                          ? 'linear-gradient(to bottom, rgba(62, 64, 68, 0.78) 0%, rgba(62, 64, 68, 0.28) 55%, rgba(62, 64, 68, 0) 100%)'
                          : 'linear-gradient(to bottom, rgba(5, 22, 26, 0.78) 0%, rgba(5, 22, 26, 0.28) 55%, rgba(5, 22, 26, 0) 100%)'
                    }}
                  />

                  <div
                    className="absolute inset-x-0 bottom-0 h-28 pointer-events-none z-10"
                    style={{
                      background:
                        appTheme === 'violet-crimson'
                          ? 'linear-gradient(to bottom, rgba(23, 24, 34, 0) 0%, rgba(23, 24, 34, 0.45) 42%, rgba(24, 25, 38, 0.90) 80%, #181926 100%)'
                          : appTheme === 'silver-azure'
                          ? 'linear-gradient(to bottom, rgba(114, 116, 120, 0) 0%, rgba(114, 116, 120, 0.45) 42%, rgba(122, 124, 128, 0.90) 80%, #7C7C7C 100%)'
                          : 'linear-gradient(to bottom, rgba(8, 19, 15, 0) 0%, rgba(8, 19, 15, 0.45) 42%, rgba(9, 21, 16, 0.90) 80%, #091510 100%)'
                    }}
                  />
                </div>

                {/* Elevated Identity Over Portrait Fade + Level Meter on Dark Background */}
                <div className="relative z-20 -mt-32 space-y-3.5 px-1">
                  <div className="inline-flex items-center gap-2 pl-1.5 pr-3 py-1 rounded-full wood-glass-pill shadow-sm">
                    <span className="wood-glass-pill-inner px-2 py-0.5 rounded-full inline-flex items-center gap-1 text-[11px] font-semibold text-white">
                      <svg
                        viewBox="0 0 24 24"
                        className={`w-3 h-3 shrink-0 ${
                          appTheme === 'violet-crimson'
                            ? 'text-[#EF1E5A]'
                            : 'text-[#8BBB92]'
                        }`}
                        fill="currentColor"
                      >
                        <path
                          fillRule="evenodd"
                          clipRule="evenodd"
                          d="M12 2C7.58 2 4 5.58 4 10c0 5.25 8 12 8 12s8-6.75 8-12c0-4.42-3.58-8-8-8zm0 11.2a3.2 3.2 0 1 1 0-6.4 3.2 3.2 0 0 1 0 6.4z"
                        />
                      </svg>
                      {radarActive ? '11 Salem St' : 'Ghost Mode'}
                    </span>
                    <span className="text-[11px] font-normal text-white/75">
                      {radarActive ? 'Medford' : 'Paused'}
                    </span>
                  </div>

                  {/* Organized Identity Glass Card (Username, Name & Share Contact on Left; Level & Title on Right) */}
                  <div className="apple-glass-strong rounded-[26px] p-4 space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0 flex flex-col items-start">
                        <div className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full wood-glass-pill-inner text-[10px] font-semibold text-[var(--accent-secondary)] mb-1">
                          <AtSign className="w-2.5 h-2.5 text-[var(--accent-secondary)]" />
                          <span>{username}</span>
                        </div>

                        <h2 className="font-editorial font-bold text-3xl text-white leading-none truncate">
                          {displayName}
                        </h2>

                        <button
                          type="button"
                          onClick={() => setShowShareContactModal(true)}
                          title="Share Contact via QR Code (iPhone & Android vCard)"
                          className="mt-2.5 inline-flex items-center gap-1.5 px-3 py-1 rounded-full wood-glass-pill hover:bg-[#EF1E5A] text-[10px] font-semibold text-white transition-colors cursor-pointer shadow-xs"
                        >
                          <QrCode className="w-3 h-3 text-[var(--accent-secondary)]" />
                          <span>Share Contact</span>
                        </button>
                      </div>

                      <div className="flex flex-col items-end gap-1.5 shrink-0 max-w-[56%]">
                        <div
                          className={`px-3.5 py-2 rounded-2xl border shadow-md flex items-center gap-2.5 ${
                            userLevel.isIconic
                              ? 'bg-[var(--accent-primary)] text-[var(--accent-cta-text)] border-white'
                              : 'wood-glass-pill text-white'
                          }`}
                        >
                          <span className="text-2xl leading-none">{userLevel.emoji}</span>
                          <div className="leading-tight">
                            <div className="text-xs font-bold">{userLevel.title}</div>
                            <div
                              className={`text-[11px] font-semibold ${
                                userLevel.isIconic
                                  ? 'text-white/90'
                                  : 'text-[var(--accent-secondary)]'
                              }`}
                            >
                              Lvl {userLevel.degree} • {userLevel.count}
                            </div>
                          </div>
                        </div>

                        {profession && (
                          <span className="text-[11px] font-medium text-white/80 text-right leading-snug">
                            {profession}
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Connections Level Progress Meter Inside Identity Glass */}
                    <div className="pt-2.5 border-t border-white/15 space-y-1.5">
                      <div className="flex items-center justify-between px-0.5">
                        <span className="text-[10px] font-semibold uppercase tracking-wider text-white/75">
                          Connections
                        </span>
                      </div>

                      <div className="flex items-center gap-2.5">
                        <span className="text-[11px] font-semibold text-white whitespace-nowrap shrink-0">
                          {userLevel.count}
                        </span>

                        <div className="relative flex-1 h-5 rounded-full wood-glass-pill-inner overflow-hidden flex items-center justify-center px-2">
                          <div
                            style={{
                              width: `${userLevel.progressPct}%`,
                              background:
                                appTheme === 'violet-crimson'
                                  ? 'linear-gradient(90deg, rgba(99, 102, 255, 0.85) 0%, rgba(239, 30, 90, 0.95) 100%)'
                                  : appTheme === 'silver-azure'
                                  ? 'linear-gradient(90deg, rgba(154, 154, 154, 0.9) 0%, rgba(0, 136, 204, 0.98) 100%)'
                                  : 'linear-gradient(90deg, rgba(45, 106, 79, 0.9) 0%, rgba(149, 213, 178, 0.95) 100%)'
                            }}
                            className="absolute inset-y-0 left-0 rounded-full transition-all duration-500 ease-out"
                          />
                          <span className="relative z-10 text-[9px] font-semibold tracking-wider text-white/85 truncate pointer-events-none select-none">
                            {userLevel.isIconic
                              ? 'Max Level • Iconic Presence'
                              : `Lvl ${userLevel.nextLevelDegree} • ${userLevel.nextLevelTitle}`}
                          </span>
                        </div>

                        <span className="text-[11px] font-semibold text-[var(--accent-secondary)] whitespace-nowrap shrink-0">
                          {userLevel.isIconic ? '1000+' : userLevel.tierMax}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Connected Platforms Compact Circular Badges (View-Only on Profile) */}
                    {(() => {
                      const connectedList = platforms.filter((p) => p.connected);
                      if (connectedList.length === 0) return null;
                      return (
                        <div className="flex items-center justify-between gap-2 px-1 pt-0.5">
                          <div className="flex items-center flex-wrap gap-2">
                            {connectedList.map((plat) => (
                              <div
                                key={plat.id}
                                title={`${plat.name} (${plat.handle})`}
                                className={`w-8 h-8 rounded-full flex items-center justify-center border border-white/25 shadow-sm ${
                                  appTheme === 'violet-crimson'
                                    ? 'bg-[#EF1E5A] text-white'
                                    : 'wood-glass-pill text-white'
                                }`}
                              >
                                <PlatformLogo id={plat.id} className="w-3.5 h-3.5" />
                              </div>
                            ))}
                          </div>
                          <button
                            type="button"
                            onClick={openEditProfile}
                            className="text-[10px] font-semibold text-white/65 hover:text-white underline cursor-pointer shrink-0"
                          >
                            Manage
                          </button>
                        </div>
                      );
                    })()}

                    {/* Active Connected Conversations & Share Screen Block */}
                    {(() => {
                      const activeConversationPeers = visiblePeers.filter(
                        (p) => waveStates[p.id] === 'confirmed'
                      );
                      const isGroupMode =
                        conversationSession.mode === 'group' &&
                        activeConversationPeers.length > 1;
                      const groupOwnerName =
                        conversationSession.initiatorName || displayName;

                      return (
                        <div className="apple-glass rounded-[26px] p-4 space-y-3">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[11px] font-semibold uppercase tracking-wider text-white/75 flex items-center gap-1.5">
                              <span
                                className={`w-2 h-2 rounded-full ${
                                  activeConversationPeers.length > 0
                                    ? 'bg-[#EF1E5A] animate-ping'
                                    : 'bg-white/35'
                                }`}
                              />
                              <span>
                                {activeConversationPeers.length > 0
                                  ? `Connected Now (${activeConversationPeers.length})`
                                  : 'Live Conversations'}
                              </span>
                            </span>

                            <button
                              type="button"
                              onClick={() => {
                                setQuickConnectQuery('');
                                setShowQuickConnectSheet(true);
                              }}
                              className="px-2.5 py-1 rounded-full wood-glass-pill-inner hover:bg-[#EF1E5A] text-[10px] font-semibold text-white flex items-center gap-1 cursor-pointer transition-colors"
                            >
                              <Plus className="w-3 h-3" />
                              <span>Connect</span>
                            </button>
                          </div>

                          {activeConversationPeers.length === 0 ? (
                            <p className="text-xs text-white/65 leading-relaxed">
                              Tap the tops of two iPhones together after exchanging a wave to start a live conversation (+50 pts + 5 pts/min).
                            </p>
                          ) : isGroupMode ? (
                            <div className="red-glass rounded-2xl p-3.5 space-y-3">
                              <div className="flex items-center justify-between gap-2">
                                <div>
                                  <div className="text-xs font-bold text-white">
                                    {groupOwnerName}’s Group ({activeConversationPeers.length})
                                  </div>
                                  <div className="text-[10px] text-white/80">
                                    Shared timer: {Math.floor(conversationSession.sharedSeconds / 60)}:
                                    {String(conversationSession.sharedSeconds % 60).padStart(2, '0')} • +5 pts/min
                                  </div>
                                </div>
                                {!activeSharedScreen && (
                                  <button
                                    type="button"
                                    onClick={() => setShowShareScreenPickerModal(true)}
                                    className="px-3.5 py-2 rounded-full theme-cta-btn text-xs font-bold flex items-center justify-center gap-1.5 shadow-sm cursor-pointer shrink-0"
                                  >
                                    <Cast className="w-3.5 h-3.5" />
                                    <span>Party Share</span>
                                  </button>
                                )}
                              </div>

                              {activeSharedScreen && (
                                <div className="p-2.5 rounded-xl wood-glass-pill-inner flex items-center justify-between gap-2">
                                  <div className="flex items-center gap-2 min-w-0">
                                    <Cast className="w-3.5 h-3.5 text-[#EF1E5A] animate-pulse shrink-0" />
                                    <span className="text-[11px] font-semibold text-white truncate">
                                      Party Share: {activeSharedScreen.title}
                                    </span>
                                  </div>
                                  <div className="flex items-center gap-1.5 shrink-0">
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setActiveSharedScreen((prev) =>
                                          prev ? { ...prev, minimized: false } : prev
                                        )
                                      }
                                      className="px-2.5 py-1 rounded-full theme-cta-btn text-[10px] font-bold cursor-pointer"
                                    >
                                      Open
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        handleStopSharedScreenEverywhere(
                                          'Ended live Party Share for the group.'
                                        )
                                      }
                                      className="px-2.5 py-1 rounded-full theme-crimson-pill text-[10px] font-bold cursor-pointer"
                                    >
                                      End Share
                                    </button>
                                  </div>
                                </div>
                              )}

                              <div className="flex items-center justify-between gap-2 pt-1 border-t border-white/15">
                                <div className="flex items-center -space-x-2">
                                  {activeConversationPeers.map((ap) => (
                                    <img
                                      key={`grp-av-${ap.id}`}
                                      src={ap.photo}
                                      alt={ap.name}
                                      className="w-7 h-7 rounded-full object-cover border border-white/40"
                                    />
                                  ))}
                                </div>
                                <button
                                  type="button"
                                  onClick={handleEndGroupConversation}
                                  className="px-3 py-1 rounded-full theme-crimson-pill text-[10px] font-bold cursor-pointer"
                                >
                                  End Group
                                </button>
                              </div>
                            </div>
                          ) : (
                            <div className="space-y-2.5">
                              {activeConversationPeers.map((cp) => {
                                const elapsed = conversationSeconds[cp.id] || 0;
                                const mins = Math.floor(elapsed / 60);
                                const secs = String(elapsed % 60).padStart(2, '0');
                                return (
                                  <div
                                    key={`active-cp-${cp.id}`}
                                    className="red-glass rounded-2xl p-3.5 space-y-3"
                                  >
                                    <div className="flex items-center justify-between gap-2.5">
                                      <button
                                        type="button"
                                        onClick={() => setSelectedPeer(cp)}
                                        className="flex items-center gap-2.5 min-w-0 text-left cursor-pointer"
                                      >
                                        <img
                                          src={cp.photo}
                                          alt={cp.name}
                                          className="w-10 h-10 rounded-full object-cover border border-white/40 shrink-0"
                                        />
                                        <div className="min-w-0">
                                          <div className="text-xs font-bold text-white truncate">
                                            {cp.name}
                                          </div>
                                          <div className="text-[10px] text-white/80 flex items-center gap-1">
                                            <Clock className="w-3 h-3" />
                                            <span>
                                              {mins}:{secs} • +5 pts/min
                                            </span>
                                          </div>
                                        </div>
                                      </button>

                                      <button
                                        type="button"
                                        onClick={() => handleCompleteConversation(cp)}
                                        className="px-3 py-1.5 rounded-full theme-crimson-pill text-[10px] font-bold cursor-pointer shrink-0"
                                      >
                                        End
                                      </button>
                                    </div>

                                    {activeSharedScreen ? (
                                      <div className="p-2.5 rounded-xl wood-glass-pill-inner flex items-center justify-between gap-2">
                                        <div className="flex items-center gap-2 min-w-0">
                                          <Cast className="w-3.5 h-3.5 text-[#EF1E5A] animate-pulse shrink-0" />
                                          <span className="text-[11px] font-semibold text-white truncate">
                                            Party Share with {cp.name}
                                          </span>
                                        </div>
                                        <div className="flex items-center gap-1.5 shrink-0">
                                          <button
                                            type="button"
                                            onClick={() =>
                                              setActiveSharedScreen((prev) =>
                                                prev ? { ...prev, minimized: false } : prev
                                              )
                                            }
                                            className="px-2.5 py-1 rounded-full theme-cta-btn text-[10px] font-bold cursor-pointer"
                                          >
                                            Open
                                          </button>
                                          <button
                                            type="button"
                                            onClick={() =>
                                              handleStopSharedScreenEverywhere(
                                                `Ended live Party Share with ${cp.name}.`
                                              )
                                            }
                                            className="px-2.5 py-1 rounded-full theme-crimson-pill text-[10px] font-bold cursor-pointer"
                                          >
                                            End Share
                                          </button>
                                        </div>
                                      </div>
                                    ) : (
                                      <button
                                        type="button"
                                        onClick={() => setShowShareScreenPickerModal(true)}
                                        className="w-full py-2.5 rounded-full theme-cta-btn text-xs font-bold flex items-center justify-center gap-1.5 shadow-sm cursor-pointer"
                                      >
                                        <Cast className="w-3.5 h-3.5" />
                                        <span>Party Share with {cp.name}</span>
                                      </button>
                                    )}
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      );
                    })()}

                    {/* My Icebreakers & Persona Highlights */}
                    <div className="space-y-2.5 pt-1">
                      <div className="flex items-center justify-between px-1">
                        <span className="text-[11px] font-semibold uppercase tracking-wider text-white/75">
                          My Icebreakers ({myCards.filter((c) => c.active).length} Live)
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setCustomIcebreakerTitle('');
                            setCustomMilestone('');
                            setCustomMediaType('none');
                            setCustomImagePreview('');
                            setCustomVideoUrl('');
                            setShowAddIcebreakerModal(true);
                          }}
                          className="px-3 py-1 rounded-full theme-cta-btn text-[10px] font-bold flex items-center gap-1 cursor-pointer"
                        >
                          <Plus className="w-3 h-3" />
                          <span>New Prompt</span>
                        </button>
                      </div>

                      {/* Priority AI Social Aggregation Nudge */}
                      {(() => {
                        const linkedPlatforms = platforms.filter((p) => p.connected);
                        return (
                          <div className="apple-glass rounded-2xl p-3 flex items-center justify-between gap-2.5 border border-white/15">
                            <div className="min-w-0">
                              <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--accent-secondary)] flex items-center gap-1">
                                <Sparkles className="w-3 h-3 shrink-0" />
                                <span>
                                  {linkedPlatforms.length > 0
                                    ? `AI Sync Ready (${linkedPlatforms.length} Linked)`
                                    : 'Prioritize AI Auto-Icebreakers'}
                                </span>
                              </div>
                              <p className="text-[11px] text-white/75 leading-snug mt-0.5">
                                {linkedPlatforms.length > 0
                                  ? 'Let AI pull fresh conversation starters from your linked feeds, or write your own.'
                                  : 'Connect Instagram, Substack, Spotify & more so AI crafts icebreakers automatically.'}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => {
                                if (linkedPlatforms.length > 0) {
                                  handleGenerateAiSocialIcebreaker();
                                } else {
                                  openEditProfile();
                                }
                              }}
                              className="px-3 py-1.5 rounded-full wood-glass-pill-inner hover:bg-[#EF1E5A] text-[10px] font-bold text-white shrink-0 cursor-pointer transition-colors"
                            >
                              {linkedPlatforms.length > 0 ? 'AI Sync' : 'Link Socials'}
                            </button>
                          </div>
                        );
                      })()}

                      {myCards.map((card) => (
                        <div
                          key={card.id}
                          className={`${
                            card.isCustom ? 'red-glass' : 'apple-glass-strong'
                          } rounded-[24px] p-4 space-y-2 transition-opacity ${
                            card.active ? 'opacity-100' : 'opacity-55'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--accent-secondary)]">
                              {card.source}
                            </span>
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => toggleCardVisibility(card.id)}
                                className="px-2.5 py-0.5 rounded-full wood-glass-pill-inner text-[10px] font-semibold text-white cursor-pointer"
                              >
                                {card.active ? 'Visible' : 'Hidden'}
                              </button>
                              <button
                                type="button"
                                onClick={() => handleRemoveIcebreakerCard(card)}
                                className="p-1 rounded-full wood-glass-pill-inner hover:bg-[#EF1E5A] text-white cursor-pointer"
                                title={card.isCustom ? 'Delete card' : 'Refresh from feed'}
                              >
                                <X className="w-3 h-3" />
                              </button>
                            </div>
                          </div>

                          {card.title && (
                            <h4 className="font-editorial text-base text-white leading-snug">
                              {card.title}
                            </h4>
                          )}

                          <p className="text-xs text-white/95 leading-relaxed">
                            {card.prompt}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
              </div>
            )}

            {/* ==================== TAB 3: REWARDS & LOCAL PARTNER PERKS ==================== */}
            {activeTab === 'rewards' && (
              <div className="space-y-5">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--accent-secondary)]">
                      Wallet & Mutual Perks
                    </span>
                    <h2 className="font-editorial text-2xl text-white">
                      Hellow Rewards
                    </h2>
                  </div>
                  <div className="px-3 py-1.5 rounded-full wood-glass-pill text-xs font-bold text-white flex items-center gap-1.5">
                    <Award className="w-3.5 h-3.5 text-[var(--accent-secondary)]" />
                    <span>{points} pts</span>
                  </div>
                </div>

                {/* 12h Reminder & 24h (-5 pts) Daily Connection Guard Card */}
                {(() => {
                  const hoursSinceLastConnect = Math.min(
                    24,
                    Math.max(
                      0,
                      Math.floor((Date.now() - lastEngagementAt) / (60 * 60 * 1000))
                    )
                  );
                  const hoursRemaining = Math.max(0, 24 - hoursSinceLastConnect);

                  return (
                    <div className="apple-glass-strong rounded-[26px] p-4 space-y-3 border border-white/15">
                      <div className="flex items-start justify-between gap-2">
                        <div className="space-y-0.5">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--accent-secondary)] flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            <span>Daily Streak • {hoursRemaining}h left today</span>
                          </span>
                          <h3 className="text-xs font-bold text-white">
                            Connect daily to keep your points & earn +50 pts
                          </h3>
                          <p className="text-[11px] text-white/75 leading-relaxed">
                            Don’t forget to engage with someone today so you don’t lose out on <strong className="text-white">5 points</strong> at the 24-hour mark.
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={() => {
                            if (notificationsEnabled) {
                              setNotificationsEnabled(false);
                              triggerToast('Daily push reminders paused.');
                            } else {
                              handleEnablePushNotifications();
                            }
                          }}
                          className={`px-2.5 py-1 rounded-full text-[10px] font-bold shrink-0 cursor-pointer transition-colors ${
                            notificationsEnabled
                              ? 'theme-crimson-pill'
                              : 'wood-glass-pill-inner text-white/75 hover:text-white'
                          }`}
                        >
                          {notificationsEnabled ? 'Alerts On' : 'Enable Alerts'}
                        </button>
                      </div>

                      <div className="flex items-center gap-2 pt-0.5">
                        <button
                          type="button"
                          onClick={handleSimulateTwelveHourReminder}
                          className="flex-1 py-2 px-3 rounded-full wood-glass-pill hover:bg-white/15 text-[10px] font-semibold text-white cursor-pointer transition-colors"
                        >
                          Preview 12h Reminder
                        </button>
                        <button
                          type="button"
                          onClick={handleSimulateTwentyFourHourDeduction}
                          className="flex-1 py-2 px-3 rounded-full wood-glass-pill-inner hover:bg-[#EF1E5A] text-[10px] font-semibold text-white/90 hover:text-white cursor-pointer transition-colors"
                        >
                          Preview 24h (-5 pts)
                        </button>
                      </div>
                    </div>
                  );
                })()}

                {/* ==================== SECTION 1: FOUND REWARDS (CATEGORIZED BY RARITY) ==================== */}
                {(() => {
                  const hasActiveConnection = Object.values(waveStates).includes('confirmed');
                  return (
                    <div className="space-y-3 pt-1">
                      <div className="flex items-center justify-between gap-2 px-0.5">
                        <div>
                          <div className="flex items-center gap-1.5">
                            <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--accent-secondary)]">
                              Opened Partner Signals
                            </span>
                            {hasActiveConnection && (
                              <span className="px-2 py-0.5 rounded-full theme-crimson-pill text-[9px] font-bold uppercase tracking-wider">
                                Live Signal Glow
                              </span>
                            )}
                          </div>
                          <h3 className="font-editorial text-xl text-white">
                            Found Rewards ({openedImpactRewards.length})
                          </h3>
                        </div>

                        <button
                          type="button"
                          onClick={() => {
                            setRadarDisplayMode('map');
                            setActiveTab('radar');
                          }}
                          className="px-3 py-1.5 rounded-full wood-glass-pill hover:bg-[#EF1E5A] text-[10px] font-bold text-white flex items-center gap-1 cursor-pointer transition-colors"
                        >
                          <Radar className="w-3 h-3 text-[var(--accent-secondary)]" />
                          <span>Find More</span>
                        </button>
                      </div>

                      {/* Rarity Filter Pills */}
                      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
                        {['All', 'Epic', 'Rare', 'Common'].map((rarityOpt) => {
                          const countForRarity =
                            rarityOpt === 'All'
                              ? openedImpactRewards.length
                              : openedImpactRewards.filter((r) => r.rarity === rarityOpt).length;
                          return (
                            <button
                              key={`found-rarity-${rarityOpt}`}
                              type="button"
                              onClick={() => setFoundRarityFilter(rarityOpt)}
                              className={`px-3 py-1 rounded-full text-[11px] font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                                foundRarityFilter === rarityOpt
                                  ? 'theme-crimson-pill'
                                  : 'wood-glass-pill text-white/75 hover:text-white'
                              }`}
                            >
                              {rarityOpt} ({countForRarity})
                            </button>
                          );
                        })}
                      </div>

                      {openedImpactRewards.length === 0 ? (
                        <div className="apple-glass rounded-[26px] p-4 text-center space-y-2">
                          <p className="text-xs text-white/75 leading-relaxed">
                            No signal rewards opened yet. Inspect glowing partner beacons on the Radar Map and walk over to open them!
                          </p>
                          <button
                            type="button"
                            onClick={() => {
                              setRadarDisplayMode('map');
                              setActiveTab('radar');
                            }}
                            className="px-4 py-2 rounded-full theme-cta-btn text-xs font-bold cursor-pointer"
                          >
                            Explore Radar Map
                          </button>
                        </div>
                      ) : (
                        <div className="space-y-3.5">
                          {['Epic', 'Rare', 'Common']
                            .filter(
                              (tier) =>
                                foundRarityFilter === 'All' || foundRarityFilter === tier
                            )
                            .map((rarityTier) => {
                              const tierItems = openedImpactRewards.filter(
                                (r) => r.rarity === rarityTier
                              );
                              if (tierItems.length === 0) return null;

                              const tierAccentStyle =
                                rarityTier === 'Epic'
                                  ? 'text-[#F472B6] border-[#EC4899]/40 bg-[#EC4899]/15'
                                  : rarityTier === 'Rare'
                                  ? 'text-[#60A5FA] border-[#3B82F6]/40 bg-[#3B82F6]/15'
                                  : 'text-[#6EE7B7] border-[#10B981]/40 bg-[#10B981]/15';

                              return (
                                <div key={`rarity-group-${rarityTier}`} className="space-y-2">
                                  <div className="flex items-center justify-between px-1">
                                    <span
                                      className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border ${tierAccentStyle}`}
                                    >
                                      {rarityTier} Rarity ({tierItems.length})
                                    </span>
                                    <span className="text-[10px] text-white/55">
                                      {rarityTier === 'Epic'
                                        ? 'Top-tier value'
                                        : rarityTier === 'Rare'
                                        ? 'High-value perk'
                                        : 'Local daily perk'}
                                    </span>
                                  </div>

                                  {tierItems.map((found) => (
                                    <div
                                      key={found.id}
                                      className={`${
                                        hasActiveConnection
                                          ? 'red-glass'
                                          : 'apple-glass-strong border border-white/15'
                                      } rounded-[26px] p-4 space-y-2.5 transition-all duration-300`}
                                    >
                                      <div className="flex items-start justify-between gap-2.5">
                                        <div className="flex items-center gap-3 min-w-0">
                                          <div className="w-11 h-11 rounded-2xl wood-glass-pill-inner flex items-center justify-center text-2xl shrink-0 border border-white/20">
                                            {found.emoji}
                                          </div>
                                          <div className="min-w-0">
                                            <div className="flex items-center gap-1.5 flex-wrap">
                                              <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--accent-secondary)]">
                                                {found.category}
                                              </span>
                                              <span className="text-[10px] text-white/50">
                                                • {found.openedAt}
                                              </span>
                                            </div>
                                            <h4 className="font-editorial text-lg text-white leading-tight truncate">
                                              {found.actualBrand}
                                            </h4>
                                            <p className="text-xs font-semibold text-white/90 truncate">
                                              {found.actualTitle}
                                            </p>
                                          </div>
                                        </div>

                                        <span className="px-2.5 py-1 rounded-full wood-glass-pill text-[10px] font-bold text-white shrink-0">
                                          {found.fuzzyValueBand}
                                        </span>
                                      </div>

                                      <div className="p-2.5 rounded-2xl wood-glass-pill-inner flex items-center justify-between gap-2">
                                        <div className="min-w-0">
                                          <span className="block text-[9px] font-semibold uppercase tracking-wider text-white/60">
                                            {found.redemptionType} Code
                                          </span>
                                          <span className="text-xs font-bold tracking-widest text-[var(--accent-secondary)]">
                                            {found.code}
                                          </span>
                                        </div>
                                        <button
                                          type="button"
                                          onClick={() => {
                                            setActiveRedemption({
                                              partner: found.actualBrand,
                                              offer: found.actualTitle,
                                              pointsCost: found.discountPct || 50
                                            });
                                          }}
                                          className="px-3.5 py-1.5 rounded-full theme-cta-btn text-[11px] font-bold shrink-0 cursor-pointer"
                                        >
                                          Use Pass
                                        </button>
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              );
                            })}
                        </div>
                      )}
                    </div>
                  );
                })()}

                {/* ==================== SECTION 2: UNLOCKABLE PARTNER REWARDS ==================== */}
                <div className="space-y-3 pt-2 border-t border-white/10">
                  <div className="flex items-center justify-between gap-2 px-0.5">
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-white/60">
                        Redeem Conversation Points
                      </span>
                      <h3 className="font-editorial text-xl text-white">
                        Unlockable Rewards
                      </h3>
                    </div>
                  </div>

                  {/* Category Filter Pills */}
                  <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
                    {['All', 'Coffee & Bakery', 'Dining & Delivery', 'Festivals & Events'].map(
                      (cat) => (
                        <button
                          key={cat}
                          type="button"
                          onClick={() => setRewardFilter(cat)}
                          className={`px-3 py-1 rounded-full text-[11px] font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                            rewardFilter === cat
                              ? 'bg-white text-[#141518]'
                              : 'wood-glass-pill text-white/75 hover:text-white'
                          }`}
                        >
                          {cat}
                        </button>
                      )
                    )}
                  </div>

                  {/* Partner Reward Cards */}
                  <div className="space-y-3">
                    {filteredRewards.map((item) => {
                      const isUnlocked = redeemedIds.includes(item.id);
                      const canAfford = points >= item.pointsCost;

                      return (
                        <div
                          key={item.id}
                          className="apple-glass-strong rounded-[26px] p-4 space-y-3 border border-white/15"
                        >
                          <div className="flex items-start justify-between gap-2.5">
                            <div className="space-y-1 min-w-0">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <span className="px-2 py-0.5 rounded-full wood-glass-pill-inner text-[9px] font-bold uppercase tracking-wider text-[var(--accent-secondary)]">
                                  {item.badge}
                                </span>
                                <span className="text-[10px] text-white/60">
                                  • {item.distance}
                                </span>
                              </div>
                              <h4 className="font-editorial text-lg text-white leading-tight">
                                {item.partner}
                              </h4>
                              <p className="text-xs font-semibold text-[var(--accent-secondary)]">
                                {item.offer}
                              </p>
                            </div>

                            <span className="px-2.5 py-1 rounded-full wood-glass-pill text-xs font-bold text-white shrink-0">
                              {item.pointsCost} pts
                            </span>
                          </div>

                          <p className="text-[11px] text-white/75 leading-relaxed">
                            {item.description}
                          </p>

                          <button
                            type="button"
                            onClick={() => handleRedeemReward(item)}
                            className={`w-full py-2.5 rounded-full text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-all ${
                              isUnlocked
                                ? 'theme-crimson-pill'
                                : canAfford
                                ? 'theme-cta-btn'
                                : 'wood-glass-pill-inner text-white/65 hover:text-white'
                            }`}
                          >
                            <QrCode className="w-3.5 h-3.5" />
                            <span>
                              {isUnlocked
                                ? 'Show 2-Person Mutual Pass'
                                : canAfford
                                ? `Unlock 2-Person Pass (${item.pointsCost} pts)`
                                : `Need ${item.pointsCost - points} more pts`}
                            </span>
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* ==================== SECTION 3: SPONSORED LOCAL OFFERS ==================== */}
                {REWARD_SPONSORED_ADS.filter((ad) => !dismissedAdIds.includes(ad.id)).length >
                  0 && (
                  <div className="space-y-2.5 pt-2 border-t border-white/10">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-white/55 px-0.5">
                      Partner Offers
                    </span>

                    {REWARD_SPONSORED_ADS.filter(
                      (ad) => !dismissedAdIds.includes(ad.id)
                    ).map((ad) => {
                      const isMelting = meltingAdIds.includes(ad.id);
                      const isReportingThis = reportingAdId === ad.id;

                      return (
                        <div
                          key={ad.id}
                          className={`apple-glass rounded-[26px] overflow-hidden border border-white/15 transition-all ${
                            isMelting ? 'animate-melting-glass' : ''
                          }`}
                        >
                          <div className="relative h-36 w-full">
                            <img
                              src={ad.image}
                              alt={ad.advertiser}
                              className="w-full h-full object-cover"
                            />
                            <div
                              className="absolute inset-0"
                              style={{
                                background:
                                  'linear-gradient(to bottom, rgba(0,0,0,0.18) 0%, rgba(16,17,22,0.92) 100%)'
                              }}
                            />
                            <div className="absolute top-3 inset-x-3 flex items-center justify-between">
                              <span className="px-2.5 py-0.5 rounded-full wood-glass-pill text-[9px] font-bold uppercase tracking-wider text-white/85">
                                Sponsored • {ad.advertiser}
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  setReportingAdId(isReportingThis ? null : ad.id)
                                }
                                className="p-1.5 rounded-full wood-glass-pill hover:bg-[#EF1E5A] text-white/80 hover:text-white cursor-pointer"
                                title="Hide or report ad"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </div>
                            <div className="absolute bottom-2.5 inset-x-3.5">
                              <h4 className="font-editorial text-lg text-white leading-tight">
                                {ad.headline}
                              </h4>
                            </div>
                          </div>

                          {isReportingThis ? (
                            <div className="p-3.5 space-y-2.5 bg-black/40">
                              <div className="text-[11px] font-semibold text-white">
                                Why hide this ad?
                              </div>
                              <div className="flex flex-wrap gap-1.5">
                                {['Not relevant', 'Seen too often', 'Misleading'].map(
                                  (reason) => (
                                    <button
                                      key={reason}
                                      type="button"
                                      onClick={() => triggerMeltAndRemoveAd(ad.id, reason)}
                                      className="px-2.5 py-1 rounded-full wood-glass-pill-inner hover:bg-[#EF1E5A] text-[10px] font-semibold text-white cursor-pointer"
                                    >
                                      {reason}
                                    </button>
                                  )
                                )}
                              </div>
                            </div>
                          ) : (
                            <div className="p-3.5 flex items-center justify-between gap-2.5">
                              <p className="text-[11px] text-white/75 leading-snug">
                                {ad.caption}
                              </p>
                              <button
                                type="button"
                                onClick={() => triggerToast(ad.toastCopy)}
                                className="px-3.5 py-1.5 rounded-full theme-cta-btn text-[11px] font-bold shrink-0 cursor-pointer"
                              >
                                {ad.ctaLabel}
                              </button>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* ==================== TAB 4: LOCAL EVENTS & INTEREST FEED ==================== */}
            {activeTab === 'events' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--accent-secondary)]">
                      Massachusetts • IRL Gatherings
                    </span>
                    <h2 className="font-editorial text-2xl text-white">
                      Local Events
                    </h2>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setShowInterestsPicker((prev) => !prev)}
                      className="px-3 py-1.5 rounded-full wood-glass-pill hover:bg-white/15 text-[10px] font-bold text-white cursor-pointer"
                    >
                      Interests ({selectedInterestCategories.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowCreateEventModal(true)}
                      className="px-3 py-1.5 rounded-full theme-cta-btn text-[10px] font-bold flex items-center gap-1 cursor-pointer"
                    >
                      <Plus className="w-3 h-3" />
                      <span>Host</span>
                    </button>
                  </div>
                </div>

                {showInterestsPicker && (
                  <div className="apple-glass-strong rounded-2xl p-3.5 space-y-2 border border-white/15">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--accent-secondary)]">
                      Filter by Your Interests
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {EVENT_INTEREST_CATEGORIES.map((cat) => {
                        const active = selectedInterestCategories.includes(cat.id);
                        return (
                          <button
                            key={cat.id}
                            type="button"
                            onClick={() => toggleInterestCategory(cat.id)}
                            className={`px-2.5 py-1 rounded-full text-[11px] font-semibold cursor-pointer transition-colors ${
                              active
                                ? 'theme-crimson-pill'
                                : 'wood-glass-pill-inner text-white/75 hover:text-white'
                            }`}
                          >
                            {cat.emoji} {cat.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                <div className="space-y-3.5">
                  {eventsList
                    .filter(
                      (ev) =>
                        ev.isHellowEvent ||
                        selectedInterestCategories.includes(ev.category)
                    )
                    .map((ev) => {
                      const isGoing = rsvpedEventIds.includes(ev.id);
                      return (
                        <div
                          key={ev.id}
                          onClick={() => setSelectedEventCard(ev)}
                          className="apple-glass-strong rounded-[28px] overflow-hidden border border-white/15 cursor-pointer group transition-transform active:scale-[0.99]"
                        >
                          <div className="relative h-40 w-full">
                            <img
                              src={ev.image}
                              alt={ev.title}
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                            />
                            <div
                              className="absolute inset-0"
                              style={{
                                background:
                                  'linear-gradient(to bottom, rgba(0,0,0,0.15) 0%, rgba(16,17,22,0.92) 100%)'
                              }}
                            />
                            <div className="absolute top-3 inset-x-3 flex items-center justify-between gap-2">
                              <span className="px-2.5 py-0.5 rounded-full wood-glass-pill text-[9px] font-bold uppercase tracking-wider text-white">
                                {ev.isHellowEvent ? 'HELLOW Event' : ev.category}
                              </span>
                              <span className="px-2.5 py-0.5 rounded-full wood-glass-pill-inner text-[10px] font-semibold text-[var(--accent-secondary)]">
                                {ev.goingCount} Going
                              </span>
                            </div>

                            <div className="absolute bottom-3 inset-x-3.5">
                              <div className="text-[10px] font-semibold uppercase tracking-wider text-[var(--accent-secondary)]">
                                {ev.when}
                              </div>
                              <h3 className="font-editorial text-lg text-white leading-tight mt-0.5">
                                {ev.title}
                              </h3>
                            </div>
                          </div>

                          <div className="p-3.5 flex items-center justify-between gap-2.5">
                            <div className="min-w-0">
                              <p className="text-[11px] font-medium text-white/80 truncate">
                                {ev.where}
                              </p>
                              <p className="text-[10px] text-white/55 truncate mt-0.5">
                                {ev.matchReason}
                              </p>
                            </div>

                            <span
                              className={`px-3.5 py-1.5 rounded-full text-[11px] font-bold shrink-0 ${
                                isGoing ? 'theme-crimson-pill' : 'theme-cta-btn'
                              }`}
                            >
                              {isGoing ? 'Going ✓' : 'Details'}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                </div>
              </div>
            )}
          </div>

          {/* Bottom Horizon Purple Fade Overlay (Gradual Multi-Stop Dissolve Behind Menu) */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-44 z-[115] transition-all duration-500"
            style={{
              background:
                appTheme === 'violet-crimson'
                  ? 'linear-gradient(to top, rgba(76, 79, 206, 0.96) 0%, rgba(64, 67, 178, 0.84) 22%, rgba(52, 54, 158, 0.54) 46%, rgba(36, 38, 96, 0.22) 70%, rgba(24, 25, 48, 0.06) 86%, rgba(20, 21, 24, 0) 100%)'
                  : appTheme === 'silver-azure'
                  ? 'linear-gradient(to top, rgba(0, 136, 204, 0.94) 0%, rgba(28, 152, 214, 0.76) 24%, rgba(51, 163, 219, 0.44) 48%, rgba(82, 132, 164, 0.16) 72%, rgba(94, 94, 94, 0) 100%)'
                  : 'linear-gradient(to top, rgba(19, 53, 41, 0.96) 0%, rgba(32, 82, 62, 0.80) 24%, rgba(45, 106, 79, 0.46) 48%, rgba(16, 44, 34, 0.16) 72%, rgba(6, 13, 10, 0) 100%)'
            }}
          />

          {/* ==================== FLOATING BOTTOM NAVIGATION BAR (ICON-ONLY + CENTER LIQUID GLASS PLUS) ==================== */}
          <nav className="absolute bottom-4 inset-x-5 z-[120] pointer-events-auto">
            {/* Hidden Optical SVG Filter: Frost 0, Refraction 100, Depth 20, Dispersion 100, Light -60° */}
            <svg width="0" height="0" className="absolute pointer-events-none" aria-hidden="true">
              <defs>
                <filter id="appleLiquidGlassLens" x="-20%" y="-20%" width="140%" height="140%" colorInterpolationFilters="sRGB">
                  <feTurbulence
                    type="fractalNoise"
                    baseFrequency="0.022 0.022"
                    numOctaves="2"
                    seed="7"
                    result="lensNoise"
                  />
                  <feGaussianBlur in="lensNoise" stdDeviation="2.5" result="smoothLens" />
                  <feDisplacementMap
                    in="SourceGraphic"
                    in2="smoothLens"
                    scale="18"
                    xChannelSelector="R"
                    yChannelSelector="G"
                    result="refracted"
                  />
                  <feOffset in="refracted" dx="-1.1" dy="-0.7" result="redShift" />
                  <feOffset in="refracted" dx="1.1" dy="0.7" result="blueShift" />
                  <feColorMatrix
                    in="redShift"
                    type="matrix"
                    values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0"
                    result="redOnly"
                  />
                  <feColorMatrix
                    in="refracted"
                    type="matrix"
                    values="0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0"
                    result="greenOnly"
                  />
                  <feColorMatrix
                    in="blueShift"
                    type="matrix"
                    values="0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0"
                    result="blueOnly"
                  />
                  <feBlend mode="screen" in="redOnly" in2="greenOnly" result="rgBlend" />
                  <feBlend mode="screen" in="rgBlend" in2="blueOnly" result="dispersedGlass" />
                </filter>
              </defs>
            </svg>

            <div className="wood-glass-pill rounded-full p-0.5 flex items-center justify-between gap-1 shadow-2xl border border-white/20 overflow-hidden">
              {[
                { id: 'radar', label: 'Radar', icon: Radar },
                { id: 'persona', label: 'Persona', icon: User }
              ].map((tab) => {
                const IconComponent = tab.icon;
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    aria-label={tab.label}
                    title={tab.label}
                    onClick={() => {
                      closeAllOverlays();
                      setActiveTab(tab.id);
                    }}
                    className={`flex-1 h-12 rounded-full flex items-center justify-center transition-all cursor-pointer ${
                      isActive
                        ? 'bg-white text-[#141518] shadow-md'
                        : 'text-white/75 hover:text-white'
                    }`}
                  >
                    <IconComponent className="w-4 h-4 shrink-0" />
                  </button>
                );
              })}

              {/* Center Liquid Glass Circle (+) Button Flush to Menu Edges */}
              <button
                type="button"
                aria-label="Add people to a conversation"
                title="Add people to a conversation"
                onClick={() => {
                  const wasOpen = showQuickConnectSheet;
                  closeAllOverlays();
                  if (!wasOpen) {
                    if (celebrationStyle === 'confetti') {
                      void prepareConnectionAudio().catch(() => {});
                    }
                    setQuickConnectQuery('');
                    setShowQuickConnectSheet(true);
                  }
                }}
                className={`w-12 h-12 mx-0.5 rounded-full liquid-glass-orb text-white flex items-center justify-center shrink-0 transition-all duration-200 cursor-pointer hover:scale-[1.03] active:scale-95 z-10 ${
                  showQuickConnectSheet ? 'ring-2 ring-white/85' : ''
                }`}
              >
                <Plus
                  className={`w-5 h-5 stroke-[2.5] text-white drop-shadow-[0_2px_6px_rgba(0,0,0,0.65)] transition-transform duration-200 ${
                    showQuickConnectSheet ? 'rotate-45' : ''
                  }`}
                />
              </button>

              {[
                { id: 'rewards', label: 'Rewards', icon: Gift },
                { id: 'events', label: 'Events', icon: Compass }
              ].map((tab) => {
                const IconComponent = tab.icon;
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    aria-label={tab.label}
                    title={tab.label}
                    onClick={() => {
                      closeAllOverlays();
                      setActiveTab(tab.id);
                    }}
                    className={`flex-1 h-12 rounded-full flex items-center justify-center transition-all cursor-pointer ${
                      isActive
                        ? 'bg-white text-[#141518] shadow-md'
                        : 'text-white/75 hover:text-white'
                    }`}
                  >
                    <IconComponent className="w-4 h-4 shrink-0" />
                  </button>
                );
              })}
            </div>
          </nav>

          {/* ==================== QUICK CONNECT / ADD PEOPLE TO CONVERSATION SHEET ==================== */}
          {showQuickConnectSheet && (() => {
            const activeConversationPeers = visiblePeers.filter(
              (p) => waveStates[p.id] === 'confirmed'
            );

            return (
              <div
                onClick={() => setShowQuickConnectSheet(false)}
                className="absolute inset-0 z-[78] bg-black/82 backdrop-blur-md flex items-end justify-center p-4 pb-24"
              >
                <div
                  onClick={(e) => e.stopPropagation()}
                  className="w-full apple-glass-strong rounded-[32px] p-5 space-y-3.5 shadow-2xl text-white border border-white/25 max-h-[78%] flex flex-col overflow-hidden"
                >
                  <div className="flex items-center justify-between gap-2 shrink-0">
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--accent-secondary)]">
                        {activeConversationPeers.length > 0
                          ? `Active Chat (${activeConversationPeers.length})`
                          : 'Nearby Proximity Connect'}
                      </span>
                      <h3 className="font-editorial text-xl text-white leading-tight">
                        Add People to Conversation
                      </h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowQuickConnectSheet(false)}
                      className="p-1.5 rounded-full wood-glass-pill hover:bg-[#EF1E5A] cursor-pointer"
                    >
                      <X className="w-4 h-4 text-white" />
                    </button>
                  </div>

                  {/* Search Nearby People */}
                  <div className="relative shrink-0">
                    <Search className="w-3.5 h-3.5 text-white/50 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={quickConnectQuery}
                      onChange={(e) => setQuickConnectQuery(e.target.value)}
                      placeholder="Search by name or @username..."
                      style={{ backgroundColor: 'transparent' }}
                      className="w-full pl-9 pr-3.5 py-2.5 rounded-full wood-glass-pill text-xs text-white placeholder:text-white/45 focus:outline-none focus:ring-1 focus:ring-white/45"
                    />
                  </div>

                  <div className="flex-1 overflow-y-auto no-scrollbar space-y-2 pr-0.5">
                    {quickConnectPeers.map((peer) => {
                      const status = waveStates[peer.id];
                      const isConnected = status === 'confirmed';
                      const isWaved = status === 'waved';

                      return (
                        <div
                          key={`qc-${peer.id}`}
                          className={`p-3 rounded-2xl flex items-center justify-between gap-2.5 ${
                            isConnected ? 'red-glass' : 'wood-glass-pill'
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => {
                              setShowQuickConnectSheet(false);
                              setSelectedPeer(peer);
                            }}
                            className="flex items-center gap-2.5 min-w-0 text-left cursor-pointer"
                          >
                            <img
                              src={peer.photo}
                              alt={peer.name}
                              className="w-10 h-10 rounded-full object-cover border border-white/30 shrink-0"
                            />
                            <div className="min-w-0">
                              <div className="text-xs font-bold text-white truncate">
                                {peer.name}
                              </div>
                              <div className="text-[10px] text-white/70 truncate">
                                @{peer.username} • {peer.distanceLabel}
                              </div>
                            </div>
                          </button>

                          {isConnected ? (
                            <span className="px-2.5 py-1 rounded-full bg-white/20 text-[10px] font-bold text-white shrink-0">
                              In Chat ✓
                            </span>
                          ) : isWaved ? (
                            <button
                              type="button"
                              onClick={() => {
                                setShowQuickConnectSheet(false);
                                handlePhoneTapHandshake(peer);
                              }}
                              className="px-3 py-1.5 rounded-full theme-crimson-pill text-[10px] font-bold shrink-0 cursor-pointer"
                            >
                              Touch Phones
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => {
                                setShowQuickConnectSheet(false);
                                handleConfirmHello(peer);
                              }}
                              className="px-3 py-1.5 rounded-full theme-cta-btn text-[10px] font-bold flex items-center gap-1 shrink-0 cursor-pointer"
                            >
                              <Plus className="w-3 h-3" />
                              <span>
                                {activeConversationPeers.length > 0 ? 'Add' : 'Connect'}
                              </span>
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            );
          })()}

          {/* ==================== PEER PROFILE & ICEBREAKERS SHEET MODAL ==================== */}
          {selectedPeer && (
            <div
              onClick={() => setSelectedPeer(null)}
              className="absolute inset-0 z-50 bg-black/82 backdrop-blur-md flex items-end justify-center"
            >
              <div
                onClick={(e) => e.stopPropagation()}
                className="relative w-full h-[92%] bg-[var(--surface-top)] rounded-t-[36px] border-t border-white/20 flex flex-col overflow-hidden shadow-2xl"
              >
                {/* Pinned Top-Right Glass Close (X) Button with Generous Margin — Always Visible While Scrolling */}
                <button
                  type="button"
                  onClick={() => setSelectedPeer(null)}
                  aria-label="Close profile"
                  className="absolute top-5 right-5 z-[60] w-10 h-10 rounded-full bg-black/60 backdrop-blur-xl border border-white/35 hover:bg-[#EF1E5A] hover:border-white/60 flex items-center justify-center text-white cursor-pointer transition-all shadow-[0_8px_24px_rgba(0,0,0,0.65)]"
                >
                  <X className="w-4 h-4 stroke-[2.5]" />
                </button>

                <div className="flex-1 overflow-y-auto no-scrollbar">
                  {/* Peer Hero Photo */}
                  <div className="relative h-72 w-full">
                    <img
                      src={selectedPeer.photo}
                      alt={selectedPeer.name}
                      className="w-full h-full object-cover object-top"
                    />
                    <div
                      className="absolute inset-0"
                      style={{
                        background:
                          'linear-gradient(to bottom, rgba(16,17,22,0.2) 0%, rgba(16,17,22,0.55) 55%, var(--surface-top) 100%)'
                      }}
                    />

                    <div className="absolute bottom-3 inset-x-5 flex items-end justify-between gap-2">
                      <div>
                        <span className="inline-block px-2.5 py-0.5 rounded-full wood-glass-pill-inner text-[10px] font-semibold text-[var(--accent-secondary)] mb-1">
                          @{selectedPeer.username} • {selectedPeer.distanceLabel}
                        </span>
                        <h3 className="font-editorial text-3xl text-white leading-none">
                          {selectedPeer.name}
                        </h3>
                        <p className="text-xs text-white/75 mt-1">
                          {selectedPeer.venueSpot}
                        </p>
                      </div>

                      <span className="px-3 py-1 rounded-full theme-crimson-pill text-xs font-bold shrink-0">
                        {selectedPeer.matchScore}% Match
                      </span>
                    </div>
                  </div>

                  <div className="px-5 pt-2 pb-6 space-y-4">
                    {/* Aggregated Common Ground Glass Box (Between Identity/Location & Icebreakers) */}
                    {selectedPeer.commonGround && selectedPeer.commonGround.length > 0 && (
                      <div className="apple-glass-strong rounded-[26px] p-4 space-y-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[10px] font-semibold uppercase tracking-wider text-[var(--accent-secondary)] flex items-center gap-1.5">
                            <Sparkles className="w-3 h-3 shrink-0" />
                            <span>Common Ground with {displayName}</span>
                          </span>
                          <span className="px-2 py-0.5 rounded-full wood-glass-pill-inner text-[9px] font-semibold text-white/80">
                            Why Connect
                          </span>
                        </div>

                        <ul className="space-y-2 pt-0.5">
                          {selectedPeer.commonGround.map((reason, rIdx) => (
                            <li
                              key={rIdx}
                              className="flex items-start gap-2.5 text-xs text-white/90 leading-relaxed"
                            >
                              <span
                                className={`w-1.5 h-1.5 rounded-full mt-1.5 shrink-0 ${
                                  appTheme === 'violet-crimson'
                                    ? 'bg-[#EF1E5A] shadow-[0_0_8px_rgba(239,30,90,0.85)]'
                                    : 'bg-[#95D5B2] shadow-[0_0_8px_rgba(149,213,178,0.85)]'
                                }`}
                              />
                              <span>{reason}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {/* Peer's Icebreakers & Recent Posts (Above Event RSVPs) */}
                    <div className="space-y-2.5">
                      <span className="text-[10px] font-semibold uppercase tracking-wider text-white/75 px-1">
                        {selectedPeer.name}’s Icebreakers & Recent Posts
                      </span>

                      {selectedPeer.icebreakers.map((item, idx) => (
                        <div
                          key={idx}
                          className="apple-glass-strong relative overflow-hidden rounded-2xl p-3.5 space-y-2"
                        >
                          {item.media && (
                            <div className="pointer-events-none absolute inset-0 rounded-[inherit] overflow-hidden">
                              <img
                                src={
                                  item.media.type === 'video'
                                    ? item.media.poster
                                    : item.media.url
                                }
                                alt=""
                                aria-hidden="true"
                                className="absolute inset-0 w-full h-full object-cover blur-[2px] scale-[1.03] opacity-50"
                              />
                              <div className="absolute inset-0 bg-gradient-to-br from-black/72 via-black/60 to-black/85" />
                            </div>
                          )}

                          <div className="relative z-10 flex items-center justify-between gap-2">
                            <span
                              className={`text-[10px] font-semibold uppercase tracking-wider drop-shadow-[0_1px_4px_rgba(0,0,0,0.95)] ${
                                appTheme === 'violet-crimson'
                                  ? 'text-[#EF1E5A]'
                                  : 'text-[var(--accent-secondary)]'
                              }`}
                            >
                              {item.platform} • {item.topic}
                            </span>

                            {item.media && (
                              <button
                                type="button"
                                onClick={() =>
                                  setActiveMediaLightbox({
                                    ...item.media,
                                    peerName: selectedPeer.name,
                                    topic: item.topic,
                                    platform: item.platform
                                  })
                                }
                                className="flex items-center gap-1.5 pl-1 pr-2.5 py-1 rounded-full wood-glass-pill hover:bg-[#EF1E5A] transition-all cursor-pointer group"
                              >
                                <span className="relative w-5 h-5 rounded-full overflow-hidden shrink-0">
                                  <img
                                    src={
                                      item.media.type === 'video'
                                        ? item.media.poster
                                        : item.media.url
                                    }
                                    alt={item.topic}
                                    className="w-full h-full object-cover"
                                  />
                                </span>
                                <span className="text-[10px] font-semibold text-white">
                                  {item.media.type === 'video' ? 'Watch' : 'View'}
                                </span>
                              </button>
                            )}
                          </div>

                          <p className="relative z-10 text-xs text-white/95 font-normal leading-relaxed">
                            {item.prompt}
                          </p>

                          <div className="relative z-10 p-2.5 rounded-xl wood-glass-pill-inner text-[11px] text-white drop-shadow-[0_1px_4px_rgba(0,0,0,0.95)]">
                            <span className="font-semibold">Opener: </span>“{item.opener}”
                          </div>
                        </div>
                      ))}
                    </div>

                    {/* Peer's RSVP'd Events (Below Icebreakers) */}
                    {(() => {
                      const peerAttendingEvents = eventsList.filter((ev) =>
                        (ev.attendees || []).some(
                          (guestName) =>
                            guestName.toLowerCase() === selectedPeer.name.toLowerCase()
                        )
                      );
                      if (peerAttendingEvents.length === 0) return null;

                      return (
                        <div className="space-y-2.5">
                          {peerAttendingEvents.map((peerEv) => (
                            <button
                              key={`peer-rsvp-${selectedPeer.id}-${peerEv.id}`}
                              type="button"
                              onClick={() => {
                                setSelectedPeer(null);
                                setSelectedEventCard(peerEv);
                              }}
                              className="w-full apple-glass-strong rounded-[26px] p-4 text-left transition-all hover:bg-white/10 active:scale-[0.99] cursor-pointer flex items-center justify-between gap-3 group"
                            >
                              <div className="min-w-0 space-y-1">
                                <span className="inline-block text-[10px] font-bold uppercase tracking-widest text-[var(--accent-secondary)]">
                                  Event RSVP
                                </span>
                                <h4 className="font-editorial text-lg text-white leading-snug truncate group-hover:text-[var(--accent-secondary)] transition-colors">
                                  {peerEv.title}
                                </h4>
                                <p className="text-xs font-medium text-white/75">
                                  {peerEv.when}
                                </p>
                              </div>

                              <span className="w-9 h-9 rounded-full wood-glass-pill-inner group-hover:bg-[#EF1E5A] flex items-center justify-center text-white shrink-0 transition-colors">
                                <ChevronRight className="w-4 h-4" />
                              </span>
                            </button>
                          ))}
                        </div>
                      );
                    })()}
                  </div>
                </div>

                {/* Sticky Bottom Connection & Live Conversation Controls */}
                <div className="p-4 pb-24 border-t border-white/10 bg-[var(--surface-top)]/90 backdrop-blur-xl">
                  {(!waveStates[selectedPeer.id] || waveStates[selectedPeer.id] === 'idle') && (
                    <button
                      type="button"
                      onClick={() => handleSendWave(selectedPeer)}
                      className="w-full py-3 rounded-full theme-cta-btn text-xs font-semibold flex items-center justify-center gap-1.5 shadow-md cursor-pointer"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>Send Wave to Connect</span>
                    </button>
                  )}

                  {waveStates[selectedPeer.id] === 'waved' && (
                    <div className="p-3.5 rounded-2xl wood-glass-pill space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <div className="text-xs text-white/90">
                          Wave accepted by <strong className="text-white">{selectedPeer.name}</strong>
                        </div>
                        <span className="px-2 py-0.5 rounded-full wood-glass-pill-inner text-[9px] font-semibold uppercase tracking-wider text-[#A5A6FF] flex items-center gap-1 shrink-0">
                          <Radio className="w-2.5 h-2.5 animate-pulse" />
                          <span>NFC / UWB Listening</span>
                        </span>
                      </div>

                      <div className="py-2.5 px-3.5 rounded-2xl text-xs font-semibold flex items-center justify-between gap-2 animate-tap-phone-alert">
                        <div className="flex items-center gap-2 min-w-0">
                          <Smartphone className="w-4 h-4 shrink-0" />
                          <span className="leading-snug">
                            Draw close & touch tops of iPhones together to connect
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => handlePhoneTapHandshake(selectedPeer)}
                          title="Developer simulator trigger when testing on desktop without two phones"
                          className="px-2.5 py-1 rounded-full bg-black/45 hover:bg-black/70 text-[9px] font-bold uppercase tracking-wider text-white/90 shrink-0 cursor-pointer"
                        >
                          Dev Tap
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* ==================== MUTUAL REDEMPTION QR PASS MODAL ==================== */}
          {activeRedemption && (
            <div
              onClick={() => setActiveRedemption(null)}
              className="absolute inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-5"
            >
              <div
                onClick={(e) => e.stopPropagation()}
                className="w-full apple-glass-strong rounded-[32px] p-5 space-y-4 shadow-2xl text-center"
              >
                <div className="flex items-center justify-between">
                  <span className="px-2.5 py-0.5 rounded-full theme-crimson-pill text-[10px] font-semibold uppercase tracking-wider">
                    2-Person Mutual Pass
                  </span>
                  <button
                    type="button"
                    onClick={() => setActiveRedemption(null)}
                    className="p-1.5 rounded-full wood-glass-pill hover:bg-[#EF1E5A] cursor-pointer"
                  >
                    <X className="w-4 h-4 text-white" />
                  </button>
                </div>

                <div>
                  <h3 className="font-editorial text-2xl text-white">
                    {activeRedemption.partner}
                  </h3>
                  <p className="text-xs text-[var(--accent-secondary)] font-medium mt-0.5">
                    {activeRedemption.offer}
                  </p>
                </div>

                <div className="w-40 h-40 mx-auto rounded-3xl bg-white text-[#141518] flex flex-col items-center justify-center p-3 shadow-lg">
                  <QrCode className="w-24 h-24" />
                  <span className="text-[10px] font-bold tracking-widest mt-1">
                    HLW-{activeRedemption.pointsCost}-IRL
                  </span>
                </div>

                <p className="text-[11px] text-white/75 leading-relaxed">
                  Show this pass together at the counter to redeem your shared reward.
                </p>

                <button
                  type="button"
                  onClick={() => setActiveRedemption(null)}
                  className="w-full py-2.5 rounded-full theme-cta-btn text-xs font-semibold cursor-pointer"
                >
                  Done
                </button>
              </div>
            </div>
          )}

          {/* ==================== SHARE CONTACT QR CODE MODAL (IPHONE & ANDROID VCARD) ==================== */}
          {showShareContactModal && (() => {
            const vcardPayload = buildVCardString();
            const qrImageUrl = `https://api.qrserver.com/v1/create-qr-code/?size=240x240&margin=8&data=${encodeURIComponent(
              vcardPayload
            )}`;

            return (
              <div
                onClick={() => setShowShareContactModal(false)}
                className="absolute inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-5"
              >
                <div
                  onClick={(e) => e.stopPropagation()}
                  className="w-full apple-glass-strong rounded-[32px] p-5 space-y-4 shadow-2xl text-center text-white"
                >
                  <div className="flex items-center justify-between">
                    <span className="px-2.5 py-0.5 rounded-full theme-crimson-pill text-[10px] font-semibold uppercase tracking-wider">
                      iOS & Android Contact QR
                    </span>
                    <button
                      type="button"
                      onClick={() => setShowShareContactModal(false)}
                      className="p-1.5 rounded-full wood-glass-pill hover:bg-[#EF1E5A] cursor-pointer"
                    >
                      <X className="w-4 h-4 text-white" />
                    </button>
                  </div>

                  <div className="flex flex-col items-center space-y-1">
                    <img
                      src={profilePhoto}
                      alt={displayName}
                      style={{
                        objectPosition: `${photoCrop.x}% ${photoCrop.y}%`,
                        transform: `scale(${photoCrop.zoom})`
                      }}
                      className="w-14 h-14 rounded-2xl object-cover border border-white/30 shadow-md mb-1"
                    />
                    <h3 className="font-editorial text-2xl text-white leading-tight">
                      {displayName}
                    </h3>
                    <p className="text-[11px] font-semibold text-[var(--accent-secondary)]">
                      @{username} {profession ? `• ${profession}` : ''}
                    </p>
                  </div>

                  <div className="w-44 h-44 mx-auto rounded-3xl bg-white p-3 flex flex-col items-center justify-center shadow-xl">
                    <img
                      src={qrImageUrl}
                      alt={`Scan to save ${displayName}'s contact`}
                      className="w-full h-full object-contain rounded-xl"
                    />
                  </div>

                  <div className="p-3 rounded-2xl wood-glass-pill-inner text-left space-y-1.5 text-[11px]">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--accent-secondary)]">
                        Private Contact Details Shared
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setShowShareContactModal(false);
                          openEditProfile();
                        }}
                        className="text-[10px] font-semibold text-white/75 hover:text-white underline cursor-pointer"
                      >
                        Edit
                      </button>
                    </div>
                    {contactPhone && (
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-white/60">Phone</span>
                        <span className="font-semibold text-white truncate blur-[4px] select-none">
                          {contactPhone}
                        </span>
                      </div>
                    )}
                    {contactWorkEmail && (
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-white/60">Work Email</span>
                        <span className="font-semibold text-white truncate blur-[4px] select-none">
                          {contactWorkEmail}
                        </span>
                      </div>
                    )}
                    {contactAddress && (
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-white/60 shrink-0">Address</span>
                        <span className="font-semibold text-white truncate blur-[4px] select-none">
                          {contactAddress}
                        </span>
                      </div>
                    )}
                  </div>

                  <p className="text-[11px] text-white/75 leading-relaxed px-2">
                    Hidden on your public profile—only shared when someone scans your{' '}
                    <strong className="text-white">iPhone</strong> or{' '}
                    <strong className="text-white">Android</strong> QR code.
                  </p>

                  <div className="flex items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={handleDownloadVCard}
                      className="flex-1 py-2.5 rounded-full wood-glass-pill hover:bg-white/15 text-xs font-semibold text-white flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                    >
                      <Download className="w-3.5 h-3.5 text-[var(--accent-secondary)]" />
                      <span>Save .vcf Card</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowShareContactModal(false)}
                      className="flex-1 py-2.5 rounded-full theme-cta-btn text-xs font-semibold cursor-pointer"
                    >
                      Done
                    </button>
                  </div>
                </div>
              </div>
            );
          })()}

          {/* ==================== EVENT DETAIL & RSVP SHEET MODAL ==================== */}
          {selectedEventCard && (() => {
            const liveEvent =
              eventsList.find((item) => item.id === selectedEventCard.id) ||
              selectedEventCard;
            const isUserGoing = rsvpedEventIds.includes(liveEvent.id);
            const attendeeNames = liveEvent.attendees || [];
            const isPaidTicket =
              liveEvent.cost &&
              liveEvent.cost.toLowerCase() !== 'free' &&
              liveEvent.cost !== '$0';

            return (
              <div
                onClick={() => setSelectedEventCard(null)}
                className="absolute inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-5"
              >
                <div
                  onClick={(e) => e.stopPropagation()}
                  className="w-full apple-glass-strong rounded-[32px] overflow-hidden shadow-2xl text-white max-h-[90%] flex flex-col"
                >
                  <div className="px-4 py-2.5 flex items-center justify-between border-b border-white/10 shrink-0">
                    <div className="flex items-center gap-1.5">
                      <span className="px-2.5 py-0.5 rounded-full theme-crimson-pill text-[9px] font-bold uppercase tracking-wider">
                        {liveEvent.isHellowEvent ? 'HELLOW Event' : liveEvent.category}
                      </span>
                      <span className="px-2 py-0.5 rounded-full wood-glass-pill-inner text-[9px] font-semibold text-[#FF8A5B]">
                        {liveEvent.source} • {liveEvent.stateCode}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSelectedEventCard(null)}
                      aria-label="Close event details"
                      className="w-8 h-8 rounded-full wood-glass-pill hover:bg-[#EF1E5A] flex items-center justify-center text-white cursor-pointer transition-colors shrink-0"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="overflow-y-auto no-scrollbar">
                    <div className="relative h-44 w-full">
                      <img
                        src={liveEvent.image}
                        alt={liveEvent.title}
                        className="w-full h-full object-cover"
                      />
                      <div
                        className="absolute inset-0"
                        style={{
                          background:
                            'linear-gradient(to bottom, rgba(0,0,0,0.12) 0%, rgba(0,0,0,0.88) 100%)'
                        }}
                      />

                      <div className="absolute bottom-3.5 inset-x-4">
                        <h3 className="font-editorial text-xl text-white leading-snug">
                          {liveEvent.title}
                        </h3>
                      </div>
                    </div>

                    <div className="p-5 space-y-3.5">
                      {liveEvent.description && (
                        <p className="text-xs text-white/85 leading-relaxed">
                          {liveEvent.description}
                        </p>
                      )}

                      <div className="p-3 rounded-2xl wood-glass-pill space-y-1.5 text-xs">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-white/65">Host</span>
                          <span className="font-semibold text-white">
                            {liveEvent.host || liveEvent.publisher}
                          </span>
                        </div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-white/65">Category</span>
                          <span className="font-semibold text-white">
                            {liveEvent.category}
                          </span>
                        </div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-white/65">Date & Time</span>
                          <span className="font-semibold text-white">{liveEvent.when}</span>
                        </div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-white/65">Location</span>
                          <span className="font-semibold text-white">{liveEvent.where}</span>
                        </div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-white/65">Admission</span>
                          <span className="font-semibold text-[var(--accent-secondary)]">
                            {liveEvent.cost || 'Free'}
                            {isPaidTicket ? ' • Stripe Checkout' : ''}
                          </span>
                        </div>
                        {liveEvent.eventbriteUrl && (
                          <div className="flex items-center justify-between gap-2 pt-1 border-t border-white/10">
                            <span className="text-white/65 shrink-0">Event Page</span>
                            <a
                              href={liveEvent.eventbriteUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 font-semibold text-[#FF8A5B] hover:underline"
                            >
                              <span>Open on Eventbrite</span>
                              <ArrowUpRight className="w-3.5 h-3.5" />
                            </a>
                          </div>
                        )}
                      </div>

                      {/* RSVP Guest Roster (Shows Everybody's Name Who RSVP'd) */}
                      <div className="p-3 rounded-2xl wood-glass-pill-inner space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--accent-secondary)]">
                            Who’s Going ({attendeeNames.length})
                          </span>
                          <span className="text-[10px] text-white/60">
                            Shown on RSVP’d profile cards
                          </span>
                        </div>

                        {attendeeNames.length === 0 ? (
                          <p className="text-[11px] text-white/65">
                            Be the first to RSVP—your name & event badge will appear here.
                          </p>
                        ) : (
                          <div className="flex flex-wrap gap-1.5">
                            {attendeeNames.map((guestName, gIdx) => {
                              const matchingPeer = visiblePeers.find(
                                (p) => p.name.toLowerCase() === guestName.toLowerCase()
                              );
                              return (
                                <button
                                  key={`${guestName}-${gIdx}`}
                                  type="button"
                                  onClick={() => {
                                    if (matchingPeer) {
                                      setSelectedEventCard(null);
                                      setSelectedPeer(matchingPeer);
                                    } else if (
                                      guestName.toLowerCase() === displayName.toLowerCase()
                                    ) {
                                      setSelectedEventCard(null);
                                      setActiveTab('persona');
                                    }
                                  }}
                                  className={`px-2.5 py-1 rounded-full text-[11px] font-semibold flex items-center gap-1.5 transition-colors ${
                                    guestName.toLowerCase() === displayName.toLowerCase()
                                      ? 'theme-crimson-pill cursor-pointer'
                                      : matchingPeer
                                      ? 'wood-glass-pill hover:bg-[#EF1E5A] text-white cursor-pointer'
                                      : 'wood-glass-pill text-white/85'
                                  }`}
                                >
                                  <span className="w-1.5 h-1.5 rounded-full bg-current" />
                                  <span>{guestName}</span>
                                </button>
                              );
                            })}
                          </div>
                        )}
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            if (isUserGoing) {
                              setRsvpedEventIds((prev) =>
                                prev.filter((id) => id !== liveEvent.id)
                              );
                              setEventsList((prev) =>
                                prev.map((ev) =>
                                  ev.id === liveEvent.id
                                    ? {
                                        ...ev,
                                        goingCount: Math.max(0, (ev.goingCount || 1) - 1),
                                        attendees: (ev.attendees || []).filter(
                                          (n) => n !== displayName
                                        )
                                      }
                                    : ev
                                )
                              );
                              triggerToast(`Removed RSVP for ${liveEvent.title}`);
                            } else {
                              setRsvpedEventIds((prev) => [...prev, liveEvent.id]);
                              setEventsList((prev) =>
                                prev.map((ev) =>
                                  ev.id === liveEvent.id
                                    ? {
                                        ...ev,
                                        goingCount: (ev.goingCount || 0) + 1,
                                        attendees: Array.from(
                                          new Set([...(ev.attendees || []), displayName])
                                        )
                                      }
                                    : ev
                                )
                              );
                              triggerToast(
                                isPaidTicket
                                  ? `Stripe ticket reserved (${liveEvent.cost}) for ${liveEvent.title}! Added Event RSVP to your profile.`
                                  : `You're going to ${liveEvent.title}! Added Event RSVP to your profile.`
                              );
                            }
                            setSelectedEventCard(null);
                          }}
                          className="flex-1 py-2.5 rounded-full theme-cta-btn text-xs font-semibold cursor-pointer"
                        >
                          {isUserGoing
                            ? 'Cancel RSVP'
                            : isPaidTicket
                            ? `RSVP & Pay ${liveEvent.cost} (Stripe)`
                            : `RSVP to Event (${attendeeNames.length} Going)`}
                        </button>

                        {liveEvent.eventbriteUrl && (
                          <a
                            href={liveEvent.eventbriteUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="px-4 py-2.5 rounded-full wood-glass-pill hover:bg-[#EF1E5A] text-xs font-semibold text-white inline-flex items-center gap-1 shrink-0 transition-colors"
                          >
                            <span>Eventbrite</span>
                            <ArrowUpRight className="w-3.5 h-3.5" />
                          </a>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            );
          })()}

          {/* ==================== CREATE HELLOW EVENT MODAL ==================== */}
          {showCreateEventModal && (
            <div
              onClick={() => setShowCreateEventModal(false)}
              className="absolute inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-5"
            >
              <form
                onClick={(e) => e.stopPropagation()}
                onSubmit={handleCreateHellowEvent}
                className="w-full apple-glass-strong rounded-[30px] p-5 space-y-3.5 shadow-2xl max-h-[90%] overflow-y-auto no-scrollbar text-white"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-[#EF1E5A]">
                      HELLOW Event Category
                    </span>
                    <h3 className="font-editorial text-xl text-white">
                      Create an Event
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowCreateEventModal(false)}
                    className="p-1.5 rounded-full wood-glass-pill hover:bg-[#EF1E5A] cursor-pointer"
                  >
                    <X className="w-4 h-4 text-white" />
                  </button>
                </div>

                <div className="space-y-2.5">
                  <div>
                    <label className="block text-[10px] font-semibold uppercase tracking-wider text-white/75 mb-1">
                      Event Name
                    </label>
                    <input
                      type="text"
                      required
                      value={newEventForm.title}
                      onChange={(e) =>
                        setNewEventForm((prev) => ({ ...prev, title: e.target.value }))
                      }
                      placeholder="e.g., Rooftop Vinyl & Espresso Social"
                      style={{ backgroundColor: 'transparent' }}
                      className="w-full px-3.5 py-2.5 rounded-2xl wood-glass-pill text-xs font-semibold text-white placeholder:text-white/40 focus:outline-none focus:ring-1 focus:ring-white/50"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[10px] font-semibold uppercase tracking-wider text-white/75 mb-1">
                        Host
                      </label>
                      <input
                        type="text"
                        required
                        value={newEventForm.host}
                        onChange={(e) =>
                          setNewEventForm((prev) => ({ ...prev, host: e.target.value }))
                        }
                        placeholder={displayName}
                        style={{ backgroundColor: 'transparent' }}
                        className="w-full px-3 py-2.5 rounded-2xl wood-glass-pill text-xs font-semibold text-white placeholder:text-white/40 focus:outline-none focus:ring-1 focus:ring-white/50"
                      />
                    </div>

                    <div>
                      <label className="block text-[10px] font-semibold uppercase tracking-wider text-white/75 mb-1">
                        Category
                      </label>
                      <select
                        value={newEventForm.category}
                        onChange={(e) =>
                          setNewEventForm((prev) => ({
                            ...prev,
                            category: e.target.value
                          }))
                        }
                        className="w-full px-3 py-2.5 rounded-2xl wood-glass-pill text-xs font-semibold text-white bg-[#141518] focus:outline-none focus:ring-1 focus:ring-white/50 cursor-pointer"
                      >
                        {EVENT_INTEREST_CATEGORIES.map((cat) => (
                          <option
                            key={cat.id}
                            value={cat.id}
                            className="bg-[#141518] text-white"
                          >
                            {cat.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-[10px] font-semibold uppercase tracking-wider text-white/75 mb-1">
                      Description
                    </label>
                    <textarea
                      rows={2}
                      value={newEventForm.description}
                      onChange={(e) =>
                        setNewEventForm((prev) => ({
                          ...prev,
                          description: e.target.value
                        }))
                      }
                      placeholder="What's the vibe, agenda, or meetup spot?"
                      style={{ backgroundColor: 'transparent' }}
                      className="w-full px-3.5 py-2 rounded-2xl wood-glass-pill text-xs text-white placeholder:text-white/40 focus:outline-none focus:ring-1 focus:ring-white/50 resize-none"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-semibold uppercase tracking-wider text-white/75 mb-1">
                      Location
                    </label>
                    <input
                      type="text"
                      required
                      value={newEventForm.where}
                      onChange={(e) =>
                        setNewEventForm((prev) => ({ ...prev, where: e.target.value }))
                      }
                      placeholder="11 Salem St, Medford, MA"
                      style={{ backgroundColor: 'transparent' }}
                      className="w-full px-3.5 py-2.5 rounded-2xl wood-glass-pill text-xs font-semibold text-white placeholder:text-white/40 focus:outline-none focus:ring-1 focus:ring-white/50"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[10px] font-semibold uppercase tracking-wider text-white/75 mb-1">
                        Date & Time
                      </label>
                      <input
                        type="text"
                        required
                        value={newEventForm.when}
                        onChange={(e) =>
                          setNewEventForm((prev) => ({ ...prev, when: e.target.value }))
                        }
                        placeholder="Fri • 7:00 PM"
                        style={{ backgroundColor: 'transparent' }}
                        className="w-full px-3 py-2.5 rounded-2xl wood-glass-pill text-xs font-semibold text-white placeholder:text-white/40 focus:outline-none focus:ring-1 focus:ring-white/50"
                      />
                    </div>

                    <div>
                      <label className="flex items-center justify-between text-[10px] font-semibold uppercase tracking-wider text-white/75 mb-1">
                        <span>Cost</span>
                        <span className="text-[9px] text-[var(--accent-secondary)]">
                          Stripe Ready
                        </span>
                      </label>
                      <input
                        type="text"
                        value={newEventForm.cost}
                        onChange={(e) =>
                          setNewEventForm((prev) => ({ ...prev, cost: e.target.value }))
                        }
                        placeholder="Free or $15"
                        style={{ backgroundColor: 'transparent' }}
                        className="w-full px-3 py-2.5 rounded-2xl wood-glass-pill text-xs font-semibold text-white placeholder:text-white/40 focus:outline-none focus:ring-1 focus:ring-white/50"
                      />
                    </div>
                  </div>
                </div>

                <div className="p-2.5 rounded-2xl wood-glass-pill-inner text-[10px] text-white/75 leading-relaxed">
                  Published under <strong className="text-white">HELLOW Events</strong>. Everyone who RSVPs will appear by name on the event roster and display this event on their profile card.
                </div>

                <div className="flex items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setShowCreateEventModal(false)}
                    className="flex-1 py-2.5 rounded-full wood-glass-pill hover:bg-white/15 text-white/80 text-xs font-semibold cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="flex-1 py-2.5 rounded-full theme-cta-btn text-xs font-semibold shadow-sm cursor-pointer"
                  >
                    Publish HELLOW Event
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* ==================== ICEBREAKER MEDIA LIGHTBOX MODAL ==================== */}
          {activeMediaLightbox && (
            <div
              onClick={() => setActiveMediaLightbox(null)}
              className="absolute inset-0 z-50 bg-black/88 backdrop-blur-md flex items-center justify-center p-5"
            >
              <div
                onClick={(e) => e.stopPropagation()}
                className="w-full apple-glass-strong rounded-[30px] overflow-hidden shadow-2xl"
              >
                <div className="p-4 flex items-center justify-between border-b border-white/10">
                  <div>
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-[var(--accent-secondary)]">
                      {activeMediaLightbox.platform} • {activeMediaLightbox.peerName}
                    </span>
                    <h4 className="text-sm font-semibold text-white">
                      {activeMediaLightbox.topic}
                    </h4>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveMediaLightbox(null)}
                    className="p-1.5 rounded-full wood-glass-pill hover:bg-[#EF1E5A] cursor-pointer"
                  >
                    <X className="w-4 h-4 text-white" />
                  </button>
                </div>

                <div className="relative aspect-square w-full bg-black">
                  {activeMediaLightbox.type === 'video' ? (
                    activeMediaLightbox.embedUrl ? (
                      <iframe
                        src={activeMediaLightbox.embedUrl}
                        title={activeMediaLightbox.topic || 'Embedded video'}
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                        allowFullScreen
                        className="w-full h-full border-0"
                      />
                    ) : (
                      <video
                        key={activeMediaLightbox.videoUrl}
                        src={activeMediaLightbox.videoUrl}
                        poster={activeMediaLightbox.poster}
                        controls
                        autoPlay
                        playsInline
                        className="w-full h-full object-contain bg-black"
                      />
                    )
                  ) : (
                    <img
                      src={activeMediaLightbox.url}
                      alt={activeMediaLightbox.topic}
                      style={
                        activeMediaLightbox.crop
                          ? {
                              objectPosition: `${activeMediaLightbox.crop.x}% ${activeMediaLightbox.crop.y}%`,
                              transform: `scale(${activeMediaLightbox.crop.zoom})`
                            }
                          : undefined
                      }
                      className="w-full h-full object-cover"
                    />
                  )}
                </div>

                <div className="p-4 space-y-1">
                  <p className="text-xs text-white/90">{activeMediaLightbox.caption}</p>
                  <p className="text-[10px] text-white/55">{activeMediaLightbox.timestamp}</p>
                </div>
              </div>
            </div>
          )}

          {/* ==================== EDIT PROFILE & THEME SETTINGS MODAL ==================== */}
          {showEditProfileModal && (
            <div
              onClick={() => setShowEditProfileModal(false)}
              className="absolute inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-5 pt-14 pb-24"
            >
              <form
                onClick={(e) => e.stopPropagation()}
                onSubmit={handleSaveProfileIdentity}
                className="w-full apple-glass-strong rounded-[30px] shadow-2xl max-h-full flex flex-col overflow-hidden"
              >
                <div className="px-5 pt-5 pb-3 flex items-center justify-between border-b border-white/10 shrink-0">
                  <div>
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-[var(--accent-secondary)]">
                      Persona Settings
                    </span>
                    <h3 className="font-editorial text-xl text-white">
                      Edit Profile & Theme
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowEditProfileModal(false)}
                    className="p-1.5 rounded-full wood-glass-pill hover:bg-[#EF1E5A] cursor-pointer"
                  >
                    <X className="w-4 h-4 text-white" />
                  </button>
                </div>

                <div className="flex-1 overflow-y-auto no-scrollbar px-5 py-4 space-y-4">
                  <div className="flex items-center gap-3 p-3 rounded-2xl wood-glass-pill">
                    <img
                      src={profilePhoto}
                      alt={displayName}
                      style={{
                        objectPosition: `${photoCrop.x}% ${photoCrop.y}%`,
                        transform: `scale(${Math.max(1.02, photoCrop.zoom)})`,
                        transformOrigin: 'center top'
                      }}
                      className="w-14 h-14 rounded-2xl object-cover border border-white/25 shrink-0"
                    />
                    <div className="flex-1 space-y-1.5">
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => photoInputRef.current?.click()}
                          className="px-3 py-1.5 rounded-full wood-glass-pill-inner hover:bg-[#EF1E5A] text-[11px] font-semibold text-white flex items-center gap-1.5 cursor-pointer transition-colors"
                        >
                          <Camera className="w-3.5 h-3.5" />
                          <span>Change Photo</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => openCropStudio('profile')}
                          className="px-3 py-1.5 rounded-full wood-glass-pill-inner hover:bg-white/15 text-[11px] font-semibold text-white flex items-center gap-1.5 cursor-pointer transition-colors"
                        >
                          <Crop className="w-3.5 h-3.5" />
                          <span>Crop 1:1</span>
                        </button>
                      </div>
                      <p className="text-[10px] text-white/65 leading-snug">
                        Use a clear solo photo of your face so people nearby can recognize you.
                      </p>
                    </div>
                  </div>

                  {/* Display Name & Profession */}
                  <div className="space-y-2.5">
                    <div>
                      <label className="block text-[10px] font-semibold uppercase tracking-wider text-white/75 mb-1">
                        Display Name
                      </label>
                      <input
                        type="text"
                        required
                        value={draftDisplayName}
                        onChange={(e) => setDraftDisplayName(e.target.value)}
                        style={{ backgroundColor: 'transparent' }}
                        className="w-full px-3.5 py-2.5 rounded-2xl wood-glass-pill text-xs font-semibold text-white focus:outline-none focus:ring-1 focus:ring-white/45"
                      />
                    </div>

                    <div>
                      <label className="block text-[10px] font-semibold uppercase tracking-wider text-white/75 mb-1">
                        Profession / Title
                      </label>
                      <input
                        type="text"
                        value={draftProfession}
                        onChange={(e) => setDraftProfession(e.target.value)}
                        style={{ backgroundColor: 'transparent' }}
                        className="w-full px-3.5 py-2.5 rounded-2xl wood-glass-pill text-xs font-semibold text-white focus:outline-none focus:ring-1 focus:ring-white/45"
                      />
                    </div>
                  </div>

                  {/* Connected Platforms for AI Icebreaker Aggregation */}
                  <div className="p-3.5 rounded-2xl wood-glass-pill space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--accent-secondary)]">
                          Connected Platforms
                        </span>
                        <p className="text-[10px] text-white/70">
                          Tap any icon to attach accounts for AI icebreaker aggregation.
                        </p>
                      </div>
                      <span className="px-2 py-0.5 rounded-full wood-glass-pill-inner text-[10px] font-bold text-white">
                        {platforms.filter((p) => p.connected).length} Linked
                      </span>
                    </div>

                    <div className="grid grid-cols-6 gap-2 pt-0.5">
                      {platforms.map((plat) => (
                        <button
                          key={`edit-plat-${plat.id}`}
                          type="button"
                          onClick={() => handlePlatformIconClick(plat)}
                          title={
                            plat.connected
                              ? `${plat.name} (${plat.handle}) — Connected`
                              : `Connect ${plat.name}`
                          }
                          className={`aspect-square rounded-2xl flex items-center justify-center transition-all cursor-pointer relative ${
                            plat.connected
                              ? appTheme === 'violet-crimson'
                                ? 'bg-[#EF1E5A] text-white shadow-md ring-1 ring-white/40'
                                : 'bg-[var(--accent-primary)] text-[var(--accent-cta-text)] shadow-md ring-1 ring-white/40'
                              : 'wood-glass-pill-inner text-white/60 hover:text-white hover:bg-white/15'
                          }`}
                        >
                          <PlatformLogo id={plat.id} className="w-4 h-4" />
                          {plat.connected && (
                            <span className="absolute -top-1 -right-1 w-3.5 h-3.5 rounded-full bg-white text-[#141518] flex items-center justify-center shadow-xs">
                              <Check className="w-2.5 h-2.5 stroke-[3]" />
                            </span>
                          )}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Color Theme Selector */}
                  <div className="space-y-2">
                    <span className="block text-[10px] font-semibold uppercase tracking-wider text-white/75">
                      App Color Palette
                    </span>
                    <div className="grid grid-cols-3 gap-2">
                      {[
                        {
                          id: 'violet-crimson',
                          label: 'Obsidian Violet',
                          swatch: 'linear-gradient(135deg, #6366FF 0%, #EF1E5A 100%)'
                        },
                        {
                          id: 'forest-mint',
                          label: 'Forest Mint',
                          swatch: 'linear-gradient(135deg, #8BBB92 0%, #2D6A4F 100%)'
                        },
                        {
                          id: 'silver-azure',
                          label: 'Silver Azure',
                          swatch: 'linear-gradient(135deg, #ECECEC 0%, #0088CC 100%)'
                        }
                      ].map((t) => (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => setDraftAppTheme(t.id)}
                          className={`p-2.5 rounded-2xl text-left space-y-1.5 cursor-pointer transition-all ${
                            draftAppTheme === t.id
                              ? 'wood-glass-pill ring-2 ring-white text-white'
                              : 'wood-glass-pill-inner text-white/70 hover:text-white'
                          }`}
                        >
                          <span
                            style={{ background: t.swatch }}
                            className="block w-full h-4 rounded-full"
                          />
                          <span className="block text-[10px] font-semibold truncate">
                            {t.label}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Connection Celebration Style */}
                  <div className="space-y-2">
                    <span className="block text-[10px] font-semibold uppercase tracking-wider text-white/75">
                      Connection Celebration Effect
                    </span>
                    <div className="grid grid-cols-3 gap-2">
                      {[
                        { id: 'confetti', label: '🎊 Confetti' },
                        { id: 'sparkles', label: '✨ Sparkles' },
                        { id: 'hearts', label: '❤️ Hearts' }
                      ].map((cel) => (
                        <button
                          key={cel.id}
                          type="button"
                          onClick={() => setDraftCelebrationStyle(cel.id)}
                          className={`py-2 px-2.5 rounded-2xl text-[11px] font-semibold cursor-pointer transition-all ${
                            draftCelebrationStyle === cel.id
                              ? 'theme-crimson-pill'
                              : 'wood-glass-pill-inner text-white/75 hover:text-white'
                          }`}
                        >
                          {cel.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Private Contact Details (Shared Only via QR vCard) */}
                  <div className="space-y-2 pt-1 border-t border-white/10">
                    <span className="block text-[10px] font-semibold uppercase tracking-wider text-[var(--accent-secondary)]">
                      Private QR Contact Card Details
                    </span>
                    <input
                      type="tel"
                      value={draftContactPhone}
                      onChange={(e) => setDraftContactPhone(e.target.value)}
                      placeholder="Mobile Phone"
                      style={{ backgroundColor: 'transparent' }}
                      className="w-full px-3.5 py-2 rounded-2xl wood-glass-pill text-xs text-white placeholder:text-white/40 focus:outline-none"
                    />
                    <input
                      type="email"
                      value={draftContactWorkEmail}
                      onChange={(e) => setDraftContactWorkEmail(e.target.value)}
                      placeholder="Work Email"
                      style={{ backgroundColor: 'transparent' }}
                      className="w-full px-3.5 py-2 rounded-2xl wood-glass-pill text-xs text-white placeholder:text-white/40 focus:outline-none"
                    />
                    <input
                      type="text"
                      value={draftContactAddress}
                      onChange={(e) => setDraftContactAddress(e.target.value)}
                      placeholder="Studio / Neighborhood Address"
                      style={{ backgroundColor: 'transparent' }}
                      className="w-full px-3.5 py-2 rounded-2xl wood-glass-pill text-xs text-white placeholder:text-white/40 focus:outline-none"
                    />
                  </div>
                </div>

                {/* Sticky Footer Always Visible Above Bottom Menu */}
                <div className="px-5 py-3.5 border-t border-white/15 bg-[var(--surface-top)]/95 backdrop-blur-xl flex items-center gap-2.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => setShowEditProfileModal(false)}
                    className="flex-1 py-2.5 rounded-full wood-glass-pill hover:bg-white/15 text-white/85 text-xs font-semibold cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="flex-1 py-2.5 rounded-full theme-cta-btn text-xs font-bold shadow-md cursor-pointer"
                  >
                    Save Profile
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* ==================== ADD NEW ICEBREAKER PROMPT MODAL (AI PRIORITY + CUSTOM TITLE & DESCRIPTION) ==================== */}
          {showAddIcebreakerModal && (() => {
            const linkedPlatforms = platforms.filter((p) => p.connected);
            return (
              <div
                onClick={() => setShowAddIcebreakerModal(false)}
                className="absolute inset-0 z-[72] bg-black/85 backdrop-blur-md flex items-center justify-center p-5 pt-14 pb-24"
              >
                <div
                  onClick={(e) => e.stopPropagation()}
                  className="w-full apple-glass-strong rounded-[30px] shadow-2xl max-h-full flex flex-col overflow-hidden text-white border border-white/25"
                >
                  <input
                    ref={customMediaInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleCustomImageUpload}
                    className="hidden"
                  />

                  <div className="px-5 pt-5 pb-3 flex items-center justify-between border-b border-white/10 shrink-0">
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--accent-secondary)]">
                        Conversation Starters
                      </span>
                      <h3 className="font-editorial text-xl text-white">
                        New Icebreaker
                      </h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowAddIcebreakerModal(false)}
                      className="p-1.5 rounded-full wood-glass-pill hover:bg-[#EF1E5A] cursor-pointer"
                    >
                      <X className="w-4 h-4 text-white" />
                    </button>
                  </div>

                  <div className="flex-1 overflow-y-auto no-scrollbar px-5 py-4 space-y-4">
                    {/* Option 1 (Recommended): Aggregate from Linked Social Media Platforms */}
                    <div className="p-3.5 rounded-2xl wood-glass-pill space-y-2.5 border border-[var(--accent-secondary)]/30">
                      <div className="flex items-center justify-between gap-2">
                        <span className="px-2.5 py-0.5 rounded-full theme-crimson-pill text-[9px] font-bold uppercase tracking-wider flex items-center gap-1">
                          <Sparkles className="w-2.5 h-2.5" />
                          <span>Recommended • AI Auto-Sync</span>
                        </span>
                        <span className="text-[10px] font-semibold text-white/70">
                          {linkedPlatforms.length} Linked
                        </span>
                      </div>

                      <p className="text-[11px] text-white/85 leading-relaxed">
                        {linkedPlatforms.length > 0
                          ? `AI can aggregate your latest posts from ${linkedPlatforms
                              .map((p) => p.name)
                              .join(', ')} into effortless icebreakers.`
                          : 'Connect your social media platforms so HELLOW AI can automatically aggregate your interests into real-world icebreakers.'}
                      </p>

                      {linkedPlatforms.length > 0 ? (
                        <button
                          type="button"
                          disabled={isAiAggregating}
                          onClick={handleGenerateAiSocialIcebreaker}
                          className="w-full py-2.5 rounded-full theme-cta-btn text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer shadow-sm"
                        >
                          <Sparkles className="w-3.5 h-3.5" />
                          <span>
                            {isAiAggregating
                              ? 'Aggregating Social Feeds...'
                              : 'Generate AI Icebreaker from Socials'}
                          </span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            setShowAddIcebreakerModal(false);
                            openEditProfile();
                          }}
                          className="w-full py-2.5 rounded-full theme-cta-btn text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer shadow-sm"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>Connect Social Platforms First</span>
                        </button>
                      )}
                    </div>

                    {/* Option 2: Manual Custom Icebreaker (Title + Description) */}
                    <form
                      id="custom-icebreaker-form"
                      onSubmit={(e) => {
                        e.preventDefault();
                        if (!customIcebreakerTitle.trim() && !customMilestone.trim()) {
                          triggerToast('Enter an icebreaker title and description first.');
                          return;
                        }
                        handleSynthesizeIcebreakers();
                      }}
                      className="space-y-3 pt-1 border-t border-white/10"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-white/75">
                          Or Write Custom Icebreaker
                        </span>
                        <span className="text-[10px] text-white/55">
                          No socials required
                        </span>
                      </div>

                      <div>
                        <label className="block text-[10px] font-semibold uppercase tracking-wider text-white/75 mb-1">
                          Icebreaker Title
                        </label>
                        <input
                          type="text"
                          required
                          value={customIcebreakerTitle}
                          onChange={(e) => setCustomIcebreakerTitle(e.target.value)}
                          placeholder="e.g., Weekend Pour-Over & Indie Films"
                          style={{ backgroundColor: 'transparent' }}
                          className="w-full px-3.5 py-2.5 rounded-2xl wood-glass-pill text-xs font-semibold text-white placeholder:text-white/40 focus:outline-none focus:ring-1 focus:ring-white/45"
                        />
                      </div>

                      <div>
                        <label className="block text-[10px] font-semibold uppercase tracking-wider text-white/75 mb-1">
                          Description / Conversation Prompt
                        </label>
                        <textarea
                          rows={3}
                          required
                          value={customMilestone}
                          onChange={(e) => setCustomMilestone(e.target.value)}
                          placeholder="e.g., Ask me about the sci-fi short I'm editing or where to find the best espresso in Medford Square..."
                          style={{ backgroundColor: 'transparent' }}
                          className="w-full px-3.5 py-2.5 rounded-2xl wood-glass-pill text-xs text-white placeholder:text-white/40 focus:outline-none focus:ring-1 focus:ring-white/45 resize-none"
                        />
                      </div>

                      {/* Optional Photo or Video Highlight */}
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => customMediaInputRef.current?.click()}
                          className={`flex-1 py-2 px-3 rounded-full text-[11px] font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                            customMediaType === 'image'
                              ? 'theme-crimson-pill'
                              : 'wood-glass-pill-inner text-white/80 hover:text-white'
                          }`}
                        >
                          <ImageIcon className="w-3.5 h-3.5" />
                          <span>{customImagePreview ? 'Photo Attached' : 'Add Photo'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setCustomMediaType((prev) =>
                              prev === 'video' ? 'none' : 'video'
                            )
                          }
                          className={`flex-1 py-2 px-3 rounded-full text-[11px] font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                            customMediaType === 'video'
                              ? 'theme-crimson-pill'
                              : 'wood-glass-pill-inner text-white/80 hover:text-white'
                          }`}
                        >
                          <Film className="w-3.5 h-3.5" />
                          <span>Add Video Link</span>
                        </button>
                      </div>

                      {customMediaType === 'video' && (
                        <input
                          type="url"
                          value={customVideoUrl}
                          onChange={(e) => setCustomVideoUrl(e.target.value)}
                          placeholder="Paste YouTube or Vimeo link..."
                          style={{ backgroundColor: 'transparent' }}
                          className="w-full px-3.5 py-2 rounded-2xl wood-glass-pill text-xs text-white placeholder:text-white/40 focus:outline-none"
                        />
                      )}
                    </form>
                  </div>

                  <div className="px-5 py-3.5 border-t border-white/15 bg-[var(--surface-top)]/95 backdrop-blur-xl flex items-center gap-2.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => setShowAddIcebreakerModal(false)}
                      className="flex-1 py-2.5 rounded-full wood-glass-pill hover:bg-white/15 text-white/85 text-xs font-semibold cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      form="custom-icebreaker-form"
                      disabled={isGenerating}
                      className="flex-1 py-2.5 rounded-full theme-cta-btn text-xs font-bold shadow-md cursor-pointer"
                    >
                      {isGenerating ? 'Saving...' : 'Save Icebreaker'}
                    </button>
                  </div>
                </div>
              </div>
            );
          })()}

          {/* ==================== CONNECT / DISCONNECT PLATFORM GLASS MODAL ==================== */}
          {platformPrompt && platformPrompt.platform && (
            <div
              onClick={() => setPlatformPrompt(null)}
              className="absolute inset-0 z-[65] bg-black/82 backdrop-blur-md flex items-center justify-center p-5 pb-24"
            >
              <div
                onClick={(e) => e.stopPropagation()}
                className="w-full apple-glass-strong rounded-[30px] p-5 space-y-4 shadow-2xl text-white border border-white/25"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <div className="w-10 h-10 rounded-2xl theme-crimson-pill flex items-center justify-center text-white shrink-0">
                      <PlatformLogo id={platformPrompt.platform.id} className="w-5 h-5" />
                    </div>
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--accent-secondary)]">
                        {platformPrompt.mode === 'connect'
                          ? 'Aggregate Feed for AI Icebreakers'
                          : 'Platform Connected'}
                      </span>
                      <h4 className="font-editorial text-xl text-white leading-tight">
                        {platformPrompt.platform.name}
                      </h4>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setPlatformPrompt(null)}
                    className="p-1.5 rounded-full wood-glass-pill hover:bg-[#EF1E5A] cursor-pointer"
                  >
                    <X className="w-4 h-4 text-white" />
                  </button>
                </div>

                {platformPrompt.mode === 'connect' ? (
                  <form onSubmit={handleConfirmConnectPlatform} className="space-y-3">
                    <p className="text-xs text-white/75 leading-relaxed">
                      Connect your <strong className="text-white">{platformPrompt.platform.name}</strong> account so HELLOW can pull your recent posts and interests into real-world icebreakers.
                    </p>

                    <div className="space-y-2">
                      <input
                        type="text"
                        required
                        value={platformHandleInput}
                        onChange={(e) => setPlatformHandleInput(e.target.value)}
                        placeholder={`${platformPrompt.platform.name} @handle or email`}
                        style={{ backgroundColor: 'transparent' }}
                        className="w-full px-3.5 py-2.5 rounded-2xl wood-glass-pill text-xs font-semibold text-white placeholder:text-white/45 focus:outline-none focus:ring-1 focus:ring-white/45"
                      />
                      <div className="relative">
                        <Lock className="w-3.5 h-3.5 text-white/45 absolute left-3.5 top-1/2 -translate-y-1/2" />
                        <input
                          type="password"
                          value={platformPasswordInput}
                          onChange={(e) => setPlatformPasswordInput(e.target.value)}
                          placeholder="Account password or OAuth token"
                          style={{ backgroundColor: 'transparent' }}
                          className="w-full pl-9 pr-3.5 py-2.5 rounded-2xl wood-glass-pill text-xs text-white placeholder:text-white/45 focus:outline-none focus:ring-1 focus:ring-white/45"
                        />
                      </div>
                    </div>

                    <div className="flex items-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => setPlatformPrompt(null)}
                        className="flex-1 py-2.5 rounded-full wood-glass-pill hover:bg-white/15 text-xs font-semibold text-white cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        className="flex-1 py-2.5 rounded-full theme-cta-btn text-xs font-bold cursor-pointer"
                      >
                        Connect {platformPrompt.platform.name}
                      </button>
                    </div>
                  </form>
                ) : (
                  <div className="space-y-3">
                    <p className="text-xs text-white/80 leading-relaxed">
                      Connected as{' '}
                      <strong className="text-white">
                        {platformPrompt.platform.handle || `@${username.toLowerCase()}`}
                      </strong>
                      . HELLOW is actively aggregating this feed for your icebreakers.
                    </p>

                    <div className="flex items-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => setPlatformPrompt(null)}
                        className="flex-1 py-2.5 rounded-full wood-glass-pill hover:bg-white/15 text-xs font-semibold text-white cursor-pointer"
                      >
                        Keep Connected
                      </button>
                      <button
                        type="button"
                        onClick={handleConfirmDisconnectPlatform}
                        className="flex-1 py-2.5 rounded-full theme-crimson-pill text-xs font-bold cursor-pointer"
                      >
                        Disconnect
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ==================== IPHONE TAP-TO-CONNECT NAMEDROP-STYLE RIPPLE OVERLAY ==================== */}
          {tapHandshakePeer && (
            <div className="absolute inset-0 z-[82] bg-black/80 backdrop-blur-xl flex flex-col items-center justify-center p-6 pb-24 text-center select-none pointer-events-auto">
              {/* Top-Edge Luminous Ripple Bridge (Simulates Two iPhone Tops Touching) */}
              <div className="absolute top-0 inset-x-0 h-56 overflow-hidden pointer-events-none flex items-start justify-center">
                <div
                  className="w-80 h-80 -mt-40 rounded-full animate-ping opacity-45"
                  style={{
                    background:
                      appTheme === 'violet-crimson'
                        ? 'radial-gradient(circle, #EF1E5A 0%, #6366FF 52%, transparent 74%)'
                        : appTheme === 'silver-azure'
                        ? 'radial-gradient(circle, #0088CC 0%, #ECECEC 52%, transparent 74%)'
                        : 'radial-gradient(circle, #95D5B2 0%, #2D6A4F 52%, transparent 74%)'
                  }}
                />
                <div
                  className="absolute top-0 w-64 h-28 rounded-b-full blur-2xl opacity-90"
                  style={{
                    background:
                      appTheme === 'violet-crimson'
                        ? 'linear-gradient(180deg, #FF477E 0%, #6366FF 65%, transparent 100%)'
                        : appTheme === 'silver-azure'
                        ? 'linear-gradient(180deg, #5CC4F8 0%, #0088CC 65%, transparent 100%)'
                        : 'linear-gradient(180deg, #B7E4C7 0%, #40916C 65%, transparent 100%)'
                  }}
                />
              </div>

              <div className="relative z-10 apple-glass-strong rounded-[34px] p-6 w-full max-w-[310px] space-y-4 shadow-2xl border border-white/25">
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full wood-glass-pill-inner text-[10px] font-bold uppercase tracking-widest text-[var(--accent-secondary)]">
                  <Smartphone className="w-3 h-3" />
                  <span>iPhone Proximity Tap</span>
                </div>

                <div className="flex items-center justify-center -space-x-3 py-1">
                  <img
                    src={profilePhoto}
                    alt={displayName}
                    className="w-16 h-16 rounded-full object-cover border-2 border-white shadow-lg"
                  />
                  <div className="w-8 h-8 rounded-full theme-crimson-pill flex items-center justify-center text-white text-xs font-bold z-10 shadow-md animate-bounce">
                    ⚡
                  </div>
                  <img
                    src={tapHandshakePeer.photo}
                    alt={tapHandshakePeer.name}
                    className="w-16 h-16 rounded-full object-cover border-2 border-white shadow-lg"
                  />
                </div>

                <div className="space-y-1">
                  <h3 className="font-editorial text-2xl text-white leading-tight">
                    Connecting with {tapHandshakePeer.name}
                  </h3>
                  <p className="text-xs text-white/75">
                    Top-of-iPhone handshake detected • Establishing live conversation (+50 pts)
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* ==================== GROUP VS. NEW CONVERSATION PROMPT MODAL ==================== */}
          {pendingConnectPeer && (() => {
            const existingPeers = visiblePeers.filter(
              (p) => waveStates[p.id] === 'confirmed'
            );
            const existingNames = existingPeers.map((p) => p.name).join(', ');
            const groupOwner = conversationSession.initiatorName || displayName;

            return (
              <div
                onClick={() => setPendingConnectPeer(null)}
                className="absolute inset-0 z-[84] bg-black/82 backdrop-blur-xl flex items-center justify-center p-5 pb-24"
              >
                <div
                  onClick={(e) => e.stopPropagation()}
                  className="w-full apple-glass-strong rounded-[32px] p-5 space-y-4 shadow-2xl text-white border border-white/25"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="px-2.5 py-0.5 rounded-full theme-crimson-pill text-[10px] font-bold uppercase tracking-wider">
                        Active Connection Detected
                      </span>
                      <h3 className="font-editorial text-2xl text-white leading-tight mt-1.5">
                        Connect with {pendingConnectPeer.name}
                      </h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => setPendingConnectPeer(null)}
                      className="p-1.5 rounded-full wood-glass-pill hover:bg-[#EF1E5A] cursor-pointer shrink-0"
                    >
                      <X className="w-4 h-4 text-white" />
                    </button>
                  </div>

                  <p className="text-xs text-white/80 leading-relaxed">
                    You’re currently chatting with{' '}
                    <strong className="text-white">{existingNames || 'your active connection'}</strong>.
                    Would you like to bring <strong className="text-white">{pendingConnectPeer.name}</strong> into{' '}
                    <strong className="text-white">{groupOwner}’s Group</strong> or start a new 1-on-1 conversation?
                  </p>

                  <div className="space-y-2.5 pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        const peerToAdd = pendingConnectPeer;
                        setPendingConnectPeer(null);
                        addPeerToGroupConversation(peerToAdd);
                      }}
                      className="w-full py-3 px-4 rounded-full theme-cta-btn text-xs font-bold flex items-center justify-center gap-1.5 shadow-md cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                      <span>Bring into Group Conversation</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        const peerToStart = pendingConnectPeer;
                        setPendingConnectPeer(null);
                        startSingleConversationWithPeer(peerToStart, displayName);
                      }}
                      className="w-full py-3 px-4 rounded-full wood-glass-pill hover:bg-[#EF1E5A] text-xs font-semibold text-white flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                    >
                      <span>Start New 1-on-1 Conversation</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })()}

          {/* ==================== 1:1 IMAGE CROP STUDIO MODAL ==================== */}
          {showCropModal && (
            <div
              onClick={() => setShowCropModal(false)}
              className="absolute inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-5"
            >
              <div
                onClick={(e) => e.stopPropagation()}
                className="w-full apple-glass-strong rounded-[30px] p-5 space-y-4 shadow-2xl"
              >
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-[var(--accent-secondary)]">
                      1:1 Square Framing
                    </span>
                    <h3 className="font-editorial text-xl text-white">
                      {cropTarget === 'customIcebreaker'
                        ? 'Crop Icebreaker Image'
                        : 'Crop Portrait'}
                    </h3>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() =>
                        cropTarget === 'customIcebreaker'
                          ? customMediaInputRef.current?.click()
                          : photoInputRef.current?.click()
                      }
                      className="px-3 py-1.5 rounded-full wood-glass-pill hover:bg-[#EF1E5A] text-[11px] font-semibold text-white flex items-center gap-1.5 cursor-pointer transition-colors"
                    >
                      <Camera className="w-3.5 h-3.5" />
                      <span>Change Photo</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowCropModal(false)}
                      className="p-1.5 rounded-full wood-glass-pill hover:bg-[#EF1E5A] cursor-pointer"
                    >
                      <X className="w-4 h-4 text-white" />
                    </button>
                  </div>
                </div>

                <div
                  onMouseDown={handleCropPointerDown}
                  onMouseMove={handleCropPointerMove}
                  onMouseUp={handleCropPointerUp}
                  onMouseLeave={handleCropPointerUp}
                  onTouchStart={handleCropPointerDown}
                  onTouchMove={handleCropPointerMove}
                  onTouchEnd={handleCropPointerUp}
                  className="relative aspect-square w-full rounded-2xl overflow-hidden border border-white/25 bg-black/60 cursor-move select-none touch-none"
                >
                  <img
                    src={
                      cropTarget === 'customIcebreaker' && customImagePreview
                        ? customImagePreview
                        : profilePhoto
                    }
                    alt="Crop frame"
                    draggable={false}
                    style={{
                      objectPosition: `${draftCrop.x}% ${draftCrop.y}%`,
                      transform: `scale(${
                        cropTarget === 'customIcebreaker'
                          ? draftCrop.zoom
                          : Math.max(1.02, draftCrop.zoom)
                      })`,
                      transformOrigin:
                        cropTarget === 'customIcebreaker' ? 'center center' : 'center top'
                    }}
                    className="w-full h-full object-cover"
                  />
                  {cropTarget !== 'customIcebreaker' && (
                    <div
                      className="pointer-events-none absolute inset-x-0 bottom-0 h-[28%] flex items-end justify-center pb-2"
                      style={{
                        background:
                          'linear-gradient(to bottom, rgba(0,0,0,0) 0%, rgba(20,21,24,0.72) 100%)',
                        borderTop: '1px dashed rgba(255,255,255,0.28)'
                      }}
                    >
                      <span className="text-[9px] font-semibold uppercase tracking-wider text-white/75">
                        Profile Fade Zone (Keep Face Above)
                      </span>
                    </div>
                  )}
                  <div className="pointer-events-none absolute inset-0 grid grid-cols-3 grid-rows-3 border border-white/20">
                    <div className="border-r border-b border-white/15" />
                    <div className="border-r border-b border-white/15" />
                    <div className="border-b border-white/15" />
                    <div className="border-r border-b border-white/15" />
                    <div className="border-r border-b border-white/15" />
                    <div className="border-b border-white/15" />
                    <div className="border-r border-white/15" />
                    <div className="border-r border-white/15" />
                    <div />
                  </div>
                </div>

                {cropTarget !== 'customIcebreaker' &&
                  photoFaceCheck &&
                  photoFaceCheck.status !== 'solo' &&
                  photoFaceCheck.message && (
                  <div
                    className={`p-3 rounded-2xl text-[11px] leading-snug flex items-start gap-2.5 ${
                      photoFaceCheck.status === 'warning'
                        ? 'red-glass text-white border border-[#EF1E5A]/60'
                        : 'wood-glass-pill-inner text-white/85'
                    }`}
                  >
                    <span className="text-sm leading-none shrink-0 mt-0.5">
                      {photoFaceCheck.status === 'warning' ? '⚠️' : '👤'}
                    </span>
                    <div className="flex-1 space-y-1">
                      <p className="font-medium">{photoFaceCheck.message}</p>
                      {photoFaceCheck.status === 'warning' && (
                        <button
                          type="button"
                          onClick={() => photoInputRef.current?.click()}
                          className="text-[10px] font-bold underline text-white hover:text-[var(--accent-secondary)] cursor-pointer"
                        >
                          Choose a different solo photo →
                        </button>
                      )}
                    </div>
                  </div>
                )}

                <div className="flex items-center gap-3 px-1">
                  <ZoomOut className="w-4 h-4 text-white/70 shrink-0" />
                  <input
                    type="range"
                    min="1"
                    max="2.2"
                    step="0.05"
                    value={draftCrop.zoom}
                    onChange={(e) =>
                      setDraftCrop((prev) => ({
                        ...prev,
                        zoom: parseFloat(e.target.value)
                      }))
                    }
                    className="flex-1 accent-[#EF1E5A] cursor-pointer"
                  />
                  <ZoomIn className="w-4 h-4 text-white/70 shrink-0" />
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowCropModal(false)}
                    className="flex-1 py-2.5 rounded-full wood-glass-pill hover:bg-white/15 text-white/80 text-xs font-semibold cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleSaveCrop}
                    className="flex-1 py-2.5 rounded-full theme-cta-btn text-xs font-semibold shadow-sm cursor-pointer"
                  >
                    Apply Framing
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* ==================== PROXIMITY MYSTERY GIFT POP-UP MODAL ==================== */}
          {activeGiftDrop && (
            <div
              onClick={() => setActiveGiftDrop(null)}
              className="absolute inset-0 z-[86] bg-black/82 backdrop-blur-xl flex items-center justify-center p-5 pb-24"
            >
              <div
                onClick={(e) => e.stopPropagation()}
                className="w-full apple-glass-strong rounded-[34px] p-6 space-y-4 shadow-2xl text-center text-white border border-white/25"
              >
                <div className="flex items-center justify-between">
                  <span className="px-3 py-1 rounded-full theme-crimson-pill text-[10px] font-bold uppercase tracking-wider">
                    {giftBoxOpened ? activeGiftDrop.reward.badge : '1 ft Proximity Drop'}
                  </span>
                  <button
                    type="button"
                    onClick={() => setActiveGiftDrop(null)}
                    className="p-1.5 rounded-full wood-glass-pill hover:bg-[#EF1E5A] cursor-pointer"
                  >
                    <X className="w-4 h-4 text-white" />
                  </button>
                </div>

                {!giftBoxOpened ? (
                  <div className="py-2 space-y-4">
                    <button
                      type="button"
                      onClick={handleOpenMysteryGiftBox}
                      className="mx-auto w-24 h-24 rounded-[28px] red-glass border border-white/40 flex items-center justify-center shadow-[0_0_34px_rgba(239,30,90,0.55)] hover:scale-105 active:scale-95 transition-transform cursor-pointer animate-bounce"
                    >
                      <Gift className="w-12 h-12 text-white" />
                    </button>

                    <div className="space-y-1">
                      <h3 className="font-editorial text-2xl text-white leading-tight">
                        Mystery Reward Found!
                      </h3>
                      <p className="text-xs text-white/75 leading-relaxed">
                        You’re <strong className="text-white">{activeGiftDrop.distanceFt} ft away</strong> (within 5 ft) from a hidden HELLOW drop. Tap to open and reveal your prize!
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={handleOpenMysteryGiftBox}
                      className="w-full py-3 rounded-full theme-cta-btn text-xs font-bold shadow-md cursor-pointer"
                    >
                      Tap to Open Gift Box
                    </button>
                  </div>
                ) : (
                  <div className="py-1 space-y-4">
                    <div className="mx-auto w-20 h-20 rounded-[26px] wood-glass-pill flex items-center justify-center text-4xl shadow-lg border border-white/30">
                      {activeGiftDrop.reward.emoji}
                    </div>

                    <div className="space-y-1">
                      <span className="text-[10px] font-bold uppercase tracking-widest text-[var(--accent-secondary)]">
                        {activeGiftDrop.reward.partner}
                      </span>
                      <h3 className="font-editorial text-2xl text-white leading-tight">
                        {activeGiftDrop.reward.title}
                      </h3>
                      <p className="text-xs text-white/75">
                        {activeGiftDrop.reward.subtitle}
                      </p>
                    </div>

                    {activeGiftDrop.reward.code && (
                      <div className="p-3 rounded-2xl wood-glass-pill-inner flex items-center justify-between gap-2">
                        <span className="text-[10px] font-semibold uppercase tracking-wider text-white/65">
                          Voucher Code
                        </span>
                        <span className="text-xs font-bold tracking-widest text-[var(--accent-secondary)]">
                          {activeGiftDrop.reward.code}
                        </span>
                      </div>
                    )}

                    <div className="flex items-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => {
                          setActiveGiftDrop(null);
                          handleSpawnNextCalculatedDrops();
                        }}
                        className="flex-1 py-2.5 rounded-full wood-glass-pill hover:bg-white/15 text-xs font-semibold text-white cursor-pointer"
                      >
                        Scan New Drop
                      </button>
                      <button
                        type="button"
                        onClick={() => setActiveGiftDrop(null)}
                        className="flex-1 py-2.5 rounded-full theme-cta-btn text-xs font-bold cursor-pointer"
                      >
                        Collect Reward
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ==================== IMPACT.COM PARTNER SIGNAL INSPECT & TIERED REVEAL MODAL ==================== */}
          {inspectedSignalDrop && (() => {
            const { signal } = inspectedSignalDrop;
            const isCatchable = inspectedSignalDrop.distanceFt <= 5;
            const tier2Unlocked =
              inspectedSignalDrop.distanceMeters <= 50 ||
              inspectedSignalDrop.inspected ||
              isCatchable;

            const rarityBadgeStyle =
              signal.rarity === 'Epic'
                ? 'bg-[#EC4899]/25 text-[#F9A8D4] border-[#EC4899]/55 shadow-[0_0_18px_rgba(236,72,153,0.45)]'
                : signal.rarity === 'Rare'
                ? 'bg-[#3B82F6]/25 text-[#93C5FD] border-[#3B82F6]/55 shadow-[0_0_16px_rgba(59,130,246,0.4)]'
                : 'bg-[#10B981]/25 text-[#6EE7B7] border-[#10B981]/50';

            const silhouetteGlowBg = !tier2Unlocked
              ? 'radial-gradient(circle, rgba(255,255,255,0.18) 0%, rgba(20,21,28,0.9) 72%)'
              : signal.rarity === 'Epic'
              ? 'radial-gradient(circle, rgba(236,72,153,0.48) 0%, rgba(35,14,48,0.92) 72%)'
              : signal.rarity === 'Rare'
              ? 'radial-gradient(circle, rgba(59,130,246,0.45) 0%, rgba(16,28,54,0.92) 72%)'
              : 'radial-gradient(circle, rgba(16,185,129,0.42) 0%, rgba(14,36,28,0.92) 72%)';

            return (
              <div
                onClick={() => {
                  setInspectedSignalDropId(null);
                  setCaughtImpactReward(null);
                }}
                className="absolute inset-0 z-[87] bg-black/84 backdrop-blur-xl flex items-center justify-center p-5 pb-24"
              >
                <div
                  onClick={(e) => e.stopPropagation()}
                  className="w-full apple-glass-strong rounded-[34px] p-5 space-y-4 shadow-2xl text-white border border-white/25 max-h-full overflow-y-auto no-scrollbar"
                >
                  {/* Top Header */}
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <span className="px-2.5 py-0.5 rounded-full wood-glass-pill-inner text-[10px] font-bold uppercase tracking-wider text-[var(--accent-secondary)]">
                        {caughtImpactReward
                          ? 'Opened Reward Reveal'
                          : isCatchable
                          ? `Unlocked (${inspectedSignalDrop.distanceFt} ft • ≤ 5 ft)`
                          : `Locked • ${inspectedSignalDrop.distanceFt} ft away (Need ≤ 5 ft)`}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        setInspectedSignalDropId(null);
                        setCaughtImpactReward(null);
                      }}
                      className="p-1.5 rounded-full wood-glass-pill hover:bg-[#EF1E5A] cursor-pointer"
                    >
                      <X className="w-4 h-4 text-white" />
                    </button>
                  </div>

                  {/* Full Catch or Consolation Refund View */}
                  {caughtImpactReward ? (
                    caughtImpactReward.status === 'refunded' ? (
                      <div className="py-2 text-center space-y-3.5">
                        <div className="mx-auto w-20 h-20 rounded-[26px] red-glass border border-white/35 flex items-center justify-center shadow-lg">
                          <ShieldAlert className="w-10 h-10 text-white" />
                        </div>
                        <div className="space-y-1">
                          <span className="px-3 py-0.5 rounded-full theme-crimson-pill text-[10px] font-bold uppercase tracking-wider">
                            Promo Inventory Expired • Trust Refund
                          </span>
                          <h3 className="font-editorial text-2xl text-white leading-tight pt-1">
                            +{caughtImpactReward.consolationPts} pts Consolation!
                          </h3>
                          <p className="text-xs text-white/80 leading-relaxed">
                            The flash promotion at{' '}
                            <strong className="text-white">
                              {caughtImpactReward.signal.actualBrand}
                            </strong>{' '}
                            just ran out as you arrived, so we refunded your walk with{' '}
                            <strong className="text-[var(--accent-secondary)]">
                              +{caughtImpactReward.consolationPts} bonus points
                            </strong>
                            .
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={handleRefreshImpactSignals}
                          className="w-full py-3 rounded-full theme-cta-btn text-xs font-bold cursor-pointer"
                        >
                          Scan Next Nearby Signal
                        </button>
                      </div>
                    ) : (
                      <div className="py-1 text-center space-y-3.5">
                        <div className="mx-auto w-20 h-20 rounded-[26px] wood-glass-pill flex items-center justify-center text-4xl border border-white/35 shadow-xl">
                          {caughtImpactReward.signal.emoji}
                        </div>

                        <div className="space-y-1">
                          <span
                            className={`inline-block px-3 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border ${rarityBadgeStyle}`}
                          >
                            {caughtImpactReward.signal.rarity} Partner Drop Opened
                          </span>
                          <h3 className="font-editorial text-2xl text-white leading-tight pt-0.5">
                            {caughtImpactReward.signal.actualBrand}
                          </h3>
                          <p className="text-xs font-semibold text-[var(--accent-secondary)]">
                            {caughtImpactReward.signal.actualTitle}
                          </p>
                          <p className="text-[11px] text-white/70">
                            {caughtImpactReward.signal.actualSubtitle}
                          </p>
                        </div>

                        <div className="p-3 rounded-2xl wood-glass-pill-inner flex items-center justify-between gap-2">
                          <span className="text-[10px] font-semibold uppercase tracking-wider text-white/65">
                            Impact Promo Code
                          </span>
                          <span className="text-xs font-bold tracking-widest text-white">
                            {caughtImpactReward.signal.code}
                          </span>
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setInspectedSignalDropId(null);
                              setCaughtImpactReward(null);
                              setActiveTab('rewards');
                            }}
                            className="flex-1 py-3 rounded-full wood-glass-pill hover:bg-white/15 text-xs font-bold text-white cursor-pointer"
                          >
                            View Found Rewards
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setInspectedSignalDropId(null);
                              setCaughtImpactReward(null);
                            }}
                            className="flex-1 py-3 rounded-full theme-cta-btn text-xs font-bold cursor-pointer"
                          >
                            Done
                          </button>
                        </div>
                      </div>
                    )
                  ) : (
                    /* Pre-Catch Silhouette, Rarity Glow & Coarse Hints View */
                    <>
                      {/* Pokémon Go-Style Silhouette & Rarity Aura */}
                      <div className="flex flex-col items-center text-center space-y-2 pt-1">
                        <div
                          style={{ background: silhouetteGlowBg }}
                          className="relative w-24 h-24 rounded-[30px] border border-white/25 flex items-center justify-center shadow-2xl"
                        >
                          {signal.category === 'Food & Drink' && (
                            <Coffee className="w-11 h-11 text-white/90 drop-shadow-[0_0_12px_rgba(255,255,255,0.45)]" />
                          )}
                          {signal.category === 'Retail' && (
                            <ShoppingBag className="w-11 h-11 text-white/90 drop-shadow-[0_0_12px_rgba(255,255,255,0.45)]" />
                          )}
                          {signal.category === 'Travel' && (
                            <Plane className="w-11 h-11 text-white/90 drop-shadow-[0_0_12px_rgba(255,255,255,0.45)]" />
                          )}
                          {signal.category === 'Services' && (
                            <Wrench className="w-11 h-11 text-white/90 drop-shadow-[0_0_12px_rgba(255,255,255,0.45)]" />
                          )}

                          <span className="absolute -bottom-2 px-2.5 py-0.5 rounded-full bg-black/90 border border-white/25 text-[9px] font-bold tracking-wider text-white/90">
                            BRAND HIDDEN
                          </span>
                        </div>

                        <div className="pt-1 space-y-0.5">
                          <div className="text-[11px] font-semibold text-[var(--accent-secondary)]">
                            {signal.categoryConfidence}
                          </div>
                          <h3 className="font-editorial text-2xl text-white leading-tight">
                            Unknown {signal.category} Reward
                          </h3>
                          <p className="text-[11px] text-white/75">
                            {inspectedSignalDrop.distanceFt > 5
                              ? `${inspectedSignalDrop.distanceFt} ft (${inspectedSignalDrop.distanceMeters}m) away • Must be within 5 ft to open`
                              : `${inspectedSignalDrop.distanceFt} ft away (within 5 ft) • ${signal.payoffLabel}`}
                          </p>
                        </div>
                      </div>

                      {/* 5-Foot Proximity Requirement Banner */}
                      {inspectedSignalDrop.distanceFt > 5 && (
                        <div className="p-2.5 rounded-2xl red-glass border border-[#EF1E5A]/50 flex items-center justify-between gap-2 text-[11px]">
                          <span className="flex items-center gap-1.5 font-semibold text-white">
                            <Lock className="w-3.5 h-3.5 text-[#FF85A6] shrink-0" />
                            <span>Locked until you are within 5 feet</span>
                          </span>
                          <span className="px-2 py-0.5 rounded-full bg-black/50 text-[10px] font-bold text-white/90 shrink-0">
                            {inspectedSignalDrop.distanceFt - 5} ft to go
                          </span>
                        </div>
                      )}

                      {/* Tiered Distance & Scan Signals Grid */}
                      <div className="p-3.5 rounded-2xl wood-glass-pill space-y-2.5 text-xs">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-white/65">Value Rarity (50m+)</span>
                          {tier2Unlocked ? (
                            <span
                              className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border ${rarityBadgeStyle}`}
                            >
                              {signal.rarity} (~{signal.discountPct}% off)
                            </span>
                          ) : (
                            <span className="text-[11px] font-semibold text-white/45 blur-[3px] select-none">
                              Rare Signal
                            </span>
                          )}
                        </div>

                        <div className="flex items-center justify-between gap-2">
                          <span className="text-white/65">Fuzzy Value Band</span>
                          {tier2Unlocked ? (
                            <span className="font-bold text-white">
                              {signal.fuzzyValueBand}
                            </span>
                          ) : (
                            <span className="text-[11px] font-semibold text-white/45">
                              Walk within 50m or Scan
                            </span>
                          )}
                        </div>

                        <div className="flex items-center justify-between gap-2">
                          <span className="text-white/65">Time Left (Expiry)</span>
                          {tier2Unlocked ? (
                            <span className="font-semibold text-[var(--accent-secondary)] flex items-center gap-1">
                              <Clock className="w-3 h-3" />
                              <span>{signal.timeLeftLabel}</span>
                            </span>
                          ) : (
                            <span className="text-[11px] text-white/45">Locked</span>
                          )}
                        </div>

                        <div className="flex items-center justify-between gap-2">
                          <span className="text-white/65">Redemption Type</span>
                          {tier2Unlocked ? (
                            <span className="font-semibold text-white">
                              {signal.redemptionType}
                            </span>
                          ) : (
                            <span className="text-[11px] text-white/45">Locked</span>
                          )}
                        </div>

                        <div className="flex items-center justify-between gap-2">
                          <span className="text-white/65">Brand Tier</span>
                          {tier2Unlocked ? (
                            <span className="font-semibold text-white">
                              {signal.brandTier}
                            </span>
                          ) : (
                            <span className="text-[11px] text-white/45">Locked</span>
                          )}
                        </div>
                      </div>

                      {/* Action Buttons: Free Unlimited Inspect + 3 Free Opens / 50 pts Extra Open */}
                      <div className="space-y-2 pt-0.5">
                        {!tier2Unlocked && (
                          <button
                            type="button"
                            onClick={() => handleRunDeepSignalScan(inspectedSignalDrop)}
                            className="w-full py-2.5 px-4 rounded-full wood-glass-pill hover:bg-white/15 text-xs font-bold text-white flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                          >
                            <Sparkle className="w-3.5 h-3.5 text-[var(--accent-secondary)]" />
                            <span>Inspect Signal (Free • Unlimited)</span>
                          </button>
                        )}

                        {isCatchable ? (
                          dailySignalOpensLeft > 0 ? (
                            <button
                              type="button"
                              onClick={() => handleOpenImpactDropAtFiveFeet(inspectedSignalDrop)}
                              className="w-full py-3 px-4 rounded-full theme-cta-btn text-xs font-bold flex items-center justify-center gap-1.5 shadow-md cursor-pointer"
                            >
                              <Sparkles className="w-3.5 h-3.5" />
                              <span>
                                Open Reward ({dailySignalOpensLeft}/3 Free Left Today)
                              </span>
                            </button>
                          ) : points >= 50 ? (
                            <button
                              type="button"
                              onClick={() => handleOpenImpactDropAtFiveFeet(inspectedSignalDrop)}
                              className="w-full py-3 px-4 rounded-full theme-crimson-pill text-xs font-bold flex items-center justify-center gap-1.5 shadow-md cursor-pointer"
                            >
                              <Sparkles className="w-3.5 h-3.5" />
                              <span>
                                Open Extra Reward (-50 pts • {points} pts available)
                              </span>
                            </button>
                          ) : (
                            <div className="p-3 rounded-2xl red-glass border border-[#EF1E5A]/60 text-center space-y-1.5">
                              <div className="text-xs font-bold text-white">
                                0 Free Opens Left & Under 50 pts ({points} pts)
                              </div>
                              <p className="text-[10px] text-white/85 leading-relaxed">
                                You’ve used your 3 free signal opens today. Connect and chat with people nearby (+50 pts + 5 pts/min) to unlock more signal rewards!
                              </p>
                            </div>
                          )
                        ) : (
                          <div className="p-3 rounded-2xl wood-glass-pill-inner border border-white/15 space-y-2">
                            <div className="flex items-center justify-between gap-2 text-[11px]">
                              <span className="flex items-center gap-1.5 font-semibold text-white">
                                <Navigation className="w-3.5 h-3.5 text-[var(--accent-secondary)] animate-pulse shrink-0" />
                                <span>
                                  {userGpsCoords.isLiveHardwareGps
                                    ? 'Live GPS Navigation Active'
                                    : 'GPS Navigation Ready'}
                                </span>
                              </span>
                              <span className="font-bold text-[var(--accent-secondary)]">
                                {inspectedSignalDrop.distanceFt} ft away
                              </span>
                            </div>
                            <p className="text-[10px] text-white/70 leading-relaxed">
                              {dailySignalOpensLeft > 0
                                ? `Physically walk within 5 ft to open (${dailySignalOpensLeft}/3 free opens left today; 50 pts per extra open).`
                                : `You’ve used your 3 free opens today—opening this beacon within 5 ft costs 50 pts (you have ${points} pts).`}
                            </p>
                            <button
                              type="button"
                              onClick={() => handleSimulateGpsStepTowardDrop(inspectedSignalDrop)}
                              className="w-full py-2 px-3 rounded-full wood-glass-pill hover:bg-white/15 text-[10px] font-semibold text-white/85 flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                            >
                              <span>Dev GPS Step: Walk Closer ({inspectedSignalDrop.distanceFt} ft → {Math.max(4, inspectedSignalDrop.distanceFt - Math.min(inspectedSignalDrop.distanceFt - 4, Math.max(25, Math.round(inspectedSignalDrop.distanceFt * 0.45))))} ft)</span>
                            </button>
                          </div>
                        )}
                      </div>
                    </>
                  )}
                </div>
              </div>
            );
          })()}

          {/* ==================== SHARE SCREEN & CO-WATCH PICKER MODAL ==================== */}
          {showShareScreenPickerModal && (() => {
            const activeConversationPeers = visiblePeers.filter(
              (p) => waveStates[p.id] === 'confirmed'
            );

            return (
              <div
                onClick={() => setShowShareScreenPickerModal(false)}
                className="absolute inset-0 z-[72] bg-black/85 backdrop-blur-md flex items-center justify-center p-5 pb-24"
              >
                <div
                  onClick={(e) => e.stopPropagation()}
                  className="w-full apple-glass-strong rounded-[32px] p-5 space-y-4 shadow-2xl text-white max-h-[84%] overflow-y-auto no-scrollbar border border-white/20"
                >
                  <input
                    ref={shareScreenFileInputRef}
                    type="file"
                    accept="*/*"
                    onChange={handleShareScreenFileUpload}
                    className="hidden"
                  />

                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--accent-secondary)]">
                        Upload / Link / Mirror
                      </span>
                      <h3 className="font-editorial text-2xl text-white leading-tight mt-0.5">
                        Party Share Together
                      </h3>
                      <p className="text-[11px] text-white/70 mt-0.5">
                        Pops up on{' '}
                        <strong className="text-white">
                          {activeConversationPeers.map((p) => p.name).join(', ') || 'connected'}
                        </strong>
                        ’s phone to view together in sync.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowShareScreenPickerModal(false)}
                      className="p-1.5 rounded-full wood-glass-pill hover:bg-[#EF1E5A] cursor-pointer shrink-0"
                    >
                      <X className="w-4 h-4 text-white" />
                    </button>
                  </div>

                  <div className="space-y-3">
                    <button
                      type="button"
                      onClick={() => shareScreenFileInputRef.current?.click()}
                      className="w-full p-3.5 rounded-2xl red-glass hover:brightness-110 flex items-center justify-between gap-3 text-left cursor-pointer transition-all"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
                          <FileText className="w-5 h-5 text-white" />
                        </div>
                        <div>
                          <div className="text-xs font-bold text-white">
                            Upload Any File from Phone
                          </div>
                          <div className="text-[10px] text-white/75">
                            Movie, photo, JPEG, PDF, or any file type
                          </div>
                        </div>
                      </div>
                      <ChevronRight className="w-4 h-4 text-white shrink-0" />
                    </button>

                    <div className="p-3.5 rounded-2xl wood-glass-pill space-y-2.5">
                      <div className="flex items-center gap-1.5">
                        {[
                          { id: 'video', label: 'YouTube / Vimeo' },
                          { id: 'link', label: 'Web Link' }
                        ].map((t) => (
                          <button
                            key={t.id}
                            type="button"
                            onClick={() => {
                              setShareScreenCustomMediaType(t.id);
                              setShareScreenCustomUrl('');
                            }}
                            className={`flex-1 py-1.5 rounded-full text-[11px] font-semibold cursor-pointer transition-colors ${
                              shareScreenCustomMediaType === t.id
                                ? 'theme-crimson-pill'
                                : 'wood-glass-pill-inner text-white/75'
                            }`}
                          >
                            {t.label}
                          </button>
                        ))}
                      </div>

                      <input
                        type="url"
                        value={shareScreenCustomUrl}
                        onChange={(e) => setShareScreenCustomUrl(e.target.value)}
                        placeholder={
                          shareScreenCustomMediaType === 'video'
                            ? 'Insert video link here'
                            : 'Insert web link here'
                        }
                        style={{ backgroundColor: 'transparent' }}
                        className="w-full px-3.5 py-2.5 rounded-2xl wood-glass-pill-inner text-xs text-white placeholder:text-white/40 focus:outline-none focus:ring-1 focus:ring-white/35"
                      />

                      {uploadedMediaDrive.length > 0 && (
                        <div className="space-y-1.5 pt-0.5">
                          <span className="text-[9px] font-bold uppercase tracking-wider text-[var(--accent-secondary)]">
                            Saved in Media Drive ({uploadedMediaDrive.length})
                          </span>
                          <div className="space-y-1 max-h-24 overflow-y-auto no-scrollbar">
                            {uploadedMediaDrive.map((driveItem) => (
                              <button
                                key={driveItem.id}
                                type="button"
                                onClick={() => handleLaunchSharedScreen(driveItem)}
                                className="w-full px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-left flex items-center justify-between gap-2 text-[11px] text-white cursor-pointer"
                              >
                                <span className="truncate font-medium">
                                  {driveItem.subtitle || driveItem.title}
                                </span>
                                <span className="text-[10px] font-bold text-[var(--accent-secondary)] shrink-0">
                                  Share
                                </span>
                              </button>
                            ))}
                          </div>
                        </div>
                      )}

                      <button
                        type="button"
                        onClick={() => {
                          const rawInput = shareScreenCustomUrl.trim();
                          if (!rawInput && uploadedMediaDrive.length > 0) {
                            handleLaunchSharedScreen(uploadedMediaDrive[0]);
                            return;
                          }
                          if (!rawInput) {
                            triggerToast(
                              shareScreenCustomMediaType === 'video'
                                ? 'Insert a YouTube or Vimeo link first.'
                                : 'Insert a web link first.'
                            );
                            return;
                          }

                          if (shareScreenCustomMediaType === 'video') {
                            const parsed = parseVideoAttachment(rawInput);
                            handleLaunchSharedScreen({
                              kind: 'movie',
                              badge:
                                parsed?.provider === 'youtube'
                                  ? 'YouTube Co-Watch'
                                  : parsed?.provider === 'vimeo'
                                  ? 'Vimeo Co-Watch'
                                  : 'Shared Video',
                              title:
                                parsed?.provider === 'youtube'
                                  ? 'YouTube Video'
                                  : parsed?.provider === 'vimeo'
                                  ? 'Vimeo Video'
                                  : 'Shared Video',
                              subtitle: rawInput,
                              videoUrl: parsed?.videoUrl || rawInput,
                              embedUrl: parsed?.embedUrl,
                              poster: parsed?.poster
                            });
                          } else {
                            const normalizedLink = /^https?:\/\//i.test(rawInput)
                              ? rawInput
                              : `https://${rawInput}`;
                            handleLaunchSharedScreen({
                              kind: 'link',
                              badge: 'Shared Web Link',
                              title: normalizedLink.replace(/^https?:\/\//i, ''),
                              subtitle: normalizedLink,
                              linkUrl: normalizedLink,
                              isLinkExpanded: true
                            });
                          }
                        }}
                        className="w-full py-2.5 rounded-full theme-cta-btn text-xs font-bold cursor-pointer shadow-sm"
                      >
                        Start Live Party Share
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })()}

          {/* ==================== FULL-SCREEN LIVE SHARE SCREEN & CO-WATCH STAGE ==================== */}
          {activeSharedScreen && !activeSharedScreen.minimized && (() => {
            const watchingPeers = visiblePeers.filter(
              (p) =>
                activeSharedScreen.acceptedBy &&
                Object.prototype.hasOwnProperty.call(
                  activeSharedScreen.acceptedBy,
                  p.id
                )
            );
            const isVideoMedia = activeSharedScreen.kind === 'movie';
            const isPhotoMedia = activeSharedScreen.kind === 'photo';

            if (isVideoMedia && isSharedScreenLandscape) {
              return (
                <div className="absolute inset-0 z-[96] bg-black flex items-center justify-center overflow-hidden">
                  <div
                    style={{
                      width: previewMode === 'mobile' ? '790px' : '810px',
                      height: previewMode === 'mobile' ? '396px' : '520px'
                    }}
                    className="relative rotate-90 shrink-0 flex items-center justify-center bg-black"
                  >
                    {activeSharedScreen.embedUrl ? (
                      <iframe
                        src={activeSharedScreen.embedUrl}
                        title={activeSharedScreen.title}
                        referrerPolicy="strict-origin-when-cross-origin"
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                        allowFullScreen
                        className="w-full h-full border-0"
                      />
                    ) : (
                      <video
                        src={activeSharedScreen.videoUrl}
                        poster={activeSharedScreen.poster}
                        controls
                        autoPlay
                        playsInline
                        className="w-full h-full object-contain bg-black"
                      />
                    )}

                    <button
                      type="button"
                      onClick={() => setIsSharedScreenLandscape(false)}
                      className="absolute top-4 right-4 z-30 px-3.5 py-1.5 rounded-full wood-glass-pill hover:bg-[#EF1E5A] text-xs font-bold text-white cursor-pointer transition-colors"
                    >
                      Exit Full Screen
                    </button>

                    {/* Bottom-Left Floating Circular Watcher Avatars Only (No Names) */}
                    <div className="absolute bottom-4 left-4 z-30 max-w-[70%] overflow-x-auto no-scrollbar">
                      <div className="flex items-center gap-3 min-w-max py-1.5 px-1.5">
                        {watchingPeers.map((wp, idx) => (
                          <button
                            key={`ls-watch-${wp.id}`}
                            type="button"
                            onClick={() => setShareScreenManagePeer(wp)}
                            title={`Tap to remove ${wp.name} from live share & chat`}
                            className={`w-11 h-11 rounded-full overflow-hidden border-2 border-[#EF1E5A] shadow-lg shrink-0 cursor-pointer transition-transform active:scale-95 ${
                              idx % 2 === 0
                                ? 'animate-cowatch-float-a'
                                : 'animate-cowatch-float-b'
                            }`}
                          >
                            <img
                              src={wp.photo}
                              alt={wp.name}
                              className="w-full h-full object-cover"
                            />
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Landscape Specific-Person Remove Confirmation Overlay */}
                    {shareScreenManagePeer && (
                      <div
                        onClick={() => setShareScreenManagePeer(null)}
                        className="absolute inset-0 z-40 bg-black/75 backdrop-blur-md flex items-center justify-center p-6"
                      >
                        <div
                          onClick={(e) => e.stopPropagation()}
                          className="w-full max-w-[320px] apple-glass-strong rounded-[28px] p-4 space-y-3.5 text-white border border-white/25 shadow-2xl"
                        >
                          <div className="flex items-center gap-3">
                            <img
                              src={shareScreenManagePeer.photo}
                              alt={shareScreenManagePeer.name}
                              className="w-12 h-12 rounded-full object-cover border-2 border-[#EF1E5A] shrink-0"
                            />
                            <div className="min-w-0">
                              <div className="text-sm font-bold text-white truncate">
                                {shareScreenManagePeer.name}
                              </div>
                              <div className="text-[11px] text-white/75 leading-snug">
                                Remove from live share, leave chat group & end chat?
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => setShareScreenManagePeer(null)}
                              className="flex-1 py-2 rounded-full wood-glass-pill hover:bg-white/15 text-xs font-semibold text-white cursor-pointer"
                            >
                              Keep
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                const targetPeer = shareScreenManagePeer;
                                setShareScreenManagePeer(null);
                                handleCompleteConversation(targetPeer);
                              }}
                              className="flex-1 py-2 rounded-full theme-crimson-pill text-xs font-bold cursor-pointer"
                            >
                              Remove & End Chat
                            </button>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              );
            }

            return (
              <div className="absolute inset-0 z-[88] bg-black/94 backdrop-blur-xl flex flex-col justify-between p-4 pt-5 pb-24 text-white overflow-hidden">
                {/* Top Header */}
                <div className="space-y-2 shrink-0">
                  <div className="flex items-center justify-between gap-2">
                    <span className="px-3 py-1 rounded-full theme-crimson-pill text-[10px] font-bold uppercase tracking-wider flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-white animate-ping" />
                      <span>{activeSharedScreen.badge || 'Live Party Share'}</span>
                    </span>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          setActiveSharedScreen((prev) =>
                            prev ? { ...prev, minimized: true } : prev
                          )
                        }
                        className="px-3 py-1 rounded-full wood-glass-pill hover:bg-white/15 text-[11px] font-semibold text-white cursor-pointer"
                      >
                        Minimize
                      </button>
                      <button
                        type="button"
                        onClick={() => handleStopSharedScreenEverywhere('Live Party Share ended.')}
                        aria-label="Stop Party Share"
                        className="w-7 h-7 rounded-full wood-glass-pill hover:bg-[#EF1E5A] flex items-center justify-center text-white cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {activeSharedScreen.kind !== 'link' && (
                    <div className="px-0.5">
                      <h3 className="font-editorial text-xl text-white leading-tight truncate">
                        {activeSharedScreen.title}
                      </h3>
                    </div>
                  )}
                </div>

                {/* Center Shared Screen Viewport */}
                <div className="my-auto py-2 flex flex-col justify-center min-h-0">
                  {isVideoMedia ? (
                    <div className="apple-glass-strong rounded-[28px] overflow-hidden border border-white/20 shadow-2xl space-y-2.5 p-3">
                      <div className="relative aspect-video w-full rounded-2xl overflow-hidden bg-black">
                        {activeSharedScreen.embedUrl ? (
                          <iframe
                            src={activeSharedScreen.embedUrl}
                            title={activeSharedScreen.title}
                            referrerPolicy="strict-origin-when-cross-origin"
                            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                            allowFullScreen
                            className="w-full h-full border-0"
                          />
                        ) : (
                          <video
                            src={activeSharedScreen.videoUrl}
                            poster={activeSharedScreen.poster}
                            controls
                            autoPlay
                            playsInline
                            className="w-full h-full object-contain bg-black"
                          />
                        )}
                      </div>

                      <div className="flex items-center justify-between gap-2 px-1">
                        <button
                          type="button"
                          onClick={() =>
                            setActiveSharedScreen((prev) =>
                              prev
                                ? { ...prev, isPlaying: !prev.isPlaying }
                                : prev
                            )
                          }
                          className="px-3.5 py-1.5 rounded-full theme-cta-btn text-[11px] font-bold flex items-center gap-1.5 cursor-pointer"
                        >
                          {activeSharedScreen.isPlaying ? (
                            <>
                              <Pause className="w-3 h-3" />
                              <span>Pause for All</span>
                            </>
                          ) : (
                            <>
                              <Play className="w-3 h-3" />
                              <span>Play for All</span>
                            </>
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={() => setIsSharedScreenLandscape(true)}
                          className="px-3 py-1.5 rounded-full wood-glass-pill hover:bg-white/15 text-[11px] font-semibold text-white flex items-center gap-1.5 cursor-pointer"
                        >
                          <Maximize2 className="w-3 h-3" />
                          <span>Full Screen</span>
                        </button>
                      </div>

                      {activeSharedScreen.videoUrl && (
                        <div className="flex items-center justify-between gap-2 px-1 pt-0.5 border-t border-white/10">
                          <span className="text-[10px] text-white/60 truncate">
                            Playback blocked by uploader?
                          </span>
                          <a
                            href={activeSharedScreen.videoUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-[10px] font-semibold text-[var(--accent-secondary)] hover:underline inline-flex items-center gap-0.5 shrink-0"
                          >
                            <span>Open on YouTube</span>
                            <ArrowUpRight className="w-3 h-3" />
                          </a>
                        </div>
                      )}
                    </div>
                  ) : isPhotoMedia ? (
                    <div className="apple-glass-strong rounded-[28px] overflow-hidden border border-white/20 p-3 space-y-2.5">
                      <div className="relative max-h-[340px] w-full rounded-2xl overflow-hidden bg-black flex items-center justify-center">
                        <img
                          src={activeSharedScreen.mediaUrl}
                          alt={activeSharedScreen.title}
                          className="w-full max-h-[340px] object-contain"
                        />
                      </div>
                      <div className="flex items-center justify-between px-1">
                        <span className="text-[11px] font-semibold text-white/80">
                          Viewing Photo Together
                        </span>
                        <button
                          type="button"
                          onClick={() => handleStopSharedScreenEverywhere('Stopped sharing photo.')}
                          className="px-3 py-1 rounded-full theme-crimson-pill text-[10px] font-bold cursor-pointer"
                        >
                          Stop Sharing
                        </button>
                      </div>
                    </div>
                  ) : (
                    /* Shared Web Link / Post / PDF Scrollable Iframe Card */
                    <div className="apple-glass-strong rounded-[28px] overflow-hidden border border-white/20 p-3 space-y-2.5">
                      <div className="flex items-center justify-between gap-2 px-1">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span className="w-5 h-5 rounded-full theme-crimson-pill flex items-center justify-center shrink-0">
                            <ArrowUpRight className="w-3 h-3 text-white" />
                          </span>
                          <span className="text-[11px] font-medium text-white/85 truncate">
                            {activeSharedScreen.subtitle || activeSharedScreen.linkUrl}
                          </span>
                        </div>

                        <a
                          href={activeSharedScreen.linkUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-2.5 py-1 rounded-full wood-glass-pill-inner hover:bg-[#EF1E5A] text-[10px] font-bold text-white shrink-0 transition-colors"
                        >
                          Open
                        </a>
                      </div>

                      <div className="relative w-full h-[350px] rounded-2xl overflow-y-auto overflow-x-hidden bg-white border border-white/15">
                        <iframe
                          src={activeSharedScreen.linkUrl}
                          title={activeSharedScreen.title || 'Shared web content'}
                          className="w-full h-full border-0"
                        />
                      </div>

                      <div className="flex items-center justify-between px-1">
                        <span className="text-[11px] font-semibold text-white/75">
                          Sharing Link
                        </span>
                        <button
                          type="button"
                          onClick={() => handleStopSharedScreenEverywhere('Stopped sharing link.')}
                          className="px-3.5 py-1 rounded-full theme-crimson-pill text-[11px] font-bold cursor-pointer"
                        >
                          Stop Sharing
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                {/* Bottom Watching Together Live Strip (Horizontal Slide Left-to-Right) */}
                <div className="space-y-2 shrink-0">
                  <div className="flex items-center justify-between px-1">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--accent-secondary)]">
                      Watching Together Live ({watchingPeers.length}) • Tap person to remove
                    </span>
                  </div>

                  <div className="overflow-x-auto no-scrollbar pb-1">
                    <div className="flex items-center gap-3.5 min-w-max px-1 pt-2">
                      {watchingPeers.map((wp, idx) => (
                        <button
                          key={`watch-${wp.id}`}
                          type="button"
                          onClick={() => setShareScreenManagePeer(wp)}
                          title={`Remove ${wp.name} from live share & end chat`}
                          className="group flex flex-col items-center gap-1.5 shrink-0 cursor-pointer"
                        >
                          <div
                            className={`relative w-12 h-12 rounded-full overflow-hidden border-2 border-[#EF1E5A] shadow-lg transition-transform group-hover:scale-105 ${
                              idx % 2 === 0
                                ? 'animate-cowatch-float-a'
                                : 'animate-cowatch-float-b'
                            }`}
                          >
                            <img
                              src={wp.photo}
                              alt={wp.name}
                              className="w-full h-full object-cover"
                            />
                          </div>
                          <span className="px-2.5 py-0.5 rounded-full wood-glass-pill group-hover:bg-[#EF1E5A] text-[10px] font-semibold text-white whitespace-nowrap transition-colors">
                            {wp.name}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Specific-Person Remove from Live Share & Chat Group Modal */}
                {shareScreenManagePeer && (
                  <div
                    onClick={() => setShareScreenManagePeer(null)}
                    className="absolute inset-0 z-40 bg-black/78 backdrop-blur-md flex items-center justify-center p-5"
                  >
                    <div
                      onClick={(e) => e.stopPropagation()}
                      className="w-full apple-glass-strong rounded-[28px] p-4 space-y-3.5 text-white border border-white/25 shadow-2xl"
                    >
                      <div className="flex items-center gap-3">
                        <img
                          src={shareScreenManagePeer.photo}
                          alt={shareScreenManagePeer.name}
                          className="w-12 h-12 rounded-full object-cover border-2 border-[#EF1E5A] shrink-0"
                        />
                        <div className="min-w-0">
                          <div className="text-sm font-bold text-white truncate">
                            {shareScreenManagePeer.name}
                          </div>
                          <div className="text-[11px] text-white/75 leading-snug">
                            Remove from live share, leave chat group & end chat?
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setShareScreenManagePeer(null)}
                          className="flex-1 py-2.5 rounded-full wood-glass-pill hover:bg-white/15 text-xs font-semibold text-white cursor-pointer"
                        >
                          Keep
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            const targetPeer = shareScreenManagePeer;
                            setShareScreenManagePeer(null);
                            handleCompleteConversation(targetPeer);
                          }}
                          className="flex-1 py-2.5 rounded-full theme-crimson-pill text-xs font-bold cursor-pointer"
                        >
                          Remove & End Chat
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })()}

          {/* ==================== 24-HOUR INACTIVITY (-5 PTS) KIND PROMPT MODAL ==================== */}
          {inactivityDeductionPrompt && (
            <div
              onClick={() => setInactivityDeductionPrompt(null)}
              className="absolute inset-0 z-[94] bg-black/82 backdrop-blur-xl flex items-center justify-center p-5 pb-24"
            >
              <div
                onClick={(e) => e.stopPropagation()}
                className="w-full apple-glass-strong rounded-[32px] p-6 space-y-4 shadow-2xl text-center text-white border border-white/25"
              >
                <div className="flex items-center justify-between">
                  <span className="px-3 py-1 rounded-full theme-crimson-pill text-[10px] font-bold uppercase tracking-wider">
                    24-Hour Check-In • -{inactivityDeductionPrompt.lostPoints} pts
                  </span>
                  <button
                    type="button"
                    onClick={() => setInactivityDeductionPrompt(null)}
                    className="p-1.5 rounded-full wood-glass-pill hover:bg-[#EF1E5A] cursor-pointer"
                  >
                    <X className="w-4 h-4 text-white" />
                  </button>
                </div>

                <div className="mx-auto w-16 h-16 rounded-3xl red-glass border border-white/30 flex flex-col items-center justify-center shadow-lg">
                  <span className="text-lg font-extrabold text-white leading-none">
                    -{inactivityDeductionPrompt.lostPoints}
                  </span>
                  <span className="text-[9px] font-bold uppercase tracking-wider text-white/80 mt-0.5">
                    pts
                  </span>
                </div>

                <div className="space-y-1.5">
                  <h3 className="font-editorial text-2xl text-white leading-tight">
                    We Missed You Today
                  </h3>
                  <p className="text-xs text-white/80 leading-relaxed">
                    {inactivityDeductionPrompt.message}
                  </p>
                </div>

                <div className="flex items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setInactivityDeductionPrompt(null)}
                    className="flex-1 py-2.5 rounded-full wood-glass-pill hover:bg-white/15 text-xs font-semibold text-white cursor-pointer"
                  >
                    Later
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setInactivityDeductionPrompt(null);
                      setActiveTab('radar');
                    }}
                    className="flex-1 py-2.5 rounded-full theme-cta-btn text-xs font-bold cursor-pointer shadow-md"
                  >
                    Connect Nearby
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* ==================== CONNECTION CELEBRATION FLY-UP GRAPHICS OVERLAY ==================== */}
          {activeCelebration && (
            <div
              key={activeCelebration.id}
              className="pointer-events-none absolute inset-0 z-[95] overflow-hidden select-none"
            >
              {/* Luminous Dual-Screen Connection Banner Pill */}
              <div className="absolute top-20 inset-x-0 flex flex-col items-center gap-1.5 z-20 animate-bounce px-4">
                <span className="px-4 py-1.5 rounded-full theme-cta-btn text-xs font-bold tracking-wide shadow-xl border border-white/35 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Connection Established! +50 pts</span>
                </span>
                {activeCelebration.peerName && (
                  <span className="px-3 py-0.5 rounded-full wood-glass-pill text-[10px] font-semibold text-white/95 shadow-md">
                    {activeCelebration.style === 'hearts'
                      ? '❤️ Hearts'
                      : activeCelebration.style === 'sparkles'
                      ? '✨ Sparkles'
                      : '🎊 Confetti'}{' '}
                    synced on {displayName} & {activeCelebration.peerName}’s screens
                  </span>
                )}
              </div>

              {/* Theme-Matched Celebration Graphics (Sparkle Stars, Confetti & Hearts) */}
              {activeCelebration.particles.map((pt) => {
                if (activeCelebration.style === 'hearts') {
                  return (
                    <div
                      key={pt.id}
                      style={{
                        left: `${pt.leftPct}%`,
                        bottom: '8px',
                        '--drift-x': `${pt.driftPx}px`,
                        '--dur': `${pt.durationSec}s`,
                        '--delay': `${pt.delaySec}s`
                      }}
                      className="absolute animate-celebrate-balloon"
                    >
                      <svg
                        viewBox="0 0 32 30"
                        style={{ filter: `drop-shadow(0 4px 12px ${pt.color}88)` }}
                        className="w-7 h-7"
                      >
                        <path
                          d="M16 28.2C16 28.2 2 19.1 2 9.6C2 5.1 5.5 1.8 9.8 1.8C12.5 1.8 14.8 3.2 16 5.2C17.2 3.2 19.5 1.8 22.2 1.8C26.5 1.8 30 5.1 30 9.6C30 19.1 16 28.2 16 28.2Z"
                          fill={pt.color}
                        />
                        <path
                          d="M23.5 5.4C25.2 6.1 26.3 7.8 26.1 9.8"
                          stroke="rgba(255,255,255,0.75)"
                          strokeWidth="2.1"
                          strokeLinecap="round"
                          fill="none"
                        />
                      </svg>
                    </div>
                  );
                }

                if (activeCelebration.style === 'sparkles') {
                  return (
                    <div
                      key={pt.id}
                      style={{
                        left: `${pt.leftPct}%`,
                        bottom: '10px',
                        '--drift-x': `${pt.driftPx}px`,
                        '--dur': `${pt.durationSec}s`,
                        '--delay': `${pt.delaySec}s`
                      }}
                      className="absolute animate-celebrate-sparkle"
                    >
                      <svg
                        viewBox="0 0 28 28"
                        style={{
                          filter: `drop-shadow(0 0 8px ${pt.color})`
                        }}
                        className={pt.shape === 'circle' ? 'w-7 h-7' : 'w-5 h-5'}
                      >
                        <path
                          d="M14 1 L17.2 10.8 L27 14 L17.2 17.2 L14 27 L10.8 17.2 L1 14 L10.8 10.8 Z"
                          fill={pt.color}
                        />
                        <circle cx="14" cy="14" r="2.2" fill="#FFFFFF" />
                      </svg>
                    </div>
                  );
                }

                return (
                  <div
                    key={pt.id}
                    style={{
                      left: `${pt.leftPct}%`,
                      bottom: '12px',
                      backgroundColor: pt.color,
                      '--drift-x': `${pt.driftPx}px`,
                      '--spin-deg': `${pt.rotateDeg}deg`,
                      '--dur': `${pt.durationSec}s`,
                      '--delay': `${pt.delaySec}s`
                    }}
                    className={`absolute shadow-sm animate-celebrate-confetti ${
                      pt.shape === 'circle'
                        ? 'w-2.5 h-2.5 rounded-full'
                        : pt.shape === 'diamond'
                        ? 'w-2.5 h-2.5 rounded-[2px] rotate-45'
                        : 'w-2 h-4 rounded-[2px]'
                    }`}
                  />
                );
              })}
            </div>
          )}
        </div>
      </main>

      {/* ==================== DESKTOP-TO-IOS DOWNLOAD MODAL ==================== */}
      {showIosModal && (
        <div
          onClick={() => setShowIosModal(false)}
          className="fixed inset-0 z-50 bg-[#030D10]/80 backdrop-blur-md flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md apple-glass-strong rounded-[32px] p-6 space-y-5 shadow-2xl"
          >
            <div className="flex items-start justify-between">
              <div>
                <span className="text-[10px] font-semibold uppercase tracking-widest text-[#8BBB92]">
                  Apple iOS Companion
                </span>
                <h2 className="font-editorial text-2xl text-white mt-1">
                  Take HELLOW Everywhere
                </h2>
              </div>
              <button
                onClick={() => setShowIosModal(false)}
                className="p-2 rounded-full wood-glass-pill hover:bg-white/15 cursor-pointer"
              >
                <X className="w-4 h-4 text-white" />
              </button>
            </div>

            <p className="text-xs text-white/75 leading-relaxed">
              While the Desktop Web Companion lets you curate your AI Icebreakers and browse
              local rewards, the <strong className="text-white">HELLOW iOS App</strong> unlocks background Bluetooth
              (BLE) 10–30 ft pings on trains, cafes, and festivals.
            </p>

            <div className="p-4 rounded-2xl wood-glass-pill flex items-center gap-4">
              <div className="w-16 h-16 rounded-2xl bg-[#8BBB92] text-[#05161A] flex items-center justify-center shrink-0">
                <QrCode className="w-10 h-10" />
              </div>
              <div className="space-y-1">
                <div className="text-xs font-semibold text-white">
                  Scan with iPhone Camera
                </div>
                <p className="text-[11px] text-white/70 leading-snug">
                  Opens Apple TestFlight / App Store build synced to your @{username} account.
                </p>
              </div>
            </div>

            <button
              onClick={() => setShowIosModal(false)}
              className="w-full py-3 rounded-full bg-[#8BBB92] hover:bg-[#2A835F] text-[#05161A] hover:text-white text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <span>Continue in Web Preview</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
