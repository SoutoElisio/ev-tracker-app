import { addEvs } from './caps';
import { koGain } from './battle';
import { applyItem } from './items';
import { emptySpread, type EvEvent, type EvState, type RulesById } from './types';

/** Applies one event and returns a new state. Unknown Pokémon ids start at 0 EVs. */
export function applyEvent(state: EvState, event: EvEvent, rules: RulesById): EvState {
  const next: EvState = { ...state };
  const get = (id: string) => next[id] ?? emptySpread();

  switch (event.kind) {
    case 'battle': {
      const game = rules[event.game];
      for (const member of event.members) {
        const perKo = koGain(event.yield, member, game);
        let evs = get(member.monId);
        // Apply KO by KO: a cap reached mid-way changes what later KOs add.
        for (let i = 0; i < event.count; i++) evs = addEvs(evs, perKo, game);
        next[member.monId] = evs;
      }
      return next;
    }
    case 'item': {
      const game = rules[event.game];
      let evs = get(event.monId);
      for (let i = 0; i < event.count; i++) evs = applyItem(evs, event.effect, game);
      next[event.monId] = evs;
      return next;
    }
    case 'set':
      next[event.monId] = { ...event.evs };
      return next;
  }
}

/** Recomputes every Pokémon's EVs from the full event log. Undo = drop an event and replay. */
export function replay(events: readonly EvEvent[], rules: RulesById): EvState {
  return events.reduce<EvState>((state, e) => applyEvent(state, e, rules), {});
}
