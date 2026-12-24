(function (root) {
    'use strict';

    const profiles = Object.freeze({
        moon: {
            hum: 142, ambientGain: 0.006, step: 86, air: 420,
            stepPeak: 0.055, jump: 540, land: 58
        },
        mercury: {
            hum: 168, ambientGain: 0.006, step: 94, air: 560,
            stepPeak: 0.055, jump: 590, land: 64
        },
        mars: {
            hum: 118, ambientGain: 0.008, step: 72, air: 310,
            stepPeak: 0.07, jump: 460, land: 54
        },
        venus: {
            hum: 74, ambientGain: 0.014, step: 56, air: 250,
            stepPeak: 0.075, jump: 380, land: 48, storm: true
        },
        jupiter: {
            hum: 43, ambientGain: 0.022, step: 54, air: 220,
            stepPeak: 0.052, jump: 330, land: 45, storm: true
        },
        saturn: {
            hum: 58, ambientGain: 0.006, step: 0, air: 0,
            stepPeak: 0, jump: 330, land: 0, ice: true
        },
        uranus: {
            hum: 52, ambientGain: 0.005, step: 0, air: 0,
            stepPeak: 0, jump: 300, land: 0, ice: true
        },
        neptune: {
            hum: 48, ambientGain: 0.012, step: 0, air: 0,
            stepPeak: 0, jump: 300, land: 52, ice: true, storm: true
        }
    });

    const emptyAudio = Object.freeze({
        start: () => false,
        suspend: () => {},
        stop: () => {},
        setEnabled: () => {},
        isEnabled: () => false,
        setDescent: () => {},
        step: () => {},
        jump: () => {},
        land: () => {},
        icePing: () => {},
        thunder: () => {},
        chime: () => {},
        onThunder: () => {}
    });

    function create(scene) {
        const profile = profiles[scene] || profiles.moon;
        const AudioContextClass = root.AudioContext || root.webkitAudioContext;
        if (!AudioContextClass) return emptyAudio;

        let context = null;
        let master = null;
        let noise = null;
        let ambientGain = null;
        let ambientFilter = null;
        let enabled = true;
        let started = false;
        let lastStep = -Infinity;
        let lastPing = -Infinity;
        let lastEvent = -Infinity;
        let lastDescent = NaN;
        let lastFilterFrequency = NaN;
        let thunderListener = null;
        const timers = new Set();

        const clamp = (value, min, max) =>
            Math.min(max, Math.max(min, Number(value) || 0));

        function later(callback, delay) {
            const id = setTimeout(() => {
                timers.delete(id);
                callback();
            }, delay);
            timers.add(id);
            return id;
        }

        function clearTimers() {
            for (const id of timers) clearTimeout(id);
            timers.clear();
        }

        function noiseBuffer() {
            if (noise) return noise;
            noise = context.createBuffer(
                1,
                Math.max(1, Math.floor(context.sampleRate * 2)),
                context.sampleRate
            );
            const data = noise.getChannelData(0);
            let state = (scene.length * 2654435761) >>> 0;
            for (let index = 0; index < data.length; index++) {
                state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
                data[index] = ((state >>> 8) / 8388608) - 1;
            }
            return noise;
        }

        function envelope(node, peak, attack, duration) {
            const gain = context.createGain();
            const time = context.currentTime;
            const value = Math.max(0.0001, peak);
            gain.gain.setValueAtTime(0.0001, time);
            gain.gain.linearRampToValueAtTime(value, time + attack);
            gain.gain.exponentialRampToValueAtTime(
                0.0001,
                time + attack + duration
            );
            node.connect(gain);
            gain.connect(master);
            return {
                gain,
                time,
                stop: time + attack + duration + 0.06
            };
        }

        function tone(frequency, duration, peak, type = 'sine', glide = 0.55) {
            if (!context || !master) return;
            const oscillator = context.createOscillator();
            const time = context.currentTime;
            oscillator.type = type;
            oscillator.frequency.setValueAtTime(
                Math.max(20, frequency),
                time
            );
            oscillator.frequency.exponentialRampToValueAtTime(
                Math.max(20, frequency * glide),
                time + duration
            );
            const sound = envelope(
                oscillator,
                peak,
                Math.min(0.025, duration * 0.18),
                duration
            );
            oscillator.start(sound.time);
            oscillator.stop(sound.stop);
        }

        function burst(
            frequency,
            q,
            duration,
            peak,
            filterType = 'bandpass'
        ) {
            if (!context || !master) return;
            const source = context.createBufferSource();
            const filter = context.createBiquadFilter();
            source.buffer = noiseBuffer();
            filter.type = filterType;
            filter.frequency.value = frequency;
            filter.Q.value = q;
            const sound = envelope(
                source,
                peak,
                Math.min(0.025, duration * 0.16),
                duration
            );
            source.connect(filter);
            filter.connect(sound.gain);
            source.start(sound.time);
            source.stop(sound.stop);
        }

        function ready() {
            return Boolean(
                context &&
                master &&
                enabled &&
                context.state === 'running'
            );
        }

        function startAmbient() {
            if (ambientGain) return;

            const source = context.createBufferSource();
            const rumble = context.createBiquadFilter();
            source.buffer = noiseBuffer();
            source.loop = true;

            ambientFilter = context.createBiquadFilter();
            ambientFilter.type = profile.storm ? 'bandpass' : 'lowpass';
            ambientFilter.frequency.value =
                profile.storm ? 290 : profile.hum * 1.8;
            ambientFilter.Q.value = profile.storm ? 0.65 : 0.45;

            ambientGain = context.createGain();
            ambientGain.gain.value = profile.ambientGain;
            source.connect(ambientFilter);
            ambientFilter.connect(ambientGain);
            ambientGain.connect(master);
            source.start();

            // Very narrow filtered noise gives a low, changing cabin vibration
            // without a continuous pure tone or an extra looping buffer.
            rumble.type = 'bandpass';
            rumble.frequency.value = profile.hum;
            rumble.Q.value = 2.4;
            const rumbleGain = context.createGain();
            rumbleGain.gain.value = profile.storm ? 0.09 : 0.055;
            source.connect(rumble);
            rumble.connect(rumbleGain);
            rumbleGain.connect(master);
        }

        function scheduleStatic() {
            if (!context || !started || !enabled) return;
            const delay = profile.ice
                ? 8000 + Math.random() * 14000
                : 12000 + Math.random() * 22000;
            later(() => {
                if (ready()) {
                    burst(
                        profile.storm ? 1500 : 1900,
                        8,
                        0.11,
                        profile.ice ? 0.008 : 0.012
                    );
                }
                scheduleStatic();
            }, delay);
        }

        function scheduleGust() {
            if (!profile.storm || !context || !started || !enabled) return;
            later(() => {
                if (ready()) {
                    burst(
                        130 + Math.random() * 170,
                        0.6,
                        3,
                        0.018 + Math.random() * 0.015,
                        'lowpass'
                    );
                }
                scheduleGust();
            }, 9000 + Math.random() * 18000);
        }

        function scheduleThunder() {
            if (!profile.storm || !context || !started || !enabled) return;
            const delay = scene === 'venus'
                ? 45000 + Math.random() * 70000
                : 30000 + Math.random() * 70000;
            later(() => {
                thunder();
                scheduleThunder();
            }, delay);
        }

        function scheduleAmbientEvents() {
            scheduleStatic();
            scheduleGust();
            scheduleThunder();
        }

        function start() {
            if (!AudioContextClass) return false;
            if (!context) {
                try {
                    context = new AudioContextClass();
                } catch (_) {
                    return false;
                }
                master = context.createGain();
                master.gain.value = enabled ? 1 : 0;
                master.connect(context.destination);
                startAmbient();
            }
            started = true;
            if (context.state === 'suspended') {
                context.resume().catch(() => {});
            }
            clearTimers();
            scheduleAmbientEvents();
            return true;
        }

        function suspend() {
            clearTimers();
            if (context && context.state === 'running') {
                context.suspend().catch(() => {});
            }
        }

        function setEnabled(value) {
            enabled = Boolean(value);
            if (master && context) {
                master.gain.setTargetAtTime(
                    enabled ? 1 : 0,
                    context.currentTime,
                    0.06
                );
            }
            if (enabled && started) {
                if (!root.document?.hidden && context?.state === 'suspended') {
                    context.resume().catch(() => {});
                }
                clearTimers();
                scheduleAmbientEvents();
            }
        }

        function step(intensity = 1) {
            if (!ready() || !profile.step) return;
            const time = context.currentTime;
            const level = clamp(intensity, 0, 1.4);
            const interval = 0.19 + (1 - Math.min(1, level)) * 0.11;
            if (time - lastStep < interval) return;
            lastStep = time;
            const peak = profile.stepPeak * (0.76 + level * 0.48);
            tone(
                profile.step * (0.94 + Math.random() * 0.12),
                0.12,
                peak
            );
            burst(
                profile.air * (0.82 + Math.random() * 0.35),
                1.1,
                0.065,
                peak * 0.46
            );
        }

        function jump() {
            if (!ready() || context.currentTime - lastEvent < 0.1) return;
            lastEvent = context.currentTime;
            burst(
                profile.jump,
                0.7,
                profile.storm ? 0.36 : 0.2,
                0.035
            );
            tone(
                profile.jump * 0.58,
                profile.storm ? 0.45 : 0.23,
                0.02,
                'triangle',
                0.72
            );
        }

        function land(intensity = 1) {
            if (!ready() || !profile.land) return;
            const peak = Math.min(
                0.14,
                0.035 + clamp(intensity, 0, 1.5) * 0.065
            );
            tone(profile.land, 0.25, peak, 'sine', 0.48);
            burst(profile.land * 4.5, 0.8, 0.16, peak * 0.62);
        }

        function icePing() {
            if (!ready() || !profile.ice) return;
            const time = context.currentTime;
            if (time - lastPing < 0.32) return;
            lastPing = time;
            tone(
                1700 + Math.random() * 2100,
                0.065,
                0.012 + Math.random() * 0.01,
                'triangle',
                0.88
            );
        }

        function thunder() {
            if (!ready() || context.currentTime - lastEvent < 1.2) return;
            lastEvent = context.currentTime;
            burst(
                scene === 'venus' ? 190 : 145,
                0.55,
                2.8,
                scene === 'venus' ? 0.032 : 0.024,
                'lowpass'
            );
            tone(scene === 'venus' ? 54 : 42, 3.1, 0.035, 'sine', 0.54);
            if (thunderListener) thunderListener();
        }

        function chime() {
            if (!ready()) return;
            tone(784, 0.12, 0.023, 'sine', 1);
            later(() => {
                if (ready()) tone(1046.5, 0.16, 0.019, 'sine', 1);
            }, 110);
        }

        function setDescent(rate) {
            if (!context || !ambientGain || !ambientFilter) return;
            const level = clamp(Math.abs(rate), 0, 8);
            const frequency = (profile.storm ? 270 : profile.hum * 1.5) +
                level * 70;
            const gain = profile.ambientGain +
                level * (profile.storm ? 0.004 : 0.0018);
            if (
                Number.isFinite(lastDescent) &&
                Math.abs(level - lastDescent) < 0.03 &&
                Math.abs(frequency - lastFilterFrequency) < 2
            ) return;
            lastDescent = level;
            lastFilterFrequency = frequency;
            ambientGain.gain.setTargetAtTime(gain, context.currentTime, 0.22);
            ambientFilter.frequency.setTargetAtTime(
                frequency,
                context.currentTime,
                0.25
            );
        }

        function onBlur() {
            suspend();
        }

        function onFocus() {
            if (started && enabled && !root.document?.hidden) start();
        }

        if (root.addEventListener) {
            root.addEventListener('pagehide', suspend, { passive: true });
            root.addEventListener('pageshow', onFocus, { passive: true });
            root.addEventListener('blur', onBlur, { passive: true });
            root.addEventListener('focus', onFocus, { passive: true });
            root.addEventListener('visibilitychange', () => {
                if (root.document?.hidden) onBlur();
                else onFocus();
            }, { passive: true });
        }

        return {
            start,
            suspend,
            stop: suspend,
            setEnabled,
            isEnabled: () => enabled,
            setDescent,
            step,
            jump,
            land,
            icePing,
            thunder,
            chime,
            onThunder(callback) {
                thunderListener = typeof callback === 'function' ? callback : null;
            }
        };
    }

    root.ExpeditionSound = Object.freeze({ create, profiles, emptyAudio });
}(typeof globalThis !== 'undefined' ? globalThis : this));
