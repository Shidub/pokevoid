import { Button } from "#enums/buttons";

export function isPrimaryPointer(pointer: Phaser.Input.Pointer): boolean {
  return pointer.button === 0;
}

/**
 * Touch screens have no hover, so a first tap only highlights an item and a second tap confirms it.
 * A mouse always confirms on the first click.
 */
export function clickConfirms(pointer: Phaser.Input.Pointer, alreadyHighlighted: boolean): boolean {
  return alreadyHighlighted || !pointer.wasTouch;
}

/** Makes texts or icons act like a press of the given button when clicked. */
export function wireClickAsButton(
  targets: Phaser.GameObjects.GameObject[],
  handler: { processInput(button: Button): boolean },
  button: Button
): void {
  for (const target of targets) {
    target.setInteractive({ useHandCursor: true });
    target.on("pointerdown", (pointer: Phaser.Input.Pointer) => {
      if (isPrimaryPointer(pointer)) {
        handler.processInput(button);
      }
    });
  }
}
