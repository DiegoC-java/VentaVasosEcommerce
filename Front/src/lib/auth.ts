/**
 * NextAuth Configuration con Google OAuth 2.0
 * Soporta autenticación híbrida: email/password + Google
 */

import { NextAuthOptions } from 'next-auth';
import GoogleProvider from 'next-auth/providers/google';
import CredentialsProvider from 'next-auth/providers/credentials';

// API URL interna para callbacks de servidor (dentro de Docker network)
const API_URL = process.env.API_URL || 'http://api-gateway:8080/api/v1';

// Usar el protocolo de NEXTAUTH_URL para determinar si usar cookies seguras,
// NO NODE_ENV — en Docker local NODE_ENV=production pero la URL es HTTP.
const nextAuthUrl = process.env.NEXTAUTH_URL || 'http://localhost:3000';
const isSecure = nextAuthUrl.startsWith('https://');

const nextAuthSessionCookieName = isSecure
  ? '__Secure-next-auth.session-token'
  : 'next-auth.session-token';

export const authOptions: NextAuthOptions = {
  providers: [
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID!,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
      authorization: {
        params: {
          prompt: 'consent',
          access_type: 'offline',
          response_type: 'code',
        },
      },
    }),
    CredentialsProvider({
      name: 'Credentials',
      credentials: {
        email: { label: 'Email', type: 'email' },
        password: { label: 'Password', type: 'password' },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) {
          throw new Error('Credenciales inválidas');
        }

        try {
          const response = await fetch(`${API_URL}/auth/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              email: credentials.email,
              password: credentials.password,
            }),
          });

          if (!response.ok) {
            return null;
          }

          const data = await response.json();
          
          if (data.success && data.data) {
            return {
              id: data.data.user.id.toString(),
              email: data.data.user.email,
              name: `${data.data.user.first_name} ${data.data.user.last_name}`,
              role: data.data.user.role,
              accessToken: data.data.token,
            };
          }

          return null;
        } catch (error) {
          console.error('Login error:', error);
          return null;
        }
      },
    }),
  ],
  callbacks: {
    async signIn({ user, account }) {
      if (account?.provider === 'google') {
        try {
          const response = await fetch(`${API_URL}/auth/google`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              google_id: account.providerAccountId,
              email: user.email,
              name: user.name,
              picture: user.image,
            }),
          });

          if (!response.ok) {
            console.error('Error creating/finding user with Google');
            return false;
          }

          const data = await response.json();
          if (data.success && data.data) {
            user.id = data.data.user.id.toString();
            user.role = data.data.user.role;
            user.accessToken = data.data.token;
            
            // Guardar el token también en la cookie tradicional para compatibilidad
            // Este token será accesible para el middleware y el resto del sistema
            user.backendToken = data.data.token;
          }

          return true;
        } catch (error) {
          console.error('Google sign-in error:', error);
          return false;
        }
      }
      return true;
    },
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.role = user.role || 'CUSTOMER';
        token.accessToken = user.accessToken || '';
        token.backendToken = user.backendToken || '';
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.id as string;
        session.user.role = token.role as string;
        session.user.accessToken = token.accessToken as string;
        (session as any).backendToken = token.backendToken;
      }
      return session;
    },
  },
  pages: {
    signIn: '/login',
    error: '/login',
    newUser: '/productos',
  },
  session: {
    strategy: 'jwt',
  },
  cookies: {
    // Session cookie sin maxAge/expires para cerrar sesion al cerrar el navegador.
    sessionToken: {
      name: nextAuthSessionCookieName,
      options: {
        httpOnly: true,
        sameSite: 'lax',
        path: '/',
        secure: isSecure,
      },
    },
  },
  secret: process.env.NEXTAUTH_SECRET,
  debug: process.env.NODE_ENV !== 'production',
};
