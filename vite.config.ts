import { defineConfig } from 'vite'

// Only ship assets imported by Star Hop.
export default defineConfig({ publicDir: false })
