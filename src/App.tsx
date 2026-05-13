import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Search, 
  Music, 
  Heart, 
  Play, 
  Pause, 
  SkipForward, 
  SkipBack, 
  Volume2, 
  Mic2, 
  History,
  LayoutDashboard,
  Compass,
  ListMusic,
  LogOut,
  Maximize2,
  Sparkles,
  Zap,
  Radio
} from 'lucide-react';
import { analyzeMood, MoodResult } from './services/gemini';
import { getSpotifyToken, searchTracks, getRecommendations, SpotifyTrack, getTrendingTracks } from './services/spotify';
import AudioVisualizer from './components/AudioVisualizer';

export default function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [user, setUser] = useState<any>(null);
  const [moodText, setMoodText] = useState('');
  const [moodResult, setMoodResult] = useState<MoodResult | null>(null);
  const [recommendations, setRecommendations] = useState<SpotifyTrack[]>([]);
  const [trending, setTrending] = useState<SpotifyTrack[]>([]);
  const [currentTrack, setCurrentTrack] = useState<SpotifyTrack | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [isListening, setIsListening] = useState(false);
  const [showLyrics, setShowLyrics] = useState(false);

  useEffect(() => {
    checkAuth();
  }, []);

  const startVoiceControl = () => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) return;

    const recognition = new SpeechRecognition();
    recognition.lang = 'en-US';
    recognition.continuous = false;

    recognition.onstart = () => setIsListening(true);
    recognition.onend = () => setIsListening(false);
    recognition.onresult = (event: any) => {
      const command = event.results[0][0].transcript.toLowerCase();
      console.log('Voice Command:', command);
      if (command.includes('play')) setIsPlaying(true);
      if (command.includes('stop') || command.includes('pause')) setIsPlaying(false);
      if (command.includes('next')) {/* handle next track */}
    };

    recognition.start();
  };

  const checkAuth = async () => {
    try {
      const res = await fetch('/api/auth/me');
      if (res.ok) {
        const data = await res.json();
        setUser(data);
        setIsAuthenticated(true);
        loadTrending();
      }
    } catch (e) {
      console.error('Auth check failed');
    }
  };

  const loadTrending = async () => {
    const token = await getSpotifyToken();
    if (token) {
      const tracks = await getTrendingTracks(token);
      setTrending(tracks);
    }
  };

  const handleLogin = async () => {
    const res = await fetch('/api/auth/url');
    const { url } = await res.json();
    const popup = window.open(url, 'Spotify Login', 'width=600,height=800');
    
    const messageHandler = (event: MessageEvent) => {
      if (event.data.type === 'OAUTH_AUTH_SUCCESS') {
        checkAuth();
        window.removeEventListener('message', messageHandler);
      }
    };
    window.addEventListener('message', messageHandler);
  };

  const handleAnalyzeMood = async () => {
    if (!moodText.trim()) return;
    setIsAnalyzing(true);
    try {
      const result = await analyzeMood(moodText);
      setMoodResult(result);
      const token = await getSpotifyToken();
      if (token) {
        const recs = await getRecommendations(result.genres, result.energy, result.valence, token);
        setRecommendations(recs);
      }
    } catch (e) {
      console.error('Mood analysis failed', e);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    setIsAuthenticated(false);
    setUser(null);
  };

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen flex items-center justify-center relative overflow-hidden bg-black">
        <div className="absolute inset-0 bg-gradient-to-tr from-purple-900/20 via-black to-blue-900/20 animate-pulse" />
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="relative z-10 glass-card p-12 text-center max-w-lg"
        >
          <div className="w-20 h-20 bg-gradient-to-br from-purple-500 to-pink-500 rounded-3xl mx-auto mb-8 flex items-center justify-center shadow-2xl shadow-purple-500/20">
            <Music className="text-white w-10 h-10" />
          </div>
          <h1 className="text-5xl font-black mb-4 gradient-text">Moodify</h1>
          <p className="text-gray-400 text-lg mb-10 leading-relaxed">
            Your mood defines the rhythm. Discover the perfect soundscape for every emotion with AI-driven recommendations.
          </p>
          <button 
            onClick={handleLogin}
            className="w-full py-4 bg-white text-black font-bold rounded-full hover:bg-white/90 transition-all flex items-center justify-center gap-3 active:scale-95"
          >
            Connect Spotify
          </button>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="flex h-screen bg-[#050505] text-white overflow-hidden font-sans">
      {/* Sidebar */}
      <AnimatePresence>
        {sidebarOpen && (
          <motion.aside 
            initial={{ x: -240 }}
            animate={{ x: 0 }}
            exit={{ x: -240 }}
            className="w-60 border-r border-white/5 flex flex-col z-50 p-6 gap-8"
          >
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-cyan-400 to-pink-500 flex items-center justify-center">
                <div className="w-4 h-4 bg-black rounded-full" />
              </div>
              <span className="text-xl font-bold tracking-tighter text-white uppercase">Moodify <span className="text-[10px] text-cyan-400 font-mono align-top ml-1">AI</span></span>
            </div>

            <div className="space-y-4">
              <p className="text-[10px] text-gray-500 uppercase tracking-[0.2em] font-bold">Discovery</p>
              <nav className="space-y-1">
                <NavItem icon={<LayoutDashboard size={20} />} label="Feed" active />
                <NavItem icon={<Compass size={20} />} label="Mood Map" />
                <NavItem icon={<Sparkles size={20} />} label="AI Mixes" />
                <NavItem icon={<Radio size={20} />} label="Trending" />
              </nav>
            </div>

            <div className="space-y-4">
              <p className="text-[10px] text-gray-500 uppercase tracking-[0.2em] font-bold">Your Library</p>
              <nav className="space-y-1">
                <NavItem icon={<Heart size={20} />} label="Liked Songs" />
                <NavItem icon={<ListMusic size={20} />} label="AI Playlists" />
                <NavItem icon={<History size={20} />} label="Recent Analysis" />
              </nav>
            </div>

            <div className="mt-auto">
              <div className="glass p-4 rounded-xl border border-cyan-500/20">
                <p className="text-xs font-bold text-white mb-2">Voice Command</p>
                <div className="flex items-center gap-2">
                  <div className={`w-2 h-2 rounded-full ${isListening ? 'bg-red-500 animate-pulse' : 'bg-cyan-400'}`}></div>
                  <p className="text-[10px] text-gray-400">{isListening ? 'Listening...' : 'Ready for "Hey Moodify"'}</p>
                </div>
              </div>
            </div>
          </motion.aside>
        )}
      </AnimatePresence>

      {/* Main Content */}
      <main className="flex-1 flex flex-col relative overflow-hidden mood-gradient">
        {/* Lyrics Overlay */}
        <AnimatePresence>
          {showLyrics && currentTrack && (
            <motion.div 
              initial={{ opacity: 0, scale: 1.1 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 1.1 }}
              className="absolute inset-0 z-[60] glass backdrop-blur-3xl flex flex-col items-center justify-center p-12 text-center"
            >
              <button 
                onClick={() => setShowLyrics(false)}
                className="absolute top-8 right-8 p-4 hover:bg-white/10 rounded-full transition-colors"
              >
                <LogOut size={32} />
              </button>
              
              <div className="max-w-3xl">
                <img 
                  src={currentTrack.album.images[0]?.url} 
                  className="w-48 h-48 rounded-2xl mx-auto mb-8 shadow-2xl animate-float" 
                  referrerPolicy="no-referrer"
                  alt="Album cover"
                />
                <h2 className="text-4xl font-black mb-2">{currentTrack.name}</h2>
                <p className="text-xl text-purple-400 mb-12">{currentTrack.artists.map(a => a.name).join(', ')}</p>
                
                <div className="space-y-6 text-2xl font-bold text-gray-400 overflow-y-auto max-h-[50vh] custom-scrollbar px-8">
                  <p className="text-white">This feeling that we're chasing</p>
                  <p>In the silence of the night</p>
                  <p>Lost inside the melody</p>
                  <p>Guided by the neon light</p>
                  <p className="opacity-50">Every beat is like a heartbeat</p>
                  <p className="opacity-50">Every rhythm is a sign</p>
                  <p className="opacity-50">That the world is spinning faster</p>
                  <p className="opacity-50">And you're finally doing fine</p>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Header */}
        <header className="h-20 flex items-center justify-between px-8 z-10">
          <button 
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="p-2 hover:bg-white/5 rounded-lg transition-colors"
          >
            <LayoutDashboard size={24} />
          </button>

          <div className="flex-1 max-w-md mx-8">
            <div className="relative group">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500 group-focus-within:text-cyan-500 transition-colors" size={16} />
              <input 
                type="text" 
                placeholder="Search tracks, artists, or moods..."
                className="w-full h-10 bg-white/5 border border-white/10 rounded-full pl-12 pr-6 focus:outline-none focus:border-cyan-500/50 focus:bg-white/10 transition-all text-xs"
              />
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div className="text-right hidden sm:block">
              <p className="text-[10px] text-gray-500 uppercase tracking-widest leading-none mb-1">Current Mood</p>
              <p className="text-xs font-semibold text-cyan-400 uppercase">{moodResult?.mood || 'Neutral'}</p>
            </div>
            <div className="w-10 h-10 rounded-full border-2 border-pink-500/30 p-0.5 overflow-hidden">
              <img 
                src={user?.images?.[0]?.url || 'https://picsum.photos/40/40'} 
                className="w-full h-full rounded-full object-cover" 
                referrerPolicy="no-referrer"
                alt="Profile"
              />
            </div>
          </div>
        </header>

        {/* Scrollable Area */}
        <div className="flex-1 overflow-y-auto custom-scrollbar pb-32">
          {/* Background Blobs */}
          <div className="absolute inset-0 pointer-events-none">
            <motion.div 
              animate={{ 
                x: [0, 100, -50, 0], 
                y: [0, -50, 100, 0],
                scale: [1, 1.2, 0.9, 1] 
              }}
              transition={{ duration: 20, repeat: Infinity }}
              className="absolute top-1/4 right-1/4 w-96 h-96 bg-purple-600/10 blur-[120px] rounded-full"
            />
            <motion.div 
              animate={{ 
                x: [0, -100, 50, 0], 
                y: [0, 100, -50, 0],
                scale: [1.2, 1, 1.1, 1.2] 
              }}
              transition={{ duration: 25, repeat: Infinity }}
              className="absolute bottom-1/4 left-1/4 w-96 h-96 bg-blue-600/10 blur-[120px] rounded-full"
            />
          </div>

          {/* Banner / Mood Input */}
          <section className="px-8 mt-4">
            <motion.div 
              className="relative rounded-3xl overflow-hidden p-12 min-h-[400px] flex flex-col justify-end"
              style={{
                background: moodResult 
                  ? `radial-gradient(circle at 70% 30%, ${moodResult.color}33 0%, #050505 100%)`
                  : 'radial-gradient(circle at 70% 30%, #4c1d9533 0%, #050505 100%)'
              }}
            >
              <div className="absolute top-12 left-12 max-w-2xl">
                <h2 className="text-6xl font-black mb-6 leading-[0.9] tracking-tighter">
                  How are you <br />
                  <span className="gradient-text">feeling today?</span>
                </h2>
                <p className="text-gray-400 text-lg mb-8">
                  Describe your mood or just type what's on your mind. AI will curate your soundtrack.
                </p>

                <div className="flex gap-4 p-2 bg-white/5 backdrop-blur-md rounded-2xl border border-white/10">
                  <input 
                    type="text"
                    value={moodText}
                    onChange={(e) => setMoodText(e.target.value)}
                    onKeyPress={(e) => e.key === 'Enter' && handleAnalyzeMood()}
                    placeholder="e.g. Energetic and ready to dominate the gym..."
                    className="flex-1 bg-transparent px-4 focus:outline-none text-white placeholder:text-gray-500"
                  />
                  <button 
                    onClick={handleAnalyzeMood}
                    disabled={isAnalyzing}
                    className="px-8 py-3 bg-cyan-600 hover:bg-cyan-500 disabled:opacity-50 rounded-xl font-bold transition-all flex items-center gap-2 relative shadow-[0_0_20px_rgba(34,211,238,0.3)]"
                  >
                    {isAnalyzing ? (
                      <motion.div 
                        animate={{ rotate: 360 }}
                        transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                      >
                        <Zap size={18} />
                      </motion.div>
                    ) : (
                      <>Analyze <Mic2 size={18} /></>
                    )}
                  </button>
                </div>

                <div className="flex items-center gap-4 mt-8">
                  <button 
                    onClick={startVoiceControl}
                    className={`p-3 rounded-full border border-white/10 transition-all ${isListening ? 'bg-red-500/20 text-red-500 border-red-500/50' : 'hover:bg-white/5 text-gray-400'}`}
                  >
                    <Mic2 size={20} className={isListening ? 'animate-pulse' : ''} />
                  </button>
                  <span className="text-xs text-gray-500">Try saying "Play music"</span>
                </div>
              </div>
            </motion.div>
          </section>

          {/* Visualizer section */}
          <section className="px-8 mt-8">
             <div className="glass-card p-6 h-48 flex items-center justify-center overflow-hidden">
                <AudioVisualizer isPlaying={isPlaying} color={moodResult?.color} />
             </div>
          </section>

          {/* mood result blurb */}
          {moodResult && (
            <section className="px-8 mt-12">
              <motion.div 
                initial={{ opacity: 0, x: -20 }} 
                animate={{ opacity: 1, x: 0 }}
                className="flex items-center gap-6"
              >
                <div className="w-1 bg-cyan-600 h-16 rounded-full" />
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-widest text-cyan-400 mb-1">Because you feel...</h3>
                  <p className="text-2xl text-gray-300 font-light italic leading-snug">"{moodResult.explanation}"</p>
                </div>
              </motion.div>
            </section>
          )}

          {/* mood insight section */}
          {moodResult && (
            <section className="px-8 mt-12">
              <h3 className="text-[10px] text-gray-500 uppercase tracking-[0.2em] font-bold mb-4">Mood Analytics</h3>
              <div className="glass rounded-3xl p-8 flex flex-col lg:flex-row gap-8">
                <div className="flex-1 flex flex-col">
                  <p className="text-[10px] font-mono text-cyan-400 mb-4 uppercase">Lyrics Insight</p>
                  <div className="space-y-4 font-serif text-2xl italic text-gray-500 leading-relaxed">
                    <p>I drift through wires and neon lights</p>
                    <p className="text-white neon-text-pink">Waiting for the signal in the deep night</p>
                    <p>Calculating love at a digital cost</p>
                  </div>
                </div>
                <div className="w-full lg:w-64 border-l border-white/5 pl-8">
                  <p className="text-[10px] font-mono text-gray-500 mb-6 uppercase">Audio Dynamics</p>
                  <div className="space-y-6">
                    <div>
                      <div className="flex justify-between text-[10px] mb-2 uppercase tracking-tighter"><span>Energy</span><span>{Math.round(moodResult.energy * 100)}%</span></div>
                      <div className="w-full h-1 bg-white/5 rounded-full overflow-hidden"><motion.div initial={{ width: 0 }} animate={{ width: `${moodResult.energy * 100}%` }} className="h-full bg-cyan-400" /></div>
                    </div>
                    <div>
                      <div className="flex justify-between text-[10px] mb-2 uppercase tracking-tighter"><span>Valence</span><span>{Math.round(moodResult.valence * 100)}%</span></div>
                      <div className="w-full h-1 bg-white/5 rounded-full overflow-hidden"><motion.div initial={{ width: 0 }} animate={{ width: `${moodResult.valence * 100}%` }} className="h-full bg-pink-500" /></div>
                    </div>
                    <div className="pt-4">
                      <p className="text-[10px] text-gray-400 italic">"AI identified high harmonic resonance matching your current state."</p>
                    </div>
                  </div>
                </div>
              </div>
            </section>
          )}

          {/* Recommended Tracks */}
          <section className="px-8 mt-12">
            <div className="flex items-center justify-between mb-8">
              <h3 className="text-2xl font-bold tracking-tight">
                {moodResult ? `Playlist for ${moodResult.mood}` : 'Ready for your vibe'}
              </h3>
              <button className="text-xs font-bold uppercase tracking-widest text-gray-500 hover:text-white transition-colors">See All</button>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-6">
              {(moodResult ? recommendations : trending).map((track, i) => (
                <TrackCard 
                  key={track.id} 
                  track={track} 
                  index={i} 
                  isPlaying={currentTrack?.id === track.id && isPlaying}
                  onPlay={() => {
                    setCurrentTrack(track);
                    setIsPlaying(true);
                  }}
                />
              ))}
            </div>
          </section>

          {/* Trending Section */}
          {!moodResult && (
             <section className="px-8 mt-20">
                <div className="flex items-center justify-between mb-8">
                  <h3 className="text-2xl font-bold tracking-tight">Trending Now</h3>
                  <button className="text-xs font-bold uppercase tracking-widest text-gray-500 hover:text-white transition-colors">Listen More</button>
                </div>
                <div className="space-y-2">
                  {trending.slice(0, 5).map((track, i) => (
                    <TrendingItem 
                      key={track.id} 
                      track={track} 
                      index={i}
                      onPlay={() => {
                        setCurrentTrack(track);
                        setIsPlaying(true);
                      }}
                    />
                  ))}
                </div>
             </section>
          )}
        </div>

        {/* Player Bar */}
        <AnimatePresence>
          {currentTrack && (
            <motion.div 
              initial={{ y: 100 }}
              animate={{ y: 0 }}
              className="absolute bottom-0 left-0 right-0 h-24 glass border-t border-white/5 px-8 flex items-center justify-between z-50"
            >
              <div className="flex items-center gap-4 w-1/3">
                <motion.img 
                  animate={{ rotate: isPlaying ? 360 : 0 }}
                  transition={{ duration: 10, repeat: Infinity, ease: "linear" }}
                  src={currentTrack.album.images[0]?.url} 
                  className="w-14 h-14 rounded-full border-2 border-white/10" 
                  referrerPolicy="no-referrer"
                  alt="Album cover"
                />
                <div className="overflow-hidden">
                  <h4 className="font-bold truncate text-sm">{currentTrack.name}</h4>
                  <p className="text-xs text-gray-400 truncate">{currentTrack.artists.map(a => a.name).join(', ')}</p>
                </div>
                <button className="p-2 text-gray-500 hover:text-pink-500 transition-colors">
                  <Heart size={18} />
                </button>
              </div>

              <div className="flex flex-col items-center gap-2 w-1/3">
                <div className="flex items-center gap-6">
                  <button className="text-gray-400 hover:text-white transition-colors"><SkipBack size={20} /></button>
                  <button 
                    onClick={() => setIsPlaying(!isPlaying)}
                    className="w-10 h-10 bg-white text-black rounded-full flex items-center justify-center hover:scale-105 active:scale-95 transition-all"
                  >
                    {isPlaying ? <Pause size={20} fill="currentColor" /> : <Play size={20} fill="currentColor" className="ml-1" />}
                  </button>
                  <button className="text-gray-400 hover:text-white transition-colors"><SkipForward size={20} /></button>
                </div>
                <div className="w-full max-w-md flex items-center gap-3">
                  <span className="text-[10px] text-gray-500 font-mono">1:24</span>
                  <div className="flex-1 h-1 bg-white/10 rounded-full overflow-hidden">
                    <div className="w-1/3 h-full bg-purple-500 shadow-[0_0_8px_rgba(168,85,247,0.5)]" />
                  </div>
                  <span className="text-[10px] text-gray-500 font-mono">3:45</span>
                </div>
              </div>

              <div className="flex items-center justify-end gap-6 w-1/3">
                <button 
                  onClick={() => setShowLyrics(!showLyrics)}
                  className={`transition-colors ${showLyrics ? 'text-cyan-400' : 'text-gray-400 hover:text-white'}`}
                >
                  <Mic2 size={18} />
                </button>
                <button className="text-gray-400 hover:text-white transition-colors"><Maximize2 size={18} /></button>
                <div className="flex items-center gap-3 group">
                  <Volume2 size={18} className="text-gray-400 group-hover:text-white transition-colors" />
                  <div className="w-24 h-1 bg-white/10 rounded-full overflow-hidden">
                    <div className="w-2/3 h-full bg-gray-400 group-hover:bg-cyan-400 transition-colors" />
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>
    </div>
  );
}

const NavItem: React.FC<{ icon: React.ReactNode, label: string, active?: boolean }> = ({ icon, label, active = false }) => {
  return (
    <div className={`
      flex items-center gap-3 px-3 py-2 rounded-lg cursor-pointer transition-all duration-300
      ${active ? 'bg-white/5 text-cyan-400 border-l-2 border-cyan-400' : 'text-gray-400 hover:text-white hover:bg-white/3'}
    `}>
      {icon}
      <span className="text-sm font-semibold">{label}</span>
    </div>
  );
}

const TrackCard: React.FC<{ track: SpotifyTrack, index: number, onPlay: () => void, isPlaying: boolean }> = ({ track, index, onPlay, isPlaying }) => {
  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.05 }}
      whileHover={{ y: -8 }}
      className="glass-card p-4 group relative"
    >
      <div className="relative aspect-square rounded-xl overflow-hidden mb-4 shadow-xl">
        <img src={track.album.images[0]?.url} className="w-full h-full object-cover" referrerPolicy="no-referrer" alt="Album" />
        <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center backdrop-blur-[2px]">
          <button 
            onClick={onPlay}
            className="w-12 h-12 bg-white text-black rounded-full flex items-center justify-center shadow-2xl hover:scale-110 active:scale-95 transition-all"
          >
            {isPlaying ? <Pause size={24} fill="currentColor" /> : <Play size={24} fill="currentColor" className="ml-1" />}
          </button>
        </div>
      </div>
      <h4 className="font-bold truncate text-sm mb-1">{track.name}</h4>
      <p className="text-xs text-gray-400 truncate">{track.artists.map(a => a.name).join(', ')}</p>
    </motion.div>
  );
}

