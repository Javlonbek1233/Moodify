import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import SpotifyWebApi from 'spotify-web-api-node';
import dotenv from 'dotenv';

dotenv.config();

const PORT = 3000;
const isProd = process.env.NODE_ENV === 'production';
const APP_URL = process.env.APP_URL || `https://${process.env.VITE_APP_URL || 'localhost:3000'}`;

const spotifyApi = new SpotifyWebApi({
  clientId: process.env.SPOTIFY_CLIENT_ID,
  clientSecret: process.env.SPOTIFY_CLIENT_SECRET,
  redirectUri: `${APP_URL}/auth/callback`,
});

async function startServer() {
  const app = express();
  app.use(express.json());
  app.use(cookieParser());
  app.use(cors());

  // Spotify Auth Routes
  app.get('/api/auth/url', (req, res) => {
    const scopes = [
      'user-read-private',
      'user-read-email',
      'user-library-read',
      'user-top-read',
      'user-read-playback-state',
      'user-modify-playback-state',
      'user-read-currently-playing',
      'streaming',
      'playlist-read-private',
      'playlist-modify-public',
      'playlist-modify-private'
    ];
    const authorizeURL = spotifyApi.createAuthorizeURL(scopes, 'moodify-state');
    res.json({ url: authorizeURL });
  });

  app.get('/auth/callback', async (req, res) => {
    const code = req.query.code as string;
    try {
      const data = await spotifyApi.authorizationCodeGrant(code);
      const { access_token, refresh_token, expires_in } = data.body;
      
      // Use cookies for simple session management (SameSite=None for iframe)
      res.cookie('spotify_access_token', access_token, { 
        maxAge: expires_in * 1000, 
        httpOnly: true, 
        secure: true, 
        sameSite: 'none' 
      });
      res.cookie('spotify_refresh_token', refresh_token, { 
        httpOnly: true, 
        secure: true, 
        sameSite: 'none' 
      });

      res.send(`
        <html>
          <body style="background: #000; color: #fff; display: flex; align-items: center; justify-content: center; height: 100vh; font-family: sans-serif;">
            <script>
              if (window.opener) {
                window.opener.postMessage({ type: 'OAUTH_AUTH_SUCCESS' }, '*');
                window.close();
              } else {
                window.location.href = '/';
              }
            </script>
            <div style="text-align: center;">
              <h2>Authenticated!</h2>
              <p>Closing window...</p>
            </div>
          </body>
        </html>
      `);
    } catch (error) {
      console.error('Spotify Auth Error:', error);
      res.status(500).send('Authentication Failed');
    }
  });

  app.get('/api/auth/me', async (req, res) => {
    const accessToken = req.cookies.spotify_access_token;
    if (!accessToken) return res.status(401).json({ error: 'Not authenticated' });

    const tempApi = new SpotifyWebApi({ accessToken });
    try {
      const me = await tempApi.getMe();
      res.json(me.body);
    } catch (error) {
      res.status(401).json({ error: 'Session expired' });
    }
  });

  app.get('/api/spotify/token', (req, res) => {
    const accessToken = req.cookies.spotify_access_token;
    res.json({ accessToken });
  });

  app.post('/api/auth/logout', (req, res) => {
    res.clearCookie('spotify_access_token');
    res.clearCookie('spotify_refresh_token');
    res.json({ success: true });
  });

  // Vite middleware for development
  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
