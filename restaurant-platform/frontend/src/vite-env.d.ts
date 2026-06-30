/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_EMAILJS_SERVICE_ID: string;
  readonly VITE_EMAILJS_TEMPLATE_ID: string;
  readonly VITE_EMAILJS_PUBLIC_KEY: string;
  readonly VITE_RESTAURANT_NAME?: string;
  readonly VITE_RESTAURANT_EMAIL?: string;
  readonly VITE_RESTAURANT_PHONE?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
