import ProfileConnections from './ProfileConnections.jsx';
import IcebreakerCover from './IcebreakerCover.jsx';
import ConversationActivity from './ConversationActivity.jsx';
import { Activity, Minus } from 'lucide-react';
import MyConversations from './MyConversations.jsx';
import { MIN_DISCOVERY_SCALE, useNationwideDiscovery, useNationwideVisibility } from './nationwideDiscovery.js';
import ToggleSwitch from './ToggleSwitch.jsx';
import BrandRewards, { RewardInterestPicker, useRewardInterests } from './BrandRewards.jsx';
import { NearbyProfileFrame, SponsorMarker, SponsorProfile, useSponsors } from './Sponsors.jsx';
import InternalEvents, { InterestPicker, useInterests } from './InternalEvents.jsx';
import { SignalRedemption, useAffiliateRewards } from './AffiliateReward.jsx';
import LevelBadge from './LevelBadge.jsx';
import React, { useState, useRef, useEffect } from 'react';
import { getRewardOdds, getSocialLevelInfo } from './progression.js';
import ProfileSetup from './ProfileSetup.jsx';
import { useLivePosition, useLiveAddress, useMapMarkerPosition, useNearby } from './liveLocation.js';
import { ConversationSteps, PartyShare, useLiveConversations, usePhoneShake } from './LiveConversation.jsx';
import { useMapDaylight } from './mapDaylight.js';
import { generatePointsDrops, REWARD_REACH_FEET, rewardReach } from './mapRewards.js';
import SocialIcebreakers from './SocialIcebreakers.jsx';
import MapPhotoPin from './MapPhotoPin.jsx';
import { project, unproject, screenOffset, updateRewardLocation, nearbyPinOffsets, distanceMeters, mapWaveEffects } from './liveMap.js';
import ContactCard from './ContactCard.jsx';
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
  Hand,
  Play,
  Image as ImageIcon,
  Navigation,
  Lock,
  Layers,
  Settings,
  Clock,
  Compass,
  CalendarDays,
  Wallet,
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
  Sparkle
} from 'lucide-react';
// "Dawn Logo" by KRNBEATZ, via Pixabay.
import connectionConfirmationSound from './assets/connection-confirmation.mp3';
// "Quest Complete (1)" by Yodguard, via Pixabay.
import rewardOpeningSound from './assets/reward-opening.mp3';

const DEFAULT_LOCAL_MAP_SCALE = 1;

const OpenFreeMap = React.lazy(() => import('./OpenFreeMap.jsx'));

const DEFAULT_AVATAR_CROP = { zoom: 1.05, x: 50, y: 18 };

function ProfileImage({ src, alt, className, style }) {
  if (src) return <img src={src} alt={alt} className={className} style={style} />;
  return (
    <div className={className + ' bg-[var(--surface-mid)]'} aria-hidden="true">
      <div className="grid h-full place-items-center">
        <User className="h-1/3 w-1/3 text-[var(--accent-secondary)]" />
      </div>
    </div>
  );
}

const REWARD_SPONSORED_ADS = [];

const SIGNAL_REWARD_IMAGES = {
  'Food & Drink': 'photo-1509042239860-f550ce710b93',
  Retail: 'photo-1512909006721-3d6018887383',
  Travel: 'photo-1551632811-561732d1e306',
  Services: 'photo-1513694203232-719a280e022f'
};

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

