import { Create } from '../../state/util'
import { update } from '../device_cmd'
import { ActionId } from '../../actionids/deviceActionId'
import { ReqType } from '../../enums'
import { getSourceLabel } from '../../../util'

// Reply shape captured from a GoStream Deck (firmware 2.4.1):
// 'shortName' answers [sourceId, name] with the 'src name' set on the unit.
describe('device_cmd shortName', () => {
	it('stores unit names for physical inputs only', () => {
		const state = Create()
		update(state, { id: ActionId.ShortName, type: ReqType.Get, value: [2, 'Forest 1'] })
		update(state, { id: ActionId.ShortName, type: ReqType.Get, value: [3, 'IN 3'] })
		// Generated sources also answer, but must not adopt the unit label.
		update(state, { id: ActionId.ShortName, type: ReqType.Get, value: [5001, 'M/Src'] })

		expect(state.device.inputNames).toEqual({ 2: 'Forest 1', 3: 'IN 3' })
	})

	it('ignores empty names', () => {
		const state = Create()
		update(state, { id: ActionId.ShortName, type: ReqType.Get, value: [1, ''] })

		expect(state.device.inputNames).toEqual({})
	})
})

describe('getSourceLabel', () => {
	const names = { 2: 'Forest 1', 3: 'IN 3' }

	it('uses the unit name for physical inputs', () => {
		expect(getSourceLabel(names, 2)).toBe('Forest 1')
		expect(getSourceLabel(names, 3)).toBe('IN 3')
	})

	it('falls back to the enum label when no unit name was read', () => {
		expect(getSourceLabel(names, 1)).toBe('IN1')
		expect(getSourceLabel(undefined, 4)).toBe('IN4')
	})

	it('keeps plain labels for generated sources', () => {
		expect(getSourceLabel(names, 5001)).toBe('MultiSource')
		expect(getSourceLabel(names, 1000)).toBe('ColorBar')
	})
})
