import { clamp, pointInRect } from '../math.js';

export class ContractLedger {
  constructor(storageKey = 'cinderfall-sluice-ledger-v2') {
    this.storageKey = storageKey;
    this.scene = null;
    this.entries = [];
    this.completed = this.readCompleted();
    this.recentlyCompleted = [];
  }

  readCompleted() {
    try {
      return new Set(JSON.parse(localStorage.getItem(this.storageKey) ?? '[]'));
    } catch {
      return new Set();
    }
  }

  saveCompleted() {
    try {
      localStorage.setItem(this.storageKey, JSON.stringify([...this.completed]));
    } catch {
      // The ledger is a convenience; the sandbox remains fully playable without storage.
    }
  }

  startScene(scene) {
    this.scene = scene;
    this.entries = (scene?.contracts ?? []).map((contract) => ({
      contract,
      progress: 0,
      timer: 0,
      complete: this.completed.has(contract.id),
      justCompleted: false,
    }));
  }

  update(world, dt) {
    this.recentlyCompleted.length = 0;
    for (const entry of this.entries) {
      entry.justCompleted = false;
      const c = entry.contract;
      if (c.type === 'destroy-tag') {
        entry.progress = world.stats.destroyedTags.get(c.tag) ?? 0;
      } else if (c.type === 'tag-in-zone') {
        const count = world.bodiesWithTag(c.tag).filter((body) => pointInRect(body.x, body.y, c.zone.x, c.zone.y, c.zone.w, c.zone.h)).length;
        entry.progress = Math.max(entry.progress, count);
      } else if (c.type === 'sustain-tag') {
        const inside = world.bodiesWithTag(c.tag).some((body) => pointInRect(body.x, body.y, c.zone.x, c.zone.y, c.zone.w, c.zone.h));
        entry.timer = inside ? entry.timer + dt : Math.max(0, entry.timer - dt * 1.8);
        entry.progress = Math.max(entry.progress, entry.timer);
      } else if (c.type === 'tag-above') {
        entry.progress = Math.max(entry.progress, world.bodiesWithTag(c.tag).filter((body) => body.y < c.y).length);
      } else if (c.type === 'tag-below') {
        entry.progress = Math.max(entry.progress, world.bodiesWithTag(c.tag).filter((body) => body.y > c.y).length);
      } else if (c.type === 'steam-count') {
        entry.progress = world.stats.steam;
      }
      const target = c.goal ?? c.seconds ?? 1;
      if (!entry.complete && entry.progress >= target) {
        entry.complete = true;
        entry.justCompleted = true;
        this.completed.add(c.id);
        this.recentlyCompleted.push(c);
        world.events.push({ type: 'contract', contract: c, x: 640, y: 178 });
        this.saveCompleted();
      }
    }
  }

  rows() {
    return this.entries.map((entry) => {
      const target = entry.contract.goal ?? entry.contract.seconds ?? 1;
      return { ...entry, target, ratio: clamp(entry.progress / target, 0, 1) };
    });
  }

  totalCompletedInGame() {
    return this.completed.size;
  }
}
