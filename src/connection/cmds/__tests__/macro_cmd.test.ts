import { Create } from '../../state/util'
import { update } from '../macro_cmd'
import { ActionId } from '../../actionids/macroActionId'
import { ReqType } from '../../enums'
import { getChoicesByMacro } from '../../../model'

// Wire shape captured from a GoStream Deck (firmware 2.4.1): one bulk
// frame of [0-based index, name, description] triples, empty names for
// unused slots.
const BULK_REPLY = [0, '', '', 1, 'PiP on', '', 2, 'Overlay key', '', 3, '', '', 4, '', '']

describe('macro_cmd update', () => {
	it('parses the bulk macroInfos reply into every named slot', () => {
		const state = Create()
		const changed = update(state, { id: ActionId.MacroInfos, type: ReqType.Get, value: BULK_REPLY })

		expect(changed).toBe(true)
		expect(state.macro.macros[1]).toMatchObject({ name: 'PiP on', description: '', used: true })
		expect(state.macro.macros[2]).toMatchObject({ name: 'Overlay key', used: true })
		expect(state.macro.macros[0]).toBeUndefined()
		expect(state.macro.macros[3]).toBeUndefined()
		expect(state.macro.macros[4]).toBeUndefined()
	})

	it('clears a slot the unit later reports as empty', () => {
		const state = Create()
		update(state, { id: ActionId.MacroInfos, type: ReqType.Get, value: BULK_REPLY })
		expect(state.macro.macros[1]?.name).toBe('PiP on')

		update(state, { id: ActionId.MacroInfos, type: ReqType.Get, value: [1, '', ''] })
		expect(state.macro.macros[1]).toBeUndefined()
	})

	it('parses the single-slot macroInfo form', () => {
		const state = Create()
		update(state, { id: ActionId.MacroInfo, type: ReqType.Set, value: [2, 'Renamed', 'a note'] })

		expect(state.macro.macros[2]).toMatchObject({ name: 'Renamed', description: 'a note', used: true })
	})

	it('still tracks run state by index', () => {
		const state = Create()
		update(state, { id: ActionId.MacroInfos, type: ReqType.Get, value: BULK_REPLY })
		update(state, { id: ActionId.MacroRunIndex, type: ReqType.Push, value: [2, 1] })

		expect(state.macro.macros[2]?.running).toBe(true)
	})
})

describe('getChoicesByMacro', () => {
	it('labels named slots with the unit name and keeps the full range', () => {
		const state = Create()
		update(state, { id: ActionId.MacroInfos, type: ReqType.Get, value: BULK_REPLY })

		const choices = getChoicesByMacro(state)
		expect(choices).toHaveLength(100)
		expect(choices[1]).toEqual({ id: 1, label: 'Macro 2: PiP on' })
		expect(choices[2]).toEqual({ id: 2, label: 'Macro 3: Overlay key' })
		expect(choices[0]).toEqual({ id: 0, label: 'Macro1' })
	})
})
