import axios from 'axios';

export interface SpotifyTrack {
  id: string;
  name: string;
  artists: { name: string }[];
  album: {
    name: string;
    images: { url: string }[];
  };
  uri: string;
  duration_ms: number;
}

export async function getSpotifyToken(): Promise<string | null> {
  const res = await axios.get('/api/spotify/token');
  return res.data.accessToken;
}

export async function searchTracks(query: string, token: string): Promise<SpotifyTrack[]> {
  const res = await axios.get(`https://api.spotify.com/v1/search?q=${encodeURIComponent(query)}&type=track&limit=12`, {
    headers: { Authorization: `Bearer ${token}` }
  });
  return res.data.tracks.items;
}

export async function getRecommendations(genres: string[], energy: number, valence: number, token: string): Promise<SpotifyTrack[]> {
  // Map genres to Spotify seed genres if necessary, but we'll try direct
  const seeds = genres.slice(0, 5).join(',');
  const res = await axios.get(`https://api.spotify.com/v1/recommendations?seed_genres=${seeds}&target_energy=${energy}&target_valence=${valence}&limit=12`, {
    headers: { Authorization: `Bearer ${token}` }
  });
  return res.data.tracks;
}

export async function getTrendingTracks(token: string): Promise<SpotifyTrack[]> {
  // Fallback to searching globally popular tracks if no specific playlist
  const res = await axios.get(`https://api.spotify.com/v1/search?q=top+hits&type=track&limit=10`, {
    headers: { Authorization: `Bearer ${token}` }
  });
  return res.data.tracks.items;
}
