import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Wraps the browser Web Speech API into a small, testable hook.
 * Returns transcript segments (final) and interimTranscript (currently recognizing),
 * plus isSupported so the UI can show the "not supported" message from spec section 4.
 *
 * `lang` (e.g. 'ta-IN' for Tamil, 'hi-IN' for Hindi) tells the recognizer which
 * language to listen for. This is a real, honest feature — the browser recognizes
 * many Indian regional languages when told which one to expect — but it is NOT
 * automatic language detection: the Web Speech API has no ability to figure out
 * mid-sentence which language is being spoken, so the language must be selected
 * before starting. Changing `lang` re-creates the recognizer with the new setting.
 */
export function useSpeechRecognition(lang = 'en-US') {
  const [isSupported] = useState(() => !!(window.SpeechRecognition || window.webkitSpeechRecognition));
  const [isListening, setIsListening] = useState(false);
  const [segments, setSegments] = useState([]); // { id, text, timestamp }
  const [interimTranscript, setInterimTranscript] = useState('');
  const [error, setError] = useState(null);
  const recognitionRef = useRef(null);
  const shouldRestartRef = useRef(false);

  useEffect(() => {
    if (!isSupported) return;
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    const recognition = new SR();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = lang;

    recognition.onresult = (event) => {
      let interim = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const result = event.results[i];
        if (result.isFinal) {
          setSegments((prev) => [...prev, { id: crypto.randomUUID(), text: result[0].transcript.trim(), timestamp: new Date().toISOString() }]);
        } else {
          interim += result[0].transcript;
        }
      }
      setInterimTranscript(interim);
    };
    recognition.onerror = (e) => {
      setError(e.error);
      if (['not-allowed', 'service-not-allowed', 'audio-capture'].includes(e.error)) {
        shouldRestartRef.current = false;
        setIsListening(false);
      }
    };
    recognition.onend = () => {
      if (shouldRestartRef.current) {
        try { recognition.start(); } catch (err) { /* already starting — ignore */ }
      } else {
        setIsListening(false);
      }
    };

    recognitionRef.current = recognition;
    return () => { try { recognition.stop(); } catch (err) { /* not started — ignore */ } };
  }, [isSupported, lang]);

  const start = useCallback(() => {
    if (!recognitionRef.current) return;
    setError(null);
    shouldRestartRef.current = true;
    try {
      recognitionRef.current.start();
      setIsListening(true);
    } catch (err) {
      // Most commonly "already started" — harmless to ignore.
    }
  }, []);

  const stop = useCallback(() => {
    if (!recognitionRef.current) return;
    shouldRestartRef.current = false;
    try { recognitionRef.current.stop(); } catch (err) { /* already stopped — ignore */ }
    setIsListening(false);
  }, []);

  const pause = stop;
  const resume = start;

  const clear = useCallback(() => { setSegments([]); setInterimTranscript(''); }, []);

  return { isSupported, isListening, segments, interimTranscript, error, start, stop, pause, resume, clear };
}
