/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_API_BASE_URL?: string;
  readonly VITE_ASSET_BASE_URL?: string;
  readonly VITE_DEFAULT_LOCALE?: string;
  readonly VITE_HERO_VIDEO_URL?: string;
  readonly VITE_ANATOMY_MODEL_URL?: string;
  readonly VITE_MUSCULAR_MODEL_URL?: string;
  readonly VITE_FEMALE_SKELETAL_MODEL_URL?: string;
  readonly VITE_FEMALE_MUSCULAR_MODEL_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
