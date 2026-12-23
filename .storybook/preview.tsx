import '@fontsource/bowlby-one'
import '@fontsource/barlow-semi-condensed/600.css'
import '@fontsource/barlow-semi-condensed/700.css'
import type { Preview } from '@storybook/react-vite'
import { LanguageProvider } from '../src/i18n/LanguageProvider.tsx'
import '../src/ui/styles.css'

const preview: Preview = {
  parameters: { layout: 'fullscreen' },
  decorators: [
    (Story) => (
      <LanguageProvider>
        <Story />
      </LanguageProvider>
    ),
  ],
}

export default preview
