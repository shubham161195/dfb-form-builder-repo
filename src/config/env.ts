const appEnv = {
  VITE_APP_NAME: process.env.NEXT_PUBLIC_APP_NAME ?? 'my-react-app',
  VITE_API_BASE_URL: process.env.NEXT_PUBLIC_API_BASE_URL ?? '/api/v1',
  VITE_PUBLISHED_FORM_API_BASE_PATH:
    process.env.NEXT_PUBLIC_PUBLISHED_FORM_API_BASE_PATH ?? '/api/v1',
  VITE_ENCRYPT_DECRYPT_KEY: process.env.NEXT_PUBLIC_ENCRYPT_DECRYPT_KEY ?? '',
} as const

export const env = appEnv
