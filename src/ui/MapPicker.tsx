import { MAP_IDS, mapOf } from '../content/maps/index.ts'
import type { MapId } from '../content/maps/types.ts'
import { useI18n } from '../i18n/language.ts'
import { MapArt } from './MapArt.tsx'

interface MapPickerProps {
  value: MapId
  // Missing for the guests, who only see the choice of the host.
  onChange?: (map: MapId) => void
}

export const MapPicker = ({ value, onChange }: MapPickerProps) => {
  const { t } = useI18n()
  return (
    <fieldset className="maps" disabled={!onChange}>
      <legend>{t.lobby.map}</legend>
      {MAP_IDS.map((map) => (
        <label key={map}>
          <input type="radio" name="map" checked={map === value} onChange={() => onChange?.(map)} />
          <MapArt map={mapOf({ map })} />
          {t.maps[map]}
        </label>
      ))}
    </fieldset>
  )
}
