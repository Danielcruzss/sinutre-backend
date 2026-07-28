import 'dotenv/config';

function required(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Variável de ambiente obrigatória ausente: ${name}`);
  }
  return value;
}

export const env = {
  github: {
    clientId: required('GITHUB_CLIENT_ID'),
    clientSecret: required('GITHUB_CLIENT_SECRET'),
    callbackUrl: process.env.GITHUB_CALLBACK_URL || 'https://sinutre-backend-production-6873.up.railway.app/auth/github/callback',
  },
  frontendUrl: process.env.FRONTEND_URL || 'https://sinutre-frontend-m1l3qqv6h-dan-b804.vercel.app',
  jwtSecret: required('JWT_SECRET'),
};
