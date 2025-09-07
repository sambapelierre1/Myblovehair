import { defineConfig } from 'vite';
import { resolve } from 'path';

// Configuration d'optimisation pour Vite
export const optimizationConfig = {
  // Optimisations de build
  build: {
    // Minification aggressive
    minify: 'terser',
    terserOptions: {
      compress: {
        drop_console: true,
        drop_debugger: true,
        pure_funcs: ['console.log', 'console.info', 'console.debug'],
      },
    },
    
    // Code splitting avancé
    rollupOptions: {
      output: {
        manualChunks: {
          // Vendor chunk pour les grosses librairies
          vendor: ['react', 'react-dom'],
          
          // UI chunk pour les composants d'interface
          ui: [
            '@radix-ui/react-dialog',
            '@radix-ui/react-select',
            '@radix-ui/react-tabs',
            'lucide-react'
          ],
          
          // Utils chunk pour les utilitaires
          utils: [
            'date-fns',
            'clsx',
            'tailwind-merge'
          ],
          
          // Charts chunk pour les graphiques
          charts: ['recharts'],
          
          // Forms chunk pour les formulaires
          forms: [
            'react-hook-form',
            '@hookform/resolvers',
            'zod'
          ]
        }
      }
    },
    
    // Optimisation des chunks
    chunkSizeWarningLimit: 1000,
    
    // Compression CSS
    cssMinify: 'lightningcss',
    
    // Source maps pour la production
    sourcemap: false,
  },
  
  // Configuration du serveur de développement
  server: {
    // Cache agressif
    headers: {
      'Cache-Control': 'max-age=31536000',
    },
    
    // Compression
    compress: true,
  },
  
  // Optimisations CSS
  css: {
    devSourcemap: false,
    preprocessorOptions: {
      css: {
        // Purge CSS pour supprimer les styles inutilisés
        purge: {
          content: ['./src/**/*.{js,jsx,ts,tsx}'],
          safelist: [
            'animate-pulse',
            'animate-shimmer',
            'animate-ripple',
            'animate-fadeIn'
          ]
        }
      }
    }
  },
  
  // Configuration des dépendances optimisées
  optimizeDeps: {
    include: [
      'react',
      'react-dom',
      '@tanstack/react-query',
      'wouter'
    ],
    exclude: [
      // Exclut les gros modules optionnels
      'workbox-window'
    ]
  },
  
  // Tree shaking agressif
  esbuild: {
    treeShaking: true,
    keepNames: false,
  },
  
  // Préchargement des modules
  modulePreload: {
    polyfill: true
  }
};

export default optimizationConfig;