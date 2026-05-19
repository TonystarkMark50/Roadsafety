# Google OAuth Setup Guide for Road Safety App

## Overview

The Road Safety app now supports Google OAuth login. Follow this guide to set up Google authentication.

## Step 1: Create a Google Cloud Project

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Sign in with your Google account
3. Create a new project:
   - Click the project dropdown at the top
   - Click "NEW PROJECT"
   - Enter "Road Safety App" as the project name
   - Click "CREATE"
4. Wait for the project to be created

## Step 2: Enable OAuth 2.0 API

1. In the Google Cloud Console, go to **APIs & Services** > **Library**
2. Search for "Google+ API"
3. Click on it and press **ENABLE**

## Step 3: Create OAuth 2.0 Credentials

1. Go to **APIs & Services** > **Credentials**
2. Click **+ CREATE CREDENTIALS** > **OAuth Client ID**
3. Choose **Web Application**
4. Under "Authorized redirect URIs", add:
   - `http://localhost:5173` (for local development)
   - `https://your-production-domain.com` (for production)
5. Click **CREATE**
6. A dialog will appear with your credentials. Keep this page open!

## Step 4: Get Your Credentials

From the credentials dialog, copy:
- **Client ID** - You'll need this for the frontend
- **Client Secret** - You'll need this for the backend

## Step 5: Configure Environment Variables

### For Local Development

**Backend (.env.local in artifacts/api-server/)**
```env
GOOGLE_CLIENT_ID=YOUR_CLIENT_ID_HERE
GOOGLE_CLIENT_SECRET=YOUR_CLIENT_SECRET_HERE
```

**Frontend (.env.local in artifacts/web/)**
```env
VITE_GOOGLE_CLIENT_ID=YOUR_CLIENT_ID_HERE
```

### For Production

Add these environment variables to your Vercel project settings:
- `GOOGLE_CLIENT_ID` (backend)
- `GOOGLE_CLIENT_SECRET` (backend)
- `VITE_GOOGLE_CLIENT_ID` (frontend)

## Step 6: Configure OAuth Consent Screen

1. In Google Cloud Console, go to **APIs & Services** > **OAuth consent screen**
2. Choose **External** as the user type
3. Click **CREATE**
4. Fill in the required fields:
   - **App name**: Road Safety App
   - **User support email**: your-email@example.com
   - **Developer contact**: your-email@example.com
5. Click **SAVE AND CONTINUE**
6. Add these **scopes** (optional but recommended):
   - `userinfo.email`
   - `userinfo.profile`
7. Click **SAVE AND CONTINUE**
8. Add test users (optional): Add your Google account email
9. Click **SAVE AND CONTINUE** then **BACK TO DASHBOARD**

## Step 7: Test Google Login

1. Start the development server:
   ```bash
   pnpm dev
   ```

2. Open http://localhost:5173 in your browser

3. Go to the login page

4. Click "Sign in with Google"

5. Complete the Google authentication flow

6. You should be redirected to the dashboard if successful

## Troubleshooting

### Error: "Invalid Client ID"
- Verify `VITE_GOOGLE_CLIENT_ID` is correctly set in `.env.local`
- Make sure you're using the **Client ID**, not the Client Secret
- Restart the dev server after updating `.env.local`

### Error: "Redirect URI mismatch"
- Check that `http://localhost:5173` is added to authorized redirect URIs
- Make sure the redirect URI exactly matches (including port number)
- If using a custom domain, add that to authorized redirect URIs

### Error: "Invalid request"
- Clear browser cache and cookies
- Make sure the API server is running on port 3000
- Check that `GOOGLE_CLIENT_ID` is set in the API server `.env.local`

### Google button not showing
- Check browser console for errors
- Verify `VITE_GOOGLE_CLIENT_ID` is set
- If not set, the button will show as disabled with email/password option

## How It Works

1. **User clicks "Sign in with Google"**
   - The Google OAuth button appears (requires `VITE_GOOGLE_CLIENT_ID`)

2. **User authenticates with Google**
   - Google's authentication dialog opens
   - User enters Google credentials

3. **ID token is sent to backend**
   - Frontend receives ID token from Google
   - Sends it to `/api/auth/google` endpoint

4. **Backend verifies token**
   - Verifies the ID token using `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`
   - Extracts user email and profile info from token

5. **User is created or logged in**
   - If user doesn't exist, creates new account
   - Returns JWT token and user data
   - Frontend stores token and redirects to dashboard

## Security Notes

- **Client Secret**: Never expose this in frontend code - it's only used on the backend
- **ID Token Verification**: Always verify the token on the backend using the Client Secret
- **HTTPS in Production**: Always use HTTPS URLs in production
- **Token Validation**: Validate the `aud` (audience) claim matches your Client ID
- **Environment Variables**: Never commit `.env.local` files - add to `.gitignore`

## API Endpoints

### POST `/api/auth/google`

**Request:**
```json
{
  "idToken": "JWT_TOKEN_FROM_GOOGLE",
  "role": "citizen",
  "inviteCode": "OPTIONAL_INVITE_CODE"
}
```

**Response:**
```json
{
  "token": "JWT_TOKEN_FOR_APP",
  "user": {
    "id": 1,
    "name": "John Doe",
    "email": "john@example.com",
    "role": "citizen",
    ...
  }
}
```

## Resources

- [Google Cloud Console](https://console.cloud.google.com/)
- [OAuth 2.0 Documentation](https://developers.google.com/identity/protocols/oauth2)
- [@react-oauth/google Documentation](https://www.npmjs.com/package/@react-oauth/google)
- [Road Safety API Auth Routes](../artifacts/api-server/src/routes/auth.ts)
