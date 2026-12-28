import BattleScene from "../battle-scene";
import { getLevelTotalExp } from "../data/exp";
import { MAX_PER_TYPE_POKEBALLS } from "../data/pokeball";
import { PokeballType } from "../enums/pokeball";
import { GlitchPieceModifierType } from "../modifier/modifier-type";
import { CommandPhase } from "../phases/command-phase";
import { Phase } from "../phase";
import { LevelUpPhase } from "../phases/level-up-phase";
import { Mode } from "../ui/mode";
import { VoucherType } from "./voucher";

/**
 * Instant cheat codes for the code console (K key).
 *
 * To change a reward, edit the number. To add a code, copy an entry and rename it.
 * A code must be exactly 6 letters or numbers, in capitals.
 */
export interface CheatCode {
  /** Shown in the console after the code works. Keep it short. */
  message: string;
  /** True if the code changes the current run, so it only works while choosing a command in battle. */
  battleOnly: boolean;
  apply: (scene: BattleScene) => void;
  /** Runs after the console has closed, for codes that play messages or animations. */
  afterClose?: (scene: BattleScene) => void;
}

/**
 * Goes back to choosing a command after the level-ups. New moves and evolutions can be queued
 * just after a level-up ends, so this waits a moment to let them go first.
 */
class ReturnToCommandPhase extends Phase {
  constructor(scene: BattleScene, private commandPhase: Phase) {
    super(scene);
  }

  start(): void {
    super.start();
    setTimeout(() => {
      this.scene.unshiftPhase(this.commandPhase);
      this.end();
    }, 0);
  }
}

export const CHEAT_CODES: Record<string, CheatCode> = {
  // ----- Work anywhere, and are saved straight away -----
  OMEGAS: {
    message: "+50,000 Omega money!",
    battleOnly: false,
    apply: scene => scene.addPermaMoney(50000)
  },
  TICKET: {
    message: "+10 of every egg voucher!",
    battleOnly: false,
    apply: scene => {
      for (const type of [VoucherType.REGULAR, VoucherType.PLUS, VoucherType.PREMIUM, VoucherType.GOLDEN]) {
        scene.gameData.voucherCounts[type] = (scene.gameData.voucherCounts[type] || 0) + 10;
      }
    }
  },
  SWEETS: {
    message: "+50 candy for every starter!",
    battleOnly: false,
    apply: scene => {
      for (const starter of Object.values(scene.gameData.starterData)) {
        starter.candyCount += 50;
      }
    }
  },

  // ----- Only work in battle, and are saved with the run -----
  RICHES: {
    message: "+100,000 money!",
    battleOnly: true,
    apply: scene => scene.addMoney(100000)
  },
  GOTCHA: {
    message: "+20 of every ball!",
    battleOnly: true,
    apply: scene => {
      for (const type of [PokeballType.POKEBALL, PokeballType.GREAT_BALL, PokeballType.ULTRA_BALL, PokeballType.ROGUE_BALL, PokeballType.MASTER_BALL]) {
        scene.pokeballCounts[type] = Math.min((scene.pokeballCounts[type] || 0) + 20, MAX_PER_TYPE_POKEBALLS);
      }
    }
  },
  GLITCH: {
    message: "+25 Glitch Pieces!",
    battleOnly: true,
    apply: scene => {
      const modifier = new GlitchPieceModifierType(25).newModifier();
      if (modifier) {
        scene.addModifier(modifier);
      }
    }
  },
  HEALUP: {
    message: "Party fully healed!",
    battleOnly: true,
    apply: scene => {
      for (const pokemon of scene.getParty()) {
        pokemon.hp = pokemon.getMaxHp();
        pokemon.resetStatus(true, true);
        for (const move of pokemon.moveset) {
          if (move) {
            move.ppUsed = 0;
          }
        }
        pokemon.updateInfo(true);
      }
    }
  },
  LEVELS: {
    message: "+5 levels for your party!",
    battleOnly: true,
    apply: () => {},
    afterClose: scene => {
      const commandPhase = scene.getCurrentPhase()!;
      scene.getParty().forEach((pokemon, index) => {
        const lastLevel = pokemon.level;
        pokemon.level += 5;
        pokemon.exp = getLevelTotalExp(pokemon.level, pokemon.species.growthRate);
        pokemon.levelExp = 0;
        scene.unshiftPhase(new LevelUpPhase(scene, index, lastLevel, pokemon.level));
      });
      scene.unshiftPhase(new ReturnToCommandPhase(scene, commandPhase));
      scene.ui.setMode(Mode.MESSAGE).then(() => scene.shiftPhase());
    }
  }
};

/** Battle codes are only safe while the player is choosing a command. */
export function canUseCheatCode(scene: BattleScene, cheat: CheatCode): boolean {
  return !cheat.battleOnly || (!!scene.currentBattle && scene.getCurrentPhase() instanceof CommandPhase);
}
