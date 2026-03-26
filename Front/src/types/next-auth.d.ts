/**
 * Tipos extendidos para NextAuth
 */

import 'next-auth';
import 'next-auth/jwt';

declare module 'next-auth' {
  interface Session {
    user: {
      id: string;
      email: string;
      name?: string;
      image?: string;
      role: string;
      accessToken: string;
    };
    backendToken?: string;
  }

  interface User {
    id: string;
    email: string;
    name?: string;
    image?: string;
    role?: string;
    accessToken?: string;
    backendToken?: string;
  }
}

declare module 'next-auth/jwt' {
  interface JWT {
    id: string;
    role: string;
    accessToken: string;
    backendToken?: string;
  }
}