const TrendingItem: React.FC<{ track: SpotifyTrack, index: number, onPlay: () => void }> = ({ track, index, onPlay }) => {
  return (
    <div className="flex items-center gap-6 p-3 rounded-xl hover:bg-white/5 transition-all group">
      <span className="w-6 text-center text-sm font-mono text-gray-600">{index + 1}</span>
      <div className="relative w-12 h-12 rounded-lg overflow-hidden shrink-0">
        <img src={track.album.images[0]?.url} className="w-full h-full object-cover" referrerPolicy="no-referrer" alt="Album" />
        <button 
          onClick={onPlay}
          className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white"
        >
          <Play size={16} fill="currentColor" />
        </button>
      </div>
      <div className="flex-1 overflow-hidden">
        <h4 className="font-bold truncate text-sm">{track.name}</h4>
        <p className="text-xs text-gray-500 truncate">{track.artists.map(a => a.name).join(', ')}</p>
      </div>
      <div className="text-xs font-mono text-gray-600">{Math.floor(track.duration_ms / 60000)}:{(Math.floor(track.duration_ms % 60000 / 1000)).toString().padStart(2, '0')}</div>
      <button className="p-2 opacity-0 group-hover:opacity-100 text-gray-500 hover:text-white transition-all">
        <Heart size={18} />
      </button>
    </div>
  );
}
