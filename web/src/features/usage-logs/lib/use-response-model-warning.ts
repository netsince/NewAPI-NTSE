/*
Copyright (C) 2023-2026 QuantumNous

This program is free software: you can redistribute it and/or modify
it under the terms of the GNU Affero General Public License as
published by the Free Software Foundation, either version 3 of the
License, or (at your option) any later version.

This program is distributed in the hope that it will be useful,
but WITHOUT ANY WARRANTY; without even the implied warranty of
MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE. See the
GNU Affero General Public License for more details.

You should have received a copy of the GNU Affero General Public License
along with this program. If not, see <https://www.gnu.org/licenses/>.

For commercial licensing, please contact support@quantumnous.com
*/
import { useSystemConfigStore } from '@/stores/system-config-store'

/**
 * Admin switch for the upstream response-model warning.
 *
 * The relay keeps observing and validating upstream model declarations no
 * matter what this returns; the switch only decides whether the usage log
 * surfaces the disagreement. An unknown value (status not loaded yet, or a
 * persisted snapshot from a release that predates the option) counts as on,
 * so a missing answer never hides a real warning.
 */
export function useResponseModelWarningEnabled(): boolean {
  return (
    useSystemConfigStore((state) => state.config.responseModelWarningEnabled) !==
    false
  )
}

/**
 * Admin switch for revealing the upstream model behind a mapped request.
 *
 * Off means the usage log never names the upstream model: no mapping popover,
 * no "Actual Model" row, no "Model Mapping" section. Routing and the stored
 * audit fields are untouched, and unknown counts as on for the same reason as
 * the warning switch.
 */
export function useModelMappingVisible(): boolean {
  return (
    useSystemConfigStore((state) => state.config.modelMappingVisibleEnabled) !==
    false
  )
}
