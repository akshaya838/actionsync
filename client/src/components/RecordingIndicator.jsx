export default function RecordingIndicator({ status }) {
  // status: 'recording' | 'paused' | 'stopped'
  const label = { recording: 'RECORDING', paused: 'PAUSED', stopped: 'MEETING ENDED' }[status];
  return (
    <span className={`rec-indicator rec-${status}`}>
      <span className="rec-dot" /> {label}
    </span>
  );
}
