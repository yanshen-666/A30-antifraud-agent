const explicitBaseUrl = import.meta.env.VITE_API_BASE_URL
const browserBaseUrl = typeof window !== 'undefined' ? `${window.location.protocol}//${window.location.hostname}:8000` : 'http://localhost:8000'

export const API_BASE_URL = explicitBaseUrl || browserBaseUrl
