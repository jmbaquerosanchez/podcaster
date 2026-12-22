/** Leaves in `import.meta.env` only the variables declared here, so a misspelled one is an error. */
interface ViteTypeOptions {
  strictImportMetaEnv: unknown;
}

interface ImportMetaEnv {
  /** Where the data is requested. Its default value is in .env. */
  readonly VITE_API_URL: string;
}
