import { glbViewer } from '@micoli/glb-viewer'
import { defineConfig } from 'vite'

export default defineConfig(glbViewer({ root: import.meta.dirname, title: 'Sovereign models', port: 5191 }))
