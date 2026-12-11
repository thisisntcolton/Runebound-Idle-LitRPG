// Cues are triggered by simulation events, after an explicit audio opt-in.
const CUES = {
    attack: 'slash', critical: 'heavy', skill: 'heavy', block: 'block',
    parry: 'block', dodge: 'dodge', death: 'fall', buff: 'frenzy'
};
const IDS = [...new Set([...Object.values(CUES), 'victory', 'step'])];

export class CombatAudio {
    constructor(base) {
        this.base = base;
        this.enabled = false;
        this.active = new Set();
        this.buffers = new Map();
        this.lastFastCue = -Infinity;
    }

    async enable() {
        const Context = globalThis.AudioContext ?? globalThis.webkitAudioContext;
        if (!Context) return;
        try {
            this.context ??= new Context();
            await this.context.resume();
            this.enabled = true;
            this.loading ??= Promise.allSettled(IDS.map(async id => {
                const response = await fetch(this.base + id + '.wav');
                if (!response.ok) return;
                this.buffers.set(id, await this.context.decodeAudioData(await response.arrayBuffer()));
            }));
        } catch {
            this.enabled = false;
        }
    }

    stop() {
        for (const source of this.active) source.stop();
        this.active.clear();
    }

    disable() {
        this.enabled = false;
        this.stop();
    }

    play(id) {
        const buffer = this.buffers.get(id);
        if (!buffer || !this.enabled || document.hidden || this.active.size >= 4) return;
        const source = this.context.createBufferSource();
        const gain = this.context.createGain();
        source.buffer = buffer;
        gain.gain.value = id === 'step' ? .12 : .30;
        source.connect(gain).connect(this.context.destination);
        this.active.add(source);
        source.onended = () => {
            this.active.delete(source);
            source.disconnect();
            gain.disconnect();
        };
        source.start();
    }

    event(event, speed) {
        const cue = CUES[event.kind];
        if (!cue || !this.enabled) return;
        if (speed === 4 && event.kind !== 'death') {
            const now = this.context.currentTime;
            if (now - this.lastFastCue < .13) return;
            this.lastFastCue = now;
        }
        this.play(cue);
    }
}