export default function App({ profile, client, onSaveAccount, onManageAccount, onCloseManageAccount, accountManagement, onRefreshConnections, onSaveProfile, onSignOut, signingOut }) {
  const [previewMode, setPreviewMode] = useState('mobile');
  const [showIosModal, setShowIosModal] = useState(false);

  const [appTheme, setAppTheme] = useState(profile.app_theme || 'violet-crimson');
  const [draftAppTheme, setDraftAppTheme] = useState(profile.app_theme || 'violet-crimson');
  const [celebrationStyle, setCelebrationStyle] = useState(profile.celebration_style || 'confetti');
  const [draftCelebrationStyle, setDraftCelebrationStyle] = useState(profile.celebration_style || 'confetti');
  const [activeCelebration, setActiveCelebration] = useState(null);
  const celebrationAudioRef = useRef(null);

  useEffect(() => () => {
    const audio = celebrationAudioRef.current;
    celebrationAudioRef.current = null;
    if (audio) audio.context.close().catch(() => {});
  }, []);

  const [activeTab, setActiveTab] = useState('radar');
  const [connectionsRevision, setConnectionsRevision] = useState(0);
  const [showMyConversations, setShowMyConversations] = useState(false);
  const [personaHeaderVisible, setPersonaHeaderVisible] = useState(true);

  const nearbyPreference = `hellow-nearby:${profile.id}`;
  const [radarActive, setRadarActive] = useState(() => sessionStorage.getItem(nearbyPreference) === 'on');
  const [radarDisplayMode, setRadarDisplayMode] = useState('map');
  const [carouselIndex, setCarouselIndex] = useState(0);
  const [carouselTouchStartX, setCarouselTouchStartX] = useState(null);
  const [mapLocationError, setMapLocationError] = useState('');
  const [locationRequest, setLocationRequest] = useState(0);
  const [signalsOpen, setSignalsOpen] = useState(false);
  const [signalSearch, setSignalSearch] = useState(0);
  const [wants3D, setWants3D] = useState(false);
  const [mapReady, setMapReady] = useState(false);
  const [projection, setProjection] = useState(null);
  const mapIn3D = wants3D && mapReady;
  const [mapSize, setMapSize] = useState({ width: 0, height: 0 });
  const mapSurface = useRef(null);
  const recenterFrame = useRef(null);
  useEffect(() => () => cancelAnimationFrame(recenterFrame.current), []);
  useEffect(() => {
    setSignalsOpen(false);
    cancelAnimationFrame(recenterFrame.current);
  }, [activeTab, radarDisplayMode]);
  const mapPointers = useRef(new Map());
  const gesture = useRef(null);
  const [pannedCamera, setPannedCamera] = useState(null);
  const pannedCenter = pannedCamera?.center;
  const mapScale = pannedCamera?.scale ?? DEFAULT_LOCAL_MAP_SCALE;
  const position = useLivePosition(true, setMapLocationError, locationRequest);
  const { address: location, failed: addressFailed } = useLiveAddress(radarActive, position);
  const { peers: nearby, status: nearbyStatus, publishedPosition } = useNearby(client, radarActive, position);
  const markerCoords = useMapMarkerPosition(position);
  const peers = React.useMemo(() => nearby.map(member => ({
    id: member.id, username: member.username, name: member.display_name, venueSpot: member.profession,
    connectionsCount: member.connections_count,
    distanceLabel: !position || position.coords.accuracy * 3.28084 >= (member.approximate_feet || 5)
      ? 'Nearby · distance uncertain' : `About ${member.approximate_feet} ft away`,
    icebreakers: member.icebreaker_prompt ? [{ title: member.icebreaker_title, prompt: member.icebreaker_prompt }] : [],
    photo: member.avatar_url, crop: member.avatar_crop, latitude: member.map_lat, longitude: member.map_lon
  })), [nearby, position]);
  const coords = position?.coords;
  const sponsors = useSponsors(client, radarActive);
  const [selectedSponsor, setSelectedSponsor] = useState(null);
  const trackSponsor = React.useCallback(async (id, action) => {
    await client.rpc('hellow_sponsor_interaction', { p_campaign: id, p_action: action });
  }, [client]);
  function openSponsor(sponsor) {
    setSelectedPeer(null);
    setSelectedSponsor(sponsor);
    trackSponsor(sponsor.id, 'profile');
  }

  const affiliate = useAffiliateRewards(client, radarActive, publishedPosition, signalSearch);
  const [claimingAffiliate, setClaimingAffiliate] = useState(false);
  const defaultMap = { latitude: 42.36, longitude: -71.06 };
  const daylight = useMapDaylight(coords || defaultMap);
  const ownMapPosition = coords ? project(coords.latitude, coords.longitude) : null;
  const mapCenter = ownMapPosition ? pannedCenter || ownMapPosition : null;
  const viewCoords = pannedCenter ? unproject(pannedCenter) : coords || defaultMap;
  const cameraCenter = mapCenter || pannedCenter || project(defaultMap.latitude, defaultMap.longitude);
  const cameraScale = mapCenter || pannedCamera ? mapScale : 1 / 64;
  const discovery = useNationwideDiscovery(client, activeTab === 'radar' && radarDisplayMode === 'map', cameraCenter, cameraScale, mapSize);
  const nationwideVisibility = useNationwideVisibility(client);
  const [dismissedDiscoveryPrompt, setDismissedDiscoveryPrompt] = useState(false);

  function zoomDiscovery(multiplier, location = viewCoords) {
    cancelAnimationFrame(recenterFrame.current);
    setPannedCamera({
      scale: Math.min(8, Math.max(MIN_DISCOVERY_SCALE, cameraScale * multiplier)),
      center: project(location.latitude, location.longitude)
    });
  }
  const ownMapOffset = mapCenter && scaledMapOffset(markerCoords ? project(markerCoords.latitude, markerCoords.longitude) : ownMapPosition);
  function scaledMapOffset(target) {
    if (mapIn3D && projection) return projection(unproject(target));
    const { x, y } = screenOffset(mapCenter, target);
    return { x: x * mapScale, y: y * mapScale };
  }

  function mapGesture() {
    const [first, second] = mapPointers.current.values();
    if (!first) return null;
    if (!second) return { x: first.x, y: first.y, span: 0 };
    return { x: (first.x + second.x) / 2, y: (first.y + second.y) / 2,
      span: Math.hypot(first.x - second.x, first.y - second.y) };
  }

  function recenterMap() {
    if (!ownMapPosition) return;
    cancelAnimationFrame(recenterFrame.current);

    function finish() {
      setPannedCamera(null);
      if (radarActive) setSignalSearch(search => search + 1);
    }

    if (!pannedCamera || matchMedia('(prefers-reduced-motion: reduce)').matches) {
      finish();
      return;
    }

    const offset = screenOffset(ownMapPosition, cameraCenter);
    const start = performance.now();
    const zoomChange = Math.log2(DEFAULT_LOCAL_MAP_SCALE / cameraScale);
    const duration = 420 + Math.min(580, Math.abs(zoomChange) * 45);

    function animate(now) {
      const fraction = Math.min(1, (now - start) / duration);
      if (fraction === 1) {
        finish();
        return;
      }

      const progress = fraction * fraction * (3 - 2 * fraction);
      const scale = cameraScale * 2 ** (zoomChange * progress);
      // Move most of the way home before the street-level details come into view.
      const remaining = (1 - progress) ** 2 * Math.min(1, cameraScale / scale);
      setPannedCamera({ scale, center: {
        x: ownMapPosition.x + offset.x * remaining,
        y: ownMapPosition.y + offset.y * remaining
      } });
      recenterFrame.current = requestAnimationFrame(animate);
    }

    recenterFrame.current = requestAnimationFrame(animate);
  }

  function startMapDrag(event) {
    if (event.button !== 0 || event.target.closest('button, a') || mapPointers.current.size >= 2) return;
    cancelAnimationFrame(recenterFrame.current);
    event.currentTarget.setPointerCapture(event.pointerId);
    mapPointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    gesture.current = { ...mapGesture(), center: cameraCenter, scale: cameraScale, active: false };
  }

  function moveMapDrag(event) {
    if (!mapPointers.current.has(event.pointerId) || !gesture.current) return;
    mapPointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    const previous = gesture.current;
    const current = mapGesture();
    if (!previous.active && Math.hypot(previous.x - current.x, previous.y - current.y,
      previous.span - current.span) < 5) return;
    previous.active = true;
    const area = event.currentTarget.getBoundingClientRect();
    const middle = { x: area.x + area.width / 2, y: area.y + area.height / 2 };
    const scale = previous.span > 0 && current.span > 0
      ? Math.min(8, Math.max(MIN_DISCOVERY_SCALE, previous.scale * current.span / previous.span)) : previous.scale;
    const next = {
      x: previous.center.x + (previous.x - middle.x) / previous.scale - (current.x - middle.x) / scale,
      y: previous.center.y + (previous.y - middle.y) / previous.scale - (current.y - middle.y) / scale
    };
    // Normalize world coordinates without constraining exploration to the member.
    const { latitude, longitude } = unproject(next);
    const center = project(latitude, longitude);
    setPannedCamera({ scale, center });
  }

  function stopMapDrag(event) {
    if (!mapPointers.current.delete(event.pointerId)) return;
    gesture.current = mapPointers.current.size ? { ...mapGesture(), center: cameraCenter, scale: cameraScale, active: true } : null;
  }

  const [partyRoomId, setPartyRoomId] = useState(null);
  const [nearbySearch, setNearbySearch] = useState('');
  const [outgoingWave, setOutgoingWave] = useState(null);
  const [dismissedWaves, setDismissedWaves] = useState([]);
  const [wavePending, setWavePending] = useState(false);
  const lastServerPoints = useRef(profile.points);
  const { rows: rooms, action: conversationAction } = useLiveConversations(client, profile.id, {
    onStarted: room => {
      setConnectionsRevision(revision => revision + 1);
      setSelectedPeer(null);
      setOutgoingWave(null);
      setShowQuickConnectSheet(false);
      setActiveTab('persona');
      setLastEngagementAt(Date.now());
      triggerCelebration(connectionConfirmationSound, room.display_name, true);
      void onRefreshConnections().catch(() => {});
    },
    onEnded: () => triggerToast('Conversation ended. You can collect it in My Conversations.'),
    onPoints: balance => {
      const change = balance - lastServerPoints.current;
      if (change > 0) {
        setPoints(current => current + change);
        triggerPointsPopup(change);
      }
      lastServerPoints.current = balance;
    }
  });
  const activeRooms = rooms.filter(room => room.session_id);
  const liveRoom = activeRooms[0];
  const liveMembers = liveRoom?.members || [];
  const activePeerIds = new Set(liveMembers.map(member => member.id));
  const waveEffects = mapWaveEffects(rooms, activePeerIds);
  const localPins = mapCenter && radarActive
    ? nearbyPinOffsets(peers, mapCenter, mapSize, ownMapOffset, Boolean(pannedCenter), mapScale, mapIn3D ? projection : null)
    : [];
  const discoveryPins = nearbyPinOffsets(
    discovery.rows.filter(item => !peers.some(peer => peer.id === item.id)),
    cameraCenter, mapSize, ownMapOffset || undefined, true, cameraScale, mapIn3D ? projection : null
  );
  const waveLines = ownMapOffset && [...localPins, ...discoveryPins].filter(({ peer }) => waveEffects.hasLine(peer.id));

  const partyRoom = activeRooms.find(room => room.session_id === partyRoomId);
  const incomingParty = activeRooms.find(room => room.share_id && !room.sharing);
  const openedParty = useRef(null);
  useEffect(() => {
    if (!incomingParty || incomingParty.share_id === openedParty.current) return;
    openedParty.current = incomingParty.share_id;
    setPartyRoomId(incomingParty.session_id);
  }, [incomingParty]);

  function prepareConnectionAudio() {
    void prepareCelebrationAudio(connectionConfirmationSound).catch(() => {});
  }

  async function actOnConversation(peerId, command) {
    try {
      await conversationAction(peerId, command);
    } catch (error) {
      triggerToast(error.message || 'Could not update the conversation.');
    }
  }

  const [handshakeFeet, setHandshakeFeet] = useState(null);
  useEffect(() => {
    let active = true;
    client.rpc('hellow_handshake_distance_feet').then(({ data }) => {
      if (active && Number.isFinite(data)) setHandshakeFeet(data);
    });
    return () => { active = false; };
  }, [client]);
  const phoneShake = usePhoneShake(rooms, id => actOnConversation(id, 'shake'));
  const incomingWave = rooms.find(room => room.waved_back && !room.waved && !room.session_id && !dismissedWaves.includes(room.peer_id));
  const wavePeer = incomingWave
    ? peers.find(peer => peer.id === incomingWave.peer_id) || { id: incomingWave.peer_id, name: incomingWave.display_name, username: incomingWave.username }
    : outgoingWave && !rooms.some(room => room.peer_id === outgoingWave.id && room.waved_back) ? outgoingWave : null;

  useEffect(() => {
    setDismissedWaves(current => {
      const remaining = current.filter(id => rooms.some(room => room.peer_id === id && room.waved_back && !room.waved));
      return remaining.length === current.length ? current : remaining;
    });
    if (outgoingWave && rooms.some(room => room.peer_id === outgoingWave.id && room.waved_back)) setOutgoingWave(null);
  }, [rooms, outgoingWave]);

  function closeWave() {
    if (incomingWave) setDismissedWaves(current => [...current, incomingWave.peer_id]);
    else setOutgoingWave(null);
  }

  async function wave(peer, back = false) {
    if (wavePending) return;
    prepareConnectionAudio();
    phoneShake.arm(peer.id);
    setWavePending(true);
    try {
      await conversationAction(peer.id, 'wave');
      setSelectedPeer(peer);
      if (back) {
        setDismissedWaves(current => [...current, peer.id]);
        setOutgoingWave(null);
      } else {
        setOutgoingWave(peer);
      }
    } catch (error) {
      triggerToast(error.message || 'Could not send the wave.');
    } finally {
      setWavePending(false);
    }
  }

  const roster = liveMembers.filter(member => !peers.some(peer => peer.id === member.id));
  const pendingWaves = rooms.filter(room => !room.session_id && !peers.some(peer => peer.id === room.peer_id))
    .map(room => ({ id: room.peer_id, username: room.username, name: room.display_name, icebreakers: [] }));
  const nearbyOptions = [...peers, ...roster, ...pendingWaves]
    .filter(peer => `${peer.name} @${peer.username}`.toLowerCase().includes(nearbySearch.trim().toLowerCase()));

  const [featuredIcebreaker, setFeaturedIcebreaker] = useState(null);
  useEffect(() => {
    let active = true;
    async function refresh() {
      if (document.hidden) return;
      const { data, error } = await client.from('hellow_featured_icebreakers').select('title,prompt,card_id').eq('user_id', profile.id).maybeSingle();
      if (active && !error) setFeaturedIcebreaker(data);
    }
    void refresh();
    const timer = setInterval(refresh, 8000);
    return () => { active = false; clearInterval(timer); };
  }, [client, profile.id]);

  async function setNearbyIcebreaker(card) {
    const record = card ? { user_id: profile.id, title: card.title.slice(0, 80), prompt: card.prompt.slice(0, 280), card_id: card.id } : null;
    const table = client.from('hellow_featured_icebreakers');
    const { error } = await (record ? table.upsert(record) : table.delete().eq('user_id', profile.id));
    if (error) { triggerToast('Could not update your nearby icebreaker.'); return; }
    setFeaturedIcebreaker(record);
    triggerToast(record ? 'Icebreaker is visible to nearby members.' : 'Icebreaker removed from nearby profiles.');
  }

  useEffect(() => {
    if (activeTab !== 'radar' || radarDisplayMode !== 'map' || !mapSurface.current) return;
    const observer = new ResizeObserver(([entry]) => setMapSize({
      width: entry.contentRect.width, height: entry.contentRect.height
    }));
    observer.observe(mapSurface.current);
    return () => observer.disconnect();
  }, [activeTab, radarDisplayMode]);

  function toggleNearby() {
    const enabled = !radarActive;
    if (!enabled) {
      setActiveGiftDrop(null);
      setInspectedSignalDropId(null);
      setOpenedSignal(null);
    }
    sessionStorage.setItem(nearbyPreference, enabled ? 'on' : 'off');
    setRadarActive(enabled);
    if (!enabled) triggerToast('Nearby is off.');
  }

  function rewardMarkerStyle(drop) {
    const offset = scaledMapOffset(project(drop.position.latitude, drop.position.longitude));
    return { left: `calc(50% + ${offset.x}px)`, top: `calc(50% + ${offset.y}px)` };
  }

  function canOpenNearbyReward(drop) {
    return rewardReach(drop.position, position) === 'ready';
  }

  function rewardHint(drop, feet = REWARD_REACH_FEET) {
    const state = rewardReach(drop.position, position);
    if (state === 'waiting') return 'Waiting for an updated location to unlock this reward.';
    if (state === 'accuracy') return 'GPS is too imprecise. Enable Precise Location or try outdoors.';
    return `Move within about ${feet} feet to unlock.`;
  }

  const [selectedPeer, setSelectedPeer] = useState(null);
  const selectedNearbyPeer = peers.find(peer => peer.id === selectedPeer?.id);
  const selectedPeerIsNearby = Boolean(selectedNearbyPeer);
  const selectedDiscoveryPeer = discovery.rows.find(peer => peer.id === selectedPeer?.id);
  const selectedIcebreakers = selectedNearbyPeer?.icebreakers ?? (selectedDiscoveryPeer
    ? selectedDiscoveryPeer.icebreakerPrompt ? [{ title: selectedDiscoveryPeer.icebreakerTitle, prompt: selectedDiscoveryPeer.icebreakerPrompt }] : []
    : selectedPeer?.icebreakers);
  const selectedPeerLevel = selectedNearbyPeer && getSocialLevelInfo(selectedNearbyPeer.connectionsCount);
  const selectedPeerMapAction = Number.isFinite(selectedPeer?.latitude) && <button type="button" className="wood-glass-pill ml-auto min-h-9 shrink-0 rounded-full px-3 py-2 text-xs" onClick={() => {
                    zoomDiscovery(1, selectedPeer);
                    setActiveTab('radar'); setRadarDisplayMode('map'); setSelectedPeer(null);
                  }}>Show on map</button>;

  const selectedPeerIsRemote = selectedPeer?.remote && !selectedPeerIsNearby;
  const [waveStates, setWaveStates] = useState({});
  const [conversationSeconds, setConversationSeconds] = useState({});
  const [conversationSession, setConversationSession] = useState({
    mode: 'single',
    initiatorName: profile.display_name,
    sharedSeconds: 0
  });
  const [pendingConnectPeer, setPendingConnectPeer] = useState(null);
  const [showAddConversationModal, setShowAddConversationModal] = useState(false);
  const [showQuickConnectSheet, setShowQuickConnectSheet] = useState(false);
  const [pointsPopups, setPointsPopups] = useState([]);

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
    generatePointsDrops(1)
  );
  const [activeGiftId, setActiveGiftDrop] = useState(null);
  const activeGiftDrop = mapRewardDrops.find(drop => drop.id === activeGiftId);
  const [giftBoxOpened, setGiftBoxOpened] = useState(false);

  const [inspectedSignalDropId, setInspectedSignalDropId] = useState(null);
  const [scannedSignalId, setScannedSignalId] = useState(null);
  const [openedSignal, setOpenedSignal] = useState(null);
  const [foundRarityFilter, setFoundRarityFilter] = useState('All');
  const signalDrop = affiliate.drops.find(drop => drop.id === inspectedSignalDropId);
  function signalOnMap(drop) {
    const position = { latitude: drop.latitude, longitude: drop.longitude };
    const distance = coords ? distanceMeters(coords, position) : 0;
    return { ...drop, position, distanceMeters: distance, distanceFt: Math.round(distance * 3.28084),
      signal: { category: 'Retail', rarity: drop.rarity || 'Common' } };
  }
  const inspectedSignalDrop = signalDrop && signalOnMap(signalDrop);
  const openedSignalRewards = affiliate.wallet.map(offer => ({
    ...offer, rarity: offer.rarity || 'Common', actualBrand: offer.merchant, actualTitle: offer.title,
    category: 'Retail', openedAt: new Date(offer.claimed_at).toLocaleDateString(), emoji: '🛍️'
  }));

  function closeSignal() {
    setInspectedSignalDropId(null);
    setOpenedSignal(null);
  }

  function handleOpenSignalInspect(drop) {
    if (!radarActive || !drop) return;
    if (celebrationStyle === 'confetti') void prepareCelebrationAudio(rewardOpeningSound).catch(() => {});
    setOpenedSignal(null);
    setScannedSignalId(null);
    setInspectedSignalDropId(drop.id);
  }

  async function handleOpenSignal() {
    if (!radarActive || !inspectedSignalDrop || claimingAffiliate) return;
    if (rewardReach(inspectedSignalDrop.position, position, Date.now(), 100) !== 'ready') return;
    setClaimingAffiliate(true);
    try {
      const offer = await affiliate.claim(inspectedSignalDrop.id);
      setOpenedSignal(offer);
      triggerCelebration(rewardOpeningSound);
      triggerToast('Signal reward saved to your Wallet.');
    } catch (error) {
      triggerToast(error.message);
    } finally {
      setClaimingAffiliate(false);
    }
  }

  useEffect(() => {
    if (coords && radarActive) setMapRewardDrops(drops => drops.map(drop => updateRewardLocation(drop, coords)));
  }, [coords, radarActive]);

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
    if (!radarActive || !drop || drop.claimed) return;
    if (!canOpenNearbyReward(drop)) {
      triggerToast(rewardHint(drop));
      return;
    }
    if (celebrationStyle === 'confetti') {
      void prepareCelebrationAudio(rewardOpeningSound).catch(() => {});
    }
    setGiftBoxOpened(false);
    setActiveGiftDrop(drop.id);
  };

  const handleOpenMysteryGiftBox = () => {
    if (!radarActive || !activeGiftDrop || giftBoxOpened || activeGiftDrop.claimed) return;
    if (!canOpenNearbyReward(activeGiftDrop)) {
      triggerToast(rewardHint(activeGiftDrop));
      return;
    }
    setGiftBoxOpened(true);

    const prize = activeGiftDrop.reward;
    setMapRewardDrops((prev) =>
      prev.map((d) =>
        d.id === activeGiftDrop.id ? { ...d, claimed: true } : d
      )
    );

    setPoints((p) => p + prize.pointsValue);
    triggerPointsPopup(prize.pointsValue);

    triggerCelebration(rewardOpeningSound);
    triggerToast(`Unlocked ${prize.title}!`);
  };

  const handleSpawnNextCalculatedDrops = () => {
    const nextSeed = mapRewardSeed + 1;
    setMapRewardSeed(nextSeed);
    setMapRewardDrops(generatePointsDrops(nextSeed).map(drop => coords ? updateRewardLocation(drop, coords) : drop));
    triggerToast('Scanned nearby radius. New points drops appeared.');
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

  const prepareCelebrationAudio = async (sound) => {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return null;

    const audio = celebrationAudioRef.current ??= {
      context: new AudioContext(),
      buffers: new Map(),
      source: null
    };
    const ready = audio.context.state === 'running' ? undefined : audio.context.resume();
    if (!audio.buffers.has(sound)) {
      const loading = fetch(sound)
        .then((response) => {
          if (!response.ok) throw new Error('Could not load the celebration sound');
          return response.arrayBuffer();
        })
        .then((bytes) => audio.context.decodeAudioData(bytes))
        .catch((error) => {
          audio.buffers.delete(sound);
          throw error;
        });
      audio.buffers.set(sound, loading);
    }

    const [buffer] = await Promise.all([audio.buffers.get(sound), ready]);
    return { audio, buffer };
  };

  const playCelebrationSound = async (sound) => {
    try {
      const prepared = await prepareCelebrationAudio(sound);
      if (!prepared || prepared.audio !== celebrationAudioRef.current) return;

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
      // A blocked or unavailable sound should never interrupt the app.
    }
  };

  const triggerCelebration = (sound, connectedPeerName = null, forceConfetti = false) => {
    const styleToUse = (forceConfetti ? 'confetti' : celebrationStyle) || 'confetti';
    if (styleToUse === 'confetti') {
      void playCelebrationSound(sound);
    }
    const palette = getThemeCelebrationPalette(appTheme);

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
      theme: appTheme,
      peerName: connectedPeerName,
      liveConversation: forceConfetti,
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

  const username = profile.username;
  const [displayName, setDisplayName] = useState(profile.display_name);
  const [profession, setProfession] = useState(profile.profession || '');
  const userConnectionsCount = profile.connections_count;
  const [showEditProfileModal, setShowEditProfileModal] = useState(false);
  const [showAccountDetails, setShowAccountDetails] = useState(false);
  const [showAddIcebreakerModal, setShowAddIcebreakerModal] = useState(false);
  const [showShareContactModal, setShowShareContactModal] = useState(false);

  const profilePhoto = profile.avatar_url;
  const photoCrop = profile.avatar_crop || DEFAULT_AVATAR_CROP;
  const [customImageCrop, setCustomImageCrop] = useState({ zoom: 1.0, x: 50, y: 50 });

  const [customIcebreakerTitle, setCustomIcebreakerTitle] = useState('');
  const [customMilestone, setCustomMilestone] = useState('');
  const [customMediaType, setCustomMediaType] = useState('none');
  const [customImagePreview, setCustomImagePreview] = useState('');
  const [customVideoUrl, setCustomVideoUrl] = useState('');
  const customMediaInputRef = useRef(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [myCards, setMyCards] = useState([]);
  const [cardAction, setCardAction] = useState(false);
  const [pendingDeleteCard, setPendingDeleteCard] = useState(null);
  function icebreakerFromRow(row) {
    return { id: row.id, title: row.title, prompt: row.prompt, source: row.source,
      active: row.is_active, isCustom: row.is_custom, media: row.media_payload, conversationVisible: row.conversation_visible };
  }
  useEffect(() => {
    let active = true;
    client.from('icebreaker_cards').select('*').eq('user_id', profile.id).order('created_at', { ascending: false })
      .then(({ data, error }) => {
        if (!active) return;
        if (error) triggerToast('Could not load your icebreakers.');
        else setMyCards(current => {
          const saved = data.map(icebreakerFromRow);
          return [...current.filter(card => !saved.some(row => row.id === card.id)), ...saved];
        });
      });
    return () => { active = false; };
  }, [client, profile.id]);


  const [points, setPoints] = useState(profile.points);
  const [dismissedAdIds, setDismissedAdIds] = useState([]);
  const [reportingAdId, setReportingAdId] = useState(null);
  const [adReportReason, setAdReportReason] = useState('');
  const [adReportCustomText, setAdReportCustomText] = useState('');
  const [meltingAdIds, setMeltingAdIds] = useState([]);
  const preferences = useInterests(client);
  const rewardPreferences = useRewardInterests(client);
  const [toastMessage, setToastMessage] = useState(null);

  const closeAllOverlays = () => {
    setActiveGiftDrop(null);
    setInspectedSignalDropId(null);
    setOpenedSignal(null);
    onCloseManageAccount();
    setSelectedPeer(null);
    setSelectedSponsor(null);
    setShowShareContactModal(false);
    setActiveMediaLightbox(null);
    setShowEditProfileModal(false);
    setShowAccountDetails(false);
    setShowAddIcebreakerModal(false);
    setShowAddConversationModal(false);
    setShowQuickConnectSheet(false);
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

  const visiblePeers = peers;
  const nearbySponsors = sponsors.slice(0, peers.length ? 1 : 2);
  const carouselSlides = peers.map(peer => ({ kind: 'peer', id: peer.id, peer }));
  carouselSlides.splice(2, 0, ...nearbySponsors.map(sponsor => ({ kind: 'sponsor', id: sponsor.id, sponsor })));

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
    triggerCelebration(connectionConfirmationSound, peer.name);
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
    setActiveSharedScreen((prev) =>
      prev
        ? {
            ...prev,
            acceptedBy: { ...(prev.acceptedBy || {}), [peer.id]: 'accepted' }
          }
        : prev
    );
    triggerCelebration(connectionConfirmationSound, peer.name);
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

  async function saveIcebreaker(feature) {
    if (isGenerating) return;
    const title = customIcebreakerTitle.trim();
    const prompt = customMilestone.trim();
    if (!title || !prompt) { triggerToast('Enter a title and a prompt.'); return; }
    const media = customMediaType === 'image' && customImagePreview
      ? { type: 'image', url: customImagePreview, crop: customImageCrop }
      : customMediaType === 'video' ? parseVideoAttachment(customVideoUrl) : null;
    setIsGenerating(true);
    try {
      const { data, error } = await client.from('icebreaker_cards').insert({
        user_id: profile.id, title, prompt, is_custom: true, media_payload: media
      }).select().single();
      if (error) { triggerToast('Could not save your icebreaker. Try again.'); return; }
      const card = icebreakerFromRow(data);
      setMyCards(current => [card, ...current.filter(item => item.id !== data.id)]);
      setShowAddIcebreakerModal(false);
      if (feature) await setNearbyIcebreaker(card);
      else {
        const { data: featured } = await client.from('hellow_featured_icebreakers').select('title,prompt,card_id').eq('user_id', profile.id).maybeSingle();
        setFeaturedIcebreaker(featured);
        triggerToast('Icebreaker saved to your account.');
      }
    } finally { setIsGenerating(false); }
  }

  const handleCustomImageUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) { triggerToast('Choose an icebreaker photo under 2 MB.'); return; }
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

  async function changeIcebreaker(card, remove = false) {
    if (cardAction) return;
    setCardAction(true);
    try {
      const query = client.from('icebreaker_cards');
      const { error } = await (remove ? query.delete() : query.update({ is_active: !card.active })).eq('id', card.id).eq('user_id', profile.id);
      if (error) { triggerToast(remove ? 'Could not delete your icebreaker.' : 'Could not update your icebreaker.'); return; }
      setMyCards(current => remove ? current.filter(item => item.id !== card.id)
        : current.map(item => item.id === card.id ? { ...item, active: !card.active } : item));
      if ((remove || card.active) && featuredIcebreaker?.card_id === card.id) setFeaturedIcebreaker(null);
      setPendingDeleteCard(null);
      if (remove) triggerToast('Icebreaker deleted.');
    } finally { setCardAction(false); }
  }

  useEffect(() => {
    setDisplayName(profile.display_name);
    setProfession(profile.profession || '');
  }, [profile.display_name, profile.profession]);

  const openEditProfile = () => {
    setDraftAppTheme(appTheme);
    setDraftCelebrationStyle(celebrationStyle);
    setShowAccountDetails(false);
    setShowEditProfileModal(true);
  };

  const [savingProfile, setSavingProfile] = useState(false);
  const handleSaveProfileIdentity = async (e) => {
    e.preventDefault();
    if (savingProfile) return;
    setSavingProfile(true);
    try {
      await onSaveProfile({
        app_theme: draftAppTheme,
        celebration_style: draftCelebrationStyle
      });
    } catch {
      triggerToast('Your profile could not be saved. Try again.');
      return;
    } finally {
      setSavingProfile(false);
    }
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
        @media (prefers-reduced-motion: no-preference) {
          .map-pin-wiggle { animation: map-pin-wiggle 2.8s ease-in-out infinite; }
        }
        .nearby-off {
          position: relative;
          box-shadow: 0 0 10px 2px #8b75ff9c, 0 0 21px 4px #6a4bff65;
        }
        .nearby-off::after {
          content: "";
          pointer-events: none;
          position: absolute;
          inset: -1px;
          border-radius: inherit;
          box-shadow: 0 0 12px 5px #a48bff, 0 0 24px 8px #7454ffb8;
          opacity: .55;
        }
        @media (prefers-reduced-motion: no-preference) {
          .nearby-off::after { animation: nearby-off-pulse 1.55s cubic-bezier(0, 0, .35, 1) infinite; }
        }
        @keyframes nearby-off-pulse {
          from { transform: scale(.9); opacity: .92; }
          85%, to { transform: scale(1.55); opacity: 0; }
        }
        @keyframes map-pin-wiggle {
          0%, 20%, 44%, 100% { transform: rotate(0); }
          27%, 39% { transform: rotate(-6deg); }
          33% { transform: rotate(6deg); }
        }
        @media (prefers-reduced-motion: no-preference) {
          .party-avatar { animation: party-avatar-drift 4s ease-in-out infinite; }
        }
        @keyframes party-avatar-drift {
          0%, 100% { transform: translate(0, 0); }
          25% { transform: translate(2px, -1px); }
          50% { transform: translate(-1px, 2px); }
          75% { transform: translate(-2px, -1px); }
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
      <header className="hellow-preview-bar shrink-0 w-full px-4 sm:px-8 py-3 flex flex-wrap items-center justify-between gap-3 border-b border-white/10 bg-[var(--surface-top)]/92 backdrop-blur-xl sticky top-0 z-40">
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
                Developer Preview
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
          <button type="button" disabled={signingOut} onClick={onSignOut} className="rounded-full border border-white/20 px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-60">
            Sign out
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
          className={`relative z-10 w-full transition-all duration-500 flex flex-col overflow-hidden hellow-frame hellow-phone-gradient border border-white/15 shadow-[0_32px_80px_-15px_rgba(2,4,8,0.94)] ${
            previewMode === 'mobile'
              ? 'max-w-[412px] h-[810px] rounded-[46px]'
              : 'max-w-[540px] h-[830px] rounded-[36px]'
          }`}
        >
          {/* Floating Live Feedback Toast */}
          {toastMessage && (
            <div role="status" className="hellow-toast pointer-events-none absolute top-16 left-4 right-4 z-[110] motion-safe:animate-bounce">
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
                <span className="min-w-0 leading-snug text-white/90 font-normal">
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
                    {radarActive ? 'Nearby is on' : 'Ghost Mode Paused'}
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
                  title="Open Wallet (+5 pts every minute in conversation)"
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
                  title="Profile settings" aria-label="Profile settings"
                >
                  <Settings className="w-4 h-4 text-white" />
                </button>
              )}

              <button
                onClick={toggleNearby}
                className={`p-2 rounded-full transition-all cursor-pointer ${
                  radarActive
                    ? appTheme === 'violet-crimson'
                      ? 'bg-[#EF1E5A] text-white shadow-[0_0_16px_rgba(239,30,90,0.55)]'
                      : 'bg-white text-[#060D0A] shadow-[0_0_16px_rgba(183,228,199,0.45)]'
                    : 'wood-glass-pill nearby-off text-[#a6a2ff]'
                }`}
                aria-pressed={radarActive}
                aria-label={radarActive ? 'Turn off Nearby' : 'Turn on Nearby'}
                title={radarActive ? 'Turn off Nearby' : 'Turn on Nearby'}
              >
                {radarActive ? <Radio className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 z-[25] hellow-header-fade h-[125px] bg-gradient-to-b from-[#141518] via-[#141518]/80 to-[#141518]/0" />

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
            className={`flex-1 ${activeTab !== "radar" ? "hellow-tab-scroll" : ""} ${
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

                  {radarActive && <div role="status" className="wood-glass-pill ml-2 inline-flex min-w-0 max-w-[55%] items-center gap-1.5 rounded-full px-3 py-2 text-[11px] font-semibold">
                    <MapPin className="size-3.5 shrink-0 text-[var(--accent-secondary)]" aria-hidden="true" />
                    <span className="truncate">{location?.street || location?.town
                      ? [location.street, location.town].filter(Boolean).join(', ')
                      : !coords ? 'Waiting for device location' : addressFailed ? 'Address unavailable' : 'Finding your address…'}</span>
                  </div>}
                  {radarDisplayMode === 'map' && (
                    <div aria-label="Map attribution" className={`pointer-events-auto absolute inset-x-0 top-full mx-auto flex w-max items-center justify-center gap-1.5 rounded px-2 py-1 text-[10px] leading-none ${daylight ? "text-[#b5b8c0]" : "text-[#898a91]"}`}>
                      <a href="https://openmaptiles.org/" target="_blank" rel="noreferrer" className="underline underline-offset-2">© OpenMapTiles</a>
                      <span aria-hidden="true">·</span>
                      <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer" className="underline underline-offset-2">© OpenStreetMap contributors</a>
                    </div>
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
                          Turn on Nearby to find members who are also sharing their proximity.
                        </p>
                        <button
                          onClick={toggleNearby}
                          className="px-5 py-2 rounded-full theme-cta-btn text-xs font-semibold cursor-pointer"
                        >
                          Turn on Nearby
                        </button>
                      </div>
                    ) : carouselSlides.length === 0 ? (
                      <p className="my-auto text-center text-sm text-white/75">{nearbyStatus === "Nearby is on" ? "No members nearby yet." : nearbyStatus}</p>
                    ) : (
                      <>
                        <div
                          onTouchStart={handleCarouselTouchStart}
                          onTouchEnd={handleCarouselTouchEnd}
                          className="relative flex-1 min-h-[470px] -mx-5 flex items-center justify-center overflow-hidden touch-pan-y"
                        >
                          {carouselSlides.map((slide, idx) => {
                            const total = carouselSlides.length;
                            let offset = idx - (carouselIndex % total);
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

                            if (slide.kind === 'sponsor') {
                              const { sponsor } = slide;
                              return <button key={slide.id} type="button"
                                aria-label={`Sponsored profile of ${sponsor.character_name}`}
                                onClick={() => isCenter ? openSponsor(sponsor) : setCarouselIndex(idx)}
                                style={{ transform: `translate(${translateX}px, ${translateY}px) scale(${scale}) rotate(${rotateZ}deg)`, zIndex }}
                                className="liquid-photo-card absolute h-[445px] w-[78%] max-w-[305px] overflow-hidden rounded-[36px] bg-[#0c0d14] text-left transition-transform duration-500">
                                <img src={sponsor.portrait_url} alt="" className="absolute inset-0 size-full object-cover object-top brightness-75" draggable={false} />
                                <span className="absolute inset-0 bg-gradient-to-t from-[#0c0d14] via-[#0c0d14]/25 to-black/20" />
                                <span className="absolute inset-x-4 bottom-4 space-y-2">
                                  <span className="block text-xs text-[var(--accent-secondary)]">{sponsor.brand_logo} {sponsor.brand_tag}</span>
                                  <span className="block font-editorial text-3xl">{sponsor.character_name}</span>
                                  <span className="block text-xs text-white/75">{sponsor.brand_name} · Virtual representative</span>
                                  <span className="wood-glass-pill block rounded-2xl p-3 text-sm">
                                    <strong className="block text-xs text-[var(--accent-secondary)]">Sponsored</strong>
                                    {sponsor.pitch}
                                  </span>
                                </span>
                              </button>;
                            }

                            const peer = slide.peer;
                            const isPeerConnected = activePeerIds.has(peer.id);
                            const peerLevel = getSocialLevelInfo(
                              peer.connectionsCount
                            );

                            return (
                              <div
                                key={slide.id}
                                onClick={() => {
                                  if (isCenter) {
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
                                <ProfileImage src={peer.photo} alt={peer.name} className="w-full h-full object-cover object-top" style={{ objectPosition: `${peer.crop?.x ?? 50}% ${peer.crop?.y ?? 25}%` }} />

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
                                        {[peer.venueSpot, peer.distanceLabel].filter(Boolean).join(' · ')}
                                      </p>
                                    </div>

                                    <button type="button" aria-label={`Wave to @${peer.username}`} onClick={event => {
                                      event.stopPropagation();
                                      setSelectedPeer(peer);
                                      if (!activePeerIds.has(peer.id) && !rooms.some(row => row.peer_id === peer.id && row.waved)) {
                                        void wave(peer, rooms.some(row => row.peer_id === peer.id && row.waved_back));
                                      }
                                    }} className="w-10 h-10 rounded-full theme-cta-btn flex items-center justify-center shrink-0 shadow-md">
                                      <Hand className="w-4 h-4" />
                                    </button>
                                  </div>

                                  {peer.icebreakers[0] && (
                                    <div className="p-2.5 rounded-2xl wood-glass-pill">
                                      <div className="text-[9px] font-semibold uppercase tracking-wider text-[var(--accent-secondary)]">
                                        Top Icebreaker · {peer.icebreakers[0].title}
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
                      ref={mapSurface}
                      aria-label="Live map"
                      onKeyDown={event => {
                        if (event.target !== event.currentTarget || !['+','=','-'].includes(event.key)) return;
                        event.preventDefault();
                        zoomDiscovery(event.key === '-' ? 0.5 : 2);
                      }}
                      tabIndex={0}
                      onPointerDown={startMapDrag} onPointerMove={moveMapDrag}
                      onPointerUp={stopMapDrag} onPointerCancel={stopMapDrag} onLostPointerCapture={stopMapDrag}
                      className="relative -mx-5 -mt-[124px] flex-1 touch-none select-none overflow-hidden bg-[var(--map-land)] cursor-grab active:cursor-grabbing"
                    >
                      <React.Suspense fallback={null}>
                        <OpenFreeMap coords={viewCoords} size={mapSize} daylight={daylight} scale={cameraScale}
                          in3D={mapIn3D} onReady={setMapReady} onProjection={setProjection} />
                      </React.Suspense>
                      <div className="hellow-map-controls absolute right-5 top-[200px] z-[65] flex flex-col items-end gap-2"
                        onPointerDown={event => event.stopPropagation()}
                        onKeyDown={event => { if (event.key === 'Escape') setSignalsOpen(false); }}>
                        <div className="map-control-glass grid overflow-hidden rounded-full">
                          <button type="button" aria-label="Nearby Signals" aria-expanded={signalsOpen} aria-controls="nearby-signals"
                            onClick={() => {
                              if (!signalsOpen) setSignalSearch(search => search + 1);
                              setSignalsOpen(!signalsOpen);
                            }} className="map-glass-button">
                            <Gift className="size-5" />
                          </button>
                          <button type="button" aria-label="Zoom in" className="map-glass-button"
                            disabled={cameraScale >= 8} onClick={() => zoomDiscovery(2)}><Plus className="size-5" /></button>
                          <button type="button" aria-label="Zoom out" className="map-glass-button"
                            disabled={cameraScale <= MIN_DISCOVERY_SCALE} onClick={() => zoomDiscovery(0.5)}><Minus className="size-5" /></button>
                          <button type="button" aria-label="Recenter on my location" disabled={!coords}
                            onClick={recenterMap} className="map-glass-button">
                            <Navigation className="size-5" />
                          </button>
                        </div>
                        <button type="button" className="map-control-glass map-glass-button rounded-full text-xs font-bold"
                          disabled={!mapReady} aria-label={mapIn3D ? 'Switch to 2D map' : 'Switch to 3D map'}
                          title={!mapReady ? '3D requires the vector map' : undefined}
                          onClick={() => setWants3D(value => !value)}>{mapIn3D ? '2D' : '3D'}</button>
                        <button type="button" aria-label="Activity" title="Activity"
                          className="map-control-glass map-glass-button rounded-full"
                          onClick={() => { closeAllOverlays(); setActiveTab('activity'); }}>
                          <Activity className="size-5" />
                        </button>
                        {signalsOpen && <section id="nearby-signals" aria-label="Nearby Signals" className="map-control-glass absolute right-12 top-0 w-[min(65vw,16rem)] rounded-2xl p-3 text-xs">
                          <div className="mb-2 flex items-center justify-between gap-2">
                            <h2 className="font-semibold">Signals · {radarActive ? affiliate.drops.length : 0}</h2>
                            <button type="button" aria-label="Close Signals" onClick={() => setSignalsOpen(false)}><X className="size-5" /></button>
                          </div>
                          {!radarActive || !affiliate.drops.length ? <p>No Signals Nearby</p> : <ul className="max-h-52 space-y-1 overflow-y-auto">
                            {affiliate.drops.map(signalOnMap).sort((a, b) => a.distanceMeters - b.distanceMeters).map(drop => (
                              <li key={drop.id}><button type="button" className="w-full rounded-xl bg-black/30 p-2 text-left"
                                onClick={() => { setSignalsOpen(false); handleOpenSignalInspect(drop); }}>
                                <strong className="block">{drop.title || drop.signal.rarity + ' Signal'}</strong>
                                <span>{coords ? `${drop.distanceFt} ft · ` : ''}{rewardReach(drop.position, position, Date.now(), 100) === 'ready' ? 'Ready to collect' : 'Locked'}{drop.test_mode ? ' · Test' : ''}</span>
                              </button></li>
                            ))}
                          </ul>}
                        </section>}
                      </div>
                      {!mapCenter && <div className="absolute inset-x-5 top-44 z-[61] mx-auto flex w-fit max-w-[calc(100%-2.5rem)] items-center gap-2 rounded-xl bg-[#181825]/95 p-2 text-xs">
                        <p role="status">{mapLocationError || 'Finding your location…'}</p>
                        {mapLocationError && <button type="button" className="wood-glass-pill shrink-0 rounded-full px-3 py-2"
                          onClick={() => {
                            cancelAnimationFrame(recenterFrame.current);
                            setPannedCamera(null);
                            setMapLocationError('');
                            setLocationRequest(request => request + 1);
                          }}>Retry location</button>}
                      </div>}
                      {(discovery.error || (!mapCenter && discovery.loading)) && (
                        <p role="status" className="pointer-events-none absolute inset-x-5 bottom-28 z-40 mx-auto w-fit rounded-xl bg-[#181825]/95 px-3 py-2 text-xs">
                          {discovery.error ? 'Nationwide discovery is temporarily unavailable.' : 'Finding people on the map…'}
                        </p>
                      )}
                      {radarActive && nationwideVisibility.ready && !nationwideVisibility.enabled && !dismissedDiscoveryPrompt && (
                        <aside aria-label="Nationwide discovery" className="wood-glass-pill absolute left-5 right-[76px] top-[200px] z-[64] space-y-2 rounded-2xl p-3 text-xs">
                          <p className="font-semibold">Be discoverable nationwide</p>
                          <p>While Signal is on, signed-in members can see your approximate area and featured Icebreaker.</p>
                          <div className="flex flex-wrap gap-2">
                            <button type="button" className="theme-cta-btn rounded-full px-3 py-1.5 font-semibold"
                              disabled={nationwideVisibility.saving}
                              onClick={() => void nationwideVisibility.save(true, triggerToast)}>Enable nationwide</button>
                            <button type="button" className="rounded-full px-2 py-1.5" onClick={() => setDismissedDiscoveryPrompt(true)}>Keep local</button>
                          </div>
                        </aside>
                      )}
                      {waveLines?.length > 0 && (
                        <svg aria-hidden="true" className="pointer-events-none absolute inset-0 z-[38] size-full">
                          {waveLines.map(({ peer, x, y }) => <line key={peer.id}
                            x1={mapSize.width / 2 + ownMapOffset.x} y1={mapSize.height / 2 + ownMapOffset.y - 22}
                            x2={mapSize.width / 2 + x} y2={mapSize.height / 2 + y - 22}
                            stroke="var(--accent-primary)" strokeWidth="2" strokeLinecap="round" strokeDasharray="1 5" opacity=".85" />)}
                        </svg>
                      )}
                      {discoveryPins.map(({ peer: item, x, y }) => (
                        <button key={item.id} type="button" aria-label={item.count ? `Zoom to ${item.count} discoverable members` : `View @${item.username} · approximate area`}
                          className={item.count
                            ? 'absolute z-[46] grid min-h-10 min-w-10 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border border-[#a69afa] bg-[#29264c] px-2 text-xs font-bold'
                            : 'absolute z-[46] -translate-x-1/2 -translate-y-full'}
                          title={item.count ? undefined : `@${item.username} · approximate area`}
                          style={{ left: `calc(50% + ${x}px)`, top: `calc(50% + ${y}px)` }}
                          onClick={() => item.count ? zoomDiscovery(8,item) : setSelectedPeer({
                            ...item, remote: true,
                            icebreakers: item.icebreakerPrompt ? [{ title: item.icebreakerTitle, prompt: item.icebreakerPrompt }] : []
                          })}>
                          {item.count || <MapPhotoPin photo={item.photo} glow={waveEffects.peerGlow(item.id)} red={activePeerIds.has(item.id)} />}
                        </button>
                      ))}
                      {mapCenter && (
                        <div aria-label="Your location" role="img" className="pointer-events-none absolute z-20 -translate-x-1/2 -translate-y-full" style={{
                          left: `calc(50% + ${ownMapOffset.x}px)`, top: `calc(50% + ${ownMapOffset.y}px)`
                        }}>
                          <MapPhotoPin photo={profile.avatar_url} crop={profile.avatar_crop} glow={waveEffects.selfGlow} red self />
                        </div>
                      )}
                      <div className="pointer-events-none absolute inset-0">
                        {/* Procedural Mystery Reward Drops on Radar Map (Rare & Subtle Purple) */}
                        {mapCenter && radarActive &&
                          mapRewardDrops
                            .filter((drop) => !drop.claimed && drop.position)
                            .map((drop) => {
                              const isInReach = canOpenNearbyReward(drop);
                              return (
                                <button
                                  key={drop.id}
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleSelectMapRewardDrop(drop);
                                  }}
                                  style={rewardMarkerStyle(drop)}
                                  className={`pointer-events-auto absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center cursor-pointer transition-[opacity,scale] hover:scale-110 ${
                                    isInReach ? 'z-[44] opacity-90 hover:opacity-100' : 'z-30 opacity-75 hover:opacity-100'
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
                                    {isInReach ? 'Points · Open' : `${drop.distanceLabel} · Points`}
                                  </span>
                                </button>
                              );
                            })}

                        {mapCenter && radarActive &&
                          affiliate.drops.map(signalOnMap)
                            .map((drop) => {
                              const { signal } = drop;
                              const isCatchable = rewardReach(drop.position, position, Date.now(), 100) === 'ready';
                              const knowsRarity =
                                drop.distanceMeters <= 50 || isCatchable;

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
                                  aria-label={drop.test_mode ? "Test Signal reward" : "Signal reward"}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleOpenSignalInspect(drop);
                                  }}
                                  style={rewardMarkerStyle(drop)}
                                  className={`pointer-events-auto absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center cursor-pointer transition-transform hover:scale-110 ${
                                    isCatchable ? 'z-[43]' : 'z-[31]'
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
                                      ? `${signal.rarity} • ${Math.round(drop.distanceMeters)}m`
                                      : `Inspect • ${Math.round(drop.distanceMeters)}m`}
                                  </span>
                                </button>
                              );
                            })}

                      </div>
                      {mapCenter && radarActive &&
                        nearbySponsors.map(sponsor => <SponsorMarker key={sponsor.id}
                          sponsor={sponsor} style={rewardMarkerStyle({ position: sponsor })}
                          onOpen={openSponsor} track={trackSponsor} />)}
                      {localPins.map(({ peer, x, y }) => {
                        const connected = activePeerIds.has(peer.id);
                        return (
                          <button key={peer.id} type="button" onClick={() => setSelectedPeer(peer)}
                            aria-label={`@${peer.username}${connected ? ', connected' : ', nearby'}`}
                            title={`@${peer.username} · approximate location`}
                            className="absolute z-50 -translate-x-1/2 -translate-y-full"
                            style={{ left: `calc(50% + ${x}px)`, top: `calc(50% + ${y}px)` }}>
                            <MapPhotoPin photo={peer.photo} crop={peer.crop} red={connected} glow={waveEffects.peerGlow(peer.id)} />
                          </button>
                        );
                      })}
                      {radarActive && mapCenter && nearbyStatus !== 'Nearby is on' && (
                        <p role="status" className="absolute inset-x-6 top-44 z-40 mx-auto w-fit max-w-[85%] rounded-xl bg-[#181825]/95 px-3 py-2 text-center text-xs text-white">
                          {nearbyStatus}
                        </p>
                      )}

                    </div>
                  </div>
                )}
              </>
            )}

            {/* ==================== TAB 2: PROFILE ==================== */}
            {activeTab === 'persona' && (
              <div className="space-y-4">

                    {/* Full-Bleed 1:1 Square Editorial Portrait Hero with Lower Seamless Edge Dissolve */}
                <div className="relative -mx-5 mt-0 aspect-square w-[calc(100%+2.5rem)] overflow-hidden select-none bg-[var(--surface-top)]">
                  <ProfileImage
                    src={profilePhoto}
                    alt={displayName}
                    style={{
                      objectPosition: `${photoCrop.x}% ${photoCrop.y}%`,
                      transform: `scale(${Math.max(1.02, photoCrop.zoom)})`,
                      transformOrigin: `${photoCrop.x}% ${photoCrop.y}%`,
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
                  {radarActive && (
                    <div role="status" className="inline-flex max-w-full items-center gap-2 rounded-2xl px-3 py-2 wood-glass-pill">
                      <MapPin className="size-3.5 shrink-0 text-[#EF1E5A]" aria-hidden="true" />
                      <span className="text-[11px] font-semibold">{location?.street || location?.town
                        ? [location.street, location.town].filter(Boolean).join(', ')
                        : !coords ? 'Waiting for device location' : addressFailed ? 'Address unavailable' : 'Finding your address…'}</span>
                    </div>
                  )}

                  <div className="apple-glass-strong rounded-[26px] p-4 space-y-2.5">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="mb-1 truncate text-[11px] font-semibold text-[var(--accent-secondary)]">@{username}</div>
                        <h2 className="font-editorial truncate text-3xl font-bold leading-none text-white">{displayName}</h2>
                      </div>
                      <LevelBadge level={userLevel} />
                    </div>
                    <div className="flex items-center justify-between gap-3">
                      <button
                        type="button"
                        onClick={() => setShowShareContactModal(true)}
                        title="Share contact QR"
                        className="inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 wood-glass-pill text-[11px] font-semibold leading-none text-white transition-colors hover:bg-[#EF1E5A]"
                      >
                        <QrCode className="h-3 w-3 text-[var(--accent-secondary)]" />
                        <span>Share Contact</span>
                      </button>
                      {profession && <span className="min-w-0 text-right text-[11px] font-medium leading-none text-white/80">{profession}</span>}
                    </div>
                  </div>

                    {/* My Icebreakers & Persona Highlights */}
                    <div className="space-y-2.5 pt-1">
                      <div className={`flex items-center px-1 ${myCards.length === 0 ? 'flex-col gap-4 py-3' : 'justify-between gap-2'}`}>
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
                          className={`flex items-center gap-1 rounded-full theme-cta-btn font-bold ${myCards.length === 0
                            ? 'px-7 py-3 text-sm first-icebreaker-cta'
                            : 'px-3 py-1 text-[10px]'}`}
                        >
                          <Plus className={myCards.length === 0 ? 'h-4 w-4' : 'h-3 w-3'} />
                          <span>My Icebreaker</span>
                        </button>
                      </div>

                      {featuredIcebreaker && <div className="apple-glass space-y-1 rounded-2xl p-3 text-xs">
                        <div className="flex justify-between gap-2"><strong>Top icebreaker shared nearby</strong>
                          <button type="button" className="underline" onClick={() => void setNearbyIcebreaker(null)}>Remove</button></div>
                        <p>{featuredIcebreaker.title} · {featuredIcebreaker.prompt}</p>
                      </div>}
                      {myCards.map((card) => (
                        <div
                          key={card.id}
                          className={`${
                            card.media ? 'icebreaker-full-bleed' : card.isCustom ? 'red-glass' : 'apple-glass-strong'
                          } relative isolate overflow-hidden rounded-[24px] p-4 space-y-2 transition-opacity ${
                            card.active ? 'opacity-100' : 'opacity-55'
                          }`}
                        >
                          {card.media && <IcebreakerCover media={card.media} fullBleed />}
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--accent-secondary)]">
                              {featuredIcebreaker?.card_id === card.id ? 'Featured Icebreaker' : card.source}
                            </span>
                            <div className="flex items-center gap-1.5">
                              {card.isCustom && card.active && featuredIcebreaker?.card_id !== card.id && <button type="button" className="wood-glass-pill-inner rounded-full px-2 py-1 text-[10px]" onClick={() => void setNearbyIcebreaker(card)}>Feature nearby</button>}
                              <button
                                type="button"
                                onClick={() => {
                                  void changeIcebreaker(card);
                                }}
                                disabled={cardAction}
                                className="px-2.5 py-0.5 rounded-full wood-glass-pill-inner text-[10px] font-semibold text-white cursor-pointer"
                              >
                                {card.active ? 'Visible' : 'Hidden'}
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setPendingDeleteCard(card.id);
                                }}
                                disabled={cardAction}
                                className="p-1 rounded-full wood-glass-pill-inner hover:bg-[#EF1E5A] text-white cursor-pointer"
                                title="Delete card"
                              >
                                <X className="w-3 h-3" />
                              </button>
                            </div>
                          </div>

                          {pendingDeleteCard === card.id && <div className="flex flex-wrap items-center gap-2 text-xs">
                            <span>Delete this icebreaker?</span>
                            <button type="button" disabled={cardAction} onClick={() => void changeIcebreaker(card, true)} className="theme-crimson-pill rounded-full px-3 py-1">Delete icebreaker</button>
                            <button type="button" disabled={cardAction} onClick={() => setPendingDeleteCard(null)} className="wood-glass-pill rounded-full px-3 py-1">Cancel</button>
                          </div>}
                          {card.title && (
                            <h4 className="font-editorial text-base text-white leading-snug">
                              {card.title}
                            </h4>
                          )}

                          <p className="text-xs text-white/95 leading-relaxed">{card.prompt}</p>
                          {card.active && featuredIcebreaker?.card_id !== card.id && <ToggleSwitch
                            label="Share in conversation picker" checked={Boolean(card.conversationVisible)}
                            onChange={async value => {
                              const { error } = await client.from('icebreaker_cards').update({ conversation_visible: value }).eq('id', card.id).eq('user_id', profile.id);
                              if (error) triggerToast('Could not update Icebreaker sharing.');
                              else setMyCards(current => current.map(item => item.id === card.id ? { ...item, conversationVisible: value } : item));
                            }} />}
                        </div>
                      ))}
                    </div>
                    <button type="button" className="wood-glass-pill w-full rounded-2xl px-4 py-3 text-left text-sm font-semibold"
                      onClick={() => setShowMyConversations(true)}>My Conversations</button>
                    <ProfileConnections client={client} revision={connectionsRevision} onProfile={row => setSelectedPeer({
                      ...row, id: row.peer_id, venueSpot: row.profession, remote: true,
                      icebreakers: row.icebreaker_prompt ? [{ title: row.icebreaker_title, prompt: row.icebreaker_prompt }] : []
                    })} />
                    <section aria-label="Live conversations" className="apple-glass space-y-3 rounded-[26px] p-4">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="text-xs font-semibold uppercase tracking-wider text-white/75">{liveRoom ? `Live conversation · ${liveMembers.length + 1} people` : 'Live conversations'}</h3>
                        <button type="button" className="wood-glass-pill rounded-full px-3 py-1 text-xs" onClick={() => setShowQuickConnectSheet(true)}>+ Connect</button>
                      </div>
                      {!activeRooms.length && <p className="text-xs text-white/70">Wave to someone nearby, then each shake your own phone to start a conversation.</p>}
                      {activeRooms.map(room => {
                        const seconds = Math.max(0, Math.floor((Date.now() - Date.parse(room.started_at)) / 1000));
                        return <article key={room.session_id} className="red-glass space-y-3 rounded-2xl p-3">
                          <div className="flex items-center gap-3">
                            <div className="flex -space-x-1.5">
                              {liveMembers.slice(0, 4).map(member => <ProfileImage key={member.id}
                                src={peers.find(peer => peer.id === member.id)?.photo} alt={member.name} className="party-avatar size-8 shrink-0 rounded-full border border-white/35 object-cover" />)}
                            </div>
                            <div className="min-w-0 flex-1">
                              <p className="font-semibold">{liveMembers.map(member => member.name).join(", ")}</p>
                              <p className="text-xs text-white/75">{Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, '0')} · +5 pts/min</p>
                            </div>
                            <button type="button" onClick={() => void actOnConversation(room.peer_id, 'end')} className="theme-crimson-pill rounded-full px-3 py-2 text-xs">End</button>
                          </div>
                          <button type="button" onClick={() => setPartyRoomId(room.session_id)} className="theme-cta-btn w-full rounded-full px-3 py-2 text-sm font-semibold">Party Share</button>
                        </article>;
                      })}
                    </section>

                  </div>
              </div>
            )}

            {/* ==================== TAB 3: REWARDS & LOCAL PARTNER PERKS ==================== */}
            {activeTab === 'rewards' && (
              <div className="space-y-5">
                <BrandRewards client={client} interests={rewardPreferences.selected} onUnlock={async balance => {
                  const deducted = lastServerPoints.current - balance;
                  setPoints(current => Math.max(0, current - deducted));
                  lastServerPoints.current = balance;
                  triggerToast('Brand Reward saved to your Wallet.');
                  await affiliate.refreshWallet();
                }} />
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--accent-secondary)]">
                      Rewards & Mutual Perks
                    </span>
                    <h2 className="font-editorial text-2xl text-white">
                      Wallet
                    </h2>
                  </div>
                  <div className="px-3 py-1.5 rounded-full wood-glass-pill text-xs font-bold text-white flex items-center gap-1.5">
                    <Award className="w-3.5 h-3.5 text-[var(--accent-secondary)]" />
                    <span>{points} pts</span>
                  </div>
                </div>

                <p className="text-xs text-white/70">Rewards and points earned in this preview are for testing. Signal drops at your level: {getRewardOdds(userLevel.degree).Rare}% rare and {getRewardOdds(userLevel.degree).Epic}% epic.</p>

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

                        <ToggleSwitch label="Reminders" checked={notificationsEnabled} onChange={enabled => {
                          if (enabled) {
                            void handleEnablePushNotifications();
                          } else {
                            setNotificationsEnabled(false);
                            triggerToast('Daily push reminders paused.');
                          }
                        }} />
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
                            Found Rewards ({openedSignalRewards.length})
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
                              ? openedSignalRewards.length
                              : openedSignalRewards.filter((r) => r.rarity === rarityOpt).length;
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

                      {openedSignalRewards.length === 0 ? (
                        <div className="apple-glass rounded-[26px] p-4 text-center space-y-2">
                          <p className="text-xs text-white/75 leading-relaxed">
                            No rewards in your Wallet yet. Open a signal reward on the map to try it.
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
                              const tierItems = openedSignalRewards.filter(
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
                                          {found.test_mode ? 'Test offer' : found.redeemable ? 'Online' : 'Unavailable'}
                                        </span>
                                      </div>

                                      <SignalRedemption offer={found} />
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

            {activeTab === 'activity' && <ConversationActivity client={client} />}
            {activeTab === 'events' && <InternalEvents client={client} profile={profile} preferences={preferences} notify={triggerToast} />}
          </div>

          {/* Bottom Horizon Purple Fade Overlay (Gradual Multi-Stop Dissolve Behind Menu) */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 hellow-footer-fade h-44 z-[115] transition-all duration-500"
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
          <nav className="hellow-menu absolute bottom-4 inset-x-5 z-[120] pointer-events-auto">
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
                { id: 'radar', label: 'Map', icon: Compass },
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
                      void prepareCelebrationAudio(connectionConfirmationSound).catch(() => {});
                    }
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
                { id: 'rewards', label: 'Wallet', icon: Wallet },
                { id: 'events', label: 'Events', icon: CalendarDays }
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
          {showQuickConnectSheet && (
            <div className="absolute inset-0 z-[121] grid place-items-end bg-black/70 p-4 pb-20" onClick={() => setShowQuickConnectSheet(false)}>
              <section role="dialog" aria-modal="true" aria-labelledby="connections-heading" onClick={event => event.stopPropagation()} className="apple-glass-strong flex max-h-full w-full flex-col gap-3 rounded-3xl p-4">
                <div className="flex items-center justify-between">
                  <h2 id="connections-heading" className="text-lg font-semibold">Add People to Conversation</h2>
                  <button type="button" aria-label="Close connection requests" onClick={() => setShowQuickConnectSheet(false)}><X className="size-5" /></button>
                </div>
                <div className="min-h-16 max-h-48 space-y-2 overflow-y-auto no-scrollbar">
                  <input aria-label="Search nearby members" placeholder="Search by name or @username" value={nearbySearch}
                    onChange={event => setNearbySearch(event.target.value)} className="wood-glass-pill w-full rounded-xl p-2 text-base" />
                  {nearbyOptions.length ? nearbyOptions.map(peer => {
                    const room = rooms.find(row => row.peer_id === peer.id);
                    return <button key={peer.id} type="button" onClick={() => { setShowQuickConnectSheet(false); setSelectedPeer(peer); }}
                      className="wood-glass-pill flex w-full items-center gap-2 rounded-2xl p-2 text-left text-sm">
                      <ProfileImage alt="" src={peer.photo} className="size-9 shrink-0 rounded-full object-cover" />
                      <span className="min-w-0 flex-1"><strong>{peer.name}</strong><br/><span className="text-xs text-white/70">@{peer.username}{peer.distanceLabel && ` · ${peer.distanceLabel}`}</span></span>
                      <span className="text-xs">{activePeerIds.has(peer.id) ? 'In chat' : room?.waved_back && !room?.waved ? 'Wave back' : liveRoom ? 'Invite' : 'View'}</span>
                    </button>;
                  }) : <p className="text-xs text-white/70">{radarActive ? 'No matching members nearby yet.' : 'Turn on Nearby to see people in range.'}</p>}
                </div>

              </section>
            </div>
          )}

          {selectedSponsor && radarActive && <SponsorProfile sponsor={selectedSponsor} track={trackSponsor} onClose={() => setSelectedSponsor(null)} />}

          {showMyConversations && <MyConversations client={client} onClose={() => setShowMyConversations(false)}
            onProfile={row => {
              setShowMyConversations(false);
              setSelectedPeer({ ...row, id: row.peer_id, venueSpot: row.profession, remote: true });
            }} />}

          {selectedPeer && (
            <NearbyProfileFrame label={`Profile of @${selectedPeer.username}`} name={selectedPeer.name}
              tag={`@${selectedPeer.username}`} subtitle={[selectedPeer.venueSpot, selectedPeerIsRemote && Number.isFinite(selectedPeer.latitude) && 'Approximate area'].filter(Boolean).join(' · ')} onClose={() => setSelectedPeer(null)}
              badges={selectedNearbyPeer && <>
                <span className="wood-glass-pill rounded-full px-2 py-1 text-xs">{selectedNearbyPeer.distanceLabel}</span>
                <span className="wood-glass-pill rounded-xl px-2 py-1 text-xs">{selectedPeerLevel.emoji} {selectedPeerLevel.title} · Level {selectedPeerLevel.degree}</span>
              </>}
              image={<ProfileImage src={selectedPeer.photo} alt={selectedPeer.name} className="absolute inset-0 size-full object-cover object-top" />}>
                  {selectedIcebreakers?.map(card => <div key={card.title} className="wood-glass-pill space-y-1 rounded-2xl p-3">
                    <p className="text-xs font-semibold uppercase tracking-wide text-[var(--accent-secondary)]">Top Icebreaker · {card.title}</p>
                    <p className="text-sm">“{card.prompt}”</p>
                  </div>)}
                  {!selectedIcebreakers?.length && <p className="text-xs text-white/70">No featured Icebreaker yet.</p>}
                  {selectedPeer.interests?.length > 0 && <p className="text-xs text-white/70">{selectedPeer.interests.join(' · ')}</p>}
                  {selectedPeerIsRemote ? <><p className="wood-glass-pill rounded-xl p-3 text-xs">
                    {!radarActive ? 'Turn on Nearby to check Wave range.'
                      : nearbyStatus !== 'Nearby is on' ? 'Waiting for your current location to check Wave range.'
                      : 'This member’s proximity hasn’t been verified. Wave and Handshake require both devices to share a recent location.'}
                  </p><div className="flex">{selectedPeerMapAction}</div></> : <ConversationSteps mapAction={selectedPeerMapAction} handshakeFeet={handshakeFeet} room={activePeerIds.has(selectedPeer.id) ? liveRoom : rooms.find(row => row.peer_id === selectedPeer.id)} listening={phoneShake.listening(selectedPeer.id)} inviting={Boolean(liveRoom)}
                    onWave={() => void wave(selectedPeer, rooms.some(row => row.peer_id === selectedPeer.id && row.waved_back))}
                    onEnableMotion={() => { prepareConnectionAudio(); phoneShake.arm(selectedPeer.id); }}
                    onShakeHands={phoneShake.desktop ? () => { prepareConnectionAudio(); return actOnConversation(selectedPeer.id, 'shake'); } : undefined}
                    onEnd={() => void actOnConversation(selectedPeer.id, 'end')} />}
            </NearbyProfileFrame>
          )}

          {wavePeer && (
            <div className="absolute inset-0 z-[130] grid place-items-center bg-black/45 px-4 pb-24">
              <section role="alertdialog" aria-modal="true" aria-labelledby="wave-heading" className="apple-glass-strong w-full max-w-sm space-y-4 rounded-[28px] border border-white/30 p-5 shadow-2xl">
                <div className="flex items-center gap-3">
                  <ProfileImage src={wavePeer.photo} alt="" className="size-16 shrink-0 rounded-full border-2 border-[#EF1E5A] object-cover" />
                  <h2 id="wave-heading" className="min-w-0 flex-1 font-editorial text-xl leading-snug">
                    {incomingWave ? `${wavePeer.name}${incomingWave.invited_group ? ' invited you to join a live conversation' : ' sent you a wave'}` : `Wave sent to ${wavePeer.name}`}
                  </h2>
                  <button type="button" aria-label="Close wave alert" onClick={closeWave} className="wood-glass-pill grid size-9 shrink-0 place-items-center rounded-full"><X className="size-4" /></button>
                </div>
                {incomingWave
                  ? <button type="button" disabled={wavePending} className="theme-cta-btn w-full rounded-full px-4 py-3 text-sm font-semibold" onClick={() => void wave(wavePeer, true)}>Wave back</button>
                  : <p role="status" className="text-sm text-white/75">Waiting for {wavePeer.name} to wave back.</p>}
              </section>
            </div>
          )}
          {partyRoom && <div className="absolute inset-0 z-[125] flex items-center bg-black/80 p-4 pb-20">
            <PartyShare key={partyRoom.session_id} client={client} room={partyRoom} peers={peers}
              onAction={(command, args) => conversationAction(partyRoom.peer_id, command, args)} onClose={() => setPartyRoomId(null)} />
          </div>}

          {showShareContactModal && <ContactCard profile={profile} onClose={() => setShowShareContactModal(false)} />}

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
          {showEditProfileModal && !showAccountDetails && !accountManagement && (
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
                      Profile settings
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
                  <div className="grid grid-cols-2 gap-2">
                    <button type="button" onClick={() => setShowAccountDetails(true)} className="wood-glass-pill rounded-xl px-3 py-2 text-xs font-semibold">Edit account details</button>
                    <button type="button" onClick={onManageAccount} className="wood-glass-pill rounded-xl px-3 py-2 text-xs font-semibold">Manage account</button>
                    <button type="button" disabled={signingOut} onClick={onSignOut} className="hellow-app-signout rounded-xl wood-glass-pill px-3 py-2 text-xs font-semibold disabled:opacity-60">Sign out</button>
                  </div>
                  <SocialIcebreakers client={client} showPlatforms manualOnly />

                  <ToggleSwitch label="Nationwide discovery visibility" checked={nationwideVisibility.enabled}
                    disabled={!nationwideVisibility.ready || nationwideVisibility.saving}
                    onChange={value => void nationwideVisibility.save(value, triggerToast)} />
                  <p className="text-xs text-white/70">Enable this to share your approximate area and featured Icebreaker nationwide while Signal is on.</p>
                  <InterestPicker preferences={preferences} notify={triggerToast} />
                  <RewardInterestPicker preferences={rewardPreferences} notify={triggerToast} />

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
                    disabled={savingProfile}
                    className="flex-1 py-2.5 rounded-full theme-cta-btn text-xs font-bold shadow-md cursor-pointer"
                  >
                    {savingProfile ? 'Saving…' : 'Save Profile'}
                  </button>
                </div>
              </form>
            </div>
          )}

          {accountManagement && (
            <div className="absolute inset-0 z-[100] flex items-center justify-center bg-black/85 p-4 pb-24 pt-4 backdrop-blur-md" role="dialog" aria-label="Manage account" onClick={onCloseManageAccount}>
              {accountManagement}
            </div>
          )}

          {showEditProfileModal && showAccountDetails && (
            <div className="absolute inset-0 z-[100] flex items-center justify-center bg-black/85 p-4 pb-24 pt-4 backdrop-blur-md" role="dialog" aria-label="Edit account details" onClick={() => setShowAccountDetails(false)}>
              <ProfileSetup embedded profile={profile} onSave={async (values, crop) => {
                await onSaveAccount(values, crop);
                setShowAccountDetails(false);
                triggerToast('Profile updated.');
              }} onCancel={() => setShowAccountDetails(false)} />
            </div>
          )}

          {/* ==================== ADD NEW ICEBREAKER PROMPT MODAL ==================== */}
          {showAddIcebreakerModal && (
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
                    <form
                      id="custom-icebreaker-form"
                      onSubmit={(e) => {
                        e.preventDefault();
                        if (!customIcebreakerTitle.trim() && !customMilestone.trim()) {
                          triggerToast('Enter an icebreaker title and description first.');
                          return;
                        }
                        void saveIcebreaker(e.nativeEvent.submitter?.value === 'feature');
                      }}
                      className="space-y-3 pt-1 border-t border-white/10"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-white/75">
                          Write or edit an icebreaker
                        </span>
                        <span className="text-[10px] text-white/55">
                          No socials required
                        </span>
                      </div>

                      <div>
                        <label htmlFor="icebreaker-title" className="block text-[10px] font-semibold uppercase tracking-wider text-white/75 mb-1">
                          Icebreaker Title
                        </label>
                        <input
                          id="icebreaker-title"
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
                    <button type="submit" form="custom-icebreaker-form" value="feature" disabled={isGenerating}
                      className="flex-1 rounded-full wood-glass-pill px-2 py-2.5 text-xs font-semibold">
                      Save and feature
                    </button>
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

          {/* ==================== PROXIMITY MYSTERY GIFT POP-UP MODAL ==================== */}
          {radarActive && activeGiftDrop && (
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
                    {giftBoxOpened ? activeGiftDrop.reward.badge : 'Nearby Points Drop'}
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
                      disabled={!canOpenNearbyReward(activeGiftDrop)}
                      className="mx-auto w-24 h-24 rounded-[28px] red-glass border border-white/40 flex items-center justify-center shadow-[0_0_34px_rgba(239,30,90,0.55)] hover:scale-105 active:scale-95 transition-transform cursor-pointer motion-safe:animate-bounce disabled:animate-none disabled:opacity-50"
                    >
                      <Gift className="w-12 h-12 text-white" />
                    </button>

                    <div className="space-y-1">
                      <h3 className="font-editorial text-2xl text-white leading-tight">
                        Mystery Reward Found!
                      </h3>
                      <p className="text-xs text-white/75 leading-relaxed">
                        {canOpenNearbyReward(activeGiftDrop)
                          ? 'Open the gift to collect your points.'
                          : rewardHint(activeGiftDrop)}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={handleOpenMysteryGiftBox}
                      disabled={!canOpenNearbyReward(activeGiftDrop)}
                      className="w-full py-3 rounded-full theme-cta-btn text-xs font-bold shadow-md cursor-pointer disabled:opacity-50"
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

                    <div className="flex items-center gap-2 pt-1">
                      {mapRewardDrops.every(drop => drop.claimed) && <button
                        type="button"
                        onClick={() => {
                          setActiveGiftDrop(null);
                          handleSpawnNextCalculatedDrops();
                        }}
                        className="flex-1 rounded-full wood-glass-pill py-2.5 text-xs font-semibold"
                      >
                        Find More Points
                      </button>}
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

          {radarActive && activeTab === 'radar' && (openedSignal || inspectedSignalDrop) && (() => {
            const reachable = inspectedSignalDrop && rewardReach(inspectedSignalDrop.position, position, Date.now(), 100);
            const inspected = inspectedSignalDrop && (scannedSignalId === inspectedSignalDrop.id || reachable === 'ready');
            return <div onClick={closeSignal} className="absolute inset-0 z-[87] bg-black/84 backdrop-blur-xl flex items-center justify-center p-5 pb-24">
              <section role="dialog" aria-modal="true" aria-label="Signal reward" onClick={event => event.stopPropagation()}
                className="relative isolate w-full apple-glass-strong rounded-[34px] p-5 space-y-4 shadow-2xl text-white border border-white/25 max-h-full overflow-y-auto no-scrollbar">
                <div className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[280px] overflow-hidden rounded-t-[34px]" aria-hidden="true"
                  style={{ maskImage: 'linear-gradient(black 15%, transparent 100%)' }}>
                  <img src={`https://images.unsplash.com/${SIGNAL_REWARD_IMAGES.Retail}?auto=format&fit=crop&w=900&q=85`} alt="" className="h-full w-full object-cover brightness-[.58]" />
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="wood-glass-pill-inner rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[var(--accent-secondary)]">
                    {openedSignal ? 'Opened Reward Reveal' : reachable === 'ready' ? 'Unlocked' : `Locked · ${inspectedSignalDrop.distanceFt} ft away`}
                  </span>
                  <button type="button" aria-label="Close Signal" onClick={closeSignal} className="wood-glass-pill rounded-full p-1.5"><X className="size-4" /></button>
                </div>
                {openedSignal ? <>
                  <div className="space-y-1 pt-20 text-center">
                    <h3 className="font-editorial text-2xl">{openedSignal.merchant}</h3>
                    <p className="text-xs text-[var(--accent-secondary)]">{openedSignal.title}</p>
                  </div>
                  <SignalRedemption offer={openedSignal} />
                  <button type="button" onClick={() => { closeSignal(); setActiveTab('rewards'); }}
                    className="theme-cta-btn w-full rounded-full py-3 text-xs font-bold">View in Wallet</button>
                </> : <>
                  <div className="space-y-1 pt-20 text-center">
                    <span className="rounded-full border border-white/25 bg-black/60 px-2.5 py-0.5 text-[10px] font-bold uppercase">Brand Hidden</span>
                    <h3 className="font-editorial text-2xl">Unknown Retail Reward</h3>
                  </div>
                  <div className="wood-glass-pill space-y-2 rounded-2xl p-3.5 text-xs">
                    {inspectedSignalDrop.test_mode && <p>Test Signal · No merchant redemption</p>}
                    <div className="flex justify-between"><span>Redemption Type</span><strong>Online Purchase</strong></div>
                    {inspected && inspectedSignalDrop.expires_at && <div className="flex justify-between"><span>Expires</span><strong>{new Date(inspectedSignalDrop.expires_at).toLocaleDateString()}</strong></div>}
                  </div>
                  {!inspected && <button type="button" onClick={() => setScannedSignalId(inspectedSignalDrop.id)}
                    className="wood-glass-pill w-full rounded-full py-2.5 text-xs font-bold">Inspect Signal</button>}
                  {reachable === 'ready' ? <button type="button" disabled={claimingAffiliate} onClick={handleOpenSignal}
                    className="theme-cta-btn w-full rounded-full py-3 text-xs font-bold disabled:opacity-50">
                    {claimingAffiliate ? 'Opening…' : 'Open Reward'}
                  </button> : <p className="text-center text-xs text-white/75">
                    {reachable === 'distance' ? 'Approach within 100 feet to open.' : rewardHint(inspectedSignalDrop, 100)}
                  </p>}
                </>}
              </section>
            </div>;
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
                  <span>{activeCelebration.liveConversation ? 'Handshake complete · +5 pts/min' : 'Connection Established! +50 pts'}</span>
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
              While the Desktop Web Companion lets you curate your icebreakers and browse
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
