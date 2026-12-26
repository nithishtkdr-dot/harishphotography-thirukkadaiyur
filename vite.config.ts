import { existsSync, readdirSync } from 'node:fs'
import { resolve } from 'node:path'
import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

const galleryModuleId = 'virtual:gallery-media'
const resolvedGalleryModuleId = `\0${galleryModuleId}`

interface GalleryMediaFile {
  path: string
  mediaType: 'image' | 'video'
  src?: string
}

function galleryMediaPlugin(): Plugin {
  let projectRoot = process.cwd()

  return {
    name: 'gallery-media-plugin',
    configResolved(config) {
      projectRoot = config.root
    },
    resolveId(id) {
      return id === galleryModuleId ? resolvedGalleryModuleId : undefined
    },
    load(id) {
      if (id !== resolvedGalleryModuleId) return undefined

      const mediaFiles: GalleryMediaFile[] = []
      const mediaDirectories = [
        { directory: 'images', mediaType: 'image' as const, extensions: /\.(jpe?g|png|webp|avif)$/i },
        { directory: 'videos', mediaType: 'video' as const, extensions: /\.(mp4|webm|ogg)$/i },
      ]
      const rootImageImports: string[] = []
      const rootImageEntries: string[] = []

      for (const { directory, mediaType, extensions } of mediaDirectories) {
        const directoryPath = resolve(projectRoot, 'public', directory)
        let files: string[] = []
        try {
          files = readdirSync(directoryPath)
        } catch (error) {
          if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error
        }

        for (const file of files) {
          if (extensions.test(file) && file.toLowerCase() !== 'gold-wave-background.jpeg') {
            mediaFiles.push({ path: `${directory}/${file}`, mediaType })
          }
        }
      }

      const rootImagesPath = resolve(projectRoot, 'images')
      let rootImages: string[] = []
      try {
        rootImages = readdirSync(rootImagesPath)
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error
      }

      for (const file of rootImages) {
        if (
          !/\.(jpe?g|png|webp|avif)$/i.test(file) ||
          file.toLowerCase() === 'gold-wave-background.jpeg' ||
          existsSync(resolve(projectRoot, 'public', 'images', file))
        ) {
          continue
        }

        const importName = `rootImage${rootImageImports.length}`
        rootImageImports.push(`import ${importName} from ${JSON.stringify(`/images/${file}?url`)}`)
        rootImageEntries.push(
          `{ path: ${JSON.stringify(`images/${file}`)}, mediaType: 'image', src: ${importName} }`
        )
      }

      return `${rootImageImports.join('\n')}\nexport default ${JSON.stringify(mediaFiles)}.concat([${rootImageEntries.join(',')}])`
    },
  }
}

function viteEntryPlugin(): Plugin {
  return {
    name: 'vite-entry-plugin',
    transformIndexHtml: {
      order: 'pre',
      handler(html) {
        return html.replace(
          /<!--\s*STATIC_ENTRY_START\s*-->[\s\S]*?<!--\s*STATIC_ENTRY_END\s*-->/,
          '<script type="module" src="/src/main.tsx"></script>'
        )
      },
    },
  }
}

export default defineConfig({
  base: './',
  plugins: [galleryMediaPlugin(), viteEntryPlugin(), react(), tailwindcss()],
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          'vendor-react': ['react', 'react-dom'],
          'vendor-motion': ['framer-motion'],
          'vendor-gsap': ['gsap', 'lenis'],
        },
      },
    },
  },
})
