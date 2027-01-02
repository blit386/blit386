/**
 * Synthesized sound for the neon-patrol-hdr demo: the instruments, and a small sequencer that
 * plays its soundtrack from the game clock.
 *
 * It lives here because sound is not what that demo teaches, and the game alone fills its file.
 */

import { AudioClip, BT } from 'blit386';

// One beat of the soundtrack, in update ticks. The demo runs 60 ticks per second.
const TICKS_PER_BEAT = 0.135 * 60;

// The bass, lead, and chord clips are rendered from this note, 55 Hz (A1).
const ROOT_HZ = 55;

// Bass notes in Hz, one per 16-beat bar.
const BAR_ROOTS_HZ = [ROOT_HZ, 43.654, 65.406, 49];

// The lead melody, as multiples of the bar's root.
const LEAD_NOTES = [4, 6, 8, 6, 9, 8, 6, 8];

// The three notes of a chord, as multiples of the bar's root.
const CHORD_HARMONICS = [2, 3, 5];

/**
 * Renders one short instrument.
 *
 * @param {import('blit386').SynthWaveform} waveform
 * @param {number} frequency - Start pitch in Hz.
 * @param {number} duration - Seconds.
 * @param {number} volume - 0 to 1.
 * @param {number} [toFrequency] - End pitch in Hz; the same pitch when omitted.
 * @returns {Promise<AudioClip>}
 */
function tone(waveform, frequency, duration, volume, toFrequency = frequency) {
    return AudioClip.synth({
        waveform,
        frequency,
        duration,
        volume,
        seed: 1,
        pitchSweep: { toFrequency },
        envelope: { attack: 0.006, decay: duration * 0.65, sustain: 0.04, release: duration * 0.25 },
    });
}

/**
 * Renders every sound of the game once. Works while the browser still blocks sound.
 *
 * @returns {Promise<Record<string, AudioClip>>}
 */
async function makeClips() {
    return {
        bass: await tone('sawtooth', ROOT_HZ, 0.24, 0.065),
        kick: await tone('sine', 155, 0.23, 0.22, 35),
        snare: await tone('noise', 440, 0.15, 0.095),
        hat: await tone('noise', 440, 0.047, 0.032),
        lead: await tone('triangle', ROOT_HZ * 6, 0.31, 0.06),
        chord: await tone('triangle', ROOT_HZ * 3, 1, 0.034),
        sparks: await tone('noise', 440, 0.32, 0.16),
        explosion: await tone('sawtooth', 145, 0.36, 0.19, 26),
        pickup: await tone('square', 440, 0.2, 0.08),
        bolt: await tone('square', 340, 0.4, 0.09, 65),
        shot: await tone('square', 940, 0.12, 0.045, 240),
        hit: await tone('triangle', 230, 0.09, 0.07, 90),
        defeat: await tone('sawtooth', 100, 0.95, 0.27, 21),
    };
}

/**
 * Plays a clip, or does nothing while the browser still blocks sound.
 *
 * @param {AudioClip} clip
 * @param {number} [pitch] - Playback rate; 1 is the rendered pitch.
 */
function play(clip, pitch = 1) {
    if (BT.isAudioUnlocked) {
        BT.soundPlay(clip, { pitch });
    }
}

/**
 * Plays the pickup sound: three rising notes, four ticks apart. Counting game ticks leaves no
 * timer behind when a seek replays the game.
 *
 * @param {Record<string, AudioClip>} clips - From makeClips().
 * @param {number} age - Ticks since the pickup. Call this on every tick; other ages are silent.
 */
function playPickup(clips, age) {
    if (age >= 0 && age <= 8 && age % 4 === 0) {
        play(clips.pickup, 1 + age / 8);
    }
}

/**
 * Plays the notes that start on this tick. It counts beats on the game clock, not on an audio
 * clock, so a seek or a restart lands on the same beat as playing through.
 *
 * @param {Record<string, AudioClip>} clips - From makeClips().
 * @param {number} tick - Ticks since the game started.
 * @param {boolean} isBossFight - Plays the lead on every beat instead of every other one.
 */
function music(clips, tick, isBossFight) {
    const beat = Math.floor(tick / TICKS_PER_BEAT);

    if (beat === Math.floor((tick - 1) / TICKS_PER_BEAT)) {
        return;
    }

    const step = beat % 16;
    const pitch = BAR_ROOTS_HZ[Math.floor(beat / 16) % BAR_ROOTS_HZ.length] / ROOT_HZ;
    const isOffbeat = step % 2 === 1;

    play(isOffbeat ? clips.hat : clips.bass, isOffbeat ? 1 : pitch);

    if (step % 4 === 0) {
        play(clips.kick);
    }

    if (step % 8 === 4) {
        play(clips.snare);
    }

    // The lead clip is rendered at 6 times the root and the chord clip at 3 times, so
    // divide by that to turn a multiple of the root into a playback rate.
    if (isBossFight || isOffbeat) {
        play(clips.lead, (pitch * LEAD_NOTES[beat % LEAD_NOTES.length]) / 6);
    }

    if (step === 0 || step === 10) {
        for (const harmonic of CHORD_HARMONICS) {
            play(clips.chord, (pitch * harmonic) / 3);
        }
    }
}

export { makeClips, music, play, playPickup };
