import { ActionId } from "../actionids/macroActionId";
import { ReqType } from "../enums";
import { TCPHelper } from "../libs/tcp";
import { StreamDeckState } from "../state";
import { GoStreamCmd } from "../streamdeck";

export async function sync(_state: StreamDeckState, tcp: TCPHelper): Promise<boolean> {
	return await tcp.sendCommand(ActionId.MacroInfos, ReqType.Get)
}

function storeMacro(state: StreamDeckState, macroIndex: number, name: string, description: string): void {
	if (name) {
		const existing = state.macro.macros[macroIndex]
		state.macro.macros[macroIndex] = {
			name,
			description,
			used: true,
			waiting: existing?.waiting ?? false,
			recording: existing?.recording ?? false,
			running: existing?.running ?? false,
		}
	} else {
		// An empty name is an unused slot; clear any stale entry.
		delete state.macro.macros[macroIndex]
	}
}

export function update(state: StreamDeckState, data: GoStreamCmd): boolean {
	switch (data.id as ActionId) {
		case ActionId.MacroInfos: {
			// The unit answers with ONE bulk frame holding a
			// [index, name, description] triple per slot (0-based
			// index), e.g. [0,"","",1,"PiP on","",2,"Overlay key","",...].
			// Empty names are unused slots.
			const values = data.value ?? []
			for (let i = 0; i + 2 < values.length; i += 3) {
				storeMacro(state, Number(values[i]), String(values[i + 1] ?? ''), String(values[i + 2] ?? ''))
			}
			return true
		}
		case ActionId.MacroInfo: {
			// Single-slot form: [index, name, description]
			storeMacro(state, Number(data.value![0]), String(data.value![1] ?? ''), String(data.value![2] ?? ''))
			return true
		}
		case ActionId.MacroRunIndex: {
			const macroIndex = Number(data.value![0])
			const macrostate = Number(data.value![1])
			const macro = state.macro.macros[macroIndex]
			if (macro !== undefined) {
				macro.running = macrostate === 1 ? true : false
			}
			break
		}
		case ActionId.MacroRecordIndex: {
			const macroIndex = Number(data.value![0])
			const macrostate = Number(data.value![1])
			const r_macro = state.macro.macros[macroIndex]
			if (r_macro !== undefined) {
				r_macro.recording = macrostate === 1 ? true : false;
			} else {
				state.macro.macros[macroIndex] = {
					name: '',
					description: '',
					recording: macrostate === 1 ? true : false,
					used: true,
					running: false,
					waiting: false,
				}
			}
			break
		}
	}
	return false
}
