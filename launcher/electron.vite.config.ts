import { defineConfig } from 'electron-vite'
import react from '@vitejs/plugin-react'
import { resolve } from 'path'

export default defineConfig({
    main: {
        resolve: {
            alias: {
                '@core': resolve('src/core'),
                '@main': resolve('src/main')
            }
        }
    },
    preload: {
        resolve: {
            alias: {
                '@core': resolve('src/core')
            }
        }
    },
    renderer: {
        root: resolve('src/renderer'),
        plugins: [react()],
        resolve: {
            alias: {
                '@renderer': resolve('src/renderer/src'),
                '@core': resolve('src/core')
            }
        }
    }
})